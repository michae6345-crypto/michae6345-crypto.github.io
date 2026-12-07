/* Runs synchronously in <head> so the page paints in the right theme (no flash).
   Kept in its own file so the Content-Security-Policy can forbid inline scripts. */
(function () {
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}
  var prefers = 'dark'; // dark by default, like Cursor; the toggle still saves a choice
  if ((stored || prefers) === 'dark') document.documentElement.classList.add('dark');
})();
