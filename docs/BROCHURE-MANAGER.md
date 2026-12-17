# Brochure manager implementation brief

Status: records the user's accepted product/hosting choices and the engineering constraints needed to implement them. This document is not evidence of deployed functionality, current prices or approved technical claims.

## Goal

One private SWS manager for finding, editing and sharing a range of generalised product/offer brochures. The customer receives only the intended released brochure edition. Standard-product pricing is maintained centrally.

## Accepted experience

A private searchable library lists brochure title, category, product/variant, language, review state and last revision. A selected brochure opens a readable preview and editing/review controls. The manager chooses priced or unpriced when generating each customer link and can revoke the link later.

A separate price-book view edits standard product/variant prices and eligible option prices. Changes show the old value, proposed value and affected brochures before an authorised apply action. No amount is edited independently inside brochure artwork.

Customer links show the latest approved content and, only for priced links, approved prices. An exported PDF is a dated snapshot with a brochure/content revision and applicable price-book revision. A PDF already downloaded cannot be changed or recalled by revoking its link.

## Hosting and access

Use Cloudflare Workers with NEW creator D1 and private R2 resources in the existing account. Start with default Worker/workers.dev addressing; no custom domain or DNS changes.

Proposed resource names, subject to availability checks: sws-creator Worker, sws-creator D1, sws-creator-private R2. These names are not existing resources or reserved IDs.

Protect manager routes and APIs with signed Cloudflare Access identity plus application-level owner permission. Do not hardcode an email or credential into this public repository; configure it privately at deployment. Initially only the owner's account edits prices and publishes.

Public share endpoints do not require a manager login. Verify the supported Access/path arrangement on workers.dev before deployment: automatic whole-host protection must not block customers. If a single default hostname cannot safely separate those paths, use separate default manager/viewer Workers and a narrow approved-edition service interface. This is an implementation detail, not a reason to request a custom domain again. The viewer must not gain direct CRM storage bindings.

Keep local/test storage isolated. If deploying staging, provision separate staging resources. There is no CRM database integration in the first version.

## Logical data model

Choose exact schema/table names in implementation; preserve these relationships and responsibilities:

- Product: stable ID, category, canonical name, approved description, intended-use explanation, limitations and provenance.
- Variant/package: stable ID and product FK, differentiating attributes, package inclusions, options and installation basis. Do not deduce a variant from an inconsistent filename.
- Price book/revision: approved revision, currency, effective timestamp, author and audit event. Current source set uses IDR integers.
- Price entry: variant/option FK, fixed/from/quote-required/unavailable basis, amount where applicable, installation inclusions/exclusions and review state.
- Brochure: stable ID, category/language, product/variant references and layout/template choice.
- Brochure revision: canonical editorial content, asset references, source evidence, technical/content approval state and digest.
- Asset/source: private object key, digest, MIME type, dimensions where relevant, original/derivative relationship, source, usage permission and caption/alt text. Do not send private source metadata to customer views.
- Share: cryptographically random bearer token represented by a server-side hash, brochure ID, pricing visibility, active/revoked state, creator and created timestamp; expiry may be added if useful.
- Export: share/edition, content and price revision, creation timestamp, digest and private R2 object key.
- Audit event: actor, action, target, original/new revision and timestamp. Retain prior released revisions.

Separate content/technical approval from price approval. Applying an authorised price revision cannot approve changed pipework or claims. Every rendered/exported artefact must identify the source revisions it used; an old output hash cannot approve a changed file.

## Price semantics

