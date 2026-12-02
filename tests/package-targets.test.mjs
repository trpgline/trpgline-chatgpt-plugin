import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync, zipSync } from 'fflate';
import { parse } from 'yaml';
import { createPackage, normalizeAppId } from '../scripts/package-targets.mjs';

const appId = 'asdk_app_0123456789abcdef0123456789abcdef';
const decode = bytes => JSON.parse(Buffer.from(bytes).toString());

test('normalize registered app IDs and web detail URLs without confusing wrapper IDs', () => {
  for (const input of [appId, `plugin_${appId}`, `https://chatgpt.com/plugins/plugin_${appId}?search=trpgline`]) {
    assert.equal(normalizeAppId(input), appId);
  }
  for (const input of [undefined, '', 'Plugin_282720d2883c8191afb8a4abd092caca', 'asdk_app_example',
    `https://example.com/plugins/plugin_${appId}`, `https://chatgpt.com@evil.example/plugins/plugin_${appId}`]) {
    assert.throws(() => normalizeAppId(input));
  }
});

test('web build fails closed until a registered app has been supplied', async () => {
  await assert.rejects(createPackage('web-desktop'), /needs --app-id/);
  await assert.rejects(createPackage('web-desktop', 'Plugin_wrapper'), /actual asdk_app/);
});

test('web/desktop archive references one required app and includes no local MCP wiring', async () => {
  const { entries } = await createPackage('web-desktop', `plugin_${appId}`);
  const archive = unzipSync(zipSync(entries));
  const plugin = decode(archive['plugin.json']);
  assert.equal(plugin.extensions['com.openai'].apps, './.app.json');
  assert.deepEqual(decode(archive['.app.json']), { apps: { trpgline: { id: appId, required: true } } });
  assert.equal(plugin.extensions['com.openai'].requires_local_executor, undefined);
  assert(!Object.keys(archive).some(name => /(^|\/)\.?mcp\.json$/.test(name)));
  assert(!Object.keys(archive).some(name => name.startsWith('hooks/') || name.startsWith('scripts/')));
  const ui = parse(Buffer.from(archive['skills/trpgline-room/agents/openai.yaml']).toString());
  assert.equal(ui.dependencies, undefined, 'Do not advertise a nonexistent local MCP dependency');
  assert(archive['skills/trpgline-room/SKILL.md']);
  assert(archive['WEB-SETUP.md']);
  assert.equal(archive['INSTALL.html'], undefined);
});

test('desktop archive retains working native transport and skill dependency', async () => {
  const { entries } = await createPackage('desktop');
  const archive = unzipSync(zipSync(entries));
  assert.equal(decode(archive['mcp.json']).mcpServers.trpgline.url, 'https://room.trpgline.com/mcp');
  assert.equal(decode(archive['plugin.json']).extensions['com.openai'].apps, undefined);
  assert.equal(archive['.app.json'], undefined);
  const ui = parse(Buffer.from(archive['skills/trpgline-room/agents/openai.yaml']).toString());
  assert.equal(ui.dependencies.tools[0].value, 'trpgline');
});

test('unknown targets cannot accidentally produce a desktop-labeled web release', async () => {
  await assert.rejects(createPackage('web', appId), /Unknown package target/);
});
