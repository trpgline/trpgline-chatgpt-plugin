import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse, stringify } from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import { packageFiles, root, validate } from './validate.mjs';

export function normalizeAppId(reference) {
  assert(typeof reference === 'string' && reference.trim(),
    'Web/desktop build needs --app-id or TRPGLINE_APP_ID from a registered ChatGPT MCP app. See WEB-SETUP.md.');
  let value = reference.trim();
  if (value.startsWith('https://')) {
    const url = new URL(value);
    assert(url.hostname === 'chatgpt.com' && !url.username && !url.password,
      'Use the registered app detail URL on https://chatgpt.com.');
    const match = url.pathname.match(/^\/plugins\/(plugin_asdk_app_[A-Za-z0-9_-]+)\/?$/);
    assert(match, 'Expected /plugins/plugin_asdk_app_...; a Plugin_... wrapper ID is not an app ID.');
    value = match[1];
  }
  value = value.replace(/^plugin_(?=asdk_app_)/, '');
  assert(/^asdk_app_[A-Za-z0-9_-]+$/.test(value) && !/example|placeholder|replace|your[_-]?app/i.test(value),
    'Use the actual asdk_app_... ID (or plugin_asdk_app_... URL ID), not a Plugin_... wrapper or placeholder.');
  return value;
}

export async function createPackage(target = 'desktop', appReference) {
  assert(['desktop', 'web-desktop'].includes(target), `Unknown package target: ${target}`);
  // Fail before writing an archive if the hosted dependency has not been registered.
  const appId = target === 'web-desktop' ? normalizeAppId(appReference) : undefined;
  const plugin = structuredClone(await validate());
  const entries = {};
  for (const name of packageFiles) {
    if (target === 'web-desktop' && name === 'mcp.json') continue;
    entries[name] = await readFile(resolve(root, name));
  }
  if (target === 'web-desktop') {
    plugin.extensions['com.openai'].apps = './.app.json';
    entries['.app.json'] = Buffer.from(`${JSON.stringify({ apps: { trpgline: { id: appId, required: true } } }, null, 2)}\n`);
    // The hosted app supplies tools. A local MCP dependency here would misdescribe
    // this artifact and may reintroduce desktop-only behavior.
    const skillPath = 'skills/trpgline-room/agents/openai.yaml';
    const skill = parse(entries[skillPath].toString());
    delete skill.dependencies;
    entries[skillPath] = Buffer.from(stringify(skill));
  }
  entries['plugin.json'] = Buffer.from(`${JSON.stringify(plugin, null, 2)}\n`);
  entries['INSTALL-TARGET.txt'] = Buffer.from(target === 'web-desktop'
    ? `TRPGLine ${plugin.version}: registered app for ChatGPT web and desktop.\nRequired app: ${appId}\nNo bundled MCP server. The app must be accessible in the destination workspace and each user must complete OAuth.\nSee WEB-SETUP.md for the hosted connection verification and remaining wrapper/client acceptance checks.\n`
    : `TRPGLine ${plugin.version}: local desktop package.\nBundles the hosted endpoint as a native MCP server. Do not upload this artifact expecting a web Connect option.\nFor ChatGPT web use the web-desktop build described in WEB-SETUP.md.\n`);

  const schema = JSON.parse(await readFile(resolve(root, 'schemas/plugin.schema.json'), 'utf8'));
  const check = new Ajv2020({ allErrors: true }).compile(schema);
  assert(check(plugin), `Generated manifest: ${JSON.stringify(check.errors)}`);
  if (target === 'web-desktop') {
    assert(!Object.keys(entries).some(name => /(^|\/)\.?mcp\.json$/.test(name)), 'Hosted package must not bundle MCP declarations');
    assert.deepEqual(JSON.parse(entries['.app.json']), { apps: { trpgline: { id: appId, required: true } } });
    assert.equal(plugin.extensions['com.openai'].requires_local_executor, undefined);
  }
  return { plugin, target, appId, entries };
}
