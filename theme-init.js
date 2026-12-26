/* Light mode only. Clears the dark class and any theme saved by the old toggle.
   Kept in its own file so the Content-Security-Policy can forbid inline scripts. */
(function () {
  document.documentElement.classList.remove('dark');
  try { localStorage.removeItem('theme'); } catch (e) {}
  // home page only: start hidden for the load-in. If intro.js never runs, show everything anyway
  if (/^\/(index\.html)?$/.test(location.pathname)) {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('load');
      setTimeout(function () { document.documentElement.classList.remove('load'); }, 6000);
    }
  }
})();
