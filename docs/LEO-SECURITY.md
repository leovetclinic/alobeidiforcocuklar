# LEO Security deployment

This update adds the manager-only security panel inside Clinic Settings. It tracks active browser sessions, server-side revocation, authentication events and a three-attempt/15-minute account limit with per-account source buckets. The WhatsApp contact is +9647706587142. It does not send SMS.

Both repositories must deploy together. Existing clinic, product, order and accounting tables are unchanged. New `leo_security_*` tables are created on demand. Existing password hashing remains on the server; no password or password hash is returned by the new APIs.

## Required hosting configuration

Set an independently generated random secret of at least 32 characters as `LEO_SECURITY_BRIDGE_SECRET` in both production Workers (`leo-vet-clinic` and `alobeidi-store`). Store it only as an encrypted Worker secret, never in Git, a client bundle, public settings, a URL, or a log. The clinic calls only the fixed HTTPS shop endpoint with this credential. This explicitly authorizes the clinic server to list/revoke shop admin sessions and lift login throttles. Without it the shop bridge rejects all requests; the clinic panel reports that shop linkage is unavailable. Do not infer that both sites are linked just because code is deployed.

Build and deploy each existing project with its existing configuration; do not replace database IDs, domains or resource bindings. This feature requires no new shared database and no access to clinic clinical tables from the shop. Preserve all unrelated files and current access settings.

## Verification

Run `node --experimental-strip-types --test tests/leo-security.test.mjs` on Node 22.13+ or 24. Route tests additionally require `--experimental-vm-modules` and the project's TypeScript dependency. Verify manager-only access and bridge configuration in a staging environment before production. Revoke a test browser session and confirm its next protected API request fails. The connected UI checks every 30 seconds/focus/online; remote logout cannot erase previously downloaded files or offline copies.

The clinic previously used stateless cookies. Those existing sessions are enrolled on next use, not retrospectively discoverable. Shop database sessions are imported with unavailable historical device details. Event history begins at deployment; browser close is not a logout event. Counts refer to browser sessions, not unique physical hardware. Sessions expire at their existing 12-hour (clinic) or 30-day (shop) limits. Account lockouts can affect colleagues sharing the same account; separate staff accounts remain independent; the manager can lift throttles from an existing session, otherwise wait 15 minutes.

The panel fetches the latest 200 audit entries per site with older-page loading and the latest 1000 active session details with an uncapped active count. It does not claim comprehensive security coverage or a completed audit of every pre-existing API/file endpoint.

Rollback: revert this commit and deploy the preceding versions. New security tables can remain; no business table rollback is necessary. Do not delete live sessions/business data as part of rollback. Password changes revoke tracked sessions and require re-login.
