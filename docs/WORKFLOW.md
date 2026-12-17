# Asset workflow

1. Create a brief in briefs/; keep confidential briefs outside this public repository.
2. Confirm audience, format, one message and evidence. Recheck live contact information.
3. Use brand tokens and outlined logo masters. Register new sources, permissions and licences.
4. Create canonical content and generator inputs. For equipment artwork use the Anatomy workflow.
5. Run npm run build and npm run check. Inspect every SVG at delivery size; inspect technical junctions at 4×. Check print margins and long copy. A structural check cannot establish water-treatment correctness.
6. Obtain owner review of technical content and exact final copy/artwork. Do not set approval from rendering checks.
7. Record each released file in content/reviews.json as {path, sha256, reviewer, evidence}. The path is relative to output/. Run npm run check -- --release; it rejects missing or stale approvals for every generated asset.
8. Produce channel exports only after those checks. Replace draft labels only through an explicit release implementation and verified approval; this starter intentionally keeps them visible.
9. Keep a PR showing source, output and validation. Publishing a repository does not mean customer-distribution approval.

## Boundary with internal operations
The studio can receive a sanitised brief and return an asset ID, revision, format, hash and review state. Do not connect to live client/job records or duplicate a CRM database. A future private integration should preserve the operational system's canonical IDs and access checks.

## Initial queue
- Review the A4 overview and five information slides.
- Confirm preferred brochure format (one-page, bifold or trifold) and languages.
- Obtain approved project photographs and print specifications.
- Select a first technical topic and supply references.
- Review diagrams with the technical owner before reuse.
