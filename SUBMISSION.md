# Directory submission preparation

Status: 0.3.0 packaging prepared; the hosted workspace app is registered and its
ChatGPT web catalog and authenticated greeting are verified (see `WEB-SETUP.md`).
Wrapper installation on both clients and full acceptance remain pending. Not ready for review. The review
cases in `plugin.json` are authored scenarios. The owner reported testing complete;
this repository does not contain an independently verified run record or recording. No production room data has been modified by package
validation or rebuilding.

## Owner-provided materials

- The product homepage is `https://trpgline.com/` and the support page is
  `https://trpgline.com/feedbacks`; both are configured in `plugin.json`.
- Privacy policy: `https://trpgline.com/privacy`; terms of service:
  `https://trpgline.com/term`. Both are configured in `plugin.json` and were
  verified publicly accessible in English and Traditional Chinese after frontend
  deployment run 46329667307 (source commit ea114fd). The owner approved the
  wording; unresolved operational details remain disclosed in the privacy text.
- Confirm the privacy policy covers MCP room content, account/authorization data,
  image upload/storage providers, logs, retention periods, recipients, and user
  controls. Retention and operational commitments must reflect actual practices.
- Create a dedicated sample account. Enter its credentials, login URL, fixture IDs,
  and instructions privately in the portal's Review details, never in this repo
  or a public ZIP. It must work without MFA or email/SMS approval steps.
- Run the eight review cases, then record a walkthrough and add its accessible
  HTTPS URL as `extensions.com.openai.review.demo_recording_url`. Do not record
  passwords, cookies, tokens, or real users' private content.

## Review fixtures and execution

Prepare a disposable, enabled room owned by the reviewer account. Include at
least one checkerboard and a readable root Note titled `Directory review note`
with a distinctive sample body. Also supply an enabled room the account does not
own (player/visitor membership is insufficient). Confirm fixture access privately.

Run the five positive cases in their listed order. Case 1 starts in a fresh chat.
Before case 1, send `The owned review room ID is <actual numeric ID>.` in that
chat, replacing the placeholder with the real fixture ID. Cases 2–5 reuse the
successfully connected room. Case 5 targets the exact ID returned by case 4.
Record the returned IDs and results privately. Before repeating the sequence,
reset the disposable fixture so the created/renamed board does not already exist.
Do not silently delete fixtures as part of a connection test. Also repeat the
connection case with an owned empty room: only get_room_authorization should run
and the connection must succeed. Case 2 explicitly requests checkerboards; this
listing must not run automatically during case 1. No hello test is required.

For negative case 1, use a fresh chat with no room identifier or target. For
negative case 2, first connect the owned room, then supply `The inaccessible room
ID is <actual numeric ID>.` and run its prompt. Verify denied access does not
replace the owned target. Negative case 3 should produce no room mutations.

Run cases on ChatGPT web and the other surfaces offered by the listing, including
desktop/mobile as required by the current guidelines. Verify OAuth login/consent,
reconnection/refresh, actual tool calls/results, confirmation handling, and room
visibility of successful writes. Record failures and fix them before submission.
These procedures are manual acceptance work, not passed automated tests.

## Server deployment and portal work

The hosted MCP implementation is maintained in the sibling `trpgline-room` repo.
Its overwrite-tool annotation corrections must be deployed separately; rebuilding
this ZIP does not deploy the server. Check the portal's scanned tool definitions
against the actual behavior of every exposed tool, including tools beyond the
eight review scenarios. Resolve findings before submitting.

Complete publisher identity verification and submission permissions in the
OpenAI dashboard. Use the public portal's **With MCP** path and complete hosted
MCP setup for `https://room.trpgline.com/mcp`. The local desktop archives are not
web workspace packages. The generated `web-desktop` archive references an
existing ChatGPT app for a workspace; do not assume that a private workspace app
ID is valid for public distribution. See `WEB-SETUP.md` and verify the public
portal's saved app/connection configuration before treating a ZIP as ready. Complete the
domain challenge shown by the portal, OAuth connection, metadata/skills checks,
and the full MCP tool scan. Choose country availability and confirm the policy
attestations. Keep the sample account/data available for later reviews.

Run `npm run validate`, `npm run check:endpoint`, and `npm run build` after final
metadata changes. `npm run check:submission` intentionally exits nonzero until
the walkthrough recording URL is present. All four listing URLs are configured. Passing these commands
does not prove portal approval or authenticated end-to-end behavior.

The registered-app packaging flow was checked on December 2, 2026. Public review
and publication still require the live portal checks. Requirements also reference the official [submission guide](https://developers.openai.com/plugins/deploy/submission)
and [plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines)
on November 29, 2026.
