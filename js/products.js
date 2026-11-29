/* Tarjetas compartidas: muestran todos los productos del catálogo, incluidos los futuros. */
(function () {
  var esc = window.vullEscape;
  var CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 3.5h2.2l2.6 12.1a2 2 0 0 0 1.96 1.6h9.2a2 2 0 0 0 1.96-1.58l1.6-7.42H5.4"/><circle cx="9.5" cy="20.5" r="1.5"/><circle cx="17.5" cy="20.5" r="1.5"/></svg>';
  var CHECK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var grid = document.getElementById("product-grid");
  if (!grid) return;
  grid.innerHTML = PRODUCTS.map(function (p, index) {
    var href = "product.html?id=" + encodeURIComponent(p.id);
    var c = p.colors[0];
    return '<article data-product="' + esc(p.id) + '" data-color="0" style="transition-delay:' + (index % 4) * 90 + 'ms" class="vull-pcard vull-reveal">' +
      '<a href="' + href + '" class="vull-pcard-media" data-link>' +
      (p.badge ? '<span class="vull-pcard-badge">' + esc(p.badge) + '</span>' : '') +
      '<img src="' + c.image + '" alt="' + esc(p.name + " en color " + c.name) + '" width="960" height="1200" loading="lazy"></a>' +
      '<div class="vull-pcard-body">' +
      '<div class="vull-pcard-row"><a href="' + href + '" class="vull-pcard-name" data-link>' + esc(p.name) + '</a>' +
      '<p class="vull-pcard-price">&euro;' + p.price + '</p></div>' +
      '<p class="vull-pcard-meta"><span data-color-name>' + esc(c.name) + '</span> &middot; ' + esc(p.category) + '</p>' +
      '<div class="vull-swatches" role="group" aria-label="Color de ' + esc(p.name) + '">' +
      p.colors.map(function (col, i) {
        return '<button type="button" class="vull-swatch" data-swatch="' + i + '" style="--sw:' + col.hex + '" aria-pressed="' + (i === 0) + '" aria-label="' + esc(col.name) + '" title="' + esc(col.name) + '"></button>';
      }).join("") + '</div>' +
      '<div class="vull-pcard-actions">' +
      '<button type="button" data-buy class="vull-pcard-buy">COMPRAR</button>' +
      '<button type="button" data-add class="vull-pcard-cart" aria-label="Añadir ' + esc(p.name) + ' al carrito" title="Añadir al carrito">' + CART_SVG + '</button>' +
      '</div></div></article>';
  }).join("");

  // Precarga las fotos de los otros colores para que el cambio sea instantáneo
  PRODUCTS.forEach(function (p) { p.colors.slice(1).forEach(function (c) { var im = new Image(); im.src = c.image; }); });

  var resetCarouselTimer = function () {};

  grid.addEventListener("click", function (e) {
    resetCarouselTimer();
    var card = e.target.closest("[data-product]");
    if (!card) return;
    var p = getProductById(card.getAttribute("data-product"));
    var colorIndex = parseInt(card.getAttribute("data-color"), 10) || 0;

    var sw = e.target.closest("[data-swatch]");
    if (sw) {
      var i = parseInt(sw.getAttribute("data-swatch"), 10);
      if (i === colorIndex) return;
      var c = p.colors[i];
      card.setAttribute("data-color", String(i));
      card.querySelectorAll("[data-swatch]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === sw)); });
      card.querySelector("[data-color-name]").textContent = c.name;
      card.querySelectorAll("[data-link]").forEach(function (a) { a.href = "product.html?id=" + encodeURIComponent(p.id) + "&color=" + i; });
      var img = card.querySelector(".vull-pcard-media img");
      img.classList.add("is-swapping");
      setTimeout(function () { img.src = c.image; img.alt = p.name + " en color " + c.name; img.classList.remove("is-swapping"); }, 200);
      return;
    }
    if (e.target.closest("[data-buy]")) {
      VullStore.addToBag(p.id, DEFAULT_SIZE, { openDrawer: true, color: colorIndex });
      return;
    }
    var add = e.target.closest("[data-add]");
    if (!add) return;
    VullStore.addToBag(p.id, DEFAULT_SIZE, { color: colorIndex });
    add.classList.add("is-added");
    add.innerHTML = CHECK_SVG;
    clearTimeout(add._t);
    add._t = setTimeout(function () { add.classList.remove("is-added"); add.innerHTML = CART_SVG; }, 1400);
    VullStore.toast(p.name + " " + p.colors[colorIndex].name + " (" + DEFAULT_SIZE + ") se añadió a tu bolsa", { label: "Ver bolsa", onClick: VullStore.openBag });
  });

  function reveal() { grid.querySelectorAll(".vull-reveal").forEach(function (c) { c.classList.add("is-visible"); }); }
  if (!("IntersectionObserver" in window)) reveal();
  else {
    var obs = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) { reveal(); obs.disconnect(); }
    }, { threshold: 0.1 });
    obs.observe(grid);
  }

  /* Carrusel horizontal en móvil con avance automático cada 3 s de inactividad */
  if (typeof window.matchMedia === "function" && typeof document.createElement === "function" && typeof grid.insertAdjacentElement === "function" && PRODUCTS.length > 1) {
    var AUTO_DELAY_MS = 3000;
    var mobileMQ = window.matchMedia("(max-width: 767px)");
    var reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".vull-pcard"));
    var dotsWrap = document.createElement("div");
    dotsWrap.className = "vull-pgrid-dots";
    dotsWrap.setAttribute("role", "tablist");
    dotsWrap.setAttribute("aria-label", "Selector de productos");
    dotsWrap.innerHTML = PRODUCTS.map(function (p, i) {
      return '<button type="button" class="vull-pgrid-dot" data-slide-dot="' + i + '" aria-label="Ver ' + esc(p.name) + '" aria-selected="' + (i === 0) + '"></button>';
    }).join("");
    grid.insertAdjacentElement("afterend", dotsWrap);
    var dots = Array.prototype.slice.call(dotsWrap.querySelectorAll("[data-slide-dot]"));

    var currentIndex = 0;
    var timerId = null;
    var scrollEndTimer = null;
    var isTouching = false;
    var isInView = true;

    function updateDots(index) {
      currentIndex = index;
      dots.forEach(function (d, i) {
        d.setAttribute("aria-selected", String(i === index));
      });
    }

    function detectNearest() {
      var scrollLeft = grid.scrollLeft;
      var bestIdx = 0;
      var bestDist = Infinity;
      var baseOffset = cards[0] ? cards[0].offsetLeft : 0;
      for (var i = 0; i < cards.length; i++) {
        var dist = Math.abs((cards[i].offsetLeft - baseOffset) - scrollLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx !== currentIndex) updateDots(bestIdx);
    }

    function goToSlide(index, smooth) {
      var target = cards[(index + cards.length) % cards.length];
      if (!target) return;
      var baseOffset = cards[0] ? cards[0].offsetLeft : 0;
      var left = Math.max(0, target.offsetLeft - baseOffset);
      updateDots((index + cards.length) % cards.length);
      if (typeof grid.scrollTo === "function") {
        grid.scrollTo({ left: left, behavior: smooth ? "smooth" : "auto" });
      } else {
        grid.scrollLeft = left;
      }
    }

    function stopAuto() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    }

    function scheduleAuto() {
      stopAuto();
      if (!mobileMQ.matches || reducedMQ.matches || isTouching || !isInView || document.hidden) return;
      timerId = setTimeout(function () {
        if (!mobileMQ.matches || isTouching || !isInView || document.hidden) return;
        goToSlide(currentIndex + 1, true);
        scheduleAuto();
      }, AUTO_DELAY_MS);
    }

    resetCarouselTimer = scheduleAuto;

    dotsWrap.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-slide-dot]");
      if (!btn) return;
      var idx = parseInt(btn.getAttribute("data-slide-dot"), 10);
      goToSlide(idx, true);
      scheduleAuto();
    });

    grid.addEventListener("touchstart", function () { isTouching = true; stopAuto(); }, { passive: true });
    grid.addEventListener("touchend", function () { isTouching = false; scheduleAuto(); }, { passive: true });
    grid.addEventListener("touchcancel", function () { isTouching = false; scheduleAuto(); }, { passive: true });
    grid.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") { isTouching = true; stopAuto(); }
    }, { passive: true });
    grid.addEventListener("pointerup", function (e) {
      if (e.pointerType === "touch") { isTouching = false; scheduleAuto(); }
    }, { passive: true });

    grid.addEventListener("scroll", function () {
      detectNearest();
      stopAuto();
      clearTimeout(scrollEndTimer);
      scrollEndTimer = setTimeout(function () {
        detectNearest();
        scheduleAuto();
      }, 180);
    }, { passive: true });

    if (typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) stopAuto();
        else scheduleAuto();
      });
    }

    if ("IntersectionObserver" in window) {
      var viewObs = new IntersectionObserver(function (entries) {
        isInView = entries.some(function (en) { return en.isIntersecting; });
        if (isInView) scheduleAuto();
        else stopAuto();
      }, { threshold: 0.25 });
      viewObs.observe(grid);
    }

    var onMediaChange = function () {
      if (mobileMQ.matches) scheduleAuto();
      else stopAuto();
    };
    if (typeof mobileMQ.addEventListener === "function") mobileMQ.addEventListener("change", onMediaChange);

    scheduleAuto();
  }
})();
