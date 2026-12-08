/* The year in the footer, and the sticky nav bar. */

(() => {
  'use strict';

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // The sticky nav stays out of the way while the title or inline nav is visible.
  // While the page is locked it is hidden by the stylesheet, so there is
  // nothing extra to do here.
  const topbar = document.getElementById('topbar');
  const titleBand = document.querySelector('.band--title');
  const inlineNav = document.getElementById('section-navigation');
  if (topbar && titleBand && inlineNav) {
    const visible = new Set([titleBand]);
    const showTopbar = () => topbar.classList.toggle('is-visible', visible.size === 0);
    if (window.IntersectionObserver) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        showTopbar();
      });
      observer.observe(titleBand);
      observer.observe(inlineNav);
    } else {
      const onScroll = () => {
        const nav = inlineNav.getBoundingClientRect();
        const navVisible = nav.bottom >= 0 && nav.top <= window.innerHeight;
        topbar.classList.toggle('is-visible', window.scrollY > titleBand.offsetHeight && !navVisible);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    }
  }

})();
