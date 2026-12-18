# SWS.creator rules for the next agent

Read docs/HANDOFF.md, docs/BROCHURE-MANAGER.md, PRODUCT.md, brand/IDENTITY.md, docs/WORKFLOW.md and docs/ANATOMY.md before implementation. A workspace-local HANDOFF.md may provide private reference locations and environment details; it must not be committed.

## Mission and accepted decisions
- Own Smart Water Systems asset generation and build its brochure manager in this repository.
- The approved model is a private manager with customer-facing share links. The manager chooses priced or unpriced for EACH share.
- Standard products/variants use one central price book. Brochures reference stable IDs instead of copying amounts.
- Cloudflare hosting, dedicated project D1 and private R2 in the existing account, default Worker/workers.dev naming, and no custom domain work have been accepted. Do not re-ask those choices.
- Initially the owner manages pricing/publication. Live shares use latest approved content/prices; exported PDFs are dated snapshots. Shares can be revoked.
- Framework, file decomposition and routine implementation choices are delegated to the implementing agent. Build on useful starter code; do not confuse it with an existing management application.

## Data and pricing
- This repository is PUBLIC. Never commit private source documents, extracted private text, live prices, customer records, unpublished photographs, emails used for access configuration, secrets or deployed access identifiers. Synthetic test prices must be labelled synthetic.
- Keep operational content/pricing and private files in the project's private storage. Public CI artifacts and logs must not contain real private data.
- Historical brochure prices are evidence for reconciliation, not current prices. Missing/unapproved prices are unavailable or quote-required, never zero and never an old fallback.
- Model product/variant, options, installation inclusions/exclusions, price basis and effective revision separately. Use integer IDR amounts for this source set; do not silently apply taxes or infer discounts/rounding rules.
- Bulk price edits target eligible standard price records once each, with before/after preview, affected-brochure count, authorised apply, concurrency protection and audit history. Do not change bespoke quotations.
- A price-free edition must omit prices from the server response, HTML, payload, metadata, images, SVGs and exports. CSS hiding is insufficient. Do not reuse a historical PDF as an unpriced edition.
- Enforce pricing visibility from the stored share record. A customer query parameter, client state, guessed asset path or alternate export endpoint must never enable pricing.

## Access, storage and integration
- Authorise every manager API write server-side; verify signed Access identity and active application permission, not a trusted email header. Protect manager assets/routes as well as the UI.
- Store share bearer tokens hashed, generate them with cryptographic randomness, do not log them, and enforce revocation for views and downloads. Set noindex/referrer/cache controls appropriate for revocable shares.
- Keep R2 private and serve only the permitted edition through the application. Do not expose source-object keys or allow arbitrary bucket paths.
- Verify that manager authentication works alongside public share links on the default workers.dev address. Do not enable blanket hostname protection that blocks shares, or bypass manager protection to make shares work.
- Use NEW creator resources. Do not bind or migrate the existing CRM D1/R2, edit sibling applications, alter DNS, or expose existing files. Future CRM integration should use a narrow authenticated API.
- Development/test data stays separate from production. Recheck live account, resource names and capabilities before provisioning. Never invent IDs or turn on billable products as an unrelated side effect.

## Brand, photos and Anatomy
- Preserve the established outlined logo masters, Barlow Condensed headings, Source Sans 3 body copy and SWS palette in brand/IDENTITY.md. SWS.creator is the studio, not a new customer-facing brand.
- Base new brochure information on supplied SWS material and approved current evidence. Do not invent capacities, contaminant-removal rates, water-safety promises, certification, warranties, client names or results.
- Evaluate supplied photos for reuse; preserve originals, confirm usage permission, record source/derivative/caption, strip private metadata, retain proportions and respect native resolution. Check for embedded prices and identifiers. Do not infer a verified installation or performance from a filename.
- Create new technical SVGs using https://github.com/wheresryan22/anatomy at the pinned commit in docs/ANATOMY.md. Read its SKILL.md plus craft/kit/verify references and a relevant example before drawing.
- Keep geometry reproducible in canonical source; rebuild generated assets. New brochure figures use technically grounded Anatomy construction and static print exports. Existing website 2D wireframes retain their own style and review process.
- Verify actual equipment, inlet/outlet positions, sequence, pumps, branches, valves, drains, bypasses and access from owner/manufacturer references. Escalate missing technical evidence rather than inventing a plausible pipe route.
- Run the real Anatomy geometry/line audits for kit-built figures and inspect native-size plus 4x junction renders. Never claim those audits validate the website's separate custom 2D generator.
- Retain upstream MIT licensing with copied Anatomy kit code and OFL licences with fonts. Do not publish work to the Anatomy gallery without an explicit request.

## Verification and release
- Keep source provenance, exact content/asset hashes, technical/content review and pricing revision explicit. A changed output invalidates its previous exact-file approval.
- An authorised price update can approve that price revision; it cannot approve new technical artwork or changed claims. Keep these decisions separate in the release model.
- Run existing build/check commands for changes to the starter. Add meaningful Worker/API and browser tests for the new manager, particularly unauthorised writes, price leakage, revocation, stale edits and export correctness.
- Review all customer-facing layouts at delivery size and phone widths; check long titles, variants, price blocks, multi-page output and image scaling. A successful build is not technical sign-off.
- Report implemented, unimplemented, tested and untested capabilities honestly. Do not claim deployment, PDF generation, Anatomy equipment figures or owner approvals exist unless verified.
- Deliver reviewable changes on a branch/PR. Do not merge/deploy automatically merely because this handoff exists; follow the user's actual deployment instructions and account permissions.
