/* Light mode only. Clears the dark class and any theme saved by the old toggle.
   Kept in its own file so the Content-Security-Policy can forbid inline scripts. */
(function () {
  document.documentElement.classList.remove('dark');
  try { localStorage.removeItem('theme'); } catch (e) {}
  // start hidden for the load-in: "load" on the home page, the shorter "draw" on the others.
  // If a script fails or hangs, show everything anyway
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement, home = /^\/(index\.html)?$/.test(location.pathname);
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!home && (location.hash || (nav && nav.type === 'back_forward'))) return; // landing part way down a page
  root.classList.add(home ? 'load' : 'draw');
  var show = function () { root.classList.remove('load', 'draw'); };
  window.introFallback = setTimeout(show, home ? 4000 : 3000);
  window.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') show(); }, true);
})();
