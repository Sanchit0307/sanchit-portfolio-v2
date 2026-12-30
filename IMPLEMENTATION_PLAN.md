# Implementation Plan — `sanchit-portfolio-v2` Redesign

> **Phase 0 Deliverable (Planning Only)**  
> **Companion Spec:** [DESIGN.md](./DESIGN.md)  
> **Constraint:** No source code, packages, configuration, or visual styles have been modified yet. Do not begin Phase 1 until the user approves `DESIGN.md`, this plan, and the open decisions listed at the bottom.

---

## Guiding Strategy
- **Zero dependency bloat:** Use existing Astro 7, React 19, Tailwind CSS v4, Motion 12, and self-hosted Geist fonts.
- **Zero regression policy:** Protect `/api/contributions.json`, `contributions-fallback.json`, `GithubDashboard.tsx` data/cache logic, `ContactForm.tsx` Gmail compose/validation logic, `ThemeToggle.tsx`, all routes, and the old portfolio repo.
- **Incremental, verifiable checkpoints:** Every phase ends with `npm run build` + isolated browser inspection (desktop `1440×900`, tablet `768×1024`, mobile `390×844`) + light/dark theme checks + console/error checks before proceeding to the next phase.
- **Git safety:** Do **not** commit, push, or deploy during implementation without explicit user approval. Work on the existing local `main` working tree (or a feature branch if requested before Phase 1).

---

## Phase 1 — Design Tokens & Motion Foundation
**Goal:** Establish the visual palette, typography tokens, motion primitives, and reusable heading components with minimal visual disruption.

### Tasks
1. **`src/styles/global.css`**
   - Update light & dark CSS custom properties (`--bg-page`, `--bg-band`, `--color-surface`, `--color-muted`, `--color-primary`, `--color-secondary`, `--color-border`, `--color-border-strong`, `--color-accent`, `--color-accent-soft`, `--color-footer-*`) — keeping every existing token name mapped.
   - Add motion custom properties (`--ease-editorial`, `--ease-ui`, `--ease-exit`, `--dur-micro`, `--dur-ui`, `--dur-reveal`, `--dur-mask`, `--dur-track`).
   - Add `tabular-nums` helper, `.link-underline` (animated `scaleX` origin-left→right underline), `.arrow-shift` (`↗`/`↓`/`↑` hover drift), `.reveal-line-mask` / `.reveal-line-inner` CSS, `#scroll-progress` styles, and `#main-header.is-compact` transition styles.
   - Ensure full `@media (prefers-reduced-motion: reduce)` overrides for all new rules.
2. **Create `src/components/ui/RevealText.astro` & `src/components/ui/SectionHeading.astro`**
   - Accessible line-by-line mask reveal markup (clean screen-reader text, visible by default without JS).
3. **`src/scripts/scrollAnimations.ts`**
   - Expand `activeCleanups` to dispose both `inView()` and `scroll()` listeners on every View Transition navigation.
   - Add line-mask reveal animation (`[data-reveal-lines]`) triggered on hero/page-load or `inView` (once).
   - Add desktop-only (`>= 1024px`) restrained `scroll()` parallax for `[data-parallax-media]` (subtle `translate3d` Y drift inside `overflow-hidden` frames).
   - Add `#scroll-progress` `scaleX` scroll binding (auto-hidden if `scrollHeight <= innerHeight`).
   - Add passive scroll sentinel toggling `#main-header.is-compact` at `scrollY > 48px`.
   - Maintain initial-viewport no-jump rule and `prefers-reduced-motion` instant reveal fallback.
4. **`src/layouts/BaseLayout.astro`**
   - Wire clean scroll-progress lifecycle (reset/rebind cleanly on `astro:page-load` and `astro:after-swap`). Keep existing synchronous theme + `motion-ready` script intact.

### Checkpoint 1 — Validation
- `npm run build` exits `0`.
- Verify zero console errors, zero initial-load flicker/jitter, and preserved light/dark theme switching.
- Verify `prefers-reduced-motion: reduce` displays all content immediately at `opacity: 1`.
- Verify scroll progress rail moves smoothly on scroll and hides on short pages.

---

## Phase 2 — Persistent Shell: Header & Footer
**Goal:** Upgrade the shared navbar and build the memorable grounded contact footer across all six routes.

