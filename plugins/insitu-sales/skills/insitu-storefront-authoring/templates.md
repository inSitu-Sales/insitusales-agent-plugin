# Maintained skin source

## Choose a skin

Call `listStorefrontSkins` over the authenticated connector. Present the names and descriptions returned. Select the requested skin ID. Each skin has one current revision. Compare it with the local manifest when the user asks about updates. Keep existing customizations unless the user requests changes.

## Download and adapt

First verify that an authorized HTTPS tool can save files, protect headers, verify TLS and reject redirects. If unavailable, stop and explain the limitation. Call `getStorefrontSkinSource` with the skin ID immediately before downloading. Verify that downloadUrl equals `https://api.insitusales.com/api/v1/b2b-ecommerce/skin-downloads/` followed by the returned lowercase SHA-256. Fetch the archive with one HTTPS GET with the returned authorization in the X-Storefront-Download-Authorization header. Supply this header through protected input. Keep the grant out of chat, logs, command arguments, and project files. Disable automatic retries, fail on HTTP errors, require HTTP 200, and leave redirect following off. Write to a fresh temporary file. Request a fresh grant after expiry. Do not invent URLs.

A restricted workspace needs HTTPS access to api.insitusales.com for both downloads and publication. If the sandbox blocks this host, ask the workspace administrator to allow this exact domain in the organization's command-network policy. In Claude Chat or Cowork, an owner can add the host under Organization settings > Capabilities > Code execution > Additional allowed domains. Start a new chat after the change. In managed Codex deployments, ask the owner to allow this host in the active network policy. Use the existing policy when the host is already reachable.

Verify the total byte count and SHA-256 before extracting the archive. Inspect archive entries before extraction: reject absolute or parent-traversing paths, duplicate paths, links, and special files. Extract into a new empty directory without overwriting existing work. Do not start downloaded scripts during extraction.

Read `release-manifest.json` and verify every listed file's SHA-256 against the extracted bytes; reject missing or unexpected files apart from the manifest itself. These hashes detect inconsistency, not publisher authenticity: the manifest travels in the same archive. Keep the original archive, revision, and digest for reproducibility.

Read the included README, toolchain metadata and package scripts before running commands. After dependency installation is approved, use the declared package manager and frozen lockfile. Dependency installation can start package scripts; downloading source alone grants no permission for installation or script execution.

Remix the skin's presentation while reusing the shared business core and styleless React workflows. Discover current service contracts as directed by the skill; bundled queries are a starting point, not proof that the connected service supports them. Preserve authorization, session isolation, authoritative money, cart consistency, checkout consent and uncertain-order handling. Keep company configuration independent of skin styling.

Preserve the session and update behavior described in [buyer experience and asynchronous updates](experience.md). Apply [browser and app layout](layout.md) to the adapted HTML and CSS. Check computed form styles after remixing; source download and a successful build do not establish viewport compatibility. Use the included checks and mobile/desktop previews to verify the adaptation. Publish only the reviewed static build through the skill's administrator authorization and upload procedure. Never submit this source archive as a company release.
