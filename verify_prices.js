#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(path.join(__dirname,'script.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
function createHarness(savedItems){
 const elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',hidden:false,value:'',setAttribute(){},classList:{add(){},remove(){}}});return elements.get(id);};
 let stored=JSON.stringify(savedItems);
 const ctx={document:{getElementById:element,querySelectorAll:()=>[]},localStorage:{getItem:()=>stored,setItem:(key,value)=>{stored=value;}},setTimeout:()=>0,clearTimeout(){}};
 const api=vm.runInNewContext(script.slice(0,script.indexOf('// Add buttons never redirect'))+`\n({PRODUCTS,subtotal,total,shippingCost,checkoutText,renderCart,change,count,reset(items){cart={...items};renderCart();}})`,ctx);
 return {api,element,stored:()=>stored};
}
let passed=0;function test(name,fn){fn();passed++;console.log('PASS '+name);}
const current={'tricho-trichoderma':20,'tricho-trichoderma-galon':60,'bact-subtilis':20,'bact-amyloliquefaciens':20,'insecta-bt':20,'insecta-beauveria':20,'insecta-metarhizium':20,'acidos-humicos-1kg':12,'acidos-fulvicos-1kg':20,'nodum-250g':20,'tricho-sustrato-1kg':25,'pack-tricho-nodum':35,'pack-nodum-doble':30};
test('Catalogue and explicit bundle prices match the displayed amounts',()=>{
 const {api}=createHarness({});assert.deepEqual(Object.keys(api.PRODUCTS).sort(),Object.keys(current).sort());
 for(const [sku,price] of Object.entries(current))assert.equal(api.PRODUCTS[sku].unit,price,sku);
 for(const [,sku,amount] of html.matchAll(/data-product-price="([^"]+)">\$(\d+)/g))assert.equal(Number(amount),current[sku],sku);
});
test('Expired offers and sold-out items are removed; available individual products are retained',()=>{
 const expired=['promo-tricho-nodum','promo-nodum-doble','promo-tricho-humicos','combo-cacao','combo-mango','combo-cana','combo-banano'];
 const saved=Object.fromEntries(expired.map(sku=>[sku,2]));saved['nodum-250g']=2;saved['bact-subtilis']=1;
 const h=createHarness(saved);assert.equal(h.api.count(),2);assert.equal(h.api.subtotal(),40);assert.equal(h.api.total(),45);
 for(const sku of expired){assert.equal(h.api.PRODUCTS[sku],undefined);assert.equal(JSON.parse(h.stored())[sku],undefined);}
 assert.equal(JSON.parse(h.stored())['nodum-250g'],2);
 assert(!/Black Friday|envío gratis|ahorro/i.test(h.api.checkoutText()));
});
test('Two individually selected NODUM packets retain list pricing; the promotional bundle is a separate option',()=>{
 const {api}=createHarness({'nodum-250g':2});assert.equal(api.subtotal(),40);assert.equal(api.shippingCost(),5);assert.equal(api.total(),45);
 assert(api.checkoutText().includes('250 g'));assert(api.checkoutText().includes('Total del pedido: $45'));
});
test('Individual product selection keeps list pricing without inventing a three-liter promotion',()=>{
 const {api}=createHarness({'tricho-trichoderma':3,'nodum-250g':1});assert.equal(api.subtotal(),80);assert.equal(api.total(),85);
});
test('Humics and fulvics preserve their quantities, prices and WhatsApp information',()=>{
 const {api}=createHarness({'acidos-humicos-1kg':2,'acidos-fulvicos-1kg':1});assert.equal(api.subtotal(),44);assert.equal(api.total(),49);
 const message=api.checkoutText();assert(message.includes('Ácidos Húmicos 50 %'));assert(message.includes('Ácidos Fúlvicos 60 %'));assert(message.includes('1 kg'));
});
test('Shipping is charged once for a mixed cart and not charged for an empty cart',()=>{
 const {api}=createHarness({'tricho-sustrato-1kg':1,'nodum-250g':1,'tricho-trichoderma':1});assert.equal(api.subtotal(),65);assert.equal(api.total(),70);assert.equal(api.shippingCost(),5);
 api.reset({});assert.equal(api.shippingCost(),0);assert.equal(api.total(),0);
});
test('Quantity limits, persisted values, destination and payment conditions are maintained',()=>{
 const h=createHarness({'tricho-trichoderma':50});h.api.change('tricho-trichoderma',1);assert.equal(h.api.count(),50);
 h.api.change('tricho-trichoderma',-49);h.element('ship-city').value='Babahoyo';const message=h.api.checkoutText();
 for(const t of ['Babahoyo','$20 c/u','Envío: $5','Total del pedido: $25','No trabajamos con pago contra entrega'])assert(message.includes(t),t);
 assert.equal(JSON.parse(h.stored())['tricho-trichoderma'],1);h.api.change('tricho-trichoderma',-1);assert(h.element('drawer-footer').hidden);assert.equal(h.stored(),'{}');
});
test('Every sold-out formulation is removed from saved carts and cannot be re-added',()=>{
 for(const sku of ['bact-subtilis','bact-amyloliquefaciens','insecta-bt','insecta-beauveria','insecta-metarhizium']){
  const h=createHarness({[sku]:2});assert.equal(h.api.count(),0);h.api.change(sku,1);assert.equal(h.api.count(),0);assert.equal(h.stored(),'{}');
 }
});
test('Bundles retain their advertised delivered prices; mixed orders keep free shipping until the last bundle is removed',()=>{
 for(const [sku,price] of [['pack-tricho-nodum',35],['pack-nodum-doble',30]]){
  const h=createHarness({[sku]:1});assert.equal(h.api.subtotal(),price);assert.equal(h.api.total(),price);assert.equal(h.api.shippingCost(),0);
  assert(h.api.checkoutText().includes('Envío gratis'));assert(h.api.checkoutText().includes('Total del pedido: $'+price));
  h.api.change('tricho-trichoderma',1);assert.equal(h.api.total(),price+20);assert.equal(h.api.shippingCost(),0);
  h.api.change(sku,-1);assert.equal(h.api.total(),25);assert.equal(h.api.shippingCost(),5);
 }
 const h=createHarness({'pack-tricho-nodum':2,'pack-nodum-doble':1});assert.equal(h.api.total(),100);assert.equal(h.api.shippingCost(),0);
 assert(h.api.checkoutText().includes('2 botellas de 1 L + 1 funda de 250 g'));
 assert(h.api.checkoutText().includes('500 g en total'));
});
console.log(`${passed} pricing checks passed.`);
