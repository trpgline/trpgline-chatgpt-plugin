# TRPGLine Hello

A ChatGPT plugin proof of concept that connects to the existing hosted TRPGLine
MCP server, authorizes a TRPGLine account through OAuth, and calls `hello`.
There is no local MCP server, application backend, or credential in this repo.

## Try the plugin

This is an unpublished development package, not a public directory listing.
For command-free Windows testing, give the user
`dist/trpgline-hello-windows-test-0.1.1.zip`:

1. Save the ZIP, right-click it in File Explorer, and choose **Extract All**.
2. Open `INSTALL.html` from the extracted folder, not from inside the ZIP.
3. Click **Install TRPGLine Hello / 安裝** and allow the browser to open ChatGPT.
4. On the TRPGLine Hello page, select **Install/Update** if offered. If it
   already shows **Try now／立即試用**, select that. Verify the page lists the
   **trpgline MCP server**, not just the skill.
5. If authentication is requested, select **Connect/Authenticate** and complete
   TRPGLine sign-in and consent. An existing authorization may be reused.
6. Start a new conversation with **TRPGLine Hello** selected and send:

   > 請使用 TRPGLine Hello 測試我的連線。

   English: `Use TRPGLine Hello to test my connection.`

Keep the extracted folder in place until testing is complete. If the link opens
only Settings/Plugins without showing TRPGLine Hello, stop and send the developer
a screenshot. This is a documented local-plugin deep-link flow, but installation
on the affected Windows build remains an acceptance test, not a verified result.

The install page derives the local catalog path from its own extracted location.
It runs no commands, edits no configuration, collects no credentials and makes no
network requests. It opens the desktop's documented `codex://` local-plugin link;
the desktop handles installation and OAuth. See
[desktop plugin links](https://learn.chatgpt.com/docs/app/commands#local-plugin).

Success requires an actual `hello` tool call returning
`Connected to TRPGLine MCP.`. The packaged onboarding skill can also be invoked as
`$trpgline-hello`.

Version 0.1.1 fixes a 0.1.0 package bug: the desktop rejected its per-server OAuth
extension and loaded only the skill. OAuth is now discovered from the server.
Each Windows test bundle has a versioned catalog to avoid reusing the broken
0.1.0 test installation. The developer may alternatively open this repository as a
project and use the **TRPGLine Development** repo catalog on supported builds.

A public install link requires separate registration/submission and review.
Building either ZIP does not publish or register the plugin, and directory
searches will not find this development package.

## OAuth and scope

- MCP resource: `https://room.trpgline.com/mcp`.
- OAuth issuer: `https://api.trpgline.com` (discovered from the resource metadata).
- Dynamic Client Registration (DCR), public client, authorization code + S256 PKCE.
- Scope: `room:prepare`; the existing consent and refresh-token flow is reused.

The package declares the HTTPS transport and endpoint. The host discovers OAuth
from the endpoint's 401 challenge and discovery metadata, then uses its own
authorization UI. The package does not store a client ID, client secret, bearer token, or a user's credentials.
Do not request `openid` or `offline_access`: this is the existing OAuth flow, not
an OpenID Connect login. Endpoint overrides are omitted so discovery stays the
source of truth.

The skill only exercises `hello`. The existing endpoint still advertises its full
tool set, and `room:prepare` retains the existing connection's broad authorization
to enabled rooms the consenting account owns. This package does not create a
hello-only OAuth scope or a server-side tool restriction.

## Developer commands

Node.js 22 or later is required for the package tooling only:

```sh
npm ci
npm run validate
npm run build
npm run check:endpoint
# Optional developer-only native loader regression check:
npm run check:desktop -- /absolute/path/to/codex
```

`validate` checks the strict portable manifests, skill metadata,
marketplace and package paths using the vendored schemas. See
[schemas/README.md](schemas/README.md) for schema sources and the desktop compatibility note.
`build` produces the portable `dist/trpgline-hello-0.1.1.zip` and the command-free
`dist/trpgline-hello-windows-test-0.1.1.zip`, each with a SHA-256 checksum. The
portable archive includes only the manifests, README and skill files. The Windows
bundle adds a local catalog and install page around that plugin. Both exclude
development tooling, dependencies and local configuration.
`check:endpoint` reads public discovery metadata and verifies an unauthenticated
OAuth challenge. It does not register a client or perform sign-in.

For maintainers with Codex CLI, the equivalent development installation is:

```sh
codex plugin marketplace add .
codex plugin add trpgline-hello@trpgline-development
```

These commands are optional developer tools, not instructions for end users.
For ChatGPT's hosted plugin registration, use the existing HTTPS endpoint with
OAuth/DCR and include the package's skill/manifest where the developer portal
requests them. This repository does not submit the package for review.

## Acceptance test on Windows

1. Install this package as a plugin. Avoid enabling an additional manually
   configured TRPGLine MCP connection in the same test conversation, so the
   source of a successful call is clear. Preserve existing connections; a developer
   can temporarily disable the duplicate for the test.
2. Complete TRPGLine's real OAuth sign-in and consent. Never paste credentials
   into the chat. Start a new conversation with TRPGLine Hello selected.
3. Send the greeting prompt above. Confirm an actual plugin-provided `hello`
   invocation and its greeting; a model's prose is not proof of a tool call.
4. Record the desktop version, computer and exact Toronto-time timestamp. Have
   the operator correlate `initialize`, `notifications/initialized`, `tools/list`
   with `helloAdvertised: true`, and a successful `hello` in the privacy-safe
   production logs. Existing cached connections may omit a new initialization.
5. Repeat on the known working computer to compare both plugin installations.

If the tool is unavailable, the skill stops and reports that it was not loaded.
It does not substitute a plugin-directory search, shell command or raw HTTP call.
Also test a room-edit request: this greeting workflow should explain its limited
scope without calling room tools.

Local validation and an isolated loader installation do not prove that OAuth and
hello work on the affected Windows installation. That end-to-end acceptance test
is deliberately left visible rather than reported as completed.

## References

- [Package a plugin](https://developers.openai.com/plugins/build/plugins)
- [Connect and test](https://developers.openai.com/plugins/deploy/connect-chatgpt)
- [Submit and publish](https://developers.openai.com/plugins/deploy/submission)
