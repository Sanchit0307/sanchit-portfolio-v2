import { inView, animate, scroll } from 'motion';

interface StyleSnapshot {
  opacity: string;
  transform: string;
  willChange: string;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const ORIGINAL_STYLES = new WeakMap<HTMLElement, StyleSnapshot>();

let activeCleanups: Array<() => void> = [];
let initializedForPath: string | null = null;
let reducedMotionMql: MediaQueryList | null = null;
let desktopParallaxMql: MediaQueryList | null = null;
let scrollRafId: number | null = null;

/**
 * Snapshot only the inline properties that our animation code may touch so
 * completion and error fallbacks never strip unrelated component styles.
 */
function snapshotInlineStyles(el: HTMLElement) {
  if (!ORIGINAL_STYLES.has(el)) {
    ORIGINAL_STYLES.set(el, {
      opacity: el.style.opacity,
      transform: el.style.transform,
      willChange: el.style.willChange,
    });
  }
}

/**
 * Restore only the inline properties we snapshotted prior to animating.
 */
function restoreInlineStyles(el: HTMLElement) {
  const snap = ORIGINAL_STYLES.get(el);
  if (!snap) return;
  el.style.opacity = snap.opacity;
  el.style.transform = snap.transform;
  el.style.willChange = snap.willChange;
  ORIGINAL_STYLES.delete(el);
}

/**
 * Safely finalize an animated element into its visible resting state
 * without disturbing unrelated inline styles or transforms.
 */
function markRevealed(el: HTMLElement) {
  el.classList.remove('reveal-pending');
  el.classList.add('is-revealed');
  restoreInlineStyles(el);
}

function trackAnimation(el: HTMLElement, run: () => { finished: Promise<unknown>; stop?: () => void }) {
  snapshotInlineStyles(el);
  try {
    const controls = run();
    let stopped = false;

    const cleanup = () => {
      if (stopped) return;
      stopped = true;
      try {
        controls.stop?.();
      } catch {
        // Ignore teardown errors from finished/cancelled Web Animations
      }
      restoreInlineStyles(el);
    };

    activeCleanups.push(cleanup);

    controls.finished
      .then(() => {
        if (!stopped) {
          stopped = true;
          markRevealed(el);
        }
      })
      .catch(() => {
        markRevealed(el);
      });
  } catch {
    // Failure fallback: ensure content is never stuck hidden
    markRevealed(el);
  }
}

function isInInitialViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
}

/**
 * Dispose all active observers, scroll listeners, event listeners,
 * and running animation instances. Safe to call repeatedly.
 */
export function cleanupScrollAnimations() {
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId);
    scrollRafId = null;
  }

  const cleanups = activeCleanups;
  activeCleanups = [];
  for (const fn of cleanups) {
    try {
      fn();
    } catch {
      // Continue tearing down remaining listeners
    }
  }

  // Ensure no element remains orphaned in a pending hidden state across swaps
  if (typeof document !== 'undefined') {
    document.querySelectorAll<HTMLElement>('.reveal-pending').forEach((el) => {
      markRevealed(el);
    });
  }

  initializedForPath = null;
}

function revealPassedPending() {
  const pending = document.querySelectorAll<HTMLElement>('.reveal-pending');
  if (pending.length === 0) return;

  const viewportThreshold = window.innerHeight * 0.96;
  pending.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < viewportThreshold) {
      markRevealed(el);
      const staggerParent = el.closest<HTMLElement>('[data-animate="stagger"]');
      if (staggerParent) staggerParent.classList.add('is-revealed');
      const lineParent = el.closest<HTMLElement>('[data-reveal-lines]');
      if (lineParent) lineParent.classList.add('is-revealed');
    }
  });
}

