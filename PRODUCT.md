# Smart Water Systems asset studio

## Purpose
Produce consistent explanations and sales-support material for water treatment in Bali.

## Audience
Homeowners, villa managers, hospitality operators, architects, developers and existing-system operators.

## Content scope
Water supply assessment; site surveys and testing; consultation and planning; installations; maintenance; repair and diagnosis; whole-property and dedicated drinking-water discussions. Treatment depends on source conditions, intended use, selected equipment and ongoing care.

## Studio scope
Brand components, A4 brochures, 16:9 slides, diagrams, pamphlets, educational sheets and channel-specific exports. Begin with English and configurable content. Bahasa Indonesia, print specifications and campaign-specific claims need a supplied brief.

## Product boundaries
The water website presents the business and enquiries. Operational software handles private business records. SWS.creator generates assets and records release evidence. It has no live customer or operations connection.

## Accepted next phase

Build a private brochure manager with customer-facing links. The manager chooses priced/unpriced for each share. Standard products and variants use a central price book with reviewed bulk changes. Live links use latest approved content/prices; revocable links and dated PDF snapshots are accepted. Initially the owner manages pricing/publication.

Use dedicated Cloudflare Workers/D1/private R2 resources in the existing account with default Worker/workers.dev naming; custom domains are deferred. Do not connect directly to existing CRM storage. See docs/BROCHURE-MANAGER.md for implementation requirements. A [local pilot](manager/README.md) covers editing, price previews, sharing, PDF snapshots and private one-off drafts. Live infrastructure is pending.

Use existing SWS source information, selected suitable/permitted original photographs, and new technical SVGs created through the pinned Anatomy workflow. Historical source prices and claims are not active approved content.

## Current capability
Deterministic offline SVG generation, embedded fonts/logo, a review gallery, source register, hash-based release check and pinned Anatomy setup. PowerPoint export, photo ingestion and operational integrations are future work.
