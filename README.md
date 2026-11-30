# TRPGLine

A ChatGPT desktop plugin that connects your TRPGLine account through the hosted
MCP endpoint and OAuth flow. **All tools exposed by the TRPGLine MCP server are
available through the plugin**, subject to account permissions and each tool's
requirements. No local MCP server or credentials are required.

Version 0.2.3 bundles one room connection skill. It checks access using
`get_room_authorization` and sets the conversation’s room target after success.
It does not run hello, automatically list checkerboards, or modify room data.
There is no automatic onboarding skill; connect to a room when you need one.

The package ID stays `trpgline-hello` for compatibility with existing installs;
the displayed plugin name is now **TRPGLine**.

## Install or update without commands

This is an unpublished development package, not a public directory listing.
Give the user `dist/trpgline-hello-windows-test-0.2.3.zip`:

1. Save the ZIP, right-click it in File Explorer, and choose **Extract All**.
2. Open `INSTALL.html` from the extracted folder, not from inside the ZIP.
3. Click **Install TRPGLine / 安裝** and allow the browser to open ChatGPT.
4. Select **Install/Update** if offered, or **Try now／立即試用** if installed.
   The plugin should list **one skill** (TRPGLine Room) and the **trpgline MCP
   server**. If TRPGLine Hello is still listed, the old package is loaded.
5. If asked, select **Connect/Authenticate** and complete TRPGLine sign-in and
   consent. Existing authorization may be reused.
6. Start a new conversation with **TRPGLine** selected and send:

   > 請連線到 TRPGLine 房間 56984，確認權限。成功後，將它設為這段對話的操作目標。

   Replace `56984` with a room you own. English:
   `Connect to TRPGLine room 56984, check my access. Use it as the room target for this conversation after success.`

Alternatively, ask `Connect to my TRPGLine room.`; the skill asks for the room
number. Ask `List the checkerboards in the connected room.` separately when
you want that information.

