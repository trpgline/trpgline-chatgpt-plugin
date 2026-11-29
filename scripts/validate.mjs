import assert from 'node:assert/strict';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
export const packageFiles = [
  'plugin.json', 'mcp.json', 'README.md',
  'skills/trpgline-hello/SKILL.md', 'skills/trpgline-hello/agents/openai.yaml',
];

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
  assert.deepEqual(Object.keys(mcp.mcpServers), ['trpgline']);
  const server = mcp.mcpServers.trpgline;
  assert.equal(server.type, 'streamable-http');
  assert.equal(server.url, 'https://room.trpgline.com/mcp');
  assert.equal(server.headers, undefined, 'Static credentials are not part of this OAuth package');
  assert.equal(server.extensions, undefined, 'Use the native desktop-supported transport schema and OAuth discovery');

  const onboarding = plugin.extensions?.['com.openai']?.onboardingSkill;
  assert.equal(onboarding, './skills/trpgline-hello/SKILL.md');
  const skill = await readFile(resolve(root, onboarding), 'utf8');
  const header = skill.match(/^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/);
  assert(header, 'Skill must have YAML frontmatter');
  const frontmatter = parseYaml(header[1]);
  assert.equal(frontmatter.name, 'trpgline-hello');
  assert.equal(typeof frontmatter.description, 'string');
  assert(frontmatter.description.trim().length > 0);
  const skillUi = parseYaml(await readFile(resolve(root, 'skills/trpgline-hello/agents/openai.yaml'), 'utf8'));
  assert.equal(skillUi.dependencies.tools[0].url, server.url);
  assert.equal(skillUi.dependencies.tools[0].value, 'trpgline');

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
