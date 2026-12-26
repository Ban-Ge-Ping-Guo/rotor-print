const bg='#f7f2df',ink='#1c2424',col='#ff6439',col2='#0f8499',plate='#e9ddbe'
const downloadIcon='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"/></svg>'
root.innerHTML=`<header>
 <h1>旋转雨片</h1>
 <nav class=tabs aria-label="切换视图">${btn('rain','雨景试映')}${btn('model','模型展示')}${btn('signal','光栅原理')}</nav>
 <div class="row push"><label class=btn>导入照片 / 四帧<input class=pick-file type=file id=load multiple accept="image/jpeg,image/png,image/webp"></label>${btn('reset','恢复雨景')}</div>
</header>
<div class=flex>
 <aside id=panel></aside>
 <section class="stack grow viewer">
  <div class=bar id=views></div>
  ${box('screen')}
  <div class=status>
   <small id=hint></small>
   <div id=position><span>第 <b id=frameNo></b> 帧</span><span id=degrees></span><span>AB <b id=code></b></span></div>
  </div>
  <div class=transport role=group aria-label="转动控制">
   <div class=steps>${btn('prev','上一槽')}${btn('run','暂停','hot')}${btn('next','下一槽')}</div>
   <input id=spin aria-label="周期内位置" type=range min=0 max=4 step=0.01 value=0>
   <div class=modes>
    <label class=rate>${pick('speed',[[1,'慢速'],[3,'常速'],[6,'快速']],1)}</label>
    ${btn('back','顺时针')}
   </div>
  </div>
 </section>
</div>
<footer>
 <div id=info></div>
 <small>底图印在纸上，遮片印在透明片上。按原尺寸打印并核对 50 mm 标尺。</small>
 <div class=exports>${btn('base',downloadIcon+'底图 SVG')}${btn('mask',downloadIcon+'遮片 SVG')}</div>
</footer>`
$('speed').setAttribute('aria-label','播放速度')
let d,frames,baseCanvas,maskCanvas,images=[],drawer=0,view='rain',layer='split',angle=0,speed=3,sign=1,play=true,lastT=0,stepMode=false,meters={},job=0
const cfg={dia:160,cycles:30,fill:80,dpi:600,density:20,wind:10,offset:0,gap:48,pitch:40}
const defs={dia:['直径',100,180,1,' mm'],cycles:['周期',12,60,1,' 组'],fill:['开口',45,95,1,'%'],dpi:['分辨率',300,1200,50,' dpi'],density:['雨线密度',6,36,1,''],wind:['斜度',-45,45,1,'°'],offset:['模拟偏心',-3,3,.05,' mm'],gap:['分层间距',0,90,1,'%'],pitch:['俯视角',18,85,1,'°']}
const mod=(x,n)=>(x%n+n)%n
const phase=()=>Rotor.slot(d,angle)
const make=size=>{const c=document.createElement('canvas');c.width=c.height=size;return c}
let staticArt=make(1600)
function art(){
 const c=staticArt.getContext('2d');c.setTransform(1600/600,0,0,1600/600,0,0)
 c.fillStyle='#143b51';c.fillRect(0,0,600,600)
 if(!images.length){
  c.fillStyle='#ffe4a5';c.beginPath();c.arc(417,139,63,0,tau);c.fill()
  for(let [color,z] of [['#22526a',412],['#102f47',478],['#0b2336',539]]){
   c.beginPath();c.moveTo(0,600);for(let j=0;j<=600;j+=5)c.lineTo(j,z+Math.sin(j/70+z)*28+Math.sin(j/45)*10)
   c.lineTo(600,600);c.closePath();c.fillStyle=color;c.fill()
  }
 }
}
function paintFrame(c,t){
 c.save();c.scale(c.canvas.width/600,c.canvas.width/600);c.drawImage(staticArt,0,0,600,600)
 if(images.length){let im=images[images.length===1?0:Math.round(t)%4],s=Math.min(im.width,im.height);c.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,600,600)}
 if(images.length<4){
  let dx=600/cfg.density,f=Math.tan(cfg.wind*pi/180)
  c.lineCap='round'
  for(let k=-cfg.density-2;k<2*cfg.density+2;k++){
   const length=11+mod(k*7,11),period=72
   for(let p=-1;p<=9;p++){
    const y=p*period+mod(k*31,period)+t*period/4,x=k*dx-f*y
    c.lineWidth=mod(k,3)===0?5:3.6;c.strokeStyle=images.length?'#ffffffe0':k%2?'#9edbea':'#f7f0d9'
    c.beginPath();c.moveTo(x,y);c.lineTo(x-f*length,y+length);c.stroke()
   }
  }
 }
 if(!images.length){
  c.lineWidth=10;c.strokeStyle='#fff3cd';c.beginPath();c.moveTo(300,240);c.lineTo(300,432);c.bezierCurveTo(300,478,247,469,247,432);c.stroke()
  for(let j=0;j<3;j++){c.fillStyle=['#ff6844','#ffb054','#fc4f29'][j];c.beginPath();c.moveTo(300,222)
   c.quadraticCurveTo(395-j*65,226,450-j*100,345);c.quadraticCurveTo(400-j*100,304,350-j*100,345);c.quadraticCurveTo(338-j*65,245,300,222);c.fill()}
  c.beginPath();c.arc(300,221,8,0,tau);c.fillStyle='#ff6844';c.fill()
 }
 c.restore()
}
function rebuild(photos=false){
 d=Rotor.design(cfg.dia,cfg.cycles,cfg.fill/100,cfg.dpi)
 if(photos){
  art();frames=Array.from({length:4},(_,i)=>{let c=make(1800);paintFrame(c.getContext('2d'),i);return c})
  if(view==='rain')thumbs()
 }
 baseCanvas=maskCanvas=null
 $('info').innerHTML=[['直径',cfg.dia+' mm'],['周期',cfg.cycles+' 组'],['开口',cfg.fill+'%'],['分辨率',cfg.dpi+' dpi']].map(([key,v])=>`<span>${key}<b>${v}</b></span>`).join('')
}
function sheets(){
 if(baseCanvas)return
 baseCanvas=make(1400);maskCanvas=make(1400)
 for(const c of [baseCanvas,maskCanvas]){
  const g=c.getContext('2d');g.translate(700,700);g.scale(700/d.outer,700/d.outer)
  if(c===maskCanvas){g.fillStyle='#111b22';g.fill(new Path2D(Rotor.mask(d)),'evenodd');continue}
  g.fillStyle='#fff';g.fill(new Path2D(Rotor.circle(d.outer)))
  Rotor.basePaths(d).forEach((p,i)=>{g.save();g.clip(new Path2D(p+(i===0?Rotor.circle(d.core):'')),'evenodd');g.drawImage(frames[i],-d.rim,-d.rim,2*d.rim,2*d.rim);g.restore()})
 }
}
function thumbs(){
 if(!$('thumbs'))return
 $('thumbs').innerHTML=frames.map((_,j)=>`<button data-i=${j} aria-label="第${j+1}帧"><canvas width=260 height=260></canvas><b>0${j+1}</b></button>`).join('')
 ;[...$('thumbs').children].forEach((e,i)=>{e.querySelector('canvas').getContext('2d').drawImage(frames[i],0,0,260,260);e.onclick=()=>seek(i)})
}
function sliders(keys){return keys.map(k=>{let [t,l,h,step,u]=defs[k];return `<label>${line(t,`<b class=mono id=val${k}>${cfg[k]}${u}</b>`)}${range(k,cfg[k],l,h,step).replace(`aria-label="${k}"`,`aria-label="${t}"`)}</label>`}).join('')}
function render(){
 for(let v of ['rain','model','signal']){
  $(v).className=v===view?'active':'';$(v).setAttribute('aria-pressed',String(v===view))
 }
 const rain=view==='rain',model=view==='model'
 $('panel').innerHTML=rain?`<div><h2>${images.length===4?'四格动画':'转出一场雨。'}</h2><p>四帧交错印在圆盘上。转动遮片，每次露出一帧。</p></div><div id=thumbs></div>${images.length<4?sliders(['density','wind']):'<p>已按自然文件名排序，点印样可停在该帧。</p>'}`:
 model?`<div><h2>双层结构</h2><p>上层遮片随转角改变，底图保持不动。拖动圆盘转动遮片，上下拖动调整观察角。</p></div>${sliders(['gap','pitch','offset','dia','dpi'])}<small id=risk></small>`:
 `<div><h2>两轨辨转向</h2><p>正右方的读头用透光表示 1。相邻两槽只有一路翻转，顺序反转即可辨别方向。</p></div>${sliders(['cycles','fill'])}<div class=big id=bits></div><p id=explain></p><small>信号按理想对中计算。偏心只在模型和实际叠片中预览。</small>`
 $('views').innerHTML=rain?`<b>圆盘试映</b><div class=tabs>${btn('smooth','连续落雨')}${btn('four','四帧原样')}${btn('real','实际叠片')}</div>`:model?`<b>正交投影</b><div class=tabs>${['分层','底图','遮片','叠放'].map((x,i)=>btn('l'+i,x)).join('')}</div>`:`<b>内轨 A · 外轨 B</b><small id=slotWidth></small>`
 if(rain){
  thumbs()
  if(images.length===4){$('smooth').hidden=true;if(!stepMode)stepMode=1}
  for(let [i,k] of ['smooth','four','real'].entries()){click(k,()=>{stepMode=i;render()});$(k).className=+stepMode===i?'active':''}
 }
 if(model)for(let [i,t] of ['split','base','mask','both'].entries()){$('l'+i).className=layer===t?'active':'';click('l'+i,()=>{layer=t;render()})}
 for(let k in defs)if($(k))input(k,v=>{
  cfg[k]=v;out('val'+k,v+defs[k][4]);if(['density','wind'].includes(k))rebuild(true);else if(!['gap','pitch','offset'].includes(k))rebuild()
  draw()
 })
 out('hint',rain?stepMode===2?'模拟叠片，打印后请校准中心':stepMode===1?'点选印样可定位到对应帧':'拖动圆盘试转，印刷品按四帧切换':model?'左右转动，上下调整视角。偏心仅供预览':directionHint())
 draw()
}
function directionHint(){
 return sign===1?'顺时针 00 → 01 → 11 → 10':'逆时针 00 → 10 → 11 → 01'
}
function signalBounds(w){return [Math.max(42,w*.09),w-Math.max(30,w*.07)]}
function seek(v){angle=mod(v*d.step,360);play=false;draw()}
function turn(t){angle=mod(t,360);play=false;draw()}
function disc(cx,cy,r,source,rotation=0,flat=1){
 ctx.save();ctx.translate(cx,cy);ctx.scale(1,flat);ctx.rotate(rotation*pi/180);ctx.drawImage(source,-r,-r,2*r,2*r);ctx.restore()
}
function tickring(x,y,r){
 for(let i=0;i<4*cfg.cycles;i++){
  let a=(i*d.step+angle)*pi/180
  ln(x+Math.cos(a)*(r+6),y+Math.sin(a)*(r+6),x+Math.cos(a)*(r+(i%4?10:16)),y+Math.sin(a)*(r+(i%4?10:16)),ink,i%4?1:1.9)
 }
 path([[x+r+2,y],[x+r+22,y-7],[x+r+22,y+7]],null,0,col)
}
function draw(){
 if(!begin('screen'))return
 let x=W*.5,y=H*.5,r=Math.max(1,Math.min(Math.min(W,H)*.44,W/2-25,H/2-19)),f=phase(),z=mod(angle/d.step,4),bits=Rotor.bits(d,angle)
 $('spin').value=z;if($('run').dataset.playing!==String(play)){
  $('run').dataset.playing=play;out('run',play?'暂停':'播放')
 }
 out('frameNo',f+1);out('degrees',angle.toFixed(2)+'°');out('code',bits.join(''))
 if(view==='rain'){
  ;[...$('thumbs').children].forEach((e,i)=>e.setAttribute('aria-current',String(f===i)))
  dots(0,0,W,H,'#53472c37',9,1)
  if(stepMode===2){sheets();disc(x,y,r,baseCanvas);disc(x+r*cfg.offset/d.outer,y,r,maskCanvas,angle)}
  else{
   ctx.save();dot(x,y,r,null);ctx.clip();ctx.translate(x-r,y-r)
   if(stepMode===1||images.length===4)ctx.drawImage(frames[f],0,0,2*r,2*r)
   else{ctx.scale(2*r/ctx.canvas.width,2*r/ctx.canvas.width);paintFrame(ctx,z)}
   ctx.restore()
  }
  tickring(x,y,r)
 }else if(view==='model'){
  sheets();dots(0,0,W,H,'#53472c48',16,1.2)
  let flat=Math.sin(cfg.pitch*pi/180),gap=layer==='split'?H*cfg.gap*.005:0
  // Leave room for full-size captions even on a short canvas.
  const reserve=layer==='split'?34:18
  r=Math.min(W*.412,Math.max(1,(H-gap)/2-reserve)/flat)
  let bx=x,by=y+gap/2,mx=x+r*cfg.offset/d.outer,my=y-gap/2
  ctx.save();ctx.translate(bx,by+8);ctx.scale(1,flat);dot(0,0,r,'#2c3a3a25');ctx.restore()
  if(layer!=='mask')disc(bx,by,r,baseCanvas,0,flat)
  if(layer==='split'){ln(bx,by,mx,my,col,2);dot(bx,by,5,col);txt('纸质底图',bx,by+r*flat+19,14,ink)}
  if(layer!=='base'){disc(mx,my,r,maskCanvas,angle,flat);dot(mx,my,4,col)}
  if(layer==='split')txt('透明遮片',mx,my-r*flat-19,14,ink)
  out('risk',`静态中心半径 ${d.core.toFixed(1)} mm。`+(cfg.offset===0?'遮片与底图中心对齐。':`偏心 ${cfg.offset} mm 时，半径小于 ${Rotor.risk(d,cfg.offset).toFixed(1)} mm 处可能串帧。`))
 }else{
  const [x0,x1]=signalBounds(W)
  const top=14,bottom=H-34,row=(bottom-top)/2
  const xx=lerp(x0,x1,z/4)
  const ticks=Array.from({length:5},(_,j)=>lerp(x0,x1,j/4))
  // Each row has a dedicated readout strip, outside the waveform and cursor.
  for(let k=0;k<2;k++){
   const start=top+k*row, high=start+12, low=start+row-40, c=k?col:col2
   txt(k?'B':'A',x0*.46,(high+low)/2,20,c)
   for(let j=0;j<5;j++){
    const u=ticks[j]
    ln(u,high-9,u,low+9,ink+'3c')
    txt(Rotor.bits(d,d.step*j)[k],u,low+24,16,c)
   }
   // Track transitions occur halfway between consecutive frame centres.
   const pt=[]
   for(let j=0;j<5;j++){
    const t=Rotor.bits(d,d.step*j)[k]?high:low
    pt.push([j?(ticks[j-1]+ticks[j])/2:x0,t],[j===4?x1:(ticks[j]+ticks[j+1])/2,t])
   }
   path(pt,c,3)
   ln(xx,high-9,xx,low+9,ink,1.5);dot(xx,high-9,4,ink)
  }
  for(let j=0;j<5;j++)txt(+(j*d.step).toFixed(2)+'°',ticks[j],H-15,13)
  out('slotWidth','拖动波形读码 · 槽宽 '+d.step.toFixed(3)+'°')
  out('bits',`A ${bits[0]}　B ${bits[1]}`);out('explain',`一圈 ${d.cycles*4} 槽，中心开口 ${(+cfg.fill*d.step/100).toFixed(3)}°。`)
 }
}
for(let name of ['rain','model','signal'])click(name,()=>{view=name;render()})
click('prev',()=>seek(Math.round(angle/d.step)-1));click('next',()=>seek(Math.round(angle/d.step)+1));click('run',()=>{play=!play;draw()})
click('back',()=>{
 sign*=-1;out('back',sign===1?'顺时针':'逆时针')
 $('back').classList.toggle('reverse',sign<0)
 if(view==='signal')out('hint',directionHint())
})
input('speed',v=>speed=v);input('spin',seek)
drag('screen',(x,y,w,h,st,start)=>{
 if(start){st.a=angle;st.pitch=cfg.pitch}
 if(view==='signal'){
  const [left,right]=signalBounds(w)
  seek(4*lim((x-left)/(right-left)))
 }
 else if(view==='model'){cfg.pitch=lim(Math.round(st.pitch+(st.y-y)*.3),18,85);$('pitch').value=cfg.pitch;out('valpitch',cfg.pitch+'°');turn(st.a+(x-st.x)*.1)}
 else turn(st.a+(Math.atan2(y-h/2,x-w/2)-Math.atan2(st.y-h/2,st.x-w/2))*180/pi)
})
click('reset',()=>{job++;images=[];angle=0;play=true;stepMode=0;view='rain';rebuild(true);render()})
$('load').onchange=async e=>{
 const files=Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})),id=++job;e.target.value=''
 if(!files.length)return
 try{
  if(![1,4].includes(files.length)||files.some(f=>f.size>16*1024*1024||!/^image\/(jpeg|png|webp)$/.test(f.type)))throw Error('请选择一张或四张 PNG、JPEG、WebP，每张 16 MiB 以内')
  const arr=await Promise.all(files.map(f=>createImageBitmap(f)));if(arr.some(a=>a.width*a.height>2e7))throw Error('图片超过 2000 万像素')
  if(id!==job)return
  images=arr;view='rain';stepMode=arr.length===1?0:1;play=true;angle=0;rebuild(true);render()
 }catch(e){note(e.message)}
}
for(let id of ['base','mask'])click(id,()=>{
 let files=id==='base'?frames.map(c=>c.toDataURL('image/png')):null
 save('rotor-'+id+'.svg',new Blob([printSheet(d,files)],{type:'image/svg+xml'}))
})
function loop(t){if(play&&t-lastT>=32){angle=mod(angle+Math.min(90,t-lastT)*d.step*speed*sign/1000,360);lastT=t;draw()}else if(!play)lastT=t;requestAnimationFrame(loop)}
rebuild(true);render();watch(draw);requestAnimationFrame(loop)