### Tasks
1. **`src/components/layout/Header.astro`**
   - Add compact-on-scroll styling (`h-16 sm:h-20` → `h-14 sm:h-16` with refined frosted backdrop & bottom border).
   - Mount `#scroll-progress` `2px` hairline rail inside the persisted header.
   - Refine nav link hover underlines and active indicator using `--color-accent` (if approved) or `--color-primary`.
   - Add explicit `width="40" height="40"` to the avatar `<img>`.
   - Preserve all 6 routes, labels, active-page matching (including `/dashboard` and `/journey` aliases), `ThemeToggle`, and responsive mobile drawer.
2. **`src/components/layout/Footer.astro`**
   - Implement the grounded inverted closing chapter (`--color-footer-bg`, `--color-footer-text`, `--color-footer-border`):
     - Closing prompt + line-masked headline (`"Let's build something meaningful."`) + pill CTA `Get in touch ↗` (`/contact`) + pill `Back to top ↑` (smooth scroll button wired safely across View Transitions).
     - Coordinate row: `Sanchit Marwah` + `GitHub ↗`, `LinkedIn ↗`, `Email ↗` (animated underlines + arrow drift).
     - Subtle oversized signature wordmark `"Sanchit Marwah"` at base (`aria-hidden="true"`, responsive `clamp()`, zero horizontal overflow).
   - Do **not** reintroduce `CSE 2025 - 2029 · © 2026`.
   - Remove unused `currentYear` variable.
   - Keep `transition:persist="main-footer"` working cleanly across all routes.

### Checkpoint 2 — Validation
- `npm run build` exits `0`.
- Inspect all 6 routes in desktop (`1440×900`) and mobile (`390×844`), both light and dark modes.
- Confirm header compacts cleanly on scroll and stays aligned across every route.
- Confirm mobile menu opens/closes properly and closes on route click.
- Confirm `Back to top ↑` works after View Transition navigation.
- Confirm zero horizontal overflow from footer wordmark at `320px`, `390px`, `768px`, and `1440px`.

---

## Phase 3 — Homepage Editorial Redesign (`index.astro` & `ProjectCard.astro`)
**Goal:** Replace boxed monotony on the homepage with alternating tonal chapters, editorial hierarchy, restrained parallax, and crisp motion rhythm while preserving 100% of verified wording.

### Tasks
1. **`src/components/ui/ProjectCard.astro`**
   - Add optional `reverse?: boolean` prop (alternating left/right screenshot placement on `lg+`).
   - Add `data-parallax-media` wrapper inside the `16:10` matte image frame (`overflow-hidden`, `scale: 1.04` on desktop so parallax edges never gap).
   - Add explicit `width`/`height` safety on screenshot `<img>` (preserving `object-contain` presentation so full screenshots remain uncropped).
   - Upgrade `Live Site ↗` and `Repository ↗` with `.link-underline` and `.arrow-shift`.
2. **`src/pages/index.astro`**
   - **Hero (`#hero`):** Apply `RevealText` masked entrance to `"Sanchit Marwah."`, subtle scale-settle + `data-parallax-media` on hero portrait (explicit `width`/`height`), `.arrow-shift` on primary buttons. Keep exact wording, single-line desktop name, grayscale→color portrait hover, and action buttons.
   - **`/ 01` Engineering Mindset (`#philosophy`):** Shift to subtle full-bleed `--bg-band` tonal chapter; replace twin boxes with 12-col editorial split (left sticky approach prose + right hairline-separated `01`–`05` focus rows).
   - **`/ 02` Selected Projects (`#projects`):** Open `--bg-page` chapter with `SectionHeading` + alternating `ProjectCard` showcase.
   - **`/ 03` Skills & Technologies (`#skills`):** Subtle `--bg-band` chapter; replace giant outer box with 3 hairline-topped architectural columns (`Frontend`, `Backend & Services`, `Tools`).
   - **`/ 04` Current Journey (`#journey`):** Open `--bg-page` chapter; clean 12-col split with sticky summary + animated vertical `data-timeline-track` (`--color-accent` fill draw).
   - **`/ 05` Contact & Connect (`#contact`):** Subtle `--bg-band` chapter with refined direct channel rows + existing `<ContactForm client:load />`.

