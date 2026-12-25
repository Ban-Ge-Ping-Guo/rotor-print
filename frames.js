'use strict';
// A square, center-cropped source. Four hand-drawn phases make up the default loop.
function makeFrames(images=[], size=1800) {
  return Array.from({length:4},(_,i)=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    ctx.scale(size/600,size/600);
    const picture=images[i%images.length];
    ctx.fillStyle='#143952';ctx.fillRect(0,0,600,600);
    if (picture) {
      const len=Math.min(picture.width,picture.height);
      ctx.drawImage(picture,(picture.width-len)/2,(picture.height-len)/2,len,len,0,0,600,600);
    } else {
      const gradient=ctx.createLinearGradient(0,0,600,600);
      gradient.addColorStop(0,'#112d43');gradient.addColorStop(1,'#185765');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,600,600);
      ctx.fillStyle='#ffdc89';ctx.beginPath();ctx.arc(416,156,68,0,2*Math.PI);ctx.fill();
      ctx.fillStyle='#143751';ctx.beginPath();ctx.moveTo(0,414);
      for (let j=0;j<=600;j+=8)ctx.lineTo(j,430+33*Math.sin(j/95));
      ctx.lineTo(600,600);ctx.lineTo(0,600);ctx.fill();
    }
    if (images.length<4) {
      ctx.lineCap='round';
      for(let col=0;col<22;col++){
        for(let row=-1;row<9;row++){
          const y=(col*31)%72+row*72+i*18, x=col*31-y*.09;
          ctx.strokeStyle=picture?'rgba(255,255,255,.94)':(col%2?'#7be9dc':'#d2f3eb');
          ctx.lineWidth=col%3===0?6:4;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y+13);ctx.stroke();
        }
      }
    }
    if (!picture) {
      ctx.strokeStyle='#ffedc6';ctx.lineWidth=11;
      ctx.beginPath();ctx.moveTo(300,311);ctx.lineTo(300,427);ctx.bezierCurveTo(300,467,252,464,252,427);ctx.stroke();
      for (let j=0;j<3;j++) {
        ctx.fillStyle=['#ff704f','#ffaf66','#fa583a'][j];
        ctx.beginPath();ctx.moveTo(300,232);
        ctx.quadraticCurveTo(405-j*68,235,435-j*90,341);
        ctx.quadraticCurveTo(390-j*90,305,345-j*90,341);
        ctx.quadraticCurveTo(338-j*68,247,300,232);ctx.fill();
      }
      ctx.fillStyle='#ff7656';ctx.beginPath();ctx.arc(300,232,8,0,7);ctx.fill();
    }
    return canvas;
  });
}
