// Ejecutar con: node --test tests/catalog.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
function render(extraProduct) {
  const grid = { innerHTML: "", addEventListener() {}, querySelectorAll() { return []; } };
  const context = vm.createContext({
    window: { vullEscape: String },
    document: { getElementById() { return grid; } },
    Image: function () {}, setTimeout, clearTimeout,
  });
  vm.runInContext(fs.readFileSync(path.join(root, "js/catalog.js"), "utf8"), context);
  if (extraProduct) vm.runInContext('PRODUCTS.push(Object.assign({}, PRODUCTS[0], { id: "future-product", name: "Producto futuro" }));', context);
  vm.runInContext(fs.readFileSync(path.join(root, "js/products.js"), "utf8"), context);
  return Array.from(grid.innerHTML.matchAll(/<article data-product="([^"]+)"/g), match => match[1]);
}
test("la colección muestra los cuatro productos actuales", () => {
  assert.deepEqual(render(false), ["vull-tank", "vull-zip", "vull-short", "vull-tee"]);
});
test("los nuevos productos del catálogo se incluyen automáticamente", () => {
  assert.deepEqual(render(true), ["vull-tank", "vull-zip", "vull-short", "vull-tee", "future-product"]);
});

test("los dos pantalones comparten un producto con dos colores y fotografías distintas", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, "js/catalog.js"), "utf8"), context);
  const shorts = Array.from(context.PRODUCTS).filter(p => p.id === "vull-short");
  assert.equal(shorts.length, 1);
  assert.deepEqual(Array.from(shorts[0].colors, c => c.name), ["Negro", "Gris Antracita"]);
  assert.notEqual(shorts[0].colors[0].image, shorts[0].colors[1].image);
});