function setupScrollChrome() {
  const header = document.getElementById('main-header');
  const progressBar = document.getElementById('scroll-progress');

  const update = () => {
    scrollRafId = null;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (header) {
      header.classList.toggle('is-compact', scrollY > 48);
    }

    if (progressBar) {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (maxScroll <= 10) {
        progressBar.classList.remove('is-active');
        progressBar.style.transform = 'scaleX(0)';
      } else {
        const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
        progressBar.classList.add('is-active');
        progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    }

    // Safety net: reveal any pending elements currently in view or skipped above viewport
    revealPassedPending();
  };

  const onScrollOrResize = () => {
    if (scrollRafId !== null) return;
    scrollRafId = window.requestAnimationFrame(update);
  };

  // Sync immediately for current scroll position (including back/forward restoration)
  update();

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  activeCleanups.push(() => {
    window.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
  });
}

function setupReducedMotionListener() {
  if (!reducedMotionMql) {
    reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
  }

  const onChange = () => {
    cleanupScrollAnimations();
    initScrollAnimations();
  };

  reducedMotionMql.addEventListener('change', onChange);
  activeCleanups.push(() => {
    reducedMotionMql?.removeEventListener('change', onChange);
  });
}

function setupDesktopParallax() {
  if (!desktopParallaxMql) {
    desktopParallaxMql = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
  }

  const bind = () => {
    if (!desktopParallaxMql?.matches) return;

    const parallaxEls = document.querySelectorAll<HTMLElement>('[data-parallax-media]');
    parallaxEls.forEach((el) => {
      const container = el.closest<HTMLElement>('[data-parallax-container]') || el.parentElement || el;
      const rangeAttr = Number(el.getAttribute('data-parallax-range'));
      const range = Number.isFinite(rangeAttr) && rangeAttr > 0 ? rangeAttr : 12;

      snapshotInlineStyles(el);
      try {
        const stop = scroll(
          animate(
            el,
            { y: [-range, range] },
            { ease: 'linear' }
          ),
          {
            target: container,
            offset: ['start end', 'end start'],
          }
        );
        activeCleanups.push(() => {
          try {
            stop();
          } catch {
            // Ignore scroll teardown issues
          }
          restoreInlineStyles(el);
        });
      } catch {
        restoreInlineStyles(el);
      }
    });
  };

  bind();

  const onViewportChange = () => {
    cleanupScrollAnimations();
    initScrollAnimations();
  };

  desktopParallaxMql.addEventListener('change', onViewportChange);
  activeCleanups.push(() => {
    desktopParallaxMql?.removeEventListener('change', onViewportChange);
  });
}

function setupSmoothHashLinks() {
  const anchors = document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');
  anchors.forEach((anchor) => {
    const onClick = (e: Event) => {
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        history.pushState(null, '', hash);
      }
    };
    anchor.addEventListener('click', onClick);
    activeCleanups.push(() => anchor.removeEventListener('click', onClick));
  });
}

function revealAllImmediately() {
  document
    .querySelectorAll<HTMLElement>(
      '[data-animate], [data-animate-item], [data-hero-animate], [data-hero-portrait], [data-reveal-lines], [data-reveal-line]'
    )
    .forEach((el) => {
      el.classList.remove('reveal-pending');
      el.classList.add('is-revealed');
      restoreInlineStyles(el);
    });
}

/**
 * Initialize scroll reveals, masked line headings, restrained desktop parallax,
 * scroll progress rail, and compact header behavior.
 * Safe to invoke once per page load; duplicate calls for the same route are ignored
 * until cleanupScrollAnimations() runs before the next navigation.
 */
