# Upload procedure

Use an authorized HTTPS tool that can read the local ZIP, send multipart files, protect sensitive headers, and turn off redirects and retries. Keep TLS verification on.

The only endpoint is `https://api.insitusales.com/api/v1/b2b-ecommerce/authorized-releases`. Never send the grant anywhere else, follow redirects, or turn off TLS verification.

## Authorization and execution boundaries

A clear request to publish the selected project authorizes preparing and uploading its current build to the verified company storefront. Respect preparation-only requests and requests to wait. If publication intent is missing, ask once using the project name and destination. Renew approval only if the destination or agreed scope changes. Package the reviewed static build rather than its source; exclude credentials and development files. The remote MCP cannot read a local filesystem path.

Read [connection diagnostics](connection.md). If any capability is missing, stop before requesting a grant. Explain the limitation and preserve the ZIP. If allowed, request narrowly scoped network permission. Stop if policy denies access. Do not bypass restrictions.

Never switch to ChatGPT Sites or another hosting provider, change the registered domain, or modify DNS or certificates to work around publication failures. Alternative hosting needs a separate explicit user request.

## Prepare

The ZIP must be a regular file of at most 10 MiB with `index.html` at its root. Validate the archive and compute its lowercase hexadecimal SHA-256 digest and exact size in bytes.

## Check the connection

Send a credential-free HEAD request to the fixed endpoint with the same HTTPS tool and execution permissions intended for upload. Use a short timeout and reject redirects. Continue only on a completed HTTP 2xx response. This check does not prove publication readiness. On failure, stop before requesting a grant and follow [connection diagnostics](connection.md).

## Authorize the prepared artifact

After publication approval and a successful connection check, call authorizeStorefrontUpload with only the prepared `digest` and `size`. The server resolves the authenticated company and canonical hostname. It verifies administrator permission and ownership and issues a single-use grant for this ZIP that expires in ten minutes. Never request or export the general plugin OAuth token. Pass the returned grant unchanged.

## Publish

Before sending, confirm that the grant's `uploadUrl` equals the fixed endpoint, `expiresAt` is in the future, and `digest` and `size` equal a fresh digest and size of the ZIP. Otherwise stop: no upload was attempted, and a new preparation and authorization are needed.

Confirm that the hostname matches the approved storefront and the authorization is present. Stop on any mismatch. Send one HTTPS multipart POST to the verified endpoint. Use these exact fields.

| Location | Name | Value |
| --- | --- | --- |
| Protected header | X-Storefront-Upload-Authorization | The grant’s `authorization` value |
| Text field | hostname | The verified hostname |
| Text field | digest | The verified SHA-256 digest |
| File field | archive | The unchanged ZIP as storefront.zip with type `application/zip` |

Use a protected header input. Keep the grant out of chat, arguments, files, and logs. If using a protected input stream, close it immediately after writing the header so the request can start. Disable verbose output. Do not follow redirects or retry automatically. Use a bounded timeout and confirm the first attempt has stopped before a user-approved retry.

## Read the result

Accept a result only when the response `hostname` and `release.digest` equal the grant's values:

| HTTP | `status`                 | Meaning                                              |
| ---- | ------------------------ | ---------------------------------------------------- |
| 200  | `active`                 | Published and active                                 |
| 202  | `activation_pending`     | Uploaded; activation is still being verified         |
| 502  | `activation_unconfirmed` | Uploaded; activation could not be confirmed          |

Report `storefrontUrl` and `customDomain.status` when present. A pending custom domain does not mean platform publication failed. Domain and DNS configuration remain in the existing web workflow. A 4xx or 5xx response with `error.code`, `error.stage`, and `error.outcome` is a service failure: `outcome` says whether the upload did not start or is unknown. Anything else, including a timeout, a mismatch, or an unreadable body, is an unknown outcome, not a confirmed failure. Give the user the `x-request-id` response header as the support reference. Do not show the authorization value or the raw response body.

## Report failures and deliberate retries

Explain failures immediately in the user's language: what failed, whether upload started or its outcome is unknown, the available service message, the next action, and the support reference. Include HTTP or transport codes as supplemental detail, never as the whole explanation. Do not expose credentials or raw server payloads. If no reference is available, say so. Route command-runner permission, proxy, and DNS failures through [connection diagnostics](connection.md). For remote service failures, provide the available reference and attempt details through the customer's established support channel. Do not invent a contact address.

Use [connection diagnostics](connection.md) to distinguish execution restrictions, unresolved connectivity, and remote service failures. A preflight failure does not establish a publication failure or an account-permission problem. Explain the observed limitation and one next action; ordinary MCP queries can remain available.

Report the actual result without treating an unknown outcome as a confirmed failure. A failed or unconfirmed upload does not block another user-requested upload and does not require support clearance. For a deliberate retry, prepare the ZIP again, obtain fresh artifact-scoped authorization, and publish directly in chat. Never reuse a consumed grant or start concurrent uploads. Do not retry automatically. If the problem persists, offer support with the diagnostic reference. Pending publication is not confirmed activation.
