# ChatGPT web and desktop setup

The web/desktop artifact uses an existing, hosted ChatGPT app. It omits bundled
MCP server declarations. The local desktop artifact keeps `mcp.json` for native
OAuth discovery. Uploading the local desktop ZIP to a workspace does not create
a web connection; the observed 0.2.3 upload was marked **Desktop only**.

## Registered workspace app

Created on December 2, 2026 in the active **John Lee 工作空間** workspace:

- App ID: `asdk_app_6b1046b45eac81919bc24652820a5a84`.
- Detail page: [https://chatgpt.com/plugins/plugin_asdk_app_6b1046b45eac81919bc24652820a5a84](https://chatgpt.com/plugins/plugin_asdk_app_6b1046b45eac81919bc24652820a5a84).
- OAuth discovery selected DCR and `room:prepare` and reached TRPGLine's consent
  page using a ChatGPT HTTPS callback. Consent completed on December 2, 2026;
  ChatGPT settings show John's TRPGLine account connected with OAuth.
- Authenticated hosted web connection PASSED after a server schema fix. The app
  panel displays 32 write tools and 21 read tools. ChatGPT called `hello` and
  returned `Connected to TRPGLine MCP.` in the
  [verification chat](https://chatgpt.com/c/6b1047ac-1ce0-83ea-ab2c-a30ea87271f0).
- The initial refresh failure was `mcp_validation`: `Invalid MCP tool schema for
  tool 'update_token'`. Token bar values used Zod tuples, emitted as JSON Schema
  `items` arrays. Replacing both tuple definitions with homogeneous numeric arrays
  constrained to exactly two values preserved validation and allowed the entire
  catalog to import. No OAuth or credential-storage change was needed.
- Production diagnostics confirm 53 advertised tools at 17:01:50 UTC and a
  successful `hello` call at 17:02:40 UTC on December 2, 2026. The correlated web
  connection used protocol `2025-11-25`.
- This verifies the hosted app's discovery and authenticated tool invocation.
  Installing the generated wrapper ZIP on both clients, room operations,
  token refresh after expiry, and Windows initial OAuth remain separate checks.
- Visibility for other workspace members has not been verified.

For a different workspace/app, supply its registered app URL or technical ID.

- A detail URL has the shape `https://chatgpt.com/plugins/plugin_asdk_app_<id>`.
- The URL's `plugin_asdk_app_...` is normalized to `asdk_app_...` in `.app.json`.
- `Plugin_282720d2883c8191afb8a4abd092caca` is the uploaded wrapper plugin,
  not the required app. Do not use that ID.

Also confirm which ChatGPT workspace owns the app and that intended testers can
use it. The ID is a reference, not an access grant. A reference valid in one
workspace is not evidence that another workspace can use it.

No password, client secret, access token, refresh token, or cookie is needed for
the build. The existing TRPGLine integration uses DCR with a public OAuth client.

## Create the hosted app once

In the intended workspace, use **Plugins → + → Add custom MCP server**:

| Setting | Value |
| --- | --- |
| Name | TRPGLine |
| Connection | Public HTTPS endpoint |
| MCP URL | `https://room.trpgline.com/mcp` |
| Authentication | OAuth |
| Client registration | Dynamic Client Registration (DCR), if offered |
| Client type / token authentication | Public client / `none`, if offered |
| Scope, if requested | `room:prepare` |
| Resource, if requested | `https://room.trpgline.com/mcp` |
| Authorization-server issuer | `https://api.trpgline.com` |
| Authorization endpoint, if discovery is insufficient | `https://api.trpgline.com/oauth/authorize` |
| Token endpoint, if discovery is insufficient | `https://api.trpgline.com/oauth/token` |
| Registration endpoint, if discovery is insufficient | `https://api.trpgline.com/oauth/register` |

Use discovery where the UI supports it. Do not invent a client ID or secret and
do not add `openid` or `offline_access`: this server's existing non-OIDC flow
already issues refresh tokens. Copy any actual web callback URI from the setup
page; do not substitute the desktop `127.0.0.1` callback. Confirm the authorization
server accepts the exact URI used by this new client.

Review the server warning, create the connection, complete TRPGLine sign-in and
consent, and confirm that tool discovery succeeds. Copy the resulting app detail
URL. If this creation option is absent, the workspace administrator must enable
the relevant **Create plugins with MCPs** permission; availability is plan- and
role-dependent. Changing desktop Full access is not a substitute.

## Build and install the web/desktop wrapper

Node.js 22 or later is developer tooling only. Supply the actual ID or URL:

```sh
npm ci
npm test
npm run build:web -- --app-id asdk_app_6b1046b45eac81919bc24652820a5a84
```

Alternatively, supply `TRPGLINE_APP_ID` to `npm run build:web`. The command fails
before producing an archive if the ID is missing, a wrapper ID, or a placeholder.
Do not upload an example-ID archive.

Output: `dist/trpgline-hello-web-desktop-0.3.0.zip` and its SHA-256 file.
The archive contains `.app.json`, a manifest referencing it, the room skill, and
assets. It contains no `mcp.json`, `.mcp.json`, local installer, or hook scripts.
The generated skill metadata also omits its local-server dependency.

Upload this ZIP through the workspace's **Admin Console → Plugins → Add → Upload
plugin** flow, or update the existing uploaded wrapper when that UI supports it.
Ensure the referenced app is enabled for the intended users. Install the wrapper
on web and desktop, complete the app's Connect/Authenticate flow if required, and
verify its included app is shown. Each user authorizes their own TRPGLine account.
Stop if it still shows **Desktop only**, the required app is missing, or the app
cannot be connected. A successful upload alone does not establish compatibility.

## Acceptance checks

1. With the desktop app closed, install and connect on ChatGPT web using a fresh
   test identity. Ask to connect to an owned room by its numeric ID. Confirm an
   actual `get_room_authorization` call succeeds, including for an empty room.
2. Separately request checkerboards; confirm a real `list_checkerboards` result.
3. Reload the browser, start a fresh chat with TRPGLine selected, and repeat.
   Verify refresh after the access token expires without collecting token values.
4. Repeat in the desktop app with the registered-app wrapper. Confirm the app is
   available and the request succeeds with ordinary permissions. Do not install
   the local desktop package or add a duplicate manual MCP server for this test.
5. Verify an inaccessible room is denied and preserves the previous room target.

The build and archive checks do not perform these acceptance steps. The Windows
Full access report remains unresolved; this packaging change does not claim to
fix the native client's initial OAuth behavior. Do not require Full access in
the skill or automate authentication through shell commands.

## Public directory publication

Workspace upload and a registered-app reference are not public publication. For
public distribution, use the developer portal's **With MCP** flow for the hosted
endpoint, complete OAuth setup, domain verification and review, and confirm the
published listing supports web. App IDs and visibility from a private workspace
must not be assumed to work for public users. See `SUBMISSION.md`.

## References

- [Package a plugin and reference a registered app](https://developers.openai.com/plugins/build/plugins)
- [Registered-app ID format and desktop-only behavior](https://learn.chatgpt.com/docs/enterprise/plugin-management)
- [Create a custom MCP connection](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [Upload a workspace plugin](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)
