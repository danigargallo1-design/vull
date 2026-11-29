/* Página de producto */
(function () {
  var esc = window.vullEscape;
  var id = new URLSearchParams(location.search).get("id") || undefined;
  var product = getProductById(id);
  var selected = DEFAULT_SIZE;
  var colorIndex = product.colors.indexOf(getColor(product, new URLSearchParams(location.search).get("color")));

  document.title = "VULL — " + product.name;
  function setMeta(sel, val) { var m = document.querySelector(sel); if (m) m.setAttribute("content", val); }
  setMeta('meta[name="description"]', product.description);
  setMeta('meta[property="og:title"]', "VULL — " + product.name);
  setMeta('meta[property="og:description"]', product.description);

  var img = document.getElementById("pd-image");
  var feedback = document.getElementById("pd-feedback");
  var colorsBox = document.getElementById("pd-colors");
  function renderColor() {
    var c = product.colors[colorIndex];
    img.src = c.image; img.alt = product.name + " en color " + c.name;
    document.getElementById("pd-color").textContent = c.name;
    document.getElementById("pd-color-name").textContent = c.name;
    colorsBox.innerHTML = product.colors.map(function (col, i) {
      return '<button type="button" class="vull-swatch" data-swatch="' + i + '" style="--sw:' + col.hex + '" aria-pressed="' + (i === colorIndex) + '" aria-label="' + esc(col.name) + '" title="' + esc(col.name) + '"></button>';
    }).join("");
  }
  colorsBox.addEventListener("click", function (e) {
    var b = e.target.closest("[data-swatch]");
    if (!b) return;
    colorIndex = parseInt(b.getAttribute("data-swatch"), 10);
    feedback.textContent = "";
    renderColor();
  });
  document.getElementById("pd-name").textContent = product.name;
  document.getElementById("pd-price").textContent = product.price;
  document.getElementById("pd-description").textContent = product.description;
  document.getElementById("pd-specs").innerHTML = product.specs.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");

  var sizesBox = document.getElementById("pd-sizes");
  function renderSizes() {
    sizesBox.innerHTML = SIZES.map(function (size) {
      var pressed = size === selected;
      return '<button type="button" data-size-option="' + size + '" aria-pressed="' + pressed + '" class="h-11 min-w-[52px] cursor-pointer border px-3 text-xs uppercase tracking-[0.12em] transition-colors ' +
        (pressed ? "border-primary bg-primary text-primary-foreground" : "border-border bg-transparent text-foreground hover:border-foreground") + '">' + size + "</button>";
    }).join("");
  }
  sizesBox.addEventListener("click", function (e) {
    var b = e.target.closest("[data-size-option]");
    if (!b) return;
    selected = b.getAttribute("data-size-option");
    feedback.textContent = "";
    renderSizes();
  renderColor();
  });
  renderSizes();
  renderColor();

  document.getElementById("pd-add").addEventListener("click", function () {
    VullStore.addToBag(product.id, selected, { openDrawer: true, color: colorIndex });
    feedback.textContent = product.name + " " + product.colors[colorIndex].name + " (" + selected + ") se añadió a tu bolsa.";
  });
})();
