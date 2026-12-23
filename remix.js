// Animated grayscale plate with separately timed tracking and impact passes.
function remix(el){
 const c=layer(960,540,innerWidth<=720?1:1.5,el);
 const video=document.querySelector('#movie + video');
 if(CONFIG.demo) video.src=CONFIG.demo;
 function buildings(seed,color,low,high){
   let g=layer(1600,540),r=randomSource(seed);
   for(let x=0;x<1600;){
    const w=32+r()*153,y=high+r()*(low-high);
    g.fillStyle=color;g.fillRect(x,y,w,540);
    g.fillRect(x+w*.22,y-15,w*.24,18);g.fillRect(x+w*.35,y-r()*56,3,60);
    for(let j=0;j<6;j++)line(g,[[x,y+j*5],[x+w,y+j*5]],2,'#1116');
    for(let u=x+10;u<x+w-11;u+=14)for(let v=y+38;v<480;v+=19){
      g.fillStyle=r()>.4?'#ddd':'#0005';g.fillRect(u,v,9,10);
    }
    x+=w+3;
   }
   return g.canvas;
 }
 let skyline=buildings(10,'#777',310,110),near=buildings(18,'#232323',340,212);
 const car=layer(620,156),g=car;
 g.fillStyle='#161616';g.fillRect(0,8,620,150);g.fillRect(40,0,124,8);g.fillRect(310,0,186,8);
 g.fillStyle='#e3e3e3';g.fillRect(5,15,610,118);
 g.fillStyle='#181818';g.fillRect(4,102,612,14);g.fillRect(4,21,612,4);
 for(let i=0;i<10;i++){
   let x=12+i*60;
   if(i%3===0){g.strokeStyle='#111';g.lineWidth=3;g.strokeRect(x,29,57,103)}
   g.fillStyle='#161616';g.fillRect(x+3,36,51,55);
   g.fillStyle='#888';g.fillRect(x+6,39,43,39);
   solid(g,[[x+7,40],[x+34,40],[x+7,70]],'#ddd');
   if(i%2){spot(g,x+30,66,9,ink);spot(g,x+30,85,18,ink,11)}
 }
 const targets=[[565,132,86],[748,235,49],[184,308,64],[434,389,55],[862,333,48],[353,213,36],[115,146,32],[662,431,28],[380,72,24],[784,91,18],[594,296,25],[250,435,18]];
 let prev=0,wasColor=false,frame=-1;
 return (t,progress,visible)=>{
   const impact=progress>.47;
   if(CONFIG.demo&&video.readyState>=2){
     video.hidden=!impact;
     if(visible&&impact&&!reduced&&video.paused)video.play().catch(()=>{});
     if(!visible||!impact)video.pause();
     if(impact)return;
   }
   if(!visible||(wasColor===impact&&(reduced?frame===progress:t-prev<1/30)))return;
   prev=t;wasColor=impact;frame=progress;
   c.fillStyle='#bfbfbf';c.fillRect(0,0,960,540);
   for(let j=0;j<60;j++)line(c,[[0,j*5],[960,j*5]],.7,'#888');
   spot(c,565,132,86,paper);
   for(let [plate,rate] of [[skyline,14],[near,38]]){
    let x=-(t*rate)%1600;c.drawImage(plate,x,0);c.drawImage(plate,x+1600,0);
   }
   for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,20+i*20);c.quadraticCurveTo(450,230+i*12,960,75+i*24);c.lineWidth=i+1;c.strokeStyle=ink;c.stroke();
   }
   for(let x=-(t*84)%470;x<1000;x+=470){
    c.fillStyle=ink;c.fillRect(x,48,14,460);c.fillRect(x-55,62,114,7);c.fillRect(x-26,87,26,38);
    line(c,[[x-44,62],[x,120],[x+46,62]],5,ink);
   }
   c.save();c.translate(-10,309);c.rotate(-.06);
   for(let x=-(t*240)%620;x<1100;x+=620)c.drawImage(car.canvas,x,0);
   c.fillStyle=ink;c.fillRect(0,146,1100,180);
   for(let i=0;i<8;i++)line(c,[[0,146+i*6],[1100,146+i*6]],i%2+1,'#777');
   c.restore();
   let scan=clamp(progress/.47);
   if(!impact){
     c.fillStyle='#ffffff42';c.fillRect(0,0,scan*960,540);c.fillStyle=paper;c.fillRect(scan*960,0,5,540);
   }
   for(let i=0;i<(innerWidth<720?6:12);i++){
    let [x,y,size]=targets[i];
    if(i>0)x+=Math.sin(t*1.5+i)*27;
    if(!impact&&x<scan*960){
      c.strokeStyle=paper;c.lineWidth=3;c.strokeRect(x-size,y-size,2*size,2*size);
      line(c,[[x-10,y],[x+10,y]],2,paper);line(c,[[x,y-10],[x,y+10]],2,paper);
    }
    let p=clamp((progress-.47-i*.017)/.19);
    if(!p)continue;
    c.save();c.translate(x,y-(y+size*.55)*(1-p*p));c.rotate((1-p)*1.7+.13*Math.sin(t+i));
    let s=size*(1+Math.sin(t*2.3+i)*.08);
    c.fillStyle=c.strokeStyle=pink;c.lineWidth=12;
    c.beginPath();if(i%2)c.rect(-s,-s,s*2,s*2);else c.arc(0,0,s,0,TAU);
    if(i%3===2||!i)c.stroke();else c.fill();
    c.restore();
   }
 }
}
