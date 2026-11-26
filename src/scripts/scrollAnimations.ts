import { inView, animate } from 'motion';

// Maintain observer cleanup callbacks to avoid duplicate observers across View Transitions
let activeCleanups: Array<() => void> = [];

export function initScrollAnimations() {
  if (typeof window === 'undefined') return;

  // Clean up existing observers from previous navigations
  activeCleanups.forEach((cleanup) => cleanup());
  activeCleanups = [];

  // Respect user preference for reduced motion
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    document.documentElement.classList.remove('motion-ready');
    document.querySelectorAll<HTMLElement>('[data-animate], [data-animate-item], [data-hero-animate], [data-hero-portrait]').forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.classList.add('is-revealed');
    });
    return;
  }

  // Ensure motion-ready class is present
  document.documentElement.classList.add('motion-ready');

  // Helper: check if element is already within the visible viewport on mount
  const isElementInInitialViewport = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.88 && rect.bottom > 0;
  };

  // 1. Hero Staggered Entrance (on homepage)
  const heroElements = document.querySelectorAll<HTMLElement>('[data-hero-animate]');
  if (heroElements.length > 0) {
    heroElements.forEach((el, index) => {
      if (el.classList.contains('is-revealed')) {
        el.style.opacity = '';
        el.style.transform = '';
        return;
      }
      animate(
        el,
        { opacity: [0, 1], y: [10, 0] },
        {
          duration: 0.5,
          delay: 0.04 + index * 0.06,
          easing: [0.16, 1, 0.3, 1],
        }
      ).finished.then(() => {
        el.classList.add('is-revealed');
        el.style.opacity = '';
        el.style.transform = '';
      });
    });
  }

  // 2. Portrait refined reveal
  const portrait = document.querySelector<HTMLElement>('[data-hero-portrait]');
  if (portrait && !portrait.classList.contains('is-revealed')) {
    animate(
      portrait,
      { opacity: [0, 1], scale: [0.99, 1], y: [8, 0] },
      {
        duration: 0.55,
        delay: 0.08,
        easing: [0.16, 1, 0.3, 1],
      }
    ).finished.then(() => {
      portrait.classList.add('is-revealed');
      portrait.style.opacity = '';
      portrait.style.transform = '';
    });
  }

  // 3. Scroll-triggered fade-up sections
  const fadeUpElements = document.querySelectorAll<HTMLElement>('[data-animate="fade-up"]:not(.is-revealed)');
  fadeUpElements.forEach((el) => {
    if (isElementInInitialViewport(el)) {
      // Element is already in view on initial load: reveal smoothly without vertical jumping
      animate(
        el,
        { opacity: [0, 1] },
        { duration: 0.35, easing: [0.16, 1, 0.3, 1] }
      ).finished.then(() => {
        el.classList.add('is-revealed');
        el.style.opacity = '';
        el.style.transform = '';
      });
      return;
    }

    const stop = inView(
      el,
      () => {
        animate(
          el,
          { opacity: [0, 1], y: [18, 0] },
          { duration: 0.55, easing: [0.16, 1, 0.3, 1] }
        ).finished.then(() => {
          el.classList.add('is-revealed');
          el.style.opacity = '';
          el.style.transform = '';
        });
      },
      { margin: '0px 0px -40px 0px' }
    );
    activeCleanups.push(stop);
  });

  // 4. Staggered containers & card groups (Project cards, skills, timeline entries, stats)
  const staggerContainers = document.querySelectorAll<HTMLElement>('[data-animate="stagger"]:not(.is-revealed)');
  staggerContainers.forEach((container) => {
    if (isElementInInitialViewport(container)) {
      // Already in viewport on page load: reveal items smoothly without jarring displacement
      const items = container.querySelectorAll<HTMLElement>('[data-animate-item]:not(.is-revealed)');
      if (items.length > 0) {
        items.forEach((item, index) => {
          const delay = Math.min(index * 0.04, 0.2);
          animate(
            item,
            { opacity: [0, 1] },
            { duration: 0.35, delay, easing: [0.16, 1, 0.3, 1] }
          ).finished.then(() => {
            item.classList.add('is-revealed');
            item.style.opacity = '';
            item.style.transform = '';
          });
        });
      }
      container.classList.add('is-revealed');
      return;
    }

    const stop = inView(
      container,
      () => {
        const items = container.querySelectorAll<HTMLElement>('[data-animate-item]:not(.is-revealed)');
        if (items.length > 0) {
          items.forEach((item, index) => {
            const delay = Math.min(index * 0.06, 0.3);
            animate(
              item,
              { opacity: [0, 1], y: [16, 0], scale: [0.99, 1] },
              { duration: 0.5, delay, easing: [0.16, 1, 0.3, 1] }
            ).finished.then(() => {
              item.classList.add('is-revealed');
              item.style.opacity = '';
              item.style.transform = '';
            });
          });
        }
        container.classList.add('is-revealed');
      },
      { margin: '0px 0px -50px 0px' }
    );
    activeCleanups.push(stop);
  });

  // 5. Timeline Track Progress Animation
  const timelineTracks = document.querySelectorAll<HTMLElement>('[data-timeline-track]');
  timelineTracks.forEach((track) => {
    const stop = inView(
      track,
      () => {
        animate(
          track,
          { scaleY: [0, 1] },
          { duration: 0.7, easing: [0.16, 1, 0.3, 1] }
        );
      },
      { margin: '0px 0px -40px 0px' }
    );
    activeCleanups.push(stop);
  });

  // 6. Smooth anchor scrolling for in-page hashes only (avoids cross-page scroll jumps)
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', hash);
      }
    });
  });
}
