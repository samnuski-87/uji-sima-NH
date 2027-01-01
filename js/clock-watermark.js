/* WIB live clock, with SPA-safe reactivation. No backend requests. */
(() => {
  'use strict';
  if (window.__simaClockStarted) return;
  window.__simaClockStarted = true;
  const timeFormat = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const dateFormat = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  let interval = null;
  function ensureClock() {
    const hero = document.querySelector('#loginView .login-hero');
    if (hero && !hero.querySelector('.nh-login-clock')) {
      const clock = document.createElement('div');
      clock.className = 'nh-login-clock';
      clock.setAttribute('aria-label', 'Jam WIB langsung');
      clock.innerHTML = '<span class="nh-clock-date"></span><time class="nh-clock-time">--:--:--</time><span class="nh-clock-zone">WIB</span>';
      hero.insertBefore(clock, hero.children[1] || null);
    }
    const right = document.querySelector('#app .tb-right');
    if (right && !right.querySelector('.nh-live-clock')) {
      const clock = document.createElement('div');
      clock.className = 'nh-live-clock';
      clock.setAttribute('aria-label', 'Jam WIB langsung');
      clock.innerHTML = '<time class="nh-clock-time">--:--:--</time><span class="nh-clock-zone">WIB</span><span class="nh-clock-date"></span>';
      right.prepend(clock);
    }
  }
  function tick() {
    ensureClock();
    const now = new Date();
    const time = timeFormat.format(now).replace(/[.]/g, ':');
    const date = dateFormat.format(now);
    document.querySelectorAll('.nh-clock-time').forEach(el => { el.textContent = time; if (el.tagName === 'TIME') el.dateTime = now.toISOString(); });
    document.querySelectorAll('.nh-clock-date').forEach(el => { el.textContent = date; });
  }
  function start() {
    if (interval) return;
    tick();
    interval = window.setInterval(tick, 1000);
  }
  function stop() {
    if (!interval) return;
    window.clearInterval(interval);
    interval = null;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  window.addEventListener('pageshow', tick);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
