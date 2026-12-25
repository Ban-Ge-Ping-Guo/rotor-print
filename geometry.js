'use strict';
const Rotor = (() => {
  const rad = Math.PI / 180;
  const mod = (x,n) => ((x%n)+n)%n;
  function design(diameter,cycles,fill,dpi) {
    if (![diameter,cycles,fill,dpi].every(Number.isFinite) ||
        diameter<100 || diameter>180 || !Number.isInteger(cycles) || cycles<12 || cycles>60 ||
        fill<.45 || fill>.95 || dpi<300 || dpi>1200) throw RangeError('参数超过可印范围');
    const outer=diameter/2, rim=outer-10, step=90/cycles;
    // Minimum tangential width of three nominal printer dots.
    const dots=3*25.4/dpi;
    const core=Math.max(6,Math.ceil(10*dots/(fill*step*rad))/10);
    if (core>=rim) throw RangeError('无法容纳可印图案');
    return { outer, rim, core, step, cycles, fill, dpi };
  }
  function bits(d, rotation) {
    const q=mod(.5-rotation/d.step,4);
    return [Number(q>=1&&q<3),Number(q>=2&&q<4)];
  }
  function risk(d,shift) {
    return Math.abs(shift)/Math.sin((1-d.fill)*d.step*rad/2);
  }
  function slot(d, angle) {
    return mod(Math.floor(angle/d.step+.5),4);
  }
  function point(r,a) {
    return [r*Math.cos(a*rad),r*Math.sin(a*rad)].map(x=>x.toFixed(6)).join(' ');
  }
  // Small annular sector; all dimensions in mm. Clockwise is positive.
  function wedge(r0,r1,start,end) {
    return 'M'+point(r1,start)+'A'+r1+' '+r1+' 0 0 1 '+point(r1,end)+
      'L'+point(r0,end)+'A'+r0+' '+r0+' 0 0 0 '+point(r0,start)+'Z';
  }
  function repeat(d,r0,r1,offset,width) {
    return Array.from({length:d.cycles},(_,k)=>{
      const start=(4*k+offset)*d.step;
      return wedge(r0,r1,start,start+width*d.step);
    }).join('');
  }
  function circle(r) {
    return 'M'+r+' 0A'+r+' '+r+' 0 1 0 '+(-r)+' 0A'+r+' '+r+' 0 1 0 '+r+' 0Z';
  }
  function mask(d) {
    // Holes in a single even-odd path, with two 50% duty encoder tracks.
    return circle(d.outer)+circle(d.core)+
      repeat(d,d.core,d.rim,-d.fill/2,d.fill)+
      repeat(d,d.rim+1,d.rim+4,.5,2)+
      repeat(d,d.rim+5,d.rim+8,1.5,2);
  }
  function basePaths(d) {
    return Array.from({length:4},(_,i)=>repeat(d,d.core,d.rim,i-.5,1));
  }
  return { design, bits, risk, slot, mask, basePaths, circle };
})();
if (typeof module!=='undefined') module.exports=Rotor;
