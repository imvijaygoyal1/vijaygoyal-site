---
title: 'Fix the small visual and compliance defects found by the 2026-12-19 research'
type: 'bugfix'
created: '2026-12-19'
status: 'done'
baseline_commit: 'a054d3b6ffb1e291b24cee9c018bff1f0f0b229b'
route: 'dispatch'
review_loop_iteration: 0
context: ['{project-root}/docs/RUNBOOK.md', '{project-root}/reports/Website visual design standards 2026.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The research report (`reports/Website visual design standards 2026.md`) found small defects in vijaygoyal.org:
- The xBill "App Store" link underline is the violet hue `#5b3fd6`, at 2.93:1 on the ground, which is under the WCAG 1.4.11 3:1 minimum.
- Marketing copy says "iOS apps", which Apple's marketing guidelines ask developers not to say.
- The one `<em>` renders as an italic the browser fakes.
- There is no apple-touch-icon or web manifest.
- The share card is a 455 kB PNG.
- RUNBOOK.md:19 still describes the light "paper" tokens.
- One night-scene caption looked dim in a single frame.

**Approach:** Fix each in place, with no visual redesign, and pin each with a test where one is possible. The night-scene phone overlap is deferred (see deferred-work.md).

**Decision (owner, 2026-12-19):** "iOS apps" becomes **"apps for iPhone and Apple Watch"** where the line describes the whole body of work (hero, meta description). **Amended by the owner after review** (xBill has no Watch app): where a line counts the apps it says **"Two iPhone apps, one with Apple Watch"** (Shipped row, og description, share card).

## Boundaries & Constraints

**Always:** words live in `src/sections/content.ts` and `docs/CONTENT.md` together (AD-15). Every gate passes: unit, e2e on all four projects, Lighthouse perf ≥0.97 and a11y 1.0, build, size. Look at a rendered page before calling it done.

**Never:** change the scene choreography, the palette's hues, or the typeface. No new font files or third-party requests. Nothing that changes the CSP. No deploy and no merge in this work.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| xBill link | `.action` inside `[data-accent="xbill"]` | underline ≥3:1 on the ground | test fails below 3:1 |
| Red / Spade links | `.action` elsewhere | unchanged colour (3.70:1, 6.61:1) | N/A |
| Uppercase label | an uppercase-styled string containing "iPhone" or "Apple Watch" | test fails | N/A |
| Saved to Home Screen | iOS "Add to Home Screen" | 180×180 opaque icon | N/A |

</frozen-after-approval>

## Code Map

- `src/styles.css:110-115` -- `.action` underline `var(--accent)`; under `[data-accent="xbill"]` that resolves to the violet hue (`tokens.css:111-115`).
- `src/styles/tokens.css` -- tokens; `[data-accent=…]` scopes. Add a per-scope `--accent-line`.
- `src/styles/tokens.test.ts` -- contrast tests (text tokens only today; xBill hue asserted <4.5 at :117).
- `src/styles.css:40-50` -- body; `font-synthesis-weight: none` only, so style is still synthesized.
- `src/sections/Page.tsx:256` -- the only `<em>` (How I build stage emphasis).
- `src/sections/content.ts:72` -- hero "my own iOS apps"; `src/lib/releases.ts:154` -- Shipped "iOS apps on the App Store" (+ `releases.test.ts:122`).
- `src/routes.ts:28,30` -- meta and og descriptions say "iOS".
- `docs/CONTENT.md:126,129,146,155` -- the sources of those lines.
- `scripts/og/card.html:25`, `scripts/og/render.mjs` -- share card text and its renderer (Playwright screenshot).
- `src/share-card.test.ts` -- asserts a PNG at `public/og-image.png`, 1200×630.
- `index.html:16`, `public/favicon.svg` -- icon links; no apple-touch-icon or manifest.
- `public/_headers` -- CSP `default-src 'self'` already covers a same-origin manifest.
- `docs/RUNBOOK.md:19` -- stale "light paper" line.
- Keep: Toolkit "iOS and watchOS interface design" and "Swift · watchOS" describe engineering skills, not product marketing.

## Tasks & Acceptance

**Execution:**
- [x] `src/styles/tokens.css`, `src/styles.css` -- add `--accent-line` (root: `--accent`; xbill: `--accent-xbill-text`; spade: `--accent-spade`); `.action` uses it -- clears 1.4.11 without changing the red or gold links.
- [x] `src/styles/tokens.test.ts` -- every `--accent-line` value is ≥3:1 on `--ground` -- pins the fix.
- [x] `src/styles.css` -- `font-synthesis: none` on body; `em` gets weight emphasis, upright -- no faked italic, and no new font bytes.
- [x] `content.ts`, `releases.ts`, `routes.ts`, `CONTENT.md`, `card.html` + their tests -- the agreed wording.
- [x] `src/sections/page.test.tsx` -- no "iOS app" in rendered copy or head; no Apple product name inside an uppercase-styled element.
- [x] `scripts/og/render.mjs`, `public/` -- re-render the share card; recompress it toward ≤150 kB and keep it a PNG if a tool allows, otherwise use JPEG and update the meta and tests.
- [x] `scripts/icons/render.mjs` (new), `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/site.webmanifest`, `index.html` -- the icon set; add a test that the links resolve to files of the right size.
- [x] `docs/RUNBOOK.md` -- correct line 19.
- [x] Caption check -- measure a settled caption frame's rendered contrast at desktop width; fix only if it is under 4.5:1.

**Acceptance Criteria:**
- Given the built site, when every gate in RUNBOOK "Pre-deploy" runs, then all pass.
- Given a desktop and a phone screenshot, when compared with the research screens, then nothing has moved except the targeted fixes.

## Implementation Notes

- Implemented directly in the session (no implementation subagent).
- Underline: new `--accent-line` token, 3:1 test across all three scopes, proven to fail when xBill points back at its hue.
- Emphasis: `font-synthesis: none` on body; `em` is upright, semibold, full ink. The one em ("not", How I build · Define) renders bold.
- Wording: content.ts, releases.ts (Shipped), routes.ts (meta + og), CONTENT.md (with a dated note), card.html. Historical plans/prototypes were left as records. Uppercase-name test proven to fail by uppercasing `.facts li`.
- Share card: a 256-colour PNG (74 kB) dithered the glow visibly, so it is a JPEG q85 now (88 kB, was 455 kB PNG). og:image is `/og-image.jpg`; the PNG is deleted and a test keeps it gone.
- Icons: `scripts/icons/render.mjs` renders 180/192/512 opaque PNGs from favicon.svg, full-bleed; a manifest links 192/512. The corner-alpha test is proven to fail on a transparent PNG.
- Caption check: NOT a defect. xBill captions cross-fade every 0.05 of progress (0.31 at the crossings, 1.0 between); the research's 45% frame was a crossing.
- Gates: unit 166/166; e2e 155 passed / 5 skipped (by design) on 4 projects with port 4173 killed first; Lighthouse perf 1.0 / a11y 1.0 / BP 1.0 on both pages (404 SEO 0.63, noindex by design); size 90.31 kB / 233.32 kB; `npm run build` clean, run last.

## Spec Change Log

## Review Triage Log

| # | Finding (layer) | Verdict | Evidence / route |
|---|---|---|---|
| 1 | "apps for iPhone and Apple Watch" is false for xBill in the counting lines (blind, edge) | high | xBill has no watchOS target. Owner amended the wording ("Two iPhone apps, one with Apple Watch"); applied; frozen decision updated by the owner's instruction. |
| 2 | Icon opacity test returns 255 unread for RGB/palette/tRNS (blind, verif, edge) | medium | All three icons are type 2; a palette+tRNS PNG passed. Patched: depth 8, type 2/6, no tRNS, else throw; proven to fail on a transparent palette PNG. |
| 3 | Underline colour verified only as CSS text (verif) | medium | Patched: e2e reads borderBottomColor of both product links on 4 projects; proven to fail with var(--accent). |
| 4 | em / font-synthesis verified only as CSS text (verif) | low | Patched together with #3: e2e reads fontStyle, fontWeight and body fontSynthesis. |
| 5 | Icon ground #07080a ≠ manifest background #0b0b0d (blind, verif, edge) | low | Patched: icons render on --ground; test ties background_color = theme_color = renderer GROUND. |
| 6 | render.mjs rect replace can no-op silently (edge) | low | Patched: throws when the tile was not replaced. |
| 7 | serve.ts serves .jpg/.webmanifest as octet-stream, unlike production (edge) | low | Patched: MIME types added. |
| 8 | CONTENT.md §3 still describes the 768×1670 OG image (blind) | low | Patched: paragraph now names og-image.jpg, the renderer and the 150 kB cap. |
| 9 | Toolkit "iOS and watchOS" left unrecorded (blind) | low | Patched: dated note in CONTENT.md: skills list, not marketing. |
| 10 | iOS regex narrow; card.html and runtime scene beats unchecked (blind, edge) | low | Patched: wider regex over render, head, card.html, all SCENE.beats; beats also checked for uppercase Apple names. |
| 11 | card.html wording can drift from og/shipped text (blind) | low | Patched: one test asserts the shared phrase in ogDescription, card.html and shippedLine. |
| 12 | Old /og-image.png URL 404s for hard-coded references (blind, verif, edge) | low | Deferred: previews re-scrape og:image; a _redirects rule needs checking under wrangler. |
| 13 | .night-frame stroke uses raw xBill hue 2.93:1 (blind) | maybe-false | Deferred: decorative spotlight frame or a required graphic under 1.4.11? Settle by deciding whether the frame conveys information. |
| 14 | No maskable icon / purpose, id, lang in manifest (blind, edge) | low | Rejected: Android launcher polish; the audience is iPhone; fix adds a padded variant. |
| 15 | "One apps" for a single app; Watch phrase hard-coded in generic shippedLine (edge) | low | Deferred: two apps today; derive the phrase from data when a third app lands. |
| 16 | em forces full ink in any context (edge, blind) | low | Rejected: one em on the site, inside muted text, where full ink is the intended emphasis. |
| 17 | tokens.test resolves var() via :root; new scopes not required to set --accent-line (edge, verif) | low | Rejected: the rendered e2e check (#3) now catches a wrong underline whatever the token chain. |
| 18 | JPEG SOF parser ignores fill bytes/other SOFn (edge) | low | Rejected: the card is always a baseline JPEG from Playwright; a wrong parse fails loudly. |
| 19 | Caption re-check left nothing in the repo (blind) | low | Rejected: recorded in this spec and the session memory; no code changed. |
| 20 | RUNBOOK doesn't put the render scripts in the deploy gates (blind) | low | Covered by #11 and the CONTENT.md note; a stale card's text is caught for the shared phrase. |

## Verification

**Commands:**
- `npm test` -- all pass
- `lsof -ti:4173 | xargs kill; npm run e2e` -- all pass on 4 projects
- `npm run lh` -- perf ≥0.97, a11y 1.0
- `npm run build && npm run size` -- clean, within budgets

**Manual checks:**
- Full-page screenshots at 390 and 1440; xBill App Store underline visibly lighter violet; em upright and bold.
