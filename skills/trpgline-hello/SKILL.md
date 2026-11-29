---
name: trpgline-hello
description: Test the authenticated TRPGLine MCP connection by calling hello. Use for plugin onboarding or a TRPGLine connection or greeting test.
---

Use the MCP server bundled with this plugin at `https://room.trpgline.com/mcp`.
Find its `hello` tool in the current session's registered MCP tools. Runtime tool
names may be namespaced; select the tool belonging to this plugin's `trpgline`
server rather than assuming a fixed fully qualified name.

If connection or OAuth authorization is required, use the host's Connect or
Authenticate flow. The user signs in and approves access in the TRPGLine browser
consent page; never ask them to paste tokens, cookies, passwords, or client secrets.

Call `hello` once with `{}`. Report success only after the tool actually returns
`Connected to TRPGLine MCP.`. Respond in the user's language. For Chinese, use
`TRPGLine 連線測試成功。` after receiving that greeting. A successful greeting
confirms this connection, not access to a particular room.

If `hello` is unavailable, report that the tool was not loaded in this session.
If the call fails, report the available sanitized error and stop. Do not claim
success from an enabled switch, an OAuth status, a plugin-directory search, or a
manually issued HTTP request. Do not search the public plugin directory as a
substitute for discovering this installed MCP tool.

This proof of concept only runs the greeting test. Do not call room, image,
creation, update, deletion, or disconnect tools. For a room operation, explain
that this package currently supports connection testing only.
