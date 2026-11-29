/* Página de inicio: carrusel y tarjetas de producto */
(function () {
  var esc = window.vullEscape;
  var AUTOPLAY_INTERVAL_MS = 4500;
  var slidesBox = document.getElementById("hero-slides");
  var barsBox = document.getElementById("hero-bars");

  slidesBox.innerHTML = HERO_SLIDES.map(function (s, i) {
    var pos = s.mobilePosition ? ' style="--hero-pos-mobile:' + esc(s.mobilePosition) + '"' : "";
    return '<figure class="vull-hero-slide' + (i === 0 ? " is-active" : "") + '"><img src="' + s.src + '" alt="' + esc(s.alt) +
      '" width="1920" height="1088" loading="' + (i === 0 ? "eager" : "lazy") + '"' + pos + ' class="vull-hero-img h-full w-full object-cover object-[center_25%]"></figure>';
  }).join("");
  barsBox.innerHTML = HERO_SLIDES.map(function (s, i) {
    return '<span class="vull-hero-bar" data-active="' + (i === 0) + '"></span>';
  }).join("");

  var active = 0, timerId = null;
  var slides = slidesBox.children, bars = barsBox.children;
  function show(n) {
    active = (n + HERO_SLIDES.length) % HERO_SLIDES.length;
    for (var i = 0; i < slides.length; i++) {
      slides[i].classList.toggle("is-active", i === active);
      bars[i].setAttribute("data-active", String(i === active));
    }
  }
  function start() {
    if (timerId !== null || document.hidden || HERO_SLIDES.length <= 1) return;
    timerId = setInterval(function () { show(active + 1); }, AUTOPLAY_INTERVAL_MS);
  }
  function stop() { if (timerId !== null) { clearInterval(timerId); timerId = null; } }
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

  /* Deslizamiento táctil en móvil para cambiar de imagen del hero */
  var heroSection = slidesBox.closest(".vull-hero");
  if (heroSection && HERO_SLIDES.length > 1) {
    var touchX = null, touchY = null;
    heroSection.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    heroSection.addEventListener("touchend", function (e) {
      if (touchX === null || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      touchX = null; touchY = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stop();
        show(dx < 0 ? active + 1 : active - 1);
        start();
      }
    }, { passive: true });
  }

  start();
})();
