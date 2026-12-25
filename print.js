'use strict';
/** A4 artwork with a physical scale reference. No external image URLs. */
function printSheet(d, frames) {
  const pathsFor=typeof module==='undefined'?Rotor:require('./geometry');
  const isBase=!!frames;
  const diameter=d.outer*2;
  const frame=(i,clip)=>'<image x="'+(-d.rim)+'" y="'+(-d.rim)+'" width="'+(2*d.rim)+'" height="'+(2*d.rim)+
    '" clip-path="url(#f'+i+')" href="'+frames[i]+'"/>';
  const paths=pathsFor.basePaths(d);
  paths[0]+=pathsFor.circle(d.core);
  let artwork;
  if (isBase) {
    artwork='<defs>'+paths.map((path,i)=>'<clipPath id="f'+i+'"><path d="'+path+
      '" clip-rule="evenodd"/></clipPath>').join('')+'</defs>'+
      '<circle r="'+d.outer+'" fill="white"/>'+paths.map((_,i)=>frame(i)).join('')+
      '<circle r="'+d.outer+'" fill="none" stroke="#777" stroke-width=".18"/>'+
      '<path d="M'+(d.outer+1)+' 0h5" stroke="#c4492c" stroke-width=".5"/>';
  } else {
    artwork='<path fill="black" fill-rule="evenodd" d="'+pathsFor.mask(d)+'"/>';
  }
  const label=isBase?'01   /   BASE     ·     WHITE PAPER':'02   /   MASK     ·     CLEAR FILM';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">'+
    '<g font-family="sans-serif" fill="#111"><text x="14" y="20" font-size="6">ROTOR    /    '+label+'</text>'+
    '<text x="14" y="30" font-size="3.8">Diameter '+diameter+' mm   /   '+d.cycles+
    ' periods   /   '+d.step.toFixed(4)+' deg per frame   /   '+Math.round(d.fill*100)+'% aperture   /   '+d.dpi+' dpi</text>'+
    '<g transform="translate(105 143)">'+artwork+
    '<circle r="1.4" fill="white" stroke="#000" stroke-width=".15"/>'+
    '<path d="M-2 0H2 M0 -2V2" stroke="#000" stroke-width=".2"/>'+
    '<path d="M'+(d.outer+1)+' -1l-1 1 1 1Z"/></g>'+
    '<path d="M14 258H64M14 256V260M64 256V260" fill="none" stroke="#111" stroke-width=".3"/>'+
    '<text x="14" y="267" font-size="4">50 mm   /   A4   /   Actual size 100%</text>'+
    '<text x="14" y="278" font-size="3.8">Center on the cross. Read A (inner) and B (outer) at the right edge.</text></g></svg>';
}
if (typeof module!=='undefined') module.exports=printSheet;
