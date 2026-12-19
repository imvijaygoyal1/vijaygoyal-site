- source_spec: `_bmad-output/implementation-artifacts/spec-phase-5-nine-section-homepage.md`
  summary: Pinned copy blocks may exceed a landscape phone's viewport height and clip while pinned.
  evidence: maybe-false, would be medium — pre-existing for every pinned chapter; settle by rendering at ~844x390 and checking the hero and product blocks.
- source_spec: `_bmad-output/implementation-artifacts/spec-phase-5-nine-section-homepage.md`
  summary: Replace the portrait og-image.webp with a ~1200x630 image and add image alt metadata.
  evidence: CONTENT.md §3 records the portrait image as wrong for social previews; excluded from Phase 5 by its intent.
- source_spec: none
  summary: Fix the night scene's mid-scrub overlap on phones (icons over the xBill capture's title row, captures overlapping), with phone keyframes in src/scene/motion.ts and an e2e no-overlap assertion.
  evidence: Split from the 2026-12-19 visual-defects intent by owner choice; seen only in headless Chromium (research_notes/Website visual design standards 2026/screens/phone390-*), to be confirmed on the owner's iPhone first.
- source_spec: `_bmad-output/implementation-artifacts/spec-site-visual-defects.md`
  summary: Redirect the retired /og-image.png to /og-image.jpg (301) so hard-coded references to the old share card keep resolving.
  evidence: The PNG is deleted in this change; link previews re-scrape og:image, so only hard-coded references are affected. Check a public/_redirects rule under `wrangler dev` before shipping.
- source_spec: `_bmad-output/implementation-artifacts/spec-site-visual-defects.md`
  summary: Decide whether the night scene's region frame (.night-frame, stroked in the raw product hue, xBill 2.93:1) is decorative or a required graphic under WCAG 1.4.11.
  evidence: maybe-false, would be medium if the frame is the only cue for the region being read; settle by checking whether the caption alone conveys the region.
- source_spec: `_bmad-output/implementation-artifacts/spec-site-visual-defects.md`
  summary: Derive the "one with Apple Watch" phrase in shippedLine from release data (and pluralise "apps") when a third app is added.
  evidence: The phrase is hard-coded in a generic function; correct for today's two apps only.
