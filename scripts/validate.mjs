import assert from 'node:assert/strict';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
export const packageFiles = [
  'plugin.json', 'mcp.json', 'README.md', 'WEB-SETUP.md', 'SUBMISSION.md', 'assets/icon.png',
  'skills/trpgline-room/SKILL.md', 'skills/trpgline-room/agents/openai.yaml',
];
export const skillNames = ['trpgline-room'];

export async function validate() {
  const ajv = new Ajv2020({ allErrors: true });
  const plugin = await readJson('plugin.json');
  const mcp = await readJson('mcp.json');
  const pluginSchema = await readJson('schemas/plugin.schema.json');
  const mcpSchema = await readJson('schemas/mcp.schema.json');

  for (const [name, schema, data] of [['plugin.json', pluginSchema, plugin], ['mcp.json', mcpSchema, mcp]]) {
    const check = ajv.compile(schema);
    assert(check(data), `${name}: ${ajv.errorsText(check.errors)}`);
  }
  assert.equal(plugin.name, 'trpgline-hello');
  assert.match(plugin.version, /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/);
  const packageMetadata = await readJson('package.json');
  const lock = await readJson('package-lock.json');
  assert.equal(packageMetadata.version, plugin.version);
  assert.equal(lock.version, plugin.version);
  assert.equal(lock.packages[''].version, plugin.version);
  const openai = plugin.extensions?.['com.openai'];
  const listing = openai?.interface;
  for (const [field, limit] of Object.entries({ displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80 })) {
    assert.equal(typeof listing?.[field], 'string', `Missing listing ${field}`);
    assert(listing[field].trim().length > 0 && [...listing[field]].length <= limit, `${field} must contain 1–${limit} characters`);
  }
  for (const field of ['logo', 'composerIcon']) {
    assert.equal(listing[field], './assets/icon.png');
  }
  const icon = await readFile(resolve(root, 'assets/icon.png'));
  assert.equal(icon.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Icon must be PNG');
  assert.equal(icon.subarray(12, 16).toString(), 'IHDR');
  const width = icon.readUInt32BE(16);
  assert(width >= 48 && width <= 4096 && width === icon.readUInt32BE(20), 'Icon must be square, 48–4096 pixels');
  assert(icon.length <= 5 * 1024 * 1024, 'Icon must be at most 5 MiB');
  const cases = openai.review?.test_cases;
  assert.equal(cases?.positive?.length, 5, 'Provide exactly five positive review cases');
  assert.equal(cases?.negative?.length, 3, 'Provide exactly three negative review cases');
  for (const [kind, entries] of Object.entries(cases)) {
    for (const entry of entries) {
      for (const field of ['description', 'prompt', 'expected_behavior', ...(kind === 'positive' ? ['tools_triggered'] : [])]) {
        assert(typeof entry[field] === 'string' && entry[field].trim(), `Review case needs ${field}`);
      }
    }
  }
  assert(openai.publication?.release_notes?.trim(), 'Provide release notes');
  assert.deepEqual(Object.keys(mcp.mcpServers), ['trpgline']);
  const server = mcp.mcpServers.trpgline;
  assert.equal(server.type, 'streamable-http');
  assert.equal(server.url, 'https://room.trpgline.com/mcp');
  assert.equal(server.headers, undefined, 'Static credentials are not part of this OAuth package');
  assert.equal(server.extensions, undefined, 'Use the native desktop-supported transport schema and OAuth discovery');

  const onboarding = plugin.extensions?.['com.openai']?.onboardingSkill;
  assert.equal(onboarding, undefined, 'Room connection runs only when requested, without automatic onboarding');
  for (const skillName of skillNames) {
    const skill = await readFile(resolve(root, `skills/${skillName}/SKILL.md`), 'utf8');
    const header = skill.match(/^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/);
    assert(header, 'Skill must have YAML frontmatter');
    const frontmatter = parseYaml(header[1]);
    assert.equal(frontmatter.name, skillName);
    assert.equal(typeof frontmatter.description, 'string');
    assert(frontmatter.description.trim().length > 0);
    const skillUi = parseYaml(await readFile(resolve(root, `skills/${skillName}/agents/openai.yaml`), 'utf8'));
    assert.equal(skillUi.dependencies.tools[0].url, server.url);
    assert.equal(skillUi.dependencies.tools[0].value, 'trpgline');
    assert(skillUi.interface.default_prompt.includes(`$${skillName}`));
  }

  const catalog = await readJson('.agents/plugins/marketplace.json');
  assert.equal(catalog.name, 'trpgline-development');
  assert.equal(catalog.plugins.length, 1);
  assert.equal(catalog.plugins[0].name, plugin.name);
  assert.deepEqual(catalog.plugins[0].source, { source: 'local', path: './' });
  assert.equal(catalog.plugins[0].policy.authentication, 'ON_INSTALL');
  assert.equal(catalog.plugins[0].policy.installation, 'AVAILABLE');

  const realRoot = await realpath(root);
  for (const name of packageFiles) {
    const resolved = await realpath(resolve(root, name));
    const within = relative(realRoot, resolved);
    assert(!within.startsWith('..') && !isAbsolute(within), `Package path escapes root: ${name}`);
  }
  return plugin;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await validate();
  console.log('Valid: strict portable manifests, skill metadata, marketplace and package paths.');
}
