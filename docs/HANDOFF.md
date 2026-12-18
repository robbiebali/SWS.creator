# SWS.creator implementation handoff

> Historical foundation snapshot. The [local manager](../manager/README.md) now implements the first development pass, including one-off drafts. See its verification and deployment notes before continuing.

Prepared 17 December 2026. This is the public-safe handoff; workspace-local HANDOFF.md contains reference paths and private operational context.

## Objective

Build a searchable brochure-management application for Smart Water Systems. It should turn a single product catalogue and price book into consistent customer brochures, while allowing the manager to share each brochure with or without prices.

The user approved:
- private manager plus customer-facing links;
- pricing visibility chosen separately for each share;
- central control of prices for standard products and packages;
- separate Cloudflare D1 and private R2 resources, in the existing account;
- default Worker names/workers.dev addresses, with custom domains deferred;
- initially owner-managed pricing/publication;
- latest approved content/prices on live links, revocation, and dated PDF snapshots.

The user then requested a ruleset and handoff for another agent. No new application infrastructure was created as part of preparing these documents.

## Current source state

Remote repository: https://github.com/robbiebali/SWS.creator
Draft foundation PR: https://github.com/robbiebali/SWS.creator/pull/1
Review branch at preparation: codex/asset-studio-foundation
Recheck current remote state before editing. Main may contain only the bootstrap README while the implementation foundation remains in the PR branch.

A local source folder supplied with the task may be a mirror without .git. The ignored Anatomy checkout has its own .git. Verify the actual Git root; do not commit application files into the tool repository.

## What is implemented

- Node ESM starter generator with no npm dependencies.
- Existing outlined SWS logo masters and local licensed fonts.
- Brand tokens, identity guide, source/review registers and an asset brief template.
- Seven generated draft layouts: one A4 overview, five 16:9 slides and a brand board.
- Offline review gallery.
- Optional Anatomy setup pinned to the revision used by the website.
- GitHub Actions build/check workflow and draft artifact delivery.

## What is NOT implemented

There is no interactive manager, product catalogue backend, authentication, D1 schema, R2 ingestion, price editor, bulk-price engine, share-token system, deployment or PDF export service. No new Anatomy equipment figure or approved product brochure has been created. Existing SVG starter output is not an equipment-diagram library.

## Reference material

The task's private local reference folder contains SWS brochures, product/package sheets, service guidance, installation images and manufacturer literature. A private research folder contains a hash inventory, extracted text, selected rendered pages and a reference review. Read that review before reopening everything.

Findings affecting implementation:
- Historical prices differ across documents; do not import any as active.
- Some documents labelled No Prices still contain prices.
- Package prices and installation scope differ across product families.
- More recent filenames can contain old embedded tables.
- Some sources carry old contact details or broad unverified claims.
- Some PDFs are scans/image-only and text extraction was incomplete.
- Manufacturer literature is supporting evidence, not proof that every model is an active SWS offer.
- Source archives and client-specific material remain private.

First brochure candidates: backwash filtration, ion exchange softeners, undercounter UF, whole-property UF, undercounter RO, and ongoing care/services. UV, commercial RO and tanks are later candidates after confirming current details.

## Requested visual approach

Use supplied SWS information as the factual starting point. Select genuine photos where useful and permitted, and produce the new technical diagrams as SVGs through Anatomy.

Anatomy is confirmed:
- Upstream: https://github.com/wheresryan22/anatomy
- Pin: 1482e8469b0a9e0d8cc18ea2740a01423d29ae80
- Setup: node scripts/setup-anatomy.mjs
- Local path: .tools/anatomy/
- Required reading and verification: docs/ANATOMY.md

The tool was installed and its capture script rendered starter layouts. This does not mean an Anatomy equipment illustration has been created or passed geometry audits.

Do not turn low-resolution brochure screenshots into print hero images. Do not put photographed historical prices into unpriced editions. Preserve originals and log source, permission, derivative, caption and dimensions for every selected photo.

## Build sequence

1. Recheck branch/workspace state and read AGENTS.md plus docs/BROCHURE-MANAGER.md.
2. Establish the product/variant, pricing-revision, brochure, source-asset and share records with local storage emulation and synthetic tests.
3. Build a private manager: searchable library, editor/preview, review state and master-price controls.
4. Build manager-issued priced/unpriced share links with server-side edition selection, revocation and leak tests.
5. Add responsive customer brochure views and dated PDF snapshots from the same canonical content.
6. Produce the first source-grounded draft product brochures, including selected photographs and reproducible Anatomy SVGs.
7. Verify access, layout, exports, price updates and revocation; provision NEW resources only after checking the intended account and deployment permissions.

Use docs/BROCHURE-MANAGER.md for the functional requirements and acceptance criteria. Framework selection and routine module layout belong to the implementing agent; preserve existing useful work.

## Verification already performed

At the foundation stage:
- Node v24.24.0 build and structural/hash/source checks passed.
- Setup verified the pinned Anatomy revision and preserved local tool edits.
- All seven draft layouts were rendered individually with Anatomy capture at native sizes; console output was clean and no sideways scrolling was reported.
- The release check correctly failed because there were no approvals.
- GitHub Actions run 50056444519 succeeded before this handoff update.

Not performed: manager tests, auth checks for this new app, PDF export checks, hydraulic approval, current-price validation or photo-publication approval. These capabilities do not yet exist.

## Practical constraints

- npm was unavailable in the initial shell; direct node scripts worked. Use the bundled runtime/package tools available to your session.
- The in-app browser could read the live website, but workspace localhost timed out. Anatomy headless capture worked; choose available verification tools rather than claiming missing browser tests passed.
- Existing CI deliberately expects the starter's unapproved release check to fail. Replace that starter-only expectation with meaningful release tests when the application supports real approval records; do not disable approval enforcement.
- Public CI must use synthetic fixtures. Do not upload live price books or private reference files as Actions artifacts.
- All references to current Cloudflare counts, plans and quotas must be refreshed before provisioning. The billing plan was not readable through the connection.

## Continue without reopening settled choices

Hosting, separate storage, default Worker address, private management and per-share pricing choice are accepted. Missing current prices and technical evidence block publication of those facts, not implementation with unpriced drafts. Ask only for concrete business facts that cannot be resolved from the supplied sources.
