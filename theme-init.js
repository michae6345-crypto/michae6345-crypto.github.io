/* Light mode only. Clears the dark class and any theme saved by the old toggle.
   Kept in its own file so the Content-Security-Policy can forbid inline scripts. */
(function () {
  document.documentElement.classList.remove('dark');
  try { localStorage.removeItem('theme'); } catch (e) {}
})();
