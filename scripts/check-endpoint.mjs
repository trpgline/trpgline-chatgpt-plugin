import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { root, validate } from './validate.mjs';

await validate();
const config = JSON.parse(await readFile(resolve(root, 'mcp.json'), 'utf8'));
const server = config.mcpServers.trpgline;
const get = url => fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
const resourceUrl = 'https://room.trpgline.com/.well-known/oauth-protected-resource/mcp';
const resourceResponse = await get(resourceUrl);
assert.equal(resourceResponse.status, 200, 'Protected-resource discovery must succeed');
const resource = await resourceResponse.json();
assert.equal(resource.resource, server.url);
assert.deepEqual(resource.authorization_servers, ['https://api.trpgline.com']);
assert(resource.scopes_supported.includes('room:prepare'));

const oauthResponse = await get('https://api.trpgline.com/.well-known/oauth-authorization-server');
assert.equal(oauthResponse.status, 200, 'OAuth discovery must succeed');
const oauth = await oauthResponse.json();
assert.equal(oauth.issuer, 'https://api.trpgline.com');
assert.equal(oauth.authorization_endpoint, 'https://api.trpgline.com/oauth/authorize');
assert.equal(oauth.token_endpoint, 'https://api.trpgline.com/oauth/token');
assert.equal(oauth.registration_endpoint, 'https://api.trpgline.com/oauth/register');
assert(oauth.token_endpoint_auth_methods_supported.includes('none'));
assert(oauth.code_challenge_methods_supported.includes('S256'));
assert(oauth.grant_types_supported.includes('authorization_code'));
assert(oauth.grant_types_supported.includes('refresh_token'));

// No bearer token, registration, login or consent is performed by this check.
const challenge = await fetch(server.url, {
  method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
  headers: { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'trpgline-plugin-discovery-check', version: '0.1.0' },
  } }),
});
assert.equal(challenge.status, 401, 'Unauthenticated initialization must require OAuth');
assert(challenge.headers.get('www-authenticate')?.includes(`resource_metadata="${resourceUrl}"`));
await challenge.text();
console.log('Valid: HTTPS endpoint, resource audience, public-client registration, S256 PKCE, refresh grant and OAuth challenge.');
console.log('This checks public discovery only; authenticated installation and room connection still require a user acceptance test.');
