/* Runs synchronously in <head> so the page paints in the right theme (no flash).
   Kept in its own file so the Content-Security-Policy can forbid inline scripts. */
(function () {
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}
  var prefers = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  if ((stored || prefers) === 'dark') document.documentElement.classList.add('dark');
})();
