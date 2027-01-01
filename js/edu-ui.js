/**
 * SIMA NH Edu UI v1.0: floating-pip indicator, accessible spring bottom sheet.
 * Presentation only. Does not touch session, API, theme, kop, or payments.
 */
(() => {
  'use strict';
  const sheet = document.getElementById('sheet');
  const card = sheet?.querySelector('.sheet-card');
  const handle = sheet?.querySelector('.sheet-grab-hit');
  const nav = document.getElementById('bottomNav');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTrigger = null;
  let closeTimer = null;
  let dragStartY = null;
  let dragDelta = 0;
  let dragMoved = false;
  let suppressHandleClick = false;

  function dispatchOverlay() { window.dispatchEvent(new Event('sima:overlay-change')); }
  function syncNav() {
    if (!nav) return;
    const items = Array.from(nav.querySelectorAll('.bn'));
    const selected = items.findIndex(el => el.classList.contains('on'));
    nav.style.setProperty('--edu-nav-index', Math.max(0, selected));
    nav.style.setProperty('--edu-nav-ratio', String(1 / Math.max(1, items.length)));
    nav.classList.toggle('edu-has-active', selected >= 0);
    const more = document.getElementById('moreFab');
    if (more) {
      const expanded = Boolean(sheet && !sheet.hidden && sheet.classList.contains('is-open'));
      more.setAttribute('aria-expanded', String(expanded));
      more.setAttribute('aria-label', expanded ? 'Tutup menu lainnya' : 'Buka menu lainnya');
      more.classList.toggle('is-open', expanded);
    }
  }
  function focusableItems() {
    return Array.from(card?.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || [])
      .filter(el => el.getClientRects().length > 0);
  }
  function open() {
    if (!sheet || !card) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    lastTrigger = document.activeElement;
    sheet.hidden = false;
    sheet.classList.remove('is-expanded', 'is-open');
    card.style.transform = '';
    document.body.classList.add('sima-sheet-open');
    // Force a layout boundary so transition fires with browser-rendered panels.
    void sheet.offsetHeight;
    sheet.classList.add('is-open');
    syncNav(); dispatchOverlay();
    const closeButton = sheet.querySelector('.sheet-close');
    if (closeButton) closeButton.focus({ preventScroll: true });
  }
  function close(restoreFocus = true) {
    if (!sheet || sheet.hidden) return;
    if (closeTimer) clearTimeout(closeTimer);
    card.style.transform = '';
    sheet.classList.remove('is-open', 'is-expanded');
    document.body.classList.remove('sima-sheet-open');
    syncNav();
    // Stop smooth scrolling immediately; release its pause when fully hidden.
    dispatchOverlay();
    const finalize = () => {
      if (sheet.classList.contains('is-open')) return;
      sheet.hidden = true;
      closeTimer = null;
      dispatchOverlay();
    };
    if (reduced.matches) finalize();
    else closeTimer = window.setTimeout(finalize, 340);
    if (restoreFocus && lastTrigger?.isConnected && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus({ preventScroll: true });
    }
  }
  function toggleSize() {
    if (!sheet || sheet.hidden) return;
    sheet.classList.toggle('is-expanded');
  }
  if (handle) {
    handle.addEventListener('pointerdown', e => {
      if (reduced.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragStartY = e.clientY;
      dragDelta = 0;
      dragMoved = false;
      handle.setPointerCapture?.(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
      if (dragStartY == null || !card) return;
      dragDelta = e.clientY - dragStartY;
      if (Math.abs(dragDelta) > 9) dragMoved = true;
      if (!dragMoved) return;
      card.style.transition = 'none';
      card.style.transform = `translate3d(0, ${Math.max(0, dragDelta)}px, 0)`;
    });
    const finish = () => {
      if (dragStartY == null || !card) return;
      const delta = dragDelta;
      const moved = dragMoved;
      dragStartY = null;
      dragDelta = 0;
      dragMoved = false;
      card.style.transition = '';
      card.style.transform = '';
      if (moved) {
        suppressHandleClick = true;
        window.setTimeout(() => { suppressHandleClick = false; }, 100);
        if (delta > 110) close();
        else if (delta < -55) sheet.classList.add('is-expanded');
        else if (delta > 65 && sheet.classList.contains('is-expanded')) sheet.classList.remove('is-expanded');
      }
    };
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('click', () => { if (!suppressHandleClick) toggleSize(); });
  }
  document.addEventListener('keydown', event => {
    if (sheet?.hidden || !sheet.classList.contains('is-open') || event.key !== 'Tab') return;
    const items = focusableItems();
    if (!items.length) return;
    const first = items[0], last = items[items.length-1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.SimaEduUI = Object.freeze({ open, close, syncNav });
  document.documentElement.classList.add('sima-edu-ready');
  syncNav();
})();