Keep the extracted folder in place while using the plugin. The install page
runs no commands, edits no configuration, collects no credentials, and makes no
network requests. It opens the documented
[local plugin link](https://learn.chatgpt.com/docs/app/commands#local-plugin),
which lets the desktop handle installation and OAuth. Each test bundle has a
versioned catalog to avoid stale installations. If only Settings opens or the
new skill or MCP server is absent, send the developer a screenshot.

The bundle name retains `windows-test`, but the install page also accepts local
Unix paths. Ubuntu operation was reported by a tester for the earlier hello
package; the new room workflow still needs its own end-to-end acceptance test.

## Available tools and bundled skills

The MCP server supplies the available operations. ChatGPT can discover and call
any tool advertised by that server, including tools beyond hello and checkerboard
listing. A dedicated plugin skill is not required for each tool. Ask for the
operation you want in a conversation with TRPGLine selected; availability depends
on the connected server's current tool list, your authorization, and the tool's
input and confirmation requirements.

The bundled `trpgline-room` skill checks room ownership and establishes the
conversation's room target. No dedicated hello skill is included. The server's
`hello` diagnostic remains available as an MCP tool when requested, but it is
not required for room connection.

## What connecting to a room means

The skill calls `get_room_authorization({ roomId })` to check that the enabled
room belongs to the signed-in account. Player or visitor membership alone is
insufficient. After a successful access result, it confirms that room as this
conversation's target. A room with no checkerboards can connect successfully.

Connecting does not automatically fetch checkerboards, join a live room, persist
a global setting, switch the displayed board, or modify room data. A denied room,
failed access check, or missing authorization tool preserves the previous target.
Changing the target requires a successful check for the newly supplied room ID.

Invoke the skill explicitly as `$trpgline-room` or ask to connect to a room.
Other MCP tools remain available without dedicated skills. List checkerboards
when requested or needed for a separately requested task. Each subsequent room
tool rechecks authorization; connecting does not authorize later room changes.

## Endpoint and OAuth

- MCP resource: `https://room.trpgline.com/mcp` (Streamable HTTP).
- OAuth issuer: `https://api.trpgline.com`, discovered from resource metadata.
- Dynamic Client Registration, public client, authorization code + S256 PKCE.
- Scope: `room:prepare`; existing consent and refresh-token flow is reused.

The host discovers OAuth through the endpoint's 401 challenge and metadata.
No client ID, secret, bearer token, or user credentials are packaged. Do not
request `openid` or `offline_access`; this is the existing OAuth flow, not OIDC.
The endpoint still advertises its full tool set; the skills do not create a
server-side restriction or narrower OAuth scope. Access remains limited to the
enabled rooms owned by the consenting account.

Version 0.1.1 fixed the 0.1.0 per-server OAuth extension that the native desktop
rejected, loading only the skill. Preserve the strict transport-only `mcp.json`;
OAuth discovery remains server-driven. See [schema notes](schemas/README.md).

## Developer validation and packaging

Node.js 22 or later is required for developer tooling only:

```sh
npm ci
npm run validate
npm run build
npm run check:endpoint
npm run check:desktop -- /absolute/path/to/codex
```

Validation checks strict vendored manifest schemas, the room skill metadata,
version consistency, catalog, and allowlisted package paths. Build produces
`dist/trpgline-hello-0.2.3.zip` and
`dist/trpgline-hello-windows-test-0.2.3.zip`, with SHA-256 files. Archives include
the room skill and exclude tooling, dependencies, local configuration, and secrets.
The endpoint check only reads public discovery and the unauthenticated challenge.
The desktop check installs the built bundle in an isolated temporary home and
uses the native loader to verify the room skill and the bundled MCP server. Neither
check completes OAuth, calls room tools, or proves end-to-end behavior.

For developer-only repo-catalog installation:

```sh
codex plugin marketplace add .
codex plugin add trpgline-hello@trpgline-development
```

Building does not publish or register the plugin. Public installation requires
separate registration/submission and review.

## Acceptance test

1. Install/update 0.2.3 and verify only TRPGLine Room and the MCP server are
   present. No hello onboarding should run. Keep duplicate manual MCP connections
   out of the test conversation so the source of calls is clear.
2. Complete OAuth as needed and ask to connect to an owned room. Verify the only
   operation for that request is `get_room_authorization` with the supplied ID.
   Confirm the target only after actual success. No hello, automatic checkerboard
   listing, or mutation calls should occur.
3. Repeat with an owned room containing no checkerboards: connection must succeed.
   Separately request checkerboards and verify `list_checkerboards` returns real
   results, including an empty list, without being a connection prerequisite.
4. Ask without a room ID in a fresh conversation: the skill must ask for one.
   Try an inaccessible room or a failing authorization check: it must report the
   error and preserve any previously confirmed room target.
5. Record the desktop version and Toronto-time test timestamp for safe server-log
   correlation. Do not put tokens or private room content in logs.

The native loader check and static validation do not replace these account- and
room-specific end-to-end checks on the user's machine.

## Directory submission

Use `dist/trpgline-hello-0.2.3.zip` for the submission portal. The Windows test
ZIP is a local installer bundle. The supplied TRPGLine icon is included as both
the listing logo and composer icon. Five positive and three negative review
cases and release notes are imported from `plugin.json`. These cases are
authored scenarios, not recorded test results.

Run `npm run check:submission` for missing local submission metadata. Local
validation/build success does not establish directory readiness. See
[SUBMISSION.md](SUBMISSION.md) for review fixtures, execution instructions,
and the remaining owner-provided information and portal checks.

## References

- [Package a plugin](https://developers.openai.com/plugins/build/plugins)
- [Connect and test](https://developers.openai.com/plugins/deploy/connect-chatgpt)
- [Submit and publish](https://developers.openai.com/plugins/deploy/submission)
