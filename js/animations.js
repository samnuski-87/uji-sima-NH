/**
 * SIMA NH Motion Layer v1.0
 * GSAP 3.15 + ScrollTrigger: reveal headings word-by-word on scroll.
 * Motion 14: card entrances, hover/focus, and modal entrances.
 * Lenis 1.3: gentle desktop-only wheel smoothing, synchronized with ScrollTrigger.
 *
 * The underlying SIMA NH data flow is untouched. Missing/CDN-blocked libraries
 * degrade to the original static UI. Never animate user input or table rows.
 */
(() => {
  'use strict';

  const MOTION_URL = 'https://cdn.jsdelivr.net/npm/motion@14.14.0/+esm';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineDesktop = window.matchMedia('(min-width: 960px) and (pointer: fine)');
  const content = document.getElementById('content');
  let motion = null;
  let observer = null;
  let lenis = null;
  let lenisTicker = null;
  let refreshTimer = null;
  let renderFrame = 0;
  let pageTweens = [];
  let pageTriggers = [];
  let activeAnimations = [];
  let hoverCard = null;

  const hasGsap = () => Boolean(window.gsap && window.ScrollTrigger);
  const allowed = () => !reduced.matches && !document.hidden;
  const safeAnimate = (element, keyframes, options) => {
    if (!motion || !allowed() || !element?.isConnected) return null;
    try {
      const a = motion(element, keyframes, options);
      // Retain a bounded list for cancellation when DOM is re-rendered.
      activeAnimations.push(a);
      if (activeAnimations.length > 220) activeAnimations.splice(0, 100);
      return a;
    } catch (error) { console.info('[SIMA animasi] Motion:', error.message); return null; }
  };

  function clearPageAnimations() {
    if (observer) { observer.disconnect(); observer = null; }
    pageTriggers.forEach(trigger => { try { trigger.kill(); } catch {} });
    pageTweens.forEach(tween => { try { tween.kill(); } catch {} });
    activeAnimations.forEach(animation => { try { animation.cancel(); } catch {} });
    pageTriggers = []; pageTweens = []; activeAnimations = []; hoverCard = null;
    // A refresh on the same DOM (e.g. when Motion finishes importing)
    // must restore text before splitting again, otherwise a killed GSAP
    // tween could leave a heading in its initial invisible position.
    content?.querySelectorAll('[data-sima-words]').forEach(heading => {
      heading.textContent = heading.getAttribute('aria-label') || heading.textContent;
      heading.removeAttribute('aria-label');
      heading.removeAttribute('data-sima-words');
      heading.classList.remove('sima-word-heading');
    });
  }

  // Split only plain-text headings, never titles containing icons or interactive HTML.
  function splitWords(heading) {
    if (heading.children.length || heading.dataset.simaWords || !heading.textContent?.trim()) return [];
    const original = heading.textContent.trim();
    if (original.length > 160) return [];
    const fragments = original.match(/\S+|\s+/gu) || [];
    if (fragments.filter(s => !/^\s+$/u.test(s)).length > 20) return [];
    const fragment = document.createDocumentFragment();
    const words = [];
    fragments.forEach(text => {
      if (/^\s+$/u.test(text)) { fragment.appendChild(document.createTextNode(text)); return; }
      const mask = document.createElement('span'); mask.className = 'sima-word-mask'; mask.setAttribute('aria-hidden', 'true');
      const word = document.createElement('span'); word.className = 'sima-word'; word.textContent = text;
      mask.appendChild(word); fragment.appendChild(mask); words.push(word);
    });
    if (!words.length) return [];
    heading.dataset.simaWords = '1'; heading.classList.add('sima-word-heading');
    heading.setAttribute('aria-label', original);
    heading.replaceChildren(fragment);
    return words;
  }

  function animateHeadings(root) {
    if (!hasGsap() || !allowed()) return;
    const { gsap, ScrollTrigger } = window;
    root.querySelectorAll('.page-head h1, .hello h1, .card-h h2, h4.sec').forEach(heading => {
      const words = splitWords(heading);
      if (!words.length) return;
      gsap.set(words, { yPercent: 105, opacity: 0 });
      const tween = gsap.to(words, {
        yPercent: 0, opacity: 1, duration: .68, stagger: .055,
        ease: 'power3.out', paused: true, clearProps: 'transform,opacity'
      });
      pageTweens.push(tween);
      const trigger = ScrollTrigger.create({
        trigger: heading, start: 'top 93%', once: true,
        onEnter: () => tween.play()
      });
      pageTriggers.push(trigger);
    });
    ScrollTrigger.refresh();
  }

  function animateCards(root) {
    if (!motion || !allowed()) return;
    const nodes = Array.from(root.querySelectorAll('.card, .stat, .ocard, .list-card, .alert'))
      .filter(el => !el.closest('.modal, .dialog') && el.getBoundingClientRect().height > 0)
      .slice(0, 100);
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window)) return;
    let seen = 0;
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer?.unobserve(entry.target);
        const delay = Math.min((seen++ % 4) * .055, .165);
        safeAnimate(entry.target,
          { opacity: [0, 1], y: [14, 0] },
          { duration: .46, delay, ease: [0.22, 1, 0.36, 1] });
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .04 });
    nodes.forEach(node => observer.observe(node));
  }

  function pageRendered({ soft = false } = {}) {
    window.cancelAnimationFrame(renderFrame);
    renderFrame = window.requestAnimationFrame(() => {
      clearPageAnimations();
      if (!content || !content.isConnected || document.getElementById('app')?.hidden) return;
      // A filter rerender can replace a focused input; do not flash the form.
      if (!soft) { animateHeadings(content); animateCards(content); }
      window.ScrollTrigger?.refresh();
    });
  }

  function loginRendered(view = 'loginView') {
    if (!allowed()) return;
    const root = document.getElementById(view);
    if (!root || root.hidden) return;
    if (hasGsap()) {
      const nodes = root.querySelectorAll('.brand-row, .ayat, .ayat-tr, .login-hero h1');
      window.gsap.fromTo(nodes, { opacity: 0, y: 13 }, {
        opacity: 1, y: 0, duration: .65, stagger: .09, ease: 'power2.out', overwrite: true
      });
    }
    const card = root.querySelector('.login-card');
    if (card) safeAnimate(card, { opacity: [0, 1], y: [20, 0] }, { duration: .55, ease: [0.22, 1, 0.36, 1] });
  }

  function overlayOpened(id) {
    syncLenisPause();
    const panel = document.querySelector(`#${id}:not([hidden]) .m-card`);
    if (!panel) return;
    const animation = safeAnimate(panel,
      { opacity: [0, 1], y: [14, 0], scale: [.985, 1] },
      { duration: .28, ease: [0.22, 1, 0.36, 1] });
    void animation;
  }

  function syncLenisPause() {
    if (!lenis) return;
    const overlayVisible = ['modal', 'dialog', 'sheet'].some(id => !document.getElementById(id)?.hidden);
    if (overlayVisible || document.body.classList.contains('noscroll')) lenis.stop();
    else lenis.start();
  }

  function killLenis() {
    if (lenisTicker && window.gsap) window.gsap.ticker.remove(lenisTicker);
    lenisTicker = null;
    if (lenis) { try { lenis.destroy(); } catch {} lenis = null; }
  }

  function initLenis() {
    killLenis();
    if (!allowed() || !fineDesktop.matches || !window.Lenis) return;
    try {
      lenis = new window.Lenis({
        duration: 1.02, smoothWheel: true, syncTouch: false,
        autoRaf: !window.gsap, allowNestedScroll: true, anchors: true
      });
      if (hasGsap()) lenis.on('scroll', window.ScrollTrigger.update);
      if (window.gsap) {
        lenisTicker = time => lenis?.raf(time * 1000);
        window.gsap.ticker.add(lenisTicker);
        window.gsap.ticker.lagSmoothing(0);
      }
      syncLenisPause();
    } catch (error) {
      console.info('[SIMA animasi] Lenis tidak tersedia:', error.message);
      killLenis();
    }
  }

  function delegatedHover(event, inside) {
    if (!motion || !allowed() || !fineDesktop.matches || !content) return;
    const card = event.target?.closest?.('.card, .stat, .ocard');
    if (!card || !content.contains(card) || card.contains(event.relatedTarget)) return;
    if (card.querySelector('input:focus, textarea:focus, select:focus')) return;
    // Independent scale avoids fighting Motion's y translation on entry.
    safeAnimate(card, { scale: inside ? 1.012 : 1 }, { duration: .18, ease: 'easeOut' });
    hoverCard = inside ? card : null;
  }

  function motionPreferencesChanged() {
    clearPageAnimations();
    killLenis();
    // Reveal split words if motion is disabled while an animation is in flight.
    if (reduced.matches) {
      document.querySelectorAll('[data-sima-words]').forEach(heading => {
        heading.textContent = heading.getAttribute('aria-label') || heading.textContent;
        heading.removeAttribute('aria-label'); heading.removeAttribute('data-sima-words');
        heading.classList.remove('sima-word-heading');
      });
      document.querySelectorAll('#content .card, #content .stat, #content .ocard').forEach(el => {
        el.style.opacity = ''; el.style.transform = ''; el.style.translate = ''; el.style.scale = '';
      });
    } else { initLenis(); pageRendered(); }
  }

  function init() {
    if (window.gsap && window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    window.addEventListener('sima:page-render', event => pageRendered(event.detail || {}));
    window.addEventListener('sima:login-view', () => loginRendered('loginView'));
    window.addEventListener('sima:setup-view', () => loginRendered('setupView'));
    window.addEventListener('sima:modal-open', () => overlayOpened('modal'));
    window.addEventListener('sima:dialog-open', () => overlayOpened('dialog'));
    window.addEventListener('sima:overlay-change', syncLenisPause);
    content?.addEventListener('pointerover', event => delegatedHover(event, true));
    content?.addEventListener('pointerout', event => delegatedHover(event, false));
    reduced.addEventListener?.('change', motionPreferencesChanged);
    fineDesktop.addEventListener?.('change', initLenis);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { initLenis(); window.ScrollTrigger?.refresh(); } else lenis?.stop(); });
    window.addEventListener('resize', () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => window.ScrollTrigger?.refresh(), 160);
    }, { passive: true });
    initLenis();
    // Dynamic import is deliberately non-blocking. If a CDN is unavailable,
    // the original app still works without animated cards or overlays.
    import(MOTION_URL).then(lib => {
      if (typeof lib.animate !== 'function') return;
      motion = lib.animate;
      document.documentElement.classList.add('sima-motion-ready');
      if (!document.getElementById('app')?.hidden) pageRendered();
      else if (!document.getElementById('loginView')?.hidden) loginRendered();
    }).catch(error => console.info('[SIMA animasi] CDN Motion tidak tersedia:', error.message));

    if (!document.getElementById('app')?.hidden) pageRendered();
    else if (!document.getElementById('loginView')?.hidden) loginRendered();
    else if (!document.getElementById('setupView')?.hidden) loginRendered('setupView');
    window.SIMA_MOTION = Object.freeze({ refresh: () => pageRendered(), enabled: () => allowed(), version: '1.0.0' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
