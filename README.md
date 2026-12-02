# TRPGLine

A plugin for TRPGLine's hosted MCP tools, with a room connection skill. Version
0.3.0 provides separate packaging for a registered ChatGPT app and local native
MCP installation. The package ID remains `trpgline-hello` for existing installs;
the displayed name is **TRPGLine**.

## Choose the installation target

| Artifact | Where to use it | Connection setup |
| --- | --- | --- |
| `trpgline-hello-web-desktop-0.3.0.zip` | ChatGPT web and desktop, subject to app access | References an existing hosted ChatGPT app; requires its real app ID before building |
| `trpgline-hello-desktop-0.3.0.zip` | Local native desktop installation | Bundles the HTTPS endpoint in `mcp.json`; native client discovers OAuth |
| `trpgline-hello-windows-test-0.3.0.zip` | Extract-and-open desktop test installer | Same native package plus `INSTALL.html` and a local marketplace |

**The hosted workspace app is OAuth-connected and verified on ChatGPT web: 53 tools imported and `hello` succeeded.** See
[WEB-SETUP.md](WEB-SETUP.md) for the exact fields, app ID format, build command,
workspace access requirements and acceptance checks. The build does not create
or authorize that app. It never packages credentials or a placeholder app ID.

The old 0.2.3 workspace upload was observed as **Desktop only**, even though its
bundled MCP URL used HTTPS. Adding an app reference while retaining the bundled
MCP declaration does not reliably remove that label. The web/desktop artifact
therefore includes only the registered-app reference and shared skill, with no
bundled MCP declarations or local-server skill dependency.

## Build and validate

Node.js 22 or later is needed for developer tooling only:

```sh
npm ci
npm run validate
npm test
npm run build
npm run check:endpoint
npm run check:desktop -- /absolute/path/to/codex
```

`npm run build` produces the two **local desktop** archives and SHA-256 files.
To build the **web/desktop** archive, supply the registered app detail URL or ID:

```sh
npm run build:web -- --app-id asdk_app_6b1046b45eac81919bc24652820a5a84
```

`TRPGLINE_APP_ID` may be supplied to `npm run build:web` instead of `--app-id`.
Accepted inputs are `asdk_app_...`, its `plugin_asdk_app_...` URL form, or the full
ChatGPT app detail URL. The generator stores the canonical `asdk_app_...` ID in
`.app.json`. A wrapper ID beginning `Plugin_` is not a valid app dependency.
No web/desktop archive is generated without a valid-looking app reference. Local
validation cannot verify that a supplied app exists or is accessible.

Validation checks strict vendored portable schemas, listing/review metadata,
version consistency, local marketplace and package paths. The package tests
check archive contents, app-ID normalization and rejection, and separation of
hosted and local MCP wiring. The native desktop loader check verifies the local
installer's room skill and `trpgline` MCP server; it does not authenticate.
The endpoint check verifies public discovery and the unauthenticated challenge.
These checks do not prove authenticated web or desktop behavior.

## Local desktop installation

Give a local tester `dist/trpgline-hello-windows-test-0.3.0.zip`:

1. Extract the entire ZIP to a local folder and open `INSTALL.html` there.
2. Click **Install TRPGLine / 安裝** and allow the browser to open ChatGPT desktop.
3. Select Install/Update, or Try now if already installed. Verify one skill
   (**TRPGLine Room**) and the **trpgline MCP server** are present.
4. Use the host's Connect/Authenticate flow and complete TRPGLine sign-in/consent.
5. Start a new chat with TRPGLine selected and ask to connect to an owned room.

Keep the extracted folder in place. The installer opens a local-plugin deep
link; it does not install a web-hosted app. If only Settings opens or the MCP
server is absent, record the desktop version and send a screenshot.
The Windows Full access report is still unresolved. Do not treat Full access as
an OAuth requirement or have the skill run authentication through shell commands.

For developer-only local repo installation:

```sh
codex plugin marketplace add .
codex plugin add trpgline-hello@trpgline-development
```

## Available tools and room connection

All tools advertised by the authorized MCP connection are available, subject to
account permissions and tool requirements. A separate skill is not needed for
each operation. The bundled room skill calls `get_room_authorization` for an
explicit room ID and confirms the chat's target only after actual success.

Example: `Connect to TRPGLine room <your room ID>, check my access, and use it as
this conversation's target.` Chinese: `請連線到 TRPGLine 房間 <你的房間號碼>，
確認權限。成功後，將它設為這段對話的操作目標。`

The account authorizes once for all enabled rooms it owns. Player/visitor
membership is insufficient. Every later room operation rechecks ownership.
A room with no checkerboards can connect. Connection does not automatically run
hello, list checkerboards, join a live room, or modify data. Ask separately for
checkerboards or other operations. Failed access preserves the prior target.
The explicit `hello` diagnostic is available when separately requested.

## Endpoint and OAuth

- MCP: `https://room.trpgline.com/mcp`, Streamable HTTP.
- OAuth issuer: `https://api.trpgline.com`, discovered through resource metadata.
- DCR, public client, authorization code with S256 PKCE; scope `room:prepare`.
- Existing refresh-token flow is reused; do not request `openid` or `offline_access`.

Native desktop OAuth discovery uses the strict transport-only `mcp.json`.
Version 0.1.1 removed per-server OAuth extensions rejected by the native loader;
that compatibility is retained. Hosted web authentication is configured on the
registered ChatGPT app. No tokens, secrets, cookies or passwords belong in this
repository, the ZIP or room skill.

## Public directory submission

Workspace upload, local install, and public directory publication are different
flows. Do not upload the local desktop ZIP expecting a web Connect button.
The registered-app wrapper requires access to that app in the destination
workspace; it is not automatically a public listing. Follow [SUBMISSION.md](SUBMISSION.md)
and the portal's **With MCP** path for public hosted-MCP distribution. Complete
OAuth setup, domain verification, review fixtures, walkthrough and tool scans.

## References

- [Package a plugin](https://developers.openai.com/plugins/build/plugins)
- [Registered-app references](https://learn.chatgpt.com/docs/enterprise/plugin-management)
- [Connect and test](https://developers.openai.com/plugins/deploy/connect-chatgpt)
- [Submit and publish](https://developers.openai.com/plugins/deploy/submission)
