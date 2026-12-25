'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rotor=require('../geometry');
const sheet=require('../print');
const d=Rotor.design(160,30,.8,600);
test('clockwise slots and quadrature cycle, including reverse',()=>{
  assert.equal(d.step,3);
  assert.deepEqual([-3,0,3,6,9,12].map(x=>Rotor.slot(d,x)),[3,0,1,2,3,0]);
  assert.deepEqual([0,3,6,9,12].map(x=>Rotor.bits(d,x).join('')),['00','01','11','10','00']);
});
test('all supported period counts preserve slot and track phase',()=>{
  for(let n=12;n<=60;n++) {
    const p=Rotor.design(100,n,.45,300);
    assert.ok(p.core<p.rim);
    assert.ok(p.core*p.fill*p.step*Math.PI/180>=3*25.4/p.dpi);
    for(let k=0;k<4*n;k++) {
      assert.equal(Rotor.slot(p,k*p.step),k%4);
      assert.equal(Rotor.bits(p,k*p.step).join(''),['00','01','11','10'][k%4]);
    }
    assert.equal((Rotor.mask(p).match(/M/g)||[]).length,3*n+2);
  }
});
test('registration threshold grows for wider slits',()=>{
  assert.equal(Rotor.risk(d,0),0);
  assert.ok(Rotor.risk(d,.1)>Rotor.risk(Rotor.design(160,30,.5,600),.1));
  assert.throws(()=>Rotor.design(160,12.5,.8,600));
  assert.throws(()=>Rotor.design(160,20,1,600));
});
test('SVGs share A4 size and mask has no embedded bitmap',()=>{
  const mask=sheet(d),base=sheet(d,['a','b','c','d']);
  for(const svg of [mask,base]) {
    assert.match(svg,/width="210mm" height="297mm"/);
    assert.match(svg,/translate\(105 143\)/);
    assert.match(svg,/50 mm/);
  }
  assert.ok(!mask.includes('<image'));
  assert.equal(base.match(/<image/g).length,4);
  assert.equal(base.match(/<clipPath/g).length,4);
});
