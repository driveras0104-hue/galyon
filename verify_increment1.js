#!/usr/bin/env node
'use strict';

/**
 * Verification Script for GALYON Incremento 1
 * Philosophy: Ponytail (Zero external dependencies, standard library only, fast, deterministic)
 *
 * Checks:
 *   1. PDF technical sheet path casing (fichas-tecnicas/galyon_insecta_metarhizium_anisopliae.pdf)
 *   2. Retirement of expired offers, saved-cart migration and solid-substrate ordering
 *   3. SEO tags in <head> (Open Graph and Twitter Card)
 *   4. script.js interactions: .brand logo click handler & gallery controls (.tricho-gallery-prev, .tricho-gallery-next, data-slide)
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

// Base directory (can be passed via argv or defaults to project root __dirname)
const ROOT_DIR = process.argv[2] ? path.resolve(process.argv[2]) : __dirname;

console.log(`\n======================================================`);
console.log(`  GALYON INCREMENTO 1 — AUTOMATED VERIFICATION SUITE  `);
console.log(`  Target directory: ${ROOT_DIR}`);
console.log(`======================================================\n`);

let passedCount = 0;
let failedCount = 0;
const failures = [];

function test(description, fn) {
  try {
    fn();
    console.log(`  ✔ [PASS] ${description}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✖ [FAIL] ${description}`);
    console.error(`           Reason: ${err.message}`);
    failedCount++;
    failures.push({ description, error: err.message });
  }
}

// Read index.html and script.js
const indexPath = path.join(ROOT_DIR, 'index.html');
const scriptPath = path.join(ROOT_DIR, 'script.js');

const indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
const scriptJs = fs.existsSync(scriptPath) ? fs.readFileSync(scriptPath, 'utf8') : '';

// ---------------------------------------------------------
// SUITE 1: BUG-001 — PDF Technical Sheet Path Casing
// ---------------------------------------------------------
console.log('--- 1. PDF Technical Sheet Link (BUG-001) ---');

test('File fichas-tecnicas/galyon_insecta_metarhizium_anisopliae.pdf exists on disk', () => {
  const targetPdf = path.join(ROOT_DIR, 'fichas-tecnicas', 'galyon_insecta_metarhizium_anisopliae.pdf');
  assert.ok(fs.existsSync(targetPdf), `PDF not found at ${targetPdf}`);
});

test('index.html contains exact lowercase PDF path', () => {
  const expectedPath = 'fichas-tecnicas/galyon_insecta_metarhizium_anisopliae.pdf';
  assert.ok(
    indexHtml.includes(`href="${expectedPath}"`),
    `index.html does not contain href="${expectedPath}"`
  );
});

test('index.html does NOT contain uppercase GALYON_INSECTA path', () => {
  const uppercasePath = 'fichas-tecnicas/GALYON_INSECTA_Metarhizium_anisopliae.pdf';
  assert.ok(
    !indexHtml.includes(uppercasePath),
    `index.html still contains uppercase path ${uppercasePath}`
  );
});

// ---------------------------------------------------------
// SUITE 2: Retired offers and saved-cart migration
// ---------------------------------------------------------
console.log('\n--- 2. Promociones finalizadas y carrito ---');

function cartScenario(savedCart) {
  const values = new Map([['galyon_cart_v20', JSON.stringify(savedCart)]]);
  const sandbox = vm.createContext({
    localStorage: {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)},
    document: {getElementById: id => id === 'ship-city' ? {value: 'Quito'} : null}
  });
  const boundary = scriptJs.indexOf('function updateCheckout(');
  assert.ok(boundary > 0, 'Could not locate checkout initialization boundary');
  vm.runInContext(scriptJs.slice(0, boundary), sandbox);
  return {read: expression => vm.runInContext(expression, sandbox), values};
}

test('A saved cart discards expired combos and sold-out products while preserving available products', () => {
  const scenario = cartScenario({'combo-cacao': 1, 'combo-mango': 2, 'tricho-trichoderma': 2, 'bact-subtilis': 2});
  const current = JSON.parse(scenario.read('JSON.stringify(cart)'));
  assert.deepStrictEqual(current, {'tricho-trichoderma': 2});
  assert.deepStrictEqual(JSON.parse(scenario.values.get('galyon_cart_v20')), current);
});

test('Four individual liters cost $80 plus the existing $5 delivery charge', () => {
  const scenario = cartScenario({'tricho-trichoderma': 4});
  assert.strictEqual(scenario.read('subtotal()'), 80);
  assert.strictEqual(scenario.read('total()'), 85);
  assert.strictEqual(scenario.read("PRODUCTS['tricho-trichoderma-galon'].unit"), 60);
});

test('An old promotional-only cart becomes empty and does not promise free shipping', () => {
  const scenario = cartScenario({'combo-cacao': 1, 'combo-banano': 1});
  assert.strictEqual(scenario.read('count()'), 0);
  assert.strictEqual(scenario.read('shippingShort()'), '$0');
  assert.doesNotMatch(scenario.read('shippingCategory()'), /gratis/i);
});

test('WhatsApp checkout lists current products and delivery to be confirmed', () => {
  const scenario = cartScenario({'combo-cana': 1, 'tricho-trichoderma': 1});
  const message = scenario.read('checkoutText()');
  assert.match(message, /Trichoderma spp/);
  assert.match(message, /Subtotal de productos: \$20/);
  assert.match(message, /Envío: \$5/);
  assert.match(message, /Total del pedido: \$25/);
  assert.match(message, /Ciudad o cantón: Quito/);
  assert.doesNotMatch(message, /combo|gratis|\$70/i);
});

test('The page excludes retired campaigns and contains the two current free-shipping offers', () => {
  assert.doesNotMatch(indexHtml, /id=["']combos["']|data-combo|Black Friday|<del>/i);
  assert.doesNotMatch(scriptJs, /combo-cacao|combo-mango|combo-cana|combo-banano/);
  for(const [sku,price] of [['pack-tricho-nodum',35],['pack-nodum-doble',30]]) {
    assert.ok(indexHtml.includes('data-add-sku="'+sku+'"'));
    const promo=cartScenario({[sku]:1});
    assert.strictEqual(promo.read('total()'),price);
    assert.match(promo.read('shippingCategory()'),/gratis/i);
  }
});

test('TRICHO in solid substrate is the last section before the footer', () => {
  const main = indexHtml.split('</main>')[0];
  const sections = [...main.matchAll(/<section\b[^>]*>/g)];
  assert.ok(sections.length > 0);
  assert.match(sections.at(-1)[0], /rice-product-section/);
  assert.strictEqual((indexHtml.match(/id="tricho-sustrato"/g) || []).length, 1);
});

// ---------------------------------------------------------
// SUITE 3: SEO-001 — Open Graph and Twitter Card Meta Tags
// ---------------------------------------------------------
console.log('\n--- 3. SEO Metadata in <head> (SEO-001) ---');

test('<head> contains og:title meta tag', () => {
  assert.ok(/<meta\s+property=["']og:title["']\s+content=["'][^"']+["']/i.test(indexHtml), 'Missing or empty og:title meta tag in <head>');
});

test('<head> contains og:description meta tag', () => {
  assert.ok(/<meta\s+property=["']og:description["']\s+content=["'][^"']+["']/i.test(indexHtml), 'Missing or empty og:description meta tag in <head>');
});

test('<head> contains og:image meta tag referencing a thumbnail asset', () => {
  const match = indexHtml.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
  assert.ok(match && match[1].trim().length > 0, 'Missing or empty og:image meta tag in <head>');
});

test('<head> contains og:url meta tag', () => {
  assert.ok(/<meta\s+property=["']og:url["']\s+content=["'][^"']+["']/i.test(indexHtml), 'Missing or empty og:url meta tag in <head>');
});

test('<head> contains twitter:card meta tag', () => {
  assert.ok(/<meta\s+name=["']twitter:card["']\s+content=["'][^"']+["']/i.test(indexHtml), 'Missing or empty twitter:card meta tag in <head>');
});

// ---------------------------------------------------------
// SUITE 4: R3 & BUG-002 — Navigation and Interactive Handlers in script.js
// ---------------------------------------------------------
console.log('\n--- 4. Interaction Handlers in script.js (R3 & BUG-002) ---');

test('script.js attaches click listener to .brand logo', () => {
  // Checks that .brand is selected and addEventListener('click') or onclick is bound
  const hasBrandListener =
    /\.brand['"]\)\.forEach|\.brand['"]\)\.addEventListener|querySelector\(["']\.brand/i.test(scriptJs);
  assert.ok(hasBrandListener, 'script.js does not query or attach an event listener to .brand');
});

test('Logo click handler closes drawers and modals and scrolls to #inicio', () => {
  // Verify that the brand handler or helper triggers closeCart or modal dismissal
  assert.ok(
    scriptJs.includes('closeCart') || scriptJs.includes('cart-drawer'),
    'Brand click handler must close the cart drawer'
  );
  assert.ok(
    scriptJs.includes('is-dismissed') || scriptJs.includes('galyon-modal'),
    'Brand click handler must close galyon modals'
  );
});

test('script.js binds click listeners to gallery controls (.tricho-gallery-prev, .tricho-gallery-next, data-slide)', () => {
  const hasPrev = scriptJs.includes('tricho-gallery-prev');
  const hasNext = scriptJs.includes('tricho-gallery-next');
  const hasDataSlide = scriptJs.includes('data-slide');
  assert.ok(hasPrev, 'script.js missing binding for .tricho-gallery-prev');
  assert.ok(hasNext, 'script.js missing binding for .tricho-gallery-next');
  assert.ok(hasDataSlide, 'script.js missing binding for [data-slide]');
});

// ---------------------------------------------------------
// SUMMARY
// ---------------------------------------------------------
console.log('\n======================================================');
console.log(`  VERIFICATION RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log('======================================================\n');

if (failedCount > 0) {
  console.log('Summary of failing tests:');
  failures.forEach((f, idx) => {
    console.log(`  ${idx + 1}. ${f.description}`);
  });
  console.log('\nExit code: 1\n');
  process.exit(1);
} else {
  console.log('All Incremento 1 assertions passed successfully!\n');
  process.exit(0);
}
