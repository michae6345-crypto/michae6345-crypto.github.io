// essays: reading-progress hairline. External file so it runs under script-src 'self'.
(function () {
  var bar = document.querySelector('.read-progress span');
  var body = document.querySelector('.essay-article');
  if (!bar || !body) return;
  var ticking = false;
  function update() {
    ticking = false;
    var rect = body.getBoundingClientRect();
    var total = rect.height - window.innerHeight * 0.6;
    var read = -rect.top + window.innerHeight * 0.25;
    var p = total > 0 ? Math.min(1, Math.max(0, read / total)) : 1;
    // CSSOM writes are allowed by style-src 'self'; only style="" markup is blocked
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    bar.parentNode.classList.toggle('is-done', p >= 1);
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
