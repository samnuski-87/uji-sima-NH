/* SIMA NH sidebar collapse: visual state only, persists on this device. */
(() => {
  'use strict';
  const root = document.getElementById('app');
  const toggle = document.getElementById('sidebarToggle');
  const nav = document.getElementById('sideNav');
  if (!root || !toggle || !nav) return;
  const key = 'sima_nh_sidebar_collapsed_v1';
  const tablet = window.matchMedia('(min-width:768px) and (max-width:1023.98px)');
  let preference = null;
  try { const saved = window.localStorage.getItem(key); if (saved === '1' || saved === '0') preference = saved === '1'; } catch (_) {}

  function update(collapsed) {
    root.dataset.sidebar = collapsed ? 'collapsed' : 'expanded';
    const label = collapsed ? 'Perbesar sidebar' : 'Perkecil sidebar';
    toggle.setAttribute('aria-label',label);
    toggle.setAttribute('title',label);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    const text = toggle.querySelector('.nh-sidebar-toggle-label');
    if (text) text.textContent = label;
    root.dispatchEvent(new CustomEvent('sima:sidebar-change',{detail:{collapsed}}));
    // Recompute layout-sensitive chart and scroll entrance positions after width animation.
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 360);
  }
  function syncLabels() {
    for (const button of nav.querySelectorAll('.nav-item')) {
      const label = button.querySelector('span')?.textContent?.trim();
      if (!label) continue;
      button.dataset.nhTooltip = label;
      button.setAttribute('title', label);
      button.setAttribute('aria-label', label);
    }
  }
  toggle.addEventListener('click', () => {
    const collapsed = root.dataset.sidebar !== 'collapsed';
    preference = collapsed;
    try { window.localStorage.setItem(key,collapsed ? '1' : '0'); } catch (_) {}
    update(collapsed);
  });
  const observer = new MutationObserver(syncLabels);
  observer.observe(nav, {childList:true,subtree:false});
  nav.addEventListener('pointerover',e => {
    const btn=e.target.closest?.('.nav-item');
    if (!btn || root.dataset.sidebar !== 'collapsed') return;
    const rect=btn.getBoundingClientRect();
    root.style.setProperty('--nh-tooltip-y',Math.round(rect.top + rect.height/2-13)+'px');
  });
  tablet.addEventListener?.('change', () => { if (preference === null) update(tablet.matches); });
  update(preference === null ? tablet.matches : preference);
  syncLabels();
})();
