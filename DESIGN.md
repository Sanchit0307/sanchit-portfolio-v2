# Design Specification — `sanchit-portfolio-v2`

> **Phase 0 Deliverable (Planning Only)**  
> **Status:** Draft awaiting user approval before Phase 1 implementation.  
> **Reference Inspected:** [constantindan.com](https://constantindan.com/) (live isolated Chrome 159 inspection across `1440×900` desktop and `390×844` mobile viewports).  
> **Direction:** Modern, expressive, motion-rich **editorial developer portfolio** — adapting the craft, pacing, and motion choreography of Constantin Dan's site while establishing a completely original visual identity built for software engineering clarity, speed, and readability.

---

## 1. Current Portfolio Audit (Grounded in Source)

### Stack & Runtime Architecture
- **Framework:** Astro `^7.4.13` (`output: 'static'` with `@astrojs/vercel` `^11.0.22` adapter for hybrid SSR on `/api/contributions.json`).
- **UI & Styling:** React `^19.0.0`, Tailwind CSS `^4.0.9` (`@tailwindcss/vite`), `@fontsource/geist-sans` (`400/500/600`), `@fontsource/geist-mono` (`400/500`).
- **Icons & Motion:** `motion` `^12.4.7`, `lucide-react` `^1.16.0`, `simple-icons` `^14.9.0`.
- **Navigation:** Astro `<ClientRouter />` with `transition:persist` on `Header` and `Footer`, custom `pageExit`/`pageEnter` View Transition keyframes.

### Current Six-Page Structure & Route Map
| Navbar Label | Route | Source File | Secondary / Alias Route | Notes |
| --- | --- | --- | --- | --- |
| Home | `/` | `src/pages/index.astro` | — | Hero + `/01` Mindset + `/02` Projects + `/03` Stack + `/04` Journey + `/05` Contact |
| Projects | `/projects` | `src/pages/projects.astro` | — | Uses `PageHeader` + `ProjectCard` list from `VERIFIED_PROJECTS` |
| Stack | `/stack` | `src/pages/stack.astro` | `/skills` → 301 redirect | Uses `PageHeader` + `TechIcon` grouped by `VERIFIED_SKILLS` |
| Dashboard | `/github` | `src/pages/github.astro` | `/dashboard` (duplicate file) | Both mount `<GithubDashboard client:load />` |
| Journey | `/achievements` | `src/pages/achievements.astro` | `/journey` (`src/pages/journey.astro`) | **Divergent content**: `/achievements` shows Foundations, Deployments & Ongoing Note; `/journey` shows `VERIFIED_EDUCATION` timeline |
| Contact | `/contact` | `src/pages/contact.astro` | — | Gmail web compose link + Copy Email + social/resume links + `ContactForm` |

### Key Structural Observations & Opportunities
1. **Boxed monotony on Home:** Nearly every section (`#philosophy`, `#skills`, `#journey`, `#projects`) wraps content inside identical `rounded-2xl border bg-[var(--color-surface)]` cards. Alternating between open editorial space, hairline architectural dividers, and subtle tonal bands will create far stronger visual rhythm.
2. **Heading hierarchy gap:** `index.astro` uses `font-bold` on `<h1>`, `PageHeader.astro` uses `font-semibold`, and card/section titles drop sharply to `font-normal`. Standardizing display/heading scale and weight creates immediate editorial coherence.
3. **Unused typography utilities:** `.text-headline-display`, `.text-headline-lg`, etc. exist in `global.css` but are largely unused, leading to ad-hoc Tailwind sizes across pages.
4. **Motion rough edges:**
   - `stack.astro` and `achievements.astro` nest `data-animate="stagger"` inside `data-animate="stagger"`, which can trigger overlapping/competing reveals.
   - `projects.astro` passes unused `stagger-*` CSS delay classes alongside Motion's JS stagger.
   - `journey.astro` combines `animate-fade-in` with `data-animate-item`.
   - `scrollAnimations.ts` lacks line-by-line masked heading reveals, scroll progress indicator, restrained parallax, and compact-on-scroll header state.
5. **Image dimensions:** `<img>` tags in `Header.astro`, `index.astro` (hero portrait), and `ProjectCard.astro` rely on container sizing without explicit `width`/`height` attributes (adding aspect/dimension safety further guarantees zero CLS).
6. **Pre-existing inconsistencies found (flagged for approval — NOT changed silently):**
   - Live/project URLs differ between `src/data/siteData.ts` and `src/pages/achievements.astro`:
     - *Delhi NCR Complaint Portal:* `https://delhi-complaint-portal-fduhfggb8-sanchit0307s-projects.vercel.app/` (`siteData.ts`) vs `https://delhicomplaintportal.vercel.app` (`achievements.astro`).
     - *Annagati:* `https://kisaan-setu-v3.vercel.app/` (`siteData.ts`) vs `https://aryan689t.github.io/KisanSetu_V1/` (`achievements.astro`).
   - Email links in `Footer.astro` and Home `#contact` card still use `mailto:Sanchitmarwah03@gmail.com`, while `contact.astro` and `ContactForm.tsx` use Gmail web compose (`https://mail.google.com/mail/?view=cm&fs=1...`).
   - `github.astro` title casing reads `"My Github dashboard."` (`Github` vs `GitHub`).
   - `Footer.astro` contains an unused `const currentYear = new Date().getFullYear();`.
   - `src/pages/index.astro` line 108 contains *"first-year Computer Science and Engineering student"* — verify wording remains accurate before Phase 1.

---

## 2. Reference Analysis Synthesis (`constantindan.com`)

| Category | Decision | Rationale |
| --- | --- | --- |
| **Smooth deceleration curve** (`cubic-bezier(0.16, 1, 0.3, 1)`) paired with crisp `150–300ms` UI transitions (`cubic-bezier(0.4, 0, 0.2, 1)`) | **Adapt** | Matches existing repo easing and delivers calm, weighty motion without sluggishness. |
| **Line-by-line vertical masked heading reveals** (`overflow: hidden` rising upward) | **Adapt** | High editorial polish for hero/page/section titles while keeping text instantly legible and screen-reader safe. |
| **Scroll progress rail** (thin edge indicator tracking scroll) | **Adapt** | Subtle orientation cue on long pages (Home, Projects, Journey). Move from thick `6px` electric-blue rail to a refined `2px` top or edge hairline. |
| **Compact navigation on scroll** | **Adapt** | Keep top bar calm and tighter once scrolled past the hero (`h-20` → `h-14` / `h-16` with subtle frosted surface + hairline border). |
| **Animated underlines, buttons & arrow micro-motion** (`scaleX` origin-left→right, directional `↗`/`↓` drift) | **Adapt** | Crisp tactile feedback on links, CTAs, and project cards. |
| **Distinct section-to-section rhythm & closing footer** | **Adapt** | Strong narrative pacing via alternating open/tonal bands, asymmetric editorial alignment, and a memorable high-contrast contact footer with oversized signature wordmark + back-to-top pill. |
| **Restrained parallax / layered movement** | **Adapt** | Subtle GPU-only vertical drift on hero portrait and project screenshot frames (`±12px` to `±20px` inside `overflow-hidden`). |
| **Electric blue `#0000FF`, rainbow gradients, scribbled monogram, `Outfit` font, agency copy (`(iterate)`, `(explore)`)** | **Redesign originally** | Belongs to a 3D motion-director identity; replace with restrained developer-first typography, palette, and engineering language. |
| **Blocking `0 → 100` preloader (`~1.5–3s` delay)** | **Avoid** | Hurts first-frame speed and recruiters skimming quickly; violates existing instant-load stability fix. |
| **Custom `mix-blend-difference` / magnetic cursor** | **Avoid** | Interferes with native pointer cues, reading code/project metadata, and touch/trackpad usability. |
| **20 autoplaying `<video>` + 3 `<canvas>` backgrounds** | **Avoid** | Caused `15` aborted media requests and grey placeholders even in Chrome 159; unacceptable weight for a dev portfolio. |
| **Character scramble on `<h1>` / name** | **Avoid** | Hurts immediate readability and accessibility of `"Sanchit Marwah."`. |
| **Aggressive `#FFF ↔ #000` full-page section flashing** | **Avoid** | Fights user-controlled light/dark theme toggle and reduces scanability on screenshots/code metrics. |
| **Dual-direction marquees & oversized cookie overlay** | **Avoid** | Zero informational value here; cookie overlay obscured ~35% of mobile viewport in the reference. |

> **Reference inspection limitations (preserved honestly):** JS-bundled scroll-scrub curves, Lenis damping parameters, and exact character-scramble durations inside minified Nuxt JS (`/_nuxt/BP1mlZ5C.js`) were not directly measurable. No clickable project detail route existed on the homepage (`/about/` was tested instead).

---

## 3. Original Visual Design System

### 3.1 Color System — "Paper, Ink & Signal Teal"
90%+ disciplined monochrome architecture for calm engineering legibility, punctuated by **one restrained signature accent** (**Mineral Teal**) distinct from Constantin Dan's electric blue and harmonizing naturally with the GitHub contribution graph. *(Alternative options listed in Section 8 for approval.)*

#### Light Theme (`:root`)
| Token | Hex / Value | Usage |
| --- | --- | --- |
| `--bg-page` / `--color-neutral` | `#F7F7F5` | Warm paper canvas (softer, richer than flat `#FFFFFF`) |
| `--bg-band` | `#EFEFEC` | Subtle alternating tonal section band (replaces heavy cards) |
| `--color-surface` | `#FFFFFF` | Elevated surfaces (project frames, form panel, dashboard tiles) |
| `--color-muted` | `#F0F0EC` | Chips, secondary fills, screenshot matte backdrop |
| `--color-primary` / `--text-primary` | `#111110` | Deep ink headings, primary labels, primary buttons |
| `--color-secondary` / `--text-secondary` | `#5A5A55` | Supporting prose & metadata (≥ 6.4:1 contrast on `#F7F7F5`) |
| `--color-tertiary` | `#D4D4CE` | Inactive decorative indicators, scroll tracks |
| `--color-border` | `#E2E2DC` | Architectural hairlines (`1px`) |
| `--color-border-strong` | `#C7C7BF` | Hover borders, active subtle outlines |
| `--color-accent` | `#0F766E` | Restraint accent: scroll progress rail, ongoing status dot, active hover cues |
| `--color-accent-soft` | `rgba(15, 118, 110, 0.10)` | Ongoing badge tint, subtle focus/status ring |
| `--color-error` | `#DC2626` | Form validation errors (unchanged semantic role) |
| `--color-footer-bg` | `#111110` | High-contrast grounded closing footer (distinct yet calm) |
| `--color-footer-text` | `#F5F5F2` | Primary ink inside inverted footer |
| `--color-footer-muted` | `#A3A39D` | Secondary labels inside inverted footer |
| `--color-footer-border` | `#262624` | Hairline rules inside inverted footer |

#### Dark Theme (`:root[data-theme="dark"], .dark`)
| Token | Hex / Value | Usage |
| --- | --- | --- |
| `--bg-page` / `--color-neutral` | `#0B0B0C` | Rich obsidian canvas (avoids harsh pure `#000000` halation) |
| `--bg-band` | `#101012` | Subtle tonal chapter band |
| `--color-surface` | `#141416` | Elevated panels, form, project cards |
| `--color-muted` | `#1C1C20` | Chips, matte frames, secondary fills |
| `--color-primary` / `--text-primary` | `#F2F2EE` | Warm off-white ink |
| `--color-secondary` / `--text-secondary` | `#9E9E98` | Supporting prose & metadata (≥ 6.8:1 contrast on `#0B0B0C`) |
| `--color-tertiary` | `#2C2C32` | Decorative hairlines & tracks |
| `--color-border` | `#242428` | Crisp hairline borders |
| `--color-border-strong` | `#3A3A40` | Hover border emphasis |
| `--color-accent` | `#2DD4BF` | Mineral Teal tuned for dark contrast |
| `--color-accent-soft` | `rgba(45, 212, 191, 0.14)` | Subtle dark-mode active/ongoing tint |
| `--color-error` | `#EF4444` | Form validation errors |
| `--color-footer-bg` | `#070708` | Deeper grounded footer anchor (avoids blinding white inversion in dark mode) |
| `--color-footer-text` | `#F2F2EE` | Primary footer ink |
| `--color-footer-muted` | `#9E9E98` | Secondary footer ink |
| `--color-footer-border` | `#202024` | Footer hairline rules |

> **Theme Continuity Guarantee:** All existing CSS variable names (`--bg-page`, `--color-primary`, `--color-secondary`, `--color-border`, `--color-surface`, `--color-muted`, `--color-on-surface`, `--color-error`) remain mapped so `GithubDashboard.tsx`, `ContactForm.tsx`, and `ThemeToggle.tsx` work seamlessly with zero breakage.

### 3.2 Typography System
Retains self-hosted **Geist Sans** (editorial geometric clarity) + **Geist Mono** (technical indices, dates, metadata, tags) — zero extra font downloads, zero FOUT.

| Role | Family | Size (`clamp` / Tailwind) | Weight | Line Height | Tracking | Usage |
| --- | --- | --- | --- | --- | --- | --- |
| **Display Hero (`h1`)** | Geist Sans | `clamp(2.75rem, 6.2vw, 5.25rem)` | `600` | `1.02` | `-0.04em` | `"Sanchit Marwah."` (single line on desktop) |
| **Page Title (`PageHeader h1`)** | Geist Sans | `clamp(2.25rem, 4.5vw, 3.75rem)` | `600` | `1.06` | `-0.035em` | Subpage titles |
| **Footer Signature Wordmark** | Geist Sans | `clamp(2.75rem, 10vw, 8.75rem)` | `600` | `0.90` | `-0.05em` | Anchored oversized `"Sanchit Marwah"` at footer base |
| **Section Heading (`h2`)** | Geist Sans | `clamp(1.75rem, 3vw, 2.5rem)` | `500` | `1.12` | `-0.03em` | Major editorial statements & section titles |
| **Card / Sub-Heading (`h3`)** | Geist Sans | `clamp(1.25rem, 1.8vw, 1.625rem)` | `500` | `1.20` | `-0.02em` | Project titles, mindset headings, timeline institutions |
| **Lead Copy** | Geist Sans | `1.125rem` → `1.375rem` | `500` / `400` | `1.45` | `-0.015em` | Hero subtitle & bio, footer lead |
| **Body Copy** | Geist Sans | `0.9375rem` → `1rem` | `400` | `1.65` | `0` | Paragraphs, descriptions, list items |
| **Section Index / Eyebrow** | Geist Mono | `0.75rem` → `0.8125rem` | `500` | `1.2` | `0.08em` (uppercase where noted) | `/ 01`, `/ 02`, eyebrow, dates, status tags |
| **Micro / Metadata** | Geist Mono | `0.75rem` | `400` | `1.4` | `0.02em` | Pills, repo stats, captions, form helper hints |

*Considerations:* Add `font-variant-numeric: tabular-nums;` on numeric indices, GitHub stats, and timeline years. Keep readable line measure capped at `max-w-[65ch]` for prose.

### 3.3 Layout, Grid, Spacing & Rhythm
- **Container:** `max-w-[1340px]` centered, responsive horizontal padding `px-6 sm:px-8 lg:px-12`.
- **Base Grid:** 12-column editorial grid on `lg+` (`gap-8 lg:gap-12`) to support asymmetric pairings (e.g., 4-col sticky label + 8-col content, 7-col screenshot + 5-col narrative).
- **Vertical Chapter Rhythm (Home):** Generous, consistent section padding (`py-16 sm:py-24 lg:py-28`) replacing tight uniform gaps, with full-bleed hairline `border-t border-[var(--color-border)]` separating chapters.
- **Border Radius Scale:**
  - Media frames & primary containers: `16px` (`rounded-2xl`)
  - Inner panels / inputs / skill tiles: `10px–12px` (`rounded-xl` / `rounded-lg`)
  - Buttons / chips / pills: `9999px` (`rounded-full`)
- **Elevation:** Flat architectural depth — `1px` hairlines + tonal surface shifts (`--bg-page` ↔ `--bg-band` ↔ `--color-surface`) instead of heavy drop shadows. Subtle shadow (`shadow-xs` / `shadow-sm`) reserved exclusively for hover lift on interactive project frames and floating compact header.
- **Visual Hierarchy Rule:** Avoid placing bordered cards inside bordered cards. Use whitespace, typographic scale, and single-axis hairlines (`border-b` / `border-t`) inside sections.

---

## 4. Motion & Animation System

Built exclusively on the existing **`motion` (`^12.4.7`)** library + CSS transforms/opacity + Astro View Transitions (`<ClientRouter />`). Zero new animation dependencies, zero Lenis/scroll-hijacking (native browser scrolling preserves accessibility, scrollbar responsiveness, and Astro hash navigation).

### 4.1 Timing & Easing Tokens (CSS Custom Properties in `global.css`)
```css
--ease-editorial: cubic-bezier(0.16, 1, 0.3, 1); /* Primary reveal & mask curve (matched to reference) */
--ease-ui: cubic-bezier(0.4, 0, 0.2, 1);        /* Buttons, borders, underlines, colors */
--ease-exit: cubic-bezier(0.4, 0, 1, 1);         /* Route exit transition */

--dur-micro: 180ms;      /* Arrow drift, icon scale, border tint */
--dur-ui: 260ms;         /* Button fill, underline draw, compact header morph */
--dur-reveal: 560ms;     /* Section fade-up, card reveal */
--dur-mask: 680ms;       /* Line-by-line heading mask reveal */
--dur-track: 780ms;      /* Timeline vertical track draw */
```

### 4.2 Signature Motion Patterns

| Pattern | Trigger | Movement / Transform | Duration & Easing | Where Used |
| --- | --- | --- | --- | --- |
| **1. Initial Hero Entrance** | Synchronous `motion-ready` before paint; starts on `astro:page-load` | Eyebrow, `h1` line mask (`translateY(105%) → 0`), subtitle/bio (`opacity 0→1, y: 10→0`), actions (`opacity 0→1, y: 8→0`), portrait (`scale: 1.03→1` inside `overflow-hidden` clip + `opacity 0→1`) | `500–680ms`, `--ease-editorial`, stagger `60ms` (complete within ~`0.95s` total) | Home Hero & `PageHeader` (subpages use `opacity` + line mask only, no vertical shift jump) |
| **2. Line-by-Line Masked Heading Reveal** | `inView` (`margin: '0px 0px -60px 0px'`, once) | Each line wrapped in `<span class="reveal-line-mask">` (`overflow: hidden; display: block`) with inner `<span class="reveal-line-inner">` rising `translateY(105%) → 0%` | `680ms`, `--ease-editorial`, `70ms` per line | Hero `h1`, `PageHeader` `h1`, Home major `h2` statements, Footer CTA headline |
| **3. Scroll-Triggered Section Entrances** | `inView` (once per element; initial-viewport elements fade cleanly without vertical jump) | `opacity: 0→1`, `translateY(18px→0)` for blocks; `translateY(16px→0) + scale(0.99→1)` for cards | `520–560ms`, `--ease-editorial`, card stagger `60ms` (cap `300ms`) | All sections, project cards, skill groups, journey milestones, dashboard blocks |
| **4. Restrained Scroll Parallax** | `motion`'s `scroll()` linked to element progress (desktop `>= 1024px`, `no-preference` only) | Hero portrait image `y: -14px → 14px` & `scale: 1.06` inside `overflow-hidden` frame; `ProjectCard` screenshot inner image `y: -10px → 10px` (`scale: 1.04`) inside its `16:10` matte frame | Continuous GPU-only `transform: translate3d` (scrubbed, zero layout shift) | Home Hero Portrait, `ProjectCard` image frames |
| **5. Scroll Progress Indicator** | `scroll()` attached to `document.documentElement` | Thin `2px` bar fixed along top viewport edge below/atop header (`--color-accent`), `transform-origin: left`, `scaleX: 0 → 1` | Continuous GPU-only `scaleX` | Global across scrollable pages (hidden when page doesn't overflow) |
| **6. Compact Navigation on Scroll** | Passive scroll listener / `IntersectionObserver` sentinel at `y > 48px` | Header transitions height `h-20 → h-15`, backdrop surface gains crisp opacity (`bg-[var(--bg-page)]/92 backdrop-blur-md`) and subtle bottom border elevation; avatar subtly scales `1 → 0.9` | `260ms`, `--ease-ui` | Global `Header.astro` (persisted across transitions) |
| **7. Animated Underlines, Buttons & Arrows** | CSS `:hover` / `:focus-visible` | Links: `::after` hairline underline `scaleX(0)→1` (`origin-left` on enter, `origin-right` on leave). Directional `↗` shifts `(+2px, -2px)`; `↓` shifts `(0, +2px)`; `↑` shifts `(0, -2px)`. Project cards lift `-2px` with subtle border strengthening + image `scale(1.02)`. | `180–260ms`, `--ease-ui` | Nav links, CTA buttons, View All links, Project links, Footer links, Back-to-top |
| **8. Timeline Track Progress** | `inView` (once) on vertical rail | `scaleY(0→1)` from `origin-top` with sequential milestone node pulse (`scale 0.6→1`) | `780ms`, `--ease-editorial` | Home `#journey` & `/journey` |
| **9. Route Transitions** | Astro `<ClientRouter />` | Existing `pageExit` (`180ms`, `--ease-exit`, `opacity 1→0, y: 0→-4px`) + `pageEnter` (`280ms`, `--ease-editorial`, `opacity 0→1, y: 6px→0`). Reset scroll progress & clean up all `inView` / `scroll()` listeners before/on swap. | `180ms` / `280ms` | All 6 routes |

### 4.3 Initial-Load Stability Contract (Zero Jitter)
1. **No blocking preloader:** First frame renders immediately with `Geist Sans`/`Mono` self-hosted and stable dimensions.
2. **Synchronous `motion-ready`:** Keep the existing `<head>` inline script (and `astro:before-swap` hook) that gates hidden starting states before `<body>` paints.
3. **Fallback visibility:** If JS fails or `prefers-reduced-motion: reduce` is enabled, `.motion-ready` is not applied so every heading, card, and image stays `opacity: 1; transform: none`.
4. **No nested stagger conflicts:** Enforce single-level `data-animate="stagger"` ownership (fixes existing nesting in `stack.astro` and `achievements.astro`).
5. **Cleanup registry:** Expand `activeCleanups` in `scrollAnimations.ts` to dispose both `inView()` observers **and** `scroll()` parallax/progress listeners on every navigation.
6. **Above-the-fold rule:** Elements already inside the initial viewport on load never translate vertically down-and-up — they crossfade cleanly or settle immediately.

### 4.4 Mobile & Reduced-Motion Behavior
- **Mobile (`< 1024px`):**
  - Disable continuous scroll-scrub parallax (`scroll()`) on portrait/project images for smooth 60fps battery-friendly scrolling and zero iOS address-bar jitter.
  - Keep line-by-line mask reveals (shorter offset & `480ms` duration), compact scroll entrances (`y: 12px`), `2px` scroll progress bar, and animated tap/button states.
  - Keep header compact (`h-16`) with responsive mobile drawer (`aria-expanded`, smooth opacity/height reveal).
- **`prefers-reduced-motion: reduce`:**
  - All mask reveals, scroll entrances, parallax, progress rail animation, and View Transition keyframes render instantly at final visible state (`opacity: 1; transform: none`). Zero hidden content.

---

## 5. Page-by-Page Redesign Specification

### Global Shared Shell

#### A. Header (`src/components/layout/Header.astro`)
- **Preserves:** Circular profile photo (left), exact 6 nav links (`Home`, `Projects`, `Stack`, `Dashboard`, `Journey`, `Contact`) centered, `ThemeToggle` + mobile menu button (right), active indicators, `transition:persist`, no Blog link.
- **Refinements:**
  - Add scroll-reactive `is-compact` class when `window.scrollY > 48`: transitions smoothly `h-16 sm:h-20` → `h-14 sm:h-16`, subtly stronger frosted background (`bg-[var(--bg-page)]/92 backdrop-blur-md`), sharper bottom hairline.
  - Add a **2px scroll progress rail** (`#scroll-progress`) pinned to the bottom edge of the header (using `--color-accent`, `scaleX` driven by scroll progress).
  - Add animated underline/indicator refinement (`scaleX` + `--color-accent` dot/underline option — keeping minimal monochrome restraint).
  - Add explicit `width="40" height="40"` to the navbar avatar `<img>`.

#### B. Footer (`src/components/layout/Footer.astro`)
- **Inspiration adapted:** Constantin Dan's grounded, memorable closing beat — redesigned with original developer identity and high-contrast inverted band (`--color-footer-bg`).
- **Strictly preserves:** `Sanchit Marwah` identity and `GitHub`, `LinkedIn`, `Email` links; does **NOT** reintroduce `CSE 2025 - 2029 · © 2026`.
- **Structure (balanced, compact, memorable):**
  1. **Closing prompt row:** Subtle eyebrow `"HAVE AN IDEA OR OPPORTUNITY?"` + line-masked headline `"Let's build something meaningful."` alongside a crisp pill CTA `( Get in touch ↗ )` linking to `/contact` + pill `( Back to top ↑ )` button.
  2. **Coordinate bar** (single hairline-separated row): `Sanchit Marwah` left, `GitHub ↗`, `LinkedIn ↗`, `Email ↗` (animated underlines & directional arrow drift) right.
  3. **Architectural signature wordmark:** Oversized, subtle low-contrast full-width `"Sanchit Marwah"` clipped gently at the bottom edge of the footer band (`aria-hidden="true"`, pure visual anchor, responsive `clamp(...)`, zero overflow).
- **Note on Email link:** Defaults to existing `href` unless user approves switching Footer/Home email links to Gmail web compose (see Section 8).

---

### Page 1: Home (`src/pages/index.astro`, `/`)
Visual rhythm uses **alternating tonal chapters** instead of uniformly boxed cards:

1. **Hero (`#hero` — open `--bg-page` canvas):**
   - Keeps exact wording: `"HEY THERE, I'M"`, `"Sanchit Marwah."` (single line desktop, `font-semibold`), `"Computer Science Student & Web Developer."`, existing `PERSONAL_INFO.bio`, `View Projects ↓`, `Resume ↗`, GitHub icon, LinkedIn icon, and right-column portrait (`loading="eager"`, explicit `width`/`height`).
   - **Upgrades:** Line-by-line masked reveal on `"Sanchit Marwah."` (zero scramble, fast `680ms` settle); subtle scale-settle (`1.03→1`) + desktop-only restrained scroll parallax (`±14px`) inside portrait frame; hairline metadata rule accent beneath actions; arrow drift micro-interactions on buttons.
   - Portrait preserves grayscale → color hover transition and exact proportions.

2. **`/ 01` Engineering Mindset & Focus (`#philosophy` — subtle `--bg-band` full-bleed chapter):**
   - Removes heavy twin outer boxes; uses a **clean 12-column editorial split** separated by architectural hairlines:
     - Left (5 cols): Sticky mono index `/ 01`, uppercase label `Engineering Approach`, expressive `h2` (`"Building practical software grounded in solid fundamentals."`), and the two exact existing paragraphs.
     - Right (7 cols): `Current Focus Areas` headline + numbered `01`–`05` items structured as hairline-separated horizontal rows (no nested cards!) with crisp hover accent shift on the mono index number.
   - All exact existing wording preserved verbatim.

3. **`/ 02` Selected Projects (`#projects` — open `--bg-page` chapter):**
   - Header bar: `/ 02 Selected Projects` with line-masked display intro + animated-underline `View All Projects ↗`.
   - Upgraded `ProjectCard` showcase (alternating image left/right on `lg+` for editorial pacing — odd index image left, even index image right — with full description/tags/links intact and restrained inner-image parallax on desktop).

4. **`/ 03` Skills & Technologies (`#skills` — subtle `--bg-band` chapter):**
   - Removes the single giant wrapping box around all 3 skill categories.
   - Displays `Technical Stack & Workflow` + `Explore Full Stack Details ↗` above **3 crisp hairline-topped architectural columns** (`Frontend`, `Backend & Services`, `Tools`) with existing `TechIcon` chips on clean `--color-surface` pills that gently lift on hover.

5. **`/ 04` Current Journey (`#journey` — open `--bg-page` chapter):**
   - Header bar: `/ 04 Current Journey` + `View Complete Journey Details ↗`.
   - Clean 12-col split: left sticky summary (`Academic & Development Milestones` + existing description); right vertical animated timeline track (`--color-accent` fill draw on scroll) with existing `VERIFIED_EDUCATION` nodes and crisp typographic spacing (no heavy enclosing outer card).

6. **`/ 05` Contact & Connect (`#contact` — subtle `--bg-band` chapter leading into inverted Footer):**
   - Keeps exact left column (`"Let's build something meaningful."`, exact copy, Direct Email / GitHub Activity / Professional Profile rows) and right column (`<ContactForm client:load />`).
   - Refines direct channel rows with crisp animated arrows, hairline borders, and subtle accent hover highlight.

---

### Page 2: Projects (`src/pages/projects.astro`, `/projects`)
- **Preserves:** Exact `PageHeader` copy (`"Things I've been building."`) and all 3 `VERIFIED_PROJECTS` with exact titles, Problem/Solution copy, roles/types, tags, links, GitHub repos, and screenshots.
- **Refinements:**
  - `PageHeader` gets line-by-line masked reveal + subtle scroll-ready index metadata (e.g., `03 Verified Projects` derived dynamically from `VERIFIED_PROJECTS.length` — factual, zero invented metrics).
  - Alternating left/right media showcase layout on desktop (`reverse={index % 2 === 1}`), single-column stacked image-top on mobile.
  - Remove unused `stagger-${index + 1}` CSS class so Motion owns stagger cleanly.
  - Restrained inner-image parallax on desktop + crisp hover scale (`1.02`) + animated underline on `Live Site ↗` and `Repository ↗`.

---

### Page 3: Stack (`src/pages/stack.astro`, `/stack`; `/skills` 301 preserved)
- **Preserves:** Exact `PageHeader` copy (`"Tools behind my work."`), all 3 categories (`Frontend`, `Backend & Services`, `Tools`), all 12 technologies with `TechIcon`, and factual technology counts (`items.length`).
- **Refinements:**
  - Fix nested `data-animate="stagger"` so each category row animates cleanly once (category heading fades left/up, tiles stagger subtly inside).
  - Upgrade layout to structured architectural rows: sticky category title + mono count on left (3 cols), spacious responsive tile grid on right (9 cols) with crisp hover border/icon lift and subtle mono index beneath each category.

---

### Page 4: Dashboard (`src/pages/github.astro`, `/github`; `/dashboard` alias preserved)
- **Preserves 100% of:** `GithubDashboard.tsx` logic, `/api/contributions.json` serverless endpoint, `process.env.GITHUB_TOKEN`, Asia/Kolkata date range, `padWeeks` alignment, 5-minute `sessionStorage` cache (`gh_data_Sanchit0307_v3`), bundled fallback snapshot, language bar, contribution heatmap colors/tooltips, and top 6 repo cards.
- **Refinements:**
  - `PageHeader` receives masked reveal (optionally standardize `"My Github dashboard."` → `"My GitHub dashboard."` pending approval).
  - Align card surfaces, borders, radii, and hover border accent (`--color-border-strong`) purely via CSS tokens — **zero edits** to fetching, caching, parsing, or heatmap color palette.
  - Add crisp arrow micro-motion (`↗`) on repo cards and profile links.

---

### Page 5: Journey (`src/pages/achievements.astro`, `/achievements`; `/journey` alias preserved)
- **Preserves:** All existing content in `achievements.astro` (`Academic Foundations`, `Technical Platform Releases`, `Ongoing Milestones`) AND keeps `src/pages/journey.astro` functional.
- **Refinements:**
  - Fix nested `data-animate="stagger"` in `achievements.astro` and remove conflicting `animate-fade-in` from `journey.astro`.
  - Give `achievements.astro` stronger architectural pacing: hairline-separated sections (`/ 01`, `/ 02`), full `max-w-5xl` balanced grid (instead of cramped `max-w-4xl` 3-col cards), animated `↗` arrows on live deployment links, and calm teal status indicator on `Ongoing Milestones`.
  - Upgrade `journey.astro` with the same animated vertical scroll-drawn `data-timeline-track` (`--color-accent`) used on Home.
  - *(URL discrepancy between `achievements.astro` and `siteData.ts` is flagged for user approval before changing any href.)*

---

### Page 6: Contact (`src/pages/contact.astro`, `/contact`)
- **Preserves 100% of:** Exact `PageHeader` copy, direct Gmail Web Compose link (`https://mail.google.com/mail/?view=cm&fs=1...` with `To`, `Subject: General Enquiry`, `Body: Hello Sanchit,`), `Copy Email` button, GitHub/LinkedIn/Resume buttons, and `ContactForm.tsx` (exact 5 purposes, validation rules, Gmail draft opening, truthful draft confirmation, popup-blocked fallback, copy fallback, mailto fallback, and `"Send Message ↗"` label).
- **Refinements:**
  - `PageHeader` line-masked reveal.
  - Direct email headline gains crisp animated underline (`scaleX` draw) + arrow drift (`↗`).
  - Subtle focus/hover polish on form inputs & `"Send Message ↗"` button (consistent `--ease-ui`, `--color-accent` subtle focus ring option or clean ink ring).
  - Verify `Copy Email` button resets cleanly on Astro View Transition navigation.

---

## 6. Component Architecture & File Impact Plan

### New Reusable Components / Utilities
| File | Purpose |
| --- | --- |
| `src/components/ui/SectionHeading.astro` | Shared editorial chapter header: mono index (`/ 01`), label, optional `h2` with line-mask markup, optional right-aligned link with animated underline + arrow drift. |
| `src/components/ui/RevealText.astro` | Accessible line-by-line masked reveal wrapper (`overflow-hidden` clip + inner sliding span). Screen readers always read clean single text; CSS fallback guarantees visibility if JS fails. |

### Existing Files to Modify (in later phases)
| File | Scope of Change |
| --- | --- |
| `src/styles/global.css` | Add refined color tokens (`--bg-band`, `--color-accent`, `--color-footer-*`), motion tokens (`--ease-*`, `--dur-*`), `tabular-nums`, animated underline helper (`.link-underline`), arrow drift utility (`.arrow-shift`), line-mask CSS rules, scroll-progress bar styles, compact header styles. |
| `src/scripts/scrollAnimations.ts` | Add `RevealText` line-mask reveals, restrained desktop `scroll()` parallax, `#scroll-progress` `scaleX` binding, compact header scroll sentinel, timeline node stagger, full cleanup registry (`activeCleanups`) for View Transitions. |
| `src/layouts/BaseLayout.astro` | Ensure scroll-progress element integration, clean `astro:before-swap` / `astro:page-load` hooks, preserve theme script and synchronous `motion-ready`. |
| `src/components/layout/Header.astro` | Compact-on-scroll styling, `#scroll-progress` rail, avatar `width`/`height`, refined animated nav underline. |
| `src/components/layout/Footer.astro` | Grounded high-contrast closing CTA band, Back-to-top button, animated link underlines, oversized decorative signature wordmark. |
| `src/components/ui/PageHeader.astro` | Upgrade to `RevealText` line-mask reveal, consistent `clamp()` display scale, optional factual mono meta tag. |
| `src/components/ui/ProjectCard.astro` | Optional `reverse?: boolean` prop for alternating layout, inner-image parallax hook (`data-parallax-media`), explicit `width`/`height` safety, refined border/arrow micro-interactions. |
| `src/pages/index.astro` | Alternating tonal chapters, open editorial layouts replacing boxy cards, `SectionHeading` + `RevealText`, hero portrait parallax hook, explicit portrait `width`/`height`. |
| `src/pages/projects.astro` | Alternating `ProjectCard` layout, remove unused `stagger-*` classes, factual project count meta. |
| `src/pages/stack.astro` | Fix nested `data-animate="stagger"`, refine architectural row layout and tile hover states. |
| `src/pages/achievements.astro` | Fix nested `data-animate="stagger"`, widen balanced container, add animated link arrows. |
| `src/pages/journey.astro` | Remove conflicting `animate-fade-in`, add animated `data-timeline-track`. |
| `src/pages/contact.astro` | Animated underline on Gmail link, subtle spacing alignment with updated `PageHeader`. |
| `src/components/ui/ContactForm.tsx` | **Visual polish only** (button arrow drift, consistent transition timing) — zero logic/validation/Gmail changes. |
| `src/components/ui/GithubDashboard.tsx` | **Optional subtle token/hover polish only** — zero logic/API/cache/heatmap changes. |

### Protected Files (Do NOT Modify)
- `src/pages/api/contributions.json.ts`
- `src/data/contributions-fallback.json`
- `src/data/siteData.ts` *(unless user explicitly approves URL/wording reconciliation)*
- `astro.config.mjs`
- `package.json` / `package-lock.json`
- `src/components/layout/ThemeToggle.tsx` *(already rock-solid; only restyle if needed via shared classes)*
- `public/images/*`, `public/resume.pdf`, `public/favicon.svg`
- Old portfolio repository

---

## 7. Performance, Accessibility & Verification Standards
- **Performance:** Zero new npm packages; zero videos/WebGL canvases; GPU-composited properties only (`transform`, `opacity`); `will-change` applied only transiently on animating items or removed after reveal (`is-revealed`).
- **CLS:** Explicit `width`/`height` or aspect ratios on portrait, navbar avatar, and project screenshots; synchronous `motion-ready` and theme scripts in `<head>`.
- **Accessibility:** WCAG AA contrast (`≥ 4.5:1` for body text, `≥ 3:1` for large text) verified in both light and dark modes; semantic landmark hierarchy; visible `:focus-visible` outlines using `--color-primary`/`--color-accent`; `aria-hidden="true"` on decorative indices, parallax tracks, and footer wordmark; full `prefers-reduced-motion: reduce` support.
- **Responsive:** Verified at `1440×900` (desktop), `1024×768` (compact desktop/tablet landscape), `768×1024` (tablet), and `390×844` (mobile) with zero horizontal overflow.

---

## 8. Decisions Requiring User Approval Before Phase 1
1. **Signature accent color:** Approve **Mineral Teal** (`#0F766E` light / `#2DD4BF` dark) — or prefer **pure monochrome** (no color accent) / **muted cobalt** (`#1D4ED8` light / `#60A5FA` dark)?
2. **Project URL reconciliation:** Confirm which live URLs are canonical (currently `siteData.ts` and `achievements.astro` link to different deployments for *Delhi NCR Complaint Portal* and *Annagati*).
3. **Email link consistency:** Keep `mailto:` on `Footer.astro` and Home `#contact` card, or align them to the same Gmail web compose URL used on `/contact`?
4. **Inverted closing footer:** Approve the grounded dark footer band (`#111110` in light mode, `#070708` in dark mode) with oversized subtle `"Sanchit Marwah"` wordmark and `Back to top ↑` pill?
5. **Small wording tweaks:**
   - `"My Github dashboard."` → `"My GitHub dashboard."` (`github.astro` & `dashboard.astro`).
   - Verify `"first-year Computer Science and Engineering student"` in `index.astro` is still how you want to be described.
   - Confirm whether `/achievements` and `/journey` should stay distinct pages or keep their current routing/content.
6. **Alternating `ProjectCard` layout:** Approve alternating image-left / image-right on desktop (`lg+`) for editorial pacing, or keep all images on the left?
