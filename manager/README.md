# Local asset manager

From the repository root, use Node 24 and run `node manager/local.mjs`. Open http://127.0.0.1:3091. This development server grants a simulated owner role to local users and persists changes in ignored `.local/studio.sqlite`. Use only synthetic material. Never expose it via a tunnel, host it externally or send its loopback links to customers.

- Search the library and edit one of six unpriced topic drafts. Only the saved, reviewed revision goes live. Review evidence is private. Confirm technical accuracy, rights and absence of embedded amounts in all copy. Automated currency checks are only a backstop.
- Choose **New one-off** for an A4 sheet, 16:9 slide or square draft. Enter text and private brief notes, save, then download the standalone branded HTML. Print size follows the format. Long text can flow to additional pages. Check the result before further design work. One-offs cannot be published, priced or shared. No CRM access, client lookup or synchronisation is enabled.
- Review standard changes in **Price book**. Each edit uses explicit whole IDR or a non-monetary basis. The preview includes current drafts and published dependencies. Applying checks the preview digest and catalogue version. A repeated stale write fails without changing data.
- Create a separate link for each edition. Copy the token when displayed. The database keeps only its hash. Use **Share links** to revoke access. Previously downloaded copies remain outside server control.
- When Playwright and Chrome are available, the local server offers dated A4 PDFs and saves immutable copies with hashes in SQLite. Each request renders from a single edition. The application exposes no storage paths. Without the optional engine only web views and draft HTML are available.

## Verification

Run `node --test manager/*.test.mjs` for model, storage, HTTP and signed identity tests. For the browser suite, make the playwright package available through normal Node resolution or NODE_PATH and install Chrome or set CHROME_PATH. Run `node manager/browser.mjs`. This uses an in-memory database, a random loopback port and synthetic amounts. Captures and sample PDFs stay under ignored .local/. Keep all such files out of public artifacts.

## Worker integration status

`worker.mjs` is an unprovisioned adapter. Before staging, verify the account, default workers.dev routing and Access protection for manager paths while keeping only /s/{token} public. Disable URL logging on token routes, including upstream traces. Test denial of direct asset access. Never use the local entry point in a Worker.

- Configure ACCESS_ISSUER (exact HTTPS team origin), ACCESS_AUD and OWNER_SUB privately. Removing the owner subject disables management.
- Bind DB to new dedicated D1 storage initialized with the schema in storage.mjs. The pilot stores one versioned JSON document with a conservative byte ceiling. Migrate history, sources, variants, options and audit data to separate tables before scaling. Test migration and recovery before using operational data.
- Configure ASSETS with Worker-first routing, no automatic HTML redirects and only manager/ui plus the referenced assets/brand and assets/fonts masters and licences. Never serve the repository root.
- PDF support needs a new private R2 binding PRIVATE and a separate private PDF service binding accepting offline HTML and returning application/pdf. These resources and the renderer service have not been created. Validate limits, retention, abuse protection and revocation in staging before use.
- Live Access, D1, R2 and Worker behavior remain unverified. Photo ingestion, approved product copy, equipment artwork and final artwork review are separate work. No historical amount is active.