### Checkpoint 3 — Validation
- `npm run build` exits `0`.
- Verify every existing paragraph, heading, project description, skill item, and education milestone is preserved intact.
- Visually inspect initial frame + scrolled chapters + parallax movement + footer transition on desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) in both light and dark modes.
- Verify hero stays on one line on desktop and wraps gracefully on mobile with zero overflow.
- Verify portrait grayscale→color hover still works with parallax active.

---

## Phase 4 — Subpages: Projects, Stack, Journey & Contact
**Goal:** Bring all remaining editorial subpages into visual and motion harmony while fixing nested stagger bugs.

### Tasks
1. **`src/components/ui/PageHeader.astro`**
   - Apply `RevealText` line-by-line mask reveal, unified `clamp()` display scale, and optional factual mono meta slot (e.g., `03 Projects`).
2. **`src/pages/projects.astro`**
   - Alternating `ProjectCard` layout (`reverse={index % 2 === 1}`), remove unused `stagger-*` classes, pass factual project count to `PageHeader`.
3. **`src/pages/stack.astro`**
   - Fix nested `data-animate="stagger"` (single-level stagger ownership per category row).
   - Upgrade layout to crisp sticky-label rows with refined hover border/icon motion.
4. **`src/pages/achievements.astro` & `src/pages/journey.astro`**
   - Fix nested `data-animate="stagger"` in `achievements.astro`; widen balanced grid container (`max-w-5xl`); add `.link-underline` / `.arrow-shift` to deployment links.
   - Remove conflicting `animate-fade-in` in `journey.astro`; add animated `data-timeline-track`.
   - Apply URL reconciliation **only if approved** in Phase 0 decisions.
5. **`src/pages/contact.astro` & `src/components/ui/ContactForm.tsx`**
   - Apply `.link-underline` + `.arrow-shift` to the direct Gmail compose email headline; confirm `Copy Email` resets cleanly after View Transition return visits.
   - Visual micro-polish only on `ContactForm.tsx` (button `.arrow-shift`, focus ring / easing token alignment) — **zero changes** to validation, 5 purposes, Gmail URL generation, popup blocker handling, copy fallback, or `"Send Message ↗"` label.

### Checkpoint 4 — Validation
- `npm run build` exits `0`.
- Test `/projects`, `/stack`, `/skills` (redirect), `/achievements`, `/journey`, and `/contact`.
- Verify zero elements remain stuck at `opacity: 0` during fast navigation, back/forward history traversal, or slow scroll.
- Verify Contact Form validation + Gmail compose URL output across all 5 purposes + popup-blocked/copy fallbacks.

---

## Phase 5 — Dashboard Harmonization (Non-Breaking Visual Alignment)
**Goal:** Align the GitHub Dashboard visually with the new design system while guaranteeing 100% functional preservation of data, caching, and API behavior.

### Tasks
1. **`src/pages/github.astro` & `src/pages/dashboard.astro`**
   - Inherit upgraded `PageHeader` (standardize `"GitHub"` casing only if approved).
2. **`src/components/ui/GithubDashboard.tsx`**
   - **Visual-only refinements:** Align border hover (`--color-border-strong`), subtle arrow drift on repository cards & profile CTA, consistent `tabular-nums` on stat counters, and `border-radius`/padding consistency.
   - **Strictly untouched:** Fetch URLs, `/api/contributions.json` contract, `sessionStorage` key `gh_data_Sanchit0307_v3` (5-min TTL), `AbortController`, heatmap intensity colors/legend/tooltips, `padWeeks` placeholder rendering, language distribution logic.

### Checkpoint 5 — Validation
- `npm run build` exits `0`.
- Verify `/api/contributions.json` remains built as a Vercel serverless function (`prerender = false`) inside `.vercel/output/`.
- Verify zero secrets/tokens appear anywhere in `dist/client/_astro/`.
- Run endpoint check confirming HTTP `200`, accurate contribution total & weekday alignment, and fallback snapshot compatibility.
- Verify dashboard renders cleanly in both light and dark modes with zero layout shift on hydration.

---

## Phase 6 — Full Regression QA, Performance & Accessibility Audit
**Goal:** Final end-to-end verification before presenting the completed redesign for user review.

