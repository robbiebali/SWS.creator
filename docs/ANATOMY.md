# Anatomy authoring

The requested tool is [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy). Use the same revision as the existing website: `1482e8469b0a9e0d8cc18ea2740a01423d29ae80`.

Run `npm run anatomy:setup` to install that revision into ignored `.tools/anatomy/`. Read its SKILL.md, references/craft.md, references/kit.md and references/verify.md before drawing; open the closest example. This is optional authoring tooling and is never a runtime or starter build dependency. Keep the upstream MIT licence with copied kit code.

## Two drawing briefs
- Existing website-style drawings: preserve static 2D wireframe style, navy field, full proportions, labels and colour/direction semantics. This explicit brand contract overrides upstream default 3D, animation, card frames and numbering.
- A newly requested isometric explainer: follow Anatomy’s parts list, physical reference, geometry, painter order and verification workflow. Agree the subject and technical model first; do not invent a water-treatment train.

Record actual equipment, ports, flow direction, splits, isolation, drains, clearances and limitations. If uncertain, obtain a sketch or manufacturer reference. Work at the size required by the brief.

For kit geometry, run the real geometry audits to zero, line-end checks and visual close-ups required by the upstream skill. For the existing custom 2D generator use its own checks and truthful visual review; never label that an Anatomy geometry audit.

No technical drawing has been generated or approved by this starter. Layout previews are typography and brand compositions. Future technical deliverables need both visual verification and technical owner approval of the exact version.

Do not publish to the Anatomy community gallery unless explicitly requested.

## Handoff: brochure figures and photographs

The user explicitly requested new brochure SVG designs using this Anatomy repository, informed by existing SWS documents and potentially selected source photos. Do not substitute generic generated equipment imagery for reference-grounded technical figures.

1. Select the brochure/product and extract a source-backed equipment/connection brief. Keep private reference excerpts out of public code and CI.
2. Use photos to understand actual equipment, access and appearance, while distinguishing what is visible from what needs an owner/manufacturer reference. Record provenance and reuse permission before publication.
3. Write the parts/ports list and build reproducible SVG geometry with the relevant pinned Anatomy kit/example. New brochure drawings can use its isometric construction; do not redesign existing website wireframes as a side effect.
4. Run applicable kit audits and line checks; inspect complete native-size artwork plus 4x junctions. Keep figures readable on phones and in A4 print.
5. Export a self-contained static vector for the brochure; interactive motion is optional for a separate web explainer and must not be required to understand the printed figure.
6. Obtain technical/content approval for the exact figure and record evidence. A visually polished figure or source photo is not a certified treatment design.

The existing checkout was verified at the pin on 17 December 2026. The capture tool was used to review typography layouts, not to validate any new equipment geometry. No new equipment figure exists at this handoff.
