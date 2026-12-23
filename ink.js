// Inking primitives. The iris, shaded whites and lids are drawn separately.
const ink='#090909', paper='#f5f5f5', pink='#ff529a', TAU=Math.PI*2;
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const randomSource=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function layer(w,h,scale=1,el=document.createElement('canvas')){
 el.width=Math.round(w*scale); el.height=Math.round(h*scale);
 let c=el.getContext('2d'); c.scale(scale,scale); return c;
}
function spot(c,x,y,r,color,ry=r,angle=0){
 c.beginPath();c.ellipse(x,y,r,ry,angle,0,TAU);c.fillStyle=color;c.fill();
}
function line(c,points,w,col){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function solid(c,points,col){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.fillStyle=col;c.fill();
}
function glint(c,x,y,r,col=paper){
 c.save(); c.translate(x,y); c.rotate(.19); c.scale(r*.75,r);
 c.fillStyle=col;c.fill(new Path2D("M0 -1 Q.05 -.08 .92 0 Q.04 .04 0 1 Q-.05 .08 -.92 0 Q-.07 -.03 0 -1"));c.restore();
}
function drawIris(){
 const c=layer(420,420,2), r=randomSource(166); c.translate(210,210);
 spot(c,0,0,192,ink);
 for(let i=0;i<1350;i++){
  c.rotate(TAU/1350);
  let outer=172+r()*15, inner=96+r()*64, skew=(r()-.5)*10;
  let l=r(), v=l<.15?1:l<.5?.55:.25;
  c.globalAlpha=v;
  solid(c,[[0,outer],[skew*.7+1,inner*.4+outer*.6],[skew,inner],[skew*.7-1.6*r(),inner*.4+outer*.6]],paper);
  if(r()<.24)line(c,[[0,175],[1,150],[2+r()*4,140],[r()*6,104]],r()*2,ink);
  if(r()<.6)spot(c,0,100+88*r(),r()*2,paper);
 }
 c.globalAlpha=1;
 for(let i=0;i<160;i++){
  let a=r()*TAU, d=98+r()*91;
  c.beginPath();c.arc(0,0,d,a,a+r()*.28); c.strokeStyle=r()<.7?ink:paper;c.lineWidth=r()*2;c.stroke();
 }
 spot(c,0,0,98,'#030303');
 for(let i=0;i<330;i++){c.rotate(TAU/330);solid(c,[[-2,94],[0,96+r()**3*34],[3,94]],'#030303')}
 spot(c,-72,-70,43,paper,32,-.7);spot(c,-22,-102,12,paper);
 spot(c,78,58,13,paper,19,.56);spot(c,56,76,5,paper);
 glint(c,-53,-47,38);glint(c,100,-88,27);
 for(let i=0;i<110;i++){
  let a=r()*TAU,d=80+r()*100;
  spot(c,Math.cos(a)*d,Math.sin(a)*d,r()**3*3.5,paper);
 }
 return c.canvas;
}
function makeEye(){
 const iris=drawIris(), c=layer(1120,610,innerWidth<720?1:1.7), whites=layer(1120,610,innerWidth<720?1:1.7), r=randomSource(88);
 c.translate(560,305);whites.translate(560,305);
 whites.fillStyle=paper;whites.fillRect(-560,-305,1120,610);
 // Pen hatching wraps around the corners of the eye.
 for(let i=0;i<3200;i++){
  let x=(r()-.5)*990,y=(r()-.5)*440;
  let edge=(x/466)**2+(y/178)**2;
  if(edge+r()*.38<.92)continue;
  let len=(6+r()*74)*clamp(edge-.29), s=Math.sign(x);
  line(whites,[[x,y],[x-len*s*.5,y+len*(.23-y/320)],[x-len*s,y+len*(.53-y/310)]],.45+r()**3*2.6,ink);
 }
 for(let i=0;i<8400;i++)spot(whites,r()*1000-500,r()*390-195,r()**4*1.5,ink);
 const img=new Image();if(CONFIG.eye)img.src=CONFIG.eye;
 let previous='';
 return function render(open,x,y){
  let key=[open.toFixed(3),Math.round(x),Math.round(y),img.naturalWidth].join();
  if(key===previous)return c.canvas;previous=key;
  c.clearRect(-560,-305,1120,610);
  let rand=randomSource(77);
  const lid=(u,s)=>{
    let f=Math.max(0,1-u*u),curve=f*(1-.16*u*u+.04*Math.sin(5*u+s));
    return 7*u+f*52*(1-open)+s*open*curve*(s<0?183:151)+Math.sin(13*u)*2;
  };
  function stroke(s,a,b,offset,width,color,fray=1){
   let top=[],bottom=[], n=Math.ceil((b-a)*90);
   for(let i=0;i<=n;i++){
    let t=i/n,u=a+(b-a)*t,f=Math.sin(Math.PI*t),x=u*465;
    let y=lid(u,s)+s*offset*f**.75+(rand()-.5)*fray*3;
    let w=(.2+.8*rand())*.6+.65;
    top.push([x,y]);bottom.push([x,y+s*width*f*w]);
   }
   solid(c,top.concat(bottom.reverse()),color);
  }
  c.save(); c.beginPath();
  for(let i=-100;i<=100;i++)c.lineTo(i*4.65,lid(i/100,-1));
  for(let i=100;i>=-100;i--)c.lineTo(i*4.65,lid(i/100,1));
  c.closePath();c.clip();
  if(img.naturalWidth)c.drawImage(img,-470,-190,940,360);
  else{
   c.drawImage(whites.canvas,-560,-305,1120,610);
   c.drawImage(iris,Math.round(x)-210,Math.round(y)-217,420,420);
   for(let s of [-1,1]){
    for(let i=0;i<680;i++){
     let u=rand()*2-1, l=rand()**2*(s<0?65:24);
     solid(c,[[u*465,lid(u,s)],[u*465-u*30+7,lid(u,s)-s*l],[u*465+rand()*6,lid(u,s)]],ink);
    }
   }
  }
  c.restore();
  for(let s of [-1,1]){
   stroke(s,-1.065,1.07,0,14,ink);
   stroke(s,-1.04,1.045,13,6,paper);
   stroke(s,-1.11,1.1,22,3.7,paper);
   stroke(s,-.85,.8,38,2.4,paper);
   for(let i=0;i<65;i++){
    let a=-1.12+rand()*1.98;
    stroke(s,a,Math.min(a+rand()*.58,1.12),rand()*38+3,rand()*3+.5,paper,1.4);
   }
   for(let i=0;i<340;i++){
    let u=rand()*2-1, h=rand()**3*(s<0?78:55)+12;
    let v=u*465,y=lid(u,s)+s*(rand()*24+5);
    let dx=h*(u*1.55+.1+rand()*.25), w=rand()**3*4;
    solid(c,[[v,y],[v+dx*.4,y+s*h*.5],[v+dx,y+s*h],[v+dx*.4-w,y+s*h*.5],[v-w,y]],paper);
   }
  }
  return c.canvas;
 }
}
// Radial ink strokes and dry brush flecks on the page, rasterized once per resize.
function etch(el){
 let w=innerWidth,h=el.clientHeight, c=layer(w,h,Math.min(devicePixelRatio,2),el),r=randomSource(7109);
 let mobile=w<720, cx=w*.5,cy=h*.404, a=Math.min(w*(mobile?.47:.288),h*.49),b=a*.55;
 c.translate(cx,cy);
 for(let i=0;i<(mobile?125:255);i++){
  let angle=r()*TAU,cos=Math.cos(angle),sin=Math.sin(angle);
  let start=1/Math.hypot(cos/a,sin/b)*(.98+r()**1.4*1.2);
  let end=start+(.04+r()**2*.45)*w;
  c.save();c.rotate(angle);
  if(sin>.46&&start*sin<h*.45)start+=h*.22;
  if(start<end){
   for(let j=0,n=1+r()**2*6;j<n;j++){
    let y=r()*12,st=start+r()*.06*w;
    c.globalAlpha=.19+r()*.65;
    solid(c,[[st,0],[end,y],[st+(end-st)*.45,y*.44+r()**3*2+.28]],paper);
   }
  }
  c.restore();
 }
 for(let i=0;i<(mobile?570:1200);i++){
  let x=(r()-.5)*w,y=(r()-.41)*h;
  c.globalAlpha=r()*.74+.18; let size=.28+r()**10*2;
  spot(c,x,y,size,paper,size*(.7+r()**5*3),Math.atan2(y,x)+Math.PI*.5);
 }
 c.globalAlpha=1;
 for(let [x,y,size] of [[-.325,-.03,23],[-.31,-.07,8],[.264,-.19,29],[.293,-.163,10],[.335,.076,16],[-.23,.155,13],[-.166,-.236,9],[.22,.233,7]]){
   glint(c,x*(mobile?1.26:1)*w,y*h,size*(mobile?.7:1));
 }
}

