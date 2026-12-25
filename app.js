'use strict';
const $ = id => document.getElementById(id);
function download(name, data, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const wheel=$('wheel'), ctx=wheel.getContext('2d');
const plate=document.createElement('canvas');
plate.width=plate.height=wheel.width;
const modes=['composite','base','mask','source'];
let frames, design, maskPath, mode='composite', timer=null, drag=null, generation=0;
const size=wheel.width;

function scale(c,d) {
  c.resetTransform();
  c.clearRect(0,0,size,size);
  c.translate(size/2,size/2);
  c.scale(size/(2*d.outer+12),size/(2*d.outer+12));
}
function putFrame(c,i,d) {
  c.drawImage(frames[i],-d.rim,-d.rim,2*d.rim,2*d.rim);
}

function prepare() {
  const d=design=Rotor.design(+$('diameter').value,+$('cycles').value,+$('fill').value/100,+$('dpi').value);
  maskPath=new Path2D(Rotor.mask(d));
  const c=plate.getContext('2d');
  scale(c,d);
  c.fillStyle='#fff';
  c.fill(new Path2D(Rotor.circle(d.outer)));
  Rotor.basePaths(d).forEach((path,i)=>{
    c.save();
    c.clip(new Path2D(path+(i===0?Rotor.circle(d.core):'')),'evenodd');
    putFrame(c,i,d);
    c.restore();
  });
  $('diameterValue').value=d.outer*2+' mm';
  $('cyclesValue').value=d.cycles+' × 4';
  $('fillValue').value=$('fill').value+'%';
  paint();
}

function paint() {
  const d=design;
  const angle=+$('rotation').value*d.step/100;
  const offset=+$('offset').value, slot=Rotor.slot(d,angle);
  const risk=Rotor.risk(d,offset);
  $('offsetValue').value=offset.toFixed(2)+' mm';
  $('warning').classList.toggle('warning',risk>d.core);
  $('warning').textContent='静态中心半径 '+d.core.toFixed(1)+' mm。'+(risk<=d.core?
    '居中对槽时，活动区在估算容差内。':risk>=d.rim?
    '当前偏移可能使整个活动区串帧。':'半径 '+risk.toFixed(1)+' mm 以内可能串帧。');
  $('phase').value='帧 '+(slot+1)+' / 4';
  $('degrees').value=angle.toFixed(2)+'°';
  for(const key of modes) $(key).setAttribute('aria-pressed',key===mode);
  scale(ctx,d);
  if (mode==='source') {
    ctx.save();ctx.clip(new Path2D(Rotor.circle(d.rim)));putFrame(ctx,slot,d);ctx.restore();
  } else {
    if (mode==='mask') {
      ctx.fillStyle='#faecd2';ctx.fill(new Path2D(Rotor.circle(d.outer+3)));
    } else {
      ctx.save();ctx.resetTransform();ctx.drawImage(plate,0,0);ctx.restore();
    }
    if (mode!=='base') {
      ctx.save();
      ctx.translate(offset,0);ctx.rotate(angle*Math.PI/180);ctx.fillStyle='#03080c';
      ctx.fill(maskPath,'evenodd');ctx.restore();
    }
    ctx.fillStyle='#ffbc72';ctx.beginPath();ctx.moveTo(d.outer+.5,0);
    ctx.lineTo(d.outer+4,-1.6);ctx.lineTo(d.outer+4,1.6);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=.28;ctx.beginPath();
    ctx.moveTo(-1.5,0);ctx.lineTo(1.5,0);ctx.moveTo(0,-1.5);ctx.lineTo(0,1.5);ctx.stroke();
  }
  const code=Rotor.bits(d,angle).join('');
  $('codes').innerHTML=['00','01','11','10'].map(n=>'<b class="'+(n===code?'lit':'')+'">'+n+'</b>').join('');
  $('track').textContent='理想居中读数 A='+code[0]+'，B='+code[1]+'。每槽 '+d.step.toFixed(3)+
    '°，转 '+(4*d.step).toFixed(3)+'° 回到同一帧。'+(offset?'偏心可能使读头偏离轨道。':'');
}

function showFrames(newFrames) {
  frames=newFrames;
  $('thumbs').replaceChildren(...frames.map((frame,i)=>{
    const c=document.createElement('canvas');
    c.width=c.height=144;c.setAttribute('aria-label','第 '+(i+1)+' 帧');
    c.getContext('2d').drawImage(frame,0,0,144,144);
    return c;
  }));
  $('rotation').value=0;
  mode='composite';
  prepare();
}
function stop() {
  clearInterval(timer);timer=null;$('play').textContent='慢转';
}
function advance(amount) {
  if(mode==='base') mode='composite';
  const pos=Math.round(+$('rotation').value/100);
  $('rotation').value=((pos+amount+4)%4)*100;
  paint();
}
for (const id of modes) $(id).onclick=()=>{stop();mode=id;paint()};
for (const id of ['cycles','fill','diameter','dpi']) $(id).oninput=prepare;
$('offset').oninput=()=>{mode='composite';paint()};
$('rotation').oninput=()=>{stop();if(mode==='base')mode='composite';paint()};
$('next').onclick=()=>{stop();advance(1)};
$('prev').onclick=()=>{stop();advance(-1)};
$('play').onclick=()=>{
  if (timer!==null) {stop();return}
  $('play').textContent='暂停';
  timer=setInterval(()=>advance(1),380);
};
function angleOf(e) {
  const b=wheel.getBoundingClientRect();
  return Math.atan2(e.clientY-b.y-b.height/2,e.clientX-b.x-b.width/2)*180/Math.PI;
}
wheel.onpointerdown=e=>{
  if (!e.isPrimary) return;
  stop();wheel.setPointerCapture(e.pointerId);
  drag={angle:angleOf(e),value:+$('rotation').value};
};
wheel.onpointermove=e=>{
  if (!drag) return;
  const v=drag.value+100*(angleOf(e)-drag.angle)/design.step;
  $('rotation').value=((v%400)+400)%400;
  if (mode==='base') mode='composite';
  paint();
};
wheel.onlostpointercapture=()=>{drag=null};
$('load').onclick=()=>$('files').click();
$('files').onchange=async e=>{
  const id=++generation;
  const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  e.target.value='';
  if (!files.length) return;
  stop();
  const images=[];
  try {
    if (![1,4].includes(files.length)) throw Error('请选择一张图片，或一次选择四张。');
    $('status').textContent='正在本地解码…';
    for (const file of files) {
      if (!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16*1024*1024)
        throw Error('仅支持 16 MiB 内的 PNG、JPEG 和 WebP。');
      const image=await createImageBitmap(file);
      images.push(image);
      if (id!==generation) return;
      if (image.width*image.height>20000000) throw Error('单张不能超过 2,000 万像素。');
    }
    showFrames(makeFrames(images));
    $('status').textContent=files.length===1?'已为照片叠加四帧雨滴。':'帧序列 · '+files.map(f=>f.name).join(' → ');
  } catch(err) {
    if (id===generation) $('status').textContent='保留上一组。'+(err instanceof DOMException?'图片解码失败。':err.message);
  } finally {
    for (const img of images) img.close();
  }
};
$('demo').onclick=()=>{
  generation++;stop();showFrames(makeFrames());$('status').textContent='已恢复四幅合成雨景。';
};
$('printBase').onclick=()=>{
  const urls=frames.map(c=>c.toDataURL('image/png'));
  download('rotor-base.svg',printSheet(design,urls),'image/svg+xml');
};
$('printMask').onclick=()=>download('rotor-mask.svg',printSheet(design),'image/svg+xml');
showFrames(makeFrames());
