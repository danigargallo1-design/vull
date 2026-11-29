/* Bolsa, buscador, menú móvil, cabecera y avisos (compartido por todas las páginas) */
(function () {
  var BAG_STORAGE_KEY = "vull_bag_v1";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  window.vullEscape = esc;

  function isValidBagItem(v) {
    return v && typeof v === "object" && typeof v.id === "string" && typeof v.size === "string" &&
      SIZES.indexOf(v.size) !== -1 && typeof v.qty === "number" && Number.isInteger(v.qty) && v.qty > 0 &&
      (v.color === undefined || (typeof v.color === "number" && Number.isInteger(v.color) && v.color >= 0));
  }
  function readStoredBag() {
    try {
      var raw = localStorage.getItem(BAG_STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidBagItem) : [];
    } catch (e) { return []; }
  }
  function writeStoredBag(items) {
    try { localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items)); } catch (e) {}
  }

  var items = readStoredBag().map(function (i) { return { id: i.id, size: i.size, qty: i.qty, color: i.color || 0 }; });
  function same(i, id, size, color) { return i.id === id && i.size === size && i.color === color; }
  var bagOpen = false;
  var searchOpen = false;
  var mobileOpen = false;
  var query = "";

  var $ = function (id) { return document.getElementById(id); };
  var scrim = $("overlay-scrim"), searchPanel = $("search-panel"), bagDrawer = $("bag-drawer");
  var searchInput = $("vull-search-input");

  function totalCount() { return items.reduce(function (s, i) { return s + i.qty; }, 0); }
  function subtotal() {
    return items.reduce(function (s, i) {
      var p = PRODUCTS.find(function (x) { return x.id === i.id; });
      return s + (p ? p.price * i.qty : 0);
    }, 0);
  }

  function setItems(next) { items = next; writeStoredBag(items); renderBag(); }

  function syncScrollLock() {
    document.documentElement.classList.toggle("vull-lock-scroll", bagOpen || searchOpen || mobileOpen);
  }

  function renderOverlays() {
    scrim.hidden = !(bagOpen || searchOpen || mobileOpen);
    scrim.classList.toggle("is-mobile-menu", mobileOpen && !bagOpen && !searchOpen);
    searchPanel.hidden = !searchOpen;
    bagDrawer.hidden = !bagOpen;
    document.querySelectorAll("[data-open-search]").forEach(function (b) {
      if (b.hasAttribute("aria-controls")) b.setAttribute("aria-expanded", String(searchOpen));
    });
    document.querySelectorAll("[data-open-bag]").forEach(function (b) { b.setAttribute("aria-expanded", String(bagOpen)); });
    syncScrollLock();
  }

  function renderBag() {
    var count = totalCount();
    document.querySelectorAll("[data-bag-count]").forEach(function (el) { el.textContent = count; });
    var box = $("bag-items");
    if (items.length === 0) {
      box.innerHTML = '<p class="mt-4 text-sm text-muted-foreground">Tu bolsa está vacía.</p>';
    } else {
      box.innerHTML = '<ul class="flex flex-col gap-6">' + items.map(function (item) {
        var p = PRODUCTS.find(function (x) { return x.id === item.id; });
        if (!p) return "";
        var c = getColor(p, item.color);
        var k = 'data-id="' + esc(item.id) + '" data-size="' + esc(item.size) + '" data-color="' + item.color + '"';
        return '<li class="grid grid-cols-[76px_1fr] items-start gap-4">' +
          '<img src="' + c.image + '" alt="' + esc(p.name + ' ' + c.name) + '" width="76" height="95" class="aspect-[4/5] w-[76px] bg-bone-deep object-cover">' +
          '<div><p class="font-display text-sm font-semibold text-foreground">' + esc(p.name) + '</p>' +
          '<p class="mt-0.5 mb-3 text-xs text-muted-foreground">' + esc(c.name) + ' / Talla ' + esc(item.size) + ' &mdash; &euro;' + p.price + '</p>' +
          '<div class="flex items-center justify-between gap-3"><div class="inline-flex items-center border border-border">' +
          '<button type="button" data-dec ' + k + ' aria-label="Disminuir cantidad" class="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-sm hover:bg-muted">&minus;</button>' +
          '<span class="min-w-6 text-center text-xs tabular-nums">' + item.qty + '</span>' +
          '<button type="button" data-inc ' + k + ' aria-label="Aumentar cantidad" class="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-sm hover:bg-muted">+</button>' +
          '</div><button type="button" data-remove ' + k + ' class="cursor-pointer text-[11px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground">Eliminar</button>' +
          '</div></div></li>';
      }).join("") + "</ul>";
    }
    $("bag-footer").hidden = items.length === 0;
    $("bag-subtotal").textContent = subtotal();
  }

  function renderSearch() {
    var q = query.trim().toLowerCase();
    var matches = q ? PRODUCTS.filter(function (p) {
      return p.name.toLowerCase().indexOf(q) !== -1 || p.color.toLowerCase().indexOf(q) !== -1;
    }) : PRODUCTS;
    $("search-results").innerHTML = matches.length === 0
      ? '<p class="text-sm text-muted-foreground">Ninguna prenda coincide con tu búsqueda.</p>'
      : matches.map(function (p) {
        return '<a href="product.html?id=' + encodeURIComponent(p.id) + '" class="flex items-center gap-3.5 transition-opacity hover:opacity-80">' +
          '<img src="' + p.image + '" alt="' + esc(p.name) + '" width="56" height="70" class="aspect-[4/5] w-14 bg-bone-deep object-cover">' +
          '<div><p class="font-display text-sm font-semibold text-foreground">' + esc(p.name) + '</p>' +
          '<p class="mt-0.5 text-xs text-muted-foreground">' + esc(p.color) + ' &middot; &euro;' + p.price + '</p></div></a>';
      }).join("");
  }

  function openBag() { setMobile(false); searchOpen = false; bagOpen = true; renderOverlays(); }
  function openSearch() {
    setMobile(false); bagOpen = false; searchOpen = true; renderOverlays();
    setTimeout(function () { searchInput.focus(); }, 60);
  }
  function closeOverlays() { bagOpen = false; searchOpen = false; setMobile(false); renderOverlays(); }

  function addToBag(productId, size, options) {
    size = size || DEFAULT_SIZE;
    var color = (options && options.color) || 0;
    var existing = items.find(function (i) { return same(i, productId, size, color); });
    setItems(existing
      ? items.map(function (i) { return same(i, productId, size, color) ? { id: i.id, size: i.size, qty: i.qty + 1, color: i.color } : i; })
      : items.concat([{ id: productId, size: size, qty: 1, color: color }]));
    if (options && options.openDrawer) openBag();
  }
  function change(id, size, color, delta) {
    setItems(items.map(function (i) { return same(i, id, size, color) ? { id: i.id, size: i.size, qty: i.qty + delta, color: i.color } : i; })
      .filter(function (i) { return i.qty > 0; }));
  }
  function removeItem(id, size, color) { setItems(items.filter(function (i) { return !same(i, id, size, color); })); }

  /* Avisos */
  var CHECK_SVG = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>';
  function toast(message, action) {
    var t = document.createElement("div");
    t.className = "vull-toast";
    t.setAttribute("role", "status");
    t.innerHTML = CHECK_SVG + '<div class="vull-toast-text"></div>';
    t.querySelector(".vull-toast-text").textContent = message;
    function dismiss() { t.classList.remove("is-in"); setTimeout(function () { t.remove(); }, 400); }
    if (action) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "vull-toast-action"; b.textContent = action.label;
      b.addEventListener("click", function () { action.onClick(); dismiss(); });
      t.appendChild(b);
    }
    $("toaster").appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add("is-in"); }); });
    setTimeout(dismiss, 4000);
  }

  /* Cabecera y menú móvil */
  var header = $("site-header");
  function onScroll() {
    var s = window.scrollY > 12;
    header.classList.toggle("border-border", s);
    header.classList.toggle("border-transparent", !s);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var toggle = $("mobile-toggle"), mobileMenu = $("mobile-menu");
  var bars = toggle.querySelectorAll("span");
  function setMobile(open) {
    mobileOpen = open;
    mobileMenu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú de navegación" : "Abrir menú de navegación");
    ["translate-y-[3.25px]", "rotate-45"].forEach(function (c) { bars[0].classList.toggle(c, open); });
    ["-translate-y-[3.25px]", "-rotate-45"].forEach(function (c) { bars[1].classList.toggle(c, open); });
    if (open) { bagOpen = false; searchOpen = false; }
    renderOverlays();
  }
  toggle.addEventListener("click", function () { setMobile(!mobileOpen); });

  /* Eventos */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("button, a, #overlay-scrim");
    if (!el) return;
    if (el.hasAttribute("data-close-mobile")) setMobile(false);
    if (el.hasAttribute("data-open-search")) openSearch();
    if (el.hasAttribute("data-open-bag")) openBag();
    if (el.hasAttribute("data-close-overlays") || el.id === "overlay-scrim") closeOverlays();
    if (el.closest("#search-results") && el.tagName === "A") closeOverlays();
    var id = el.getAttribute("data-id"), size = el.getAttribute("data-size"), color = parseInt(el.getAttribute("data-color"), 10) || 0;
    if (el.hasAttribute("data-inc")) change(id, size, color, 1);
    if (el.hasAttribute("data-dec")) change(id, size, color, -1);
    if (el.hasAttribute("data-remove")) removeItem(id, size, color);
  });
  scrim.addEventListener("click", closeOverlays);
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeOverlays(); setMobile(false); }
  });
  searchInput.addEventListener("input", function () { query = searchInput.value; renderSearch(); });
  $("checkout-btn").addEventListener("click", function () {
    toast("Resumen del pedido listo (€" + subtotal() + "). El pago es simulado en la vista previa.");
    setItems([]);
    closeOverlays();
  });

  renderBag();
  renderSearch();
  renderOverlays();

  window.VullStore = { addToBag: addToBag, openBag: openBag, toast: toast };
})();
