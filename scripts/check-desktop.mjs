import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';
import { unzipSync } from 'fflate';
import { root, skillNames } from './validate.mjs';

// Developer regression check; never touches the user's real plugin/config home,
// starts an agent turn, or performs OAuth login.
const binary = process.argv[2] || process.env.CODEX_BIN || 'codex';
const manifest = JSON.parse(await readFile(resolve(root, 'plugin.json'), 'utf8'));
const archive = resolve(root, process.argv[3] || `dist/${manifest.name}-windows-test-${manifest.version}.zip`);
const scratch = await mkdtemp(resolve(tmpdir(), 'trpgline-desktop-check-'));
const source = resolve(scratch, 'source');
const home = resolve(scratch, 'home');
const environment = { ...process.env, CODEX_HOME: home };
const run = promisify(execFile);
let child;
let lines;
const pending = new Map();
let nextId = 1;

function request(method, params) {
  const id = nextId++;
  return new Promise((resolveRequest, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Desktop ${method} request timed out`));
    }, 20000);
    pending.set(id, { resolve: resolveRequest, reject, timeout });
    child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
  });
}
function failPending(error) {
  for (const entry of pending.values()) {
    clearTimeout(entry.timeout);
    entry.reject(error);
  }
  pending.clear();
}

try {
  await mkdir(source, { recursive: true });
  await mkdir(home);
  const entries = unzipSync(await readFile(archive));
  for (const [name, bytes] of Object.entries(entries)) {
    const target = resolve(source, name);
    const within = relative(source, target);
    assert(!within.startsWith('..') && !isAbsolute(within), 'Archive path escapes test directory');
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }
  const catalogPath = resolve(source, '.agents/plugins/marketplace.json');
  const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
  const packageManifest = JSON.parse(await readFile(resolve(source, 'plugin/plugin.json'), 'utf8'));
  await run(binary, ['plugin', 'marketplace', 'add', source, '--json'], { env: environment, cwd: source });
  await run(binary, ['plugin', 'add', `${packageManifest.name}@${catalog.name}`, '--json'], { env: environment, cwd: source });

  child = spawn(binary, ['app-server', '--stdio', '-c', 'cli_auth_credentials_store="file"'], {
    env: environment, cwd: source, stdio: ['pipe', 'pipe', 'ignore'],
  });
  child.on('error', failPending);
  child.on('exit', () => failPending(new Error('Desktop app-server exited before completing plugin inspection')));
  lines = createInterface({ input: child.stdout });
  lines.on('line', line => {
    let message;
    try { message = JSON.parse(line); } catch { return; }
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    clearTimeout(entry.timeout);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
  });
  await request('initialize', {
    clientInfo: { name: 'trpgline-package-regression', version: packageManifest.version },
    capabilities: { experimentalApi: true, requestAttestation: false, explicitGatewayOauth: true },
  });
  child.stdin.write(`${JSON.stringify({ method: 'initialized' })}\n`);
  const { plugin } = await request('plugin/read', { marketplacePath: catalogPath, pluginName: packageManifest.name });
  console.log(JSON.stringify({ packageVersion: packageManifest.version, installed: plugin.summary.installed,
    skills: plugin.skills.map(skill => skill.name), mcpServers: plugin.mcpServers }, null, 2));
  assert(plugin.summary.installed, 'Native desktop must recognize the plugin installation');
  assert.deepEqual(plugin.skills.map(skill => skill.name).sort(),
    skillNames.map(name => `${packageManifest.name}:${name}`).sort(),
    'Native desktop must discover only the room connection skill');
  assert(plugin.mcpServers.includes('trpgline'), 'Native desktop loaded the skill but dropped the bundled TRPGLine MCP server');
  console.log('Passed: the actual desktop plugin detail includes the bundled trpgline MCP server.');
} finally {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = new Promise(resolveExit => child.once('exit', resolveExit));
    child.stdin.end();
    child.kill('SIGTERM');
    const timeout = setTimeout(() => child.kill('SIGKILL'), 3000);
    timeout.unref();
    await exited;
    clearTimeout(timeout);
  }
  lines?.close();
  failPending(new Error('Desktop test finished'));
  await rm(scratch, { recursive: true, force: true });
}