- No current authoritative price book has been supplied. All extracted historical amounts are inactive.
- Start real products as unpriced/quote-required until the owner supplies or confirms current values.
- Never use zero as a placeholder selling price.
- A standard price used in multiple brochures is one record. A bulk operation updates it once.
- Keep variant sizes, upgrades and installation scope separate. Do not multiply bespoke quote values through a global change.
- Model fixed versus from-price explicitly. Do not present an approximate chat amount as a fixed installed price.
- Show no invented taxes, validity promises or discounts. Define any percentage adjustment's rounding explicitly before allowing it to apply.
- Use optimistic concurrency or an equivalent revision check so a stale preview cannot overwrite a newer price book.
- Apply each intended batch atomically and make retries idempotent. Keep before/after audit history.
- Existing live priced links resolve the latest approved price revision. In-flight exports capture one consistent revision and never mix old/new entries.
- If a priced link has no approved price, show a quote/enquiry state rather than an old amount.

## Privacy and share semantics

- Each share stores its pricing visibility server-side. Client parameters cannot change it.
- Unpriced rendering excludes monetary values entirely from server DTOs, HTML, hydration, alt text, SVG text, image content, metadata, filenames, JSON endpoints and exports.
- Do not ship the whole private catalogue/price book to the browser and hide it.
- Do not share the historical PDFs directly as regenerated unpriced brochures.
- Use separate cache identities for editions and revisions, or no-store where appropriate. A cached priced view must never appear at an unpriced link.
- Check active share state on views and downloads; revoked shares return no brochure. Do not allow public R2 URLs to bypass revocation.
- Restrict downloads to assets reachable from that permitted share/edition. Avoid arbitrary object-key parameters.
- Share links are bearer access: anyone with the link can view that edition. Use noindex and sensible referrer/logging controls; do not promise recipient-only privacy without recipient authentication.
- Do not expose a manager endpoint, raw source archive or draft through guessing IDs or changing routes.

## Brochure content and imagery

Preserve the established SWS brand and current contact master. Generalise offerings around what the business actually provides; do not copy legacy claims wholesale.

Initial candidate set:
1. Backwash media filtration.
2. Ion exchange softeners.
3. Undercounter UF.
4. Whole-property UF.
5. Undercounter RO.
6. Services and ongoing care.

Use relevant existing photos after source, quality and permission review. Produce new technical SVGs using the pinned Anatomy repository. Read docs/ANATOMY.md before drawing.

Each product brochure should explain the product's purpose, appropriate discussion/use context, package/options, installation and servicing considerations, limitations and next useful customer action. Include a price block only where that share allows approved prices.

Default starting language is English, consistent with the starter. Structure the catalogue so later approved translations are separate revisions, not concatenated into one crowded layout.

A4 customer PDF and responsive web view are the initial brochure targets. Keep sources editable and illustrations vector. Printing bleed, colour profiles and press certification are not implied by an A4 export. Existing 16:9 starter slides remain reusable; a native PowerPoint editor/exporter is not required for this first manager.

## Minimum acceptance checks

- Manager data and all writes require authorised identity; unauthenticated/spoofed-header requests fail.
- Only owner-authorised actions publish content or apply price changes.
- A customer with an unpriced link cannot obtain monetary values by changing parameters, navigating endpoints, downloading files or inspecting source/network payloads.
- A priced and unpriced share of the same brochure coexist without cache/payload leakage.
- An unknown/expired/revoked token exposes no brochure; previously downloaded files remain outside server control.
- No direct storage URL bypasses share checks.
- Search/filter works for long names, variants, empty results and drafts without exposing private material.
- A universal price update changes all dependent live priced brochures once, leaves unpriced editions free of amounts, and preserves fixed historical exports.
- Quote-required products and excluded installation charges retain their meaning after batch changes.
- Concurrent manager edits and repeated requests do not lose changes or apply a batch twice.
- Draft/unapproved technical content cannot be published by confirming a price update.
- Relevant Anatomy figures have reproducible source, required audit results and visual junction review.
- Selected photos have provenance/permission review and do not smuggle historical prices into unpriced views.
- Responsive layouts and A4 PDFs have no clipped text, cropped equipment drawings, illegible labels or upscaled small photos.
- Development/build/test workflows cannot mutate existing CRM resources or publish private reference data.
