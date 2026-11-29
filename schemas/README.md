# Schema sources

The two unmodified Agent Plugins 1.0.0 schemas were retrieved on 2026-11-29:

- https://agent-plugins.org/schemas/1.0.0/plugin.schema.json
- https://agent-plugins.org/schemas/1.0.0/mcp.schema.json

Validation uses these schemas without relaxing their additional-property rules.
The desktop's bundled 0.171.0-alpha.13.2 plugin loader rejects per-server
`extensions` in portable `mcp.json`, dropping the server from the plugin detail.
Version 0.1.1 declares only the HTTP transport and endpoint. The host discovers
OAuth from the endpoint's 401 challenge and authorization metadata, as with the
existing URL-only manual MCP configuration. No credential or client secret is
embedded in the package.

`npm run check:desktop -- /path/to/codex` verifies the packaged archive against
the actual desktop app-server's `plugin/read` API and asserts that `trpgline` is
present in its MCP server list. A successful install alone is insufficient.