export function initScrollAnimations() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const pageKey = `${window.location.pathname}${window.location.search}`;
  if (initializedForPath === pageKey) return;

  cleanupScrollAnimations();
  initializedForPath = pageKey;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setupScrollChrome();
  setupSmoothHashLinks();
  setupReducedMotionListener();

  if (prefersReduced) {
    revealAllImmediately();
    return;
  }

  // 1. Initial-viewport Hero & Portrait items stay immediately visible (never hidden)
  document
    .querySelectorAll<HTMLElement>('[data-hero-animate], [data-hero-portrait]')
    .forEach((el) => {
      el.classList.add('is-revealed');
    });

  // 2. Line-by-Line Masked Heading Reveals
  document
    .querySelectorAll<HTMLElement>('[data-reveal-lines]:not(.is-revealed)')
    .forEach((container) => {
      const lines = container.querySelectorAll<HTMLElement>('[data-reveal-line]');
      if (lines.length === 0) {
        container.classList.add('is-revealed');
        return;
      }

      const baseDelay = Math.max(0, Number(container.getAttribute('data-reveal-delay')) || 0);

      // Keep initial-viewport headings immediately readable without hiding them
      if (isInInitialViewport(container)) {
        lines.forEach((line) => markRevealed(line));
        container.classList.add('is-revealed');
        return;
      }

      lines.forEach((line) => line.classList.add('reveal-pending'));

      try {
        const stop = inView(
          container,
          () => {
            lines.forEach((line, index) => {
              trackAnimation(line, () =>
                animate(
                  line,
                  { y: ['105%', '0%'] },
                  {
                    duration: 0.68,
                    delay: baseDelay + Math.min(index * 0.07, 0.28),
                    ease: EDITORIAL_EASE,
                  }
                )
              );
            });
            container.classList.add('is-revealed');
          },
          { margin: '0px 0px -48px 0px' }
        );
        activeCleanups.push(stop);
      } catch {
        lines.forEach((line) => markRevealed(line));
        container.classList.add('is-revealed');
      }
    });

  // 3. Scroll-triggered Fade-Up Sections
  document
    .querySelectorAll<HTMLElement>('[data-animate="fade-up"]:not(.is-revealed)')
    .forEach((el) => {
      // Never hide content already inside the initial viewport
      if (isInInitialViewport(el)) {
        markRevealed(el);
        return;
      }

      el.classList.add('reveal-pending');

      try {
        const stop = inView(
          el,
          () => {
            trackAnimation(el, () =>
              animate(
                el,
                { opacity: [0, 1], y: [18, 0] },
                { duration: 0.56, ease: EDITORIAL_EASE }
              )
            );
          },
          { margin: '0px 0px -40px 0px' }
        );
        activeCleanups.push(stop);
      } catch {
        markRevealed(el);
      }
    });

  // 4. Staggered Containers (skip nested stagger groups owned by an outer stagger)
  document
    .querySelectorAll<HTMLElement>('[data-animate="stagger"]:not(.is-revealed)')
    .forEach((container) => {
      const directItems = Array.from(
        container.querySelectorAll<HTMLElement>('[data-animate-item]:not(.is-revealed)')
      ).filter((item) => item.closest('[data-animate="stagger"]') === container);

      if (directItems.length === 0) {
        container.classList.add('is-revealed');
        return;
      }

      if (isInInitialViewport(container)) {
        directItems.forEach((item) => markRevealed(item));
        container.classList.add('is-revealed');
        return;
      }

      directItems.forEach((item) => item.classList.add('reveal-pending'));

      try {
        const stop = inView(
          container,
          () => {
            directItems.forEach((item, index) => {
              const delay = Math.min(index * 0.06, 0.3);
              trackAnimation(item, () =>
                animate(
                  item,
                  { opacity: [0, 1], y: [16, 0], scale: [0.99, 1] },
                  { duration: 0.52, delay, ease: EDITORIAL_EASE }
                )
              );
            });
            container.classList.add('is-revealed');
          },
          { margin: '0px 0px -50px 0px' }
        );
        activeCleanups.push(stop);
      } catch {
        directItems.forEach((item) => markRevealed(item));
        container.classList.add('is-revealed');
      }
    });

  // 5. Timeline Track Progress Animation
  document
    .querySelectorAll<HTMLElement>('[data-timeline-track]')
    .forEach((track) => {
      if (isInInitialViewport(track)) return;
      try {
        const stop = inView(
          track,
          () => {
            trackAnimation(track, () =>
              animate(track, { scaleY: [0, 1] }, { duration: 0.78, ease: EDITORIAL_EASE })
            );
          },
          { margin: '0px 0px -40px 0px' }
        );
        activeCleanups.push(stop);
      } catch {
        restoreInlineStyles(track);
      }
    });

  // 6. Restrained Desktop-Only Scroll Parallax
  setupDesktopParallax();
}