### Checks
1. **Clean production build:** `npm run build` succeeds with zero errors.
2. **Cross-page visual audit (isolated headless Chrome):** Capture desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) screenshots across all 6 pages in both **light** and **dark** modes.
3. **Motion & View Transitions audit:**
   - Initial load stability (first frame vs settled frame — zero jump/FOUC).
   - Scroll-linked progress rail & parallax behavior on desktop; disabled cleanly on mobile.
   - Route transitions across Home → Projects → Stack → Dashboard → Journey → Contact → Home (confirm no duplicate observers, no frozen `opacity: 0` elements, persistent header/footer state).
   - `prefers-reduced-motion: reduce` verification.
4. **Functional checklist:**
   - Theme toggle persists across routes and reloads.
   - All internal routes, `/skills` redirect, `/dashboard`, `/journey`, resume PDF, GitHub/LinkedIn links, and project screenshots load properly.
   - Contact form validation + Gmail compose URL encoding + Copy Email fallback + `"Send Message ↗"` label verified.
   - Zero runtime console errors or broken asset requests.
5. **Diff & safety check:**
   - `git status` confirms no `.env`, secrets, temp screenshots, or scratch files exist in repo.
   - `git diff --check` passes.
   - Report exact changed files and stop for user review (do **not** commit, push, or deploy).

---

## Risk Matrix & Mitigations

| Risk | Severity | Likelihood | Mitigation |
| --- | --- | --- | --- |
| **Stuck `opacity: 0` elements on View Transition or fast scroll** | High | Medium | Synchronous `motion-ready` gate, `is-revealed` final cleanup, `activeCleanups` teardown on swap, initial-viewport instant reveal, and no nested `data-animate="stagger"`. |
| **Parallax clipping or layout shift on screenshots/portrait** | Medium | Medium | Wrap image with `overflow-hidden`, apply subtle inner scale (`1.04–1.06`) covering travel range (`±10–14px`), disable on `< 1024px`, use GPU-only `transform`. |
| **Scroll-progress / compact header flicker during View Transition** | Medium | Low | Both live in persisted `Header.astro`; rebind scroll listener cleanly inside `astro:page-load` and sync initial `scrollY` immediately. |
| **Inverted footer contrast or horizontal overflow from oversized wordmark** | Medium | Low | `overflow-x: clip` on footer band, responsive `clamp()` sizing, WCAG AA contrast tokens separately tuned for light & dark themes, verify at `320px`/`390px`. |
| **Breaking GitHub contribution API / caching / heatmap alignment** | High | Low | `src/pages/api/contributions.json.ts` and `src/data/contributions-fallback.json` are strictly protected; `GithubDashboard.tsx` receives visual CSS tweaks only, verified by endpoint smoke test. |
| **Breaking Gmail compose or contact form behavior** | High | Low | Contact logic, validation, encoding, and labels are untouched; verify all 5 purposes post-Phase 4. |
| **Reduced-motion or JS-disabled users seeing hidden text** | High | Low | `motion-ready` is never added when reduced motion is active or JS fails; CSS mask rules only hide elements under `prefers-reduced-motion: no-preference` + `html.motion-ready`. |
| **Dark/light contrast regressions** | Medium | Medium | Every token pair explicitly contrast-checked (`≥ 4.5:1` body text) across both modes and visually verified in Phase 6. |

---

## Approvals Needed Before Starting Phase 1
Please review `DESIGN.md` (Section 8) and confirm your choices on:
1. **Accent color:** Mineral Teal (`#0F766E` / `#2DD4BF`), pure monochrome, or muted cobalt?
2. **Canonical project URLs:** Reconcile the mismatched links between `siteData.ts` and `achievements.astro`?
3. **Email link behavior:** Keep `mailto:` in Footer & Home `#contact`, or align all email links to Gmail web compose?
4. **Inverted closing footer** with oversized signature wordmark + `Back to top ↑` pill.
5. **Minor wording/casing tweaks:** `"My Github dashboard."` → `"My GitHub dashboard."` and keeping/updating `"first-year"` bio line.
6. **Alternating `ProjectCard` layout** on desktop (`lg+`) vs all images left.
7. **Git workflow:** Proceed on current `main` working tree (uncommitted until final review) or create a local feature branch first?
