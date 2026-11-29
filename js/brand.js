/* Brand Statement y Trust Bar: aparición al entrar en pantalla y parallax sutil */
(function () {
  var statement = document.getElementById("philosophy");
  var trust = document.querySelector(".vull-trust");
  if (!statement || !trust) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function stagger(container, base, step) {
    container.querySelectorAll(".vull-fade").forEach(function (el, i) {
      el.style.transitionDelay = base + i * step + "ms";
      el.classList.add("is-visible");
    });
  }
  function revealStatement() { statement.classList.add("is-visible"); stagger(statement, 150, 120); }
  function revealTrust() { stagger(trust, 0, 140); }

  if (reduce || !("IntersectionObserver" in window)) { revealStatement(); revealTrust(); return; }

  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target === statement ? revealStatement() : revealTrust();
      obs.unobserve(en.target);
    });
  }, { threshold: 0.2 });
  obs.observe(statement);
  obs.observe(trust);

  var media = statement.querySelector(".vull-statement-media");
  var ticking = false;
  function parallax() {
    ticking = false;
    var r = statement.getBoundingClientRect();
    var vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    var progress = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
    media.style.transform = "translate3d(0," + (progress * -60).toFixed(1) + "px,0)";
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
  }, { passive: true });
  parallax();
})();
