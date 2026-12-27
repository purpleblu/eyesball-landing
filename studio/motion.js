window.Motion=(()=>{
const TAU=Math.PI*2,{sin,cos,PI}=Math;
const presets={
 Sunburst:['放射','光束数量',42],Orbit:['轨道','轨道数量',10],
 'Flow Lines':['流线','曲线数量',35],'Grid Pulse':['脉冲网格','短边格数',11],
 Concentric:['同心波纹','圆环数量',18],Ribbons:['丝带','丝带数量',7]
};
const defaults={preset:'Sunburst',count:42,seed:235,size:1,stroke:3,gap:1,angle:0,speed:1,amplitude:1,direction:'cw',color:'#ff529a',accent:'#f8f5eb',opacity:1,bg:'#101010',transparent:false,aspect:'16:9',duration:6};
const sizes={'16:9':[1920,1080],'9:16':[1080,1920],'1:1':[1080,1080],'4:3':[1440,1080]};
function draw(canvas,p,seconds,opaque=false){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,unit=Math.min(W,H)/600;
 const w=W/unit,h=H/unit,t=TAU*seconds*p.speed/p.duration*(p.direction==='cw'?1:-1);
 const {count:n,amplitude:a,size:s,stroke:b,gap:g}=p;
 let seed=p.seed;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const phase=rnd()*TAU;
 c.save();c.clearRect(0,0,W,H);
 if(!p.transparent||opaque){c.fillStyle=p.bg;c.fillRect(0,0,W,H)}
 c.translate(W/2,H/2);c.scale(unit,unit);c.rotate(p.angle*PI/180);c.globalAlpha=p.opacity;
 c.lineWidth=b;c.lineJoin='round';c.lineCap='round';
 const color=i=>i%4===0?p.accent:p.color;
 const disc=(x,y,r,co)=>{c.fillStyle=co;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
 if(p.preset==='Grid Pulse'){
  const d=600*g/n,lim=Math.ceil(Math.hypot(w,h)/d/2);
  for(let i=-lim;i<=lim;i++)for(let j=-lim;j<=lim;j++){
   const x=i*d,y=j*d;
   const rotation=p.angle*PI/180;
   if(Math.abs(x*cos(rotation)-y*sin(rotation))>w/2+2*d||Math.abs(y*cos(rotation)+x*sin(rotation))>h/2+2*d)continue;
   const v=.5+.5*sin(t*2-Math.hypot(i+sin(phase)*3,j+cos(phase)*3)*.83+phase);
   const r=d*.33*s*Math.max(.06,1+(v-.6)*a*1.35);
   c.save();c.translate(x,y);c.rotate(t+v*PI);c.lineWidth=Math.min(b,r);
   c.strokeStyle=v>.66?p.accent:p.color;
   if((i+j)%3)c.strokeRect(-r,-r,r*2,r*2);else disc(0,0,r,c.strokeStyle);
   c.restore();
  }
 }else for(let i=0;i<n;i++){
  const q=(i+.5)/n,u=rnd(),f=TAU*u,co=color(i);
  c.save();c.fillStyle=c.strokeStyle=co;
  switch(p.preset){
   case 'Sunburst':{
    c.rotate(q*TAU+t*.5+phase);
    const l=(110+100*u+38*a*sin(q*TAU*5+t*2))*s;
    const start=(64+18*a*cos(t+q*TAU*3))*g;
    const width=b*2.4+2;
    c.beginPath();c.moveTo(start,-b*.6);c.lineTo(start+l,-width);
    c.lineTo(start+l,width);c.lineTo(start,b*.6);c.closePath();c.fill();
    if(i%3===0)disc(start+l+22,0,b*1.6,co);
    break;
   }
   case 'Orbit':{
    const rx=(95+q*315)*s*g,ry=(45+q*112)*s;
    const theta=f+t*(1+i%3)*(i%2?1:-1);
    c.rotate((q-.5)*1.08+.24*a*sin(t+f));
    c.lineWidth=b*(.3+u*.75);c.strokeStyle=p.color;
    c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.stroke();
    disc(rx*cos(theta),ry*sin(theta),(6+16*u)*s,i%2?p.accent:p.color);
    if(!i)disc(0,0,38*s,p.accent);
    break;
   }
   case 'Flow Lines':{
    c.beginPath();
    const limit=Math.hypot(w,h)/2;
    for(let x=-limit;x<=limit+5;x+=4){
     const y=(q-.5)*345*g+a*(80*sin(x*.008/s+t+q*5+phase)+45*cos(x*.014/s-t+q*2)+u*9);
     c.lineTo(x,y);
    }
    c.stroke();break;
   }
   case 'Concentric':{
    const z=(q+seconds*p.speed/p.duration*(p.direction==='cw'?1:-1)+10)%1;
    const r=8+z*380*g*s;
    c.globalAlpha*=Math.sin(z*PI);
    c.lineWidth=b*(1+2*z);
    c.beginPath();c.arc(52*a*cos(t+z*5+phase),38*a*sin(t+z*5),r,0,TAU);c.stroke();break;
   }
   case 'Ribbons':{
    const length=Math.hypot(w,h)*.58,band=(q-.5)*340*g;
    c.beginPath();
    for(let side of [1,-1])for(let j=-160;j<=160;j++){
     const x=j*side*length/160,ang=x*.009/s+f+t;
     c.lineTo(x,band+a*(cos(ang)*78+42*sin(x*.013-2*t+q*6))+side*(b+14*s)*(1+.9*sin(ang*2)));
    }
    c.closePath();c.fill();break;
   }
  }
  c.restore();
 }
 c.restore();
}
function open(app){
 const {section,slider,select,toggle,button,toast,modal,download,canvasBlob,encodeWebM}=Lab;
 const p={...defaults},key='eyesball.motion.v1';
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  for(const [k,v] of Object.entries(defaults)){
   const x=saved?.[k];
   if(typeof x!==typeof v)continue;
   if(typeof x==='string'&&!(/^#[0-9a-f]{6}$/i.test(x)||Object.hasOwn(presets,x)||Object.hasOwn(sizes,x)||['cw','ccw'].includes(x)))continue;
   if(typeof x==='number'&&(!Number.isFinite(x)||Math.abs(x)>99999))continue;
   p[k]=x;
  }
  if(!Object.hasOwn(presets,p.preset)||!Object.hasOwn(sizes,p.aspect))Object.assign(p,defaults);
 }catch{}
 const pick=(k,label,opts)=>select(k,label,p[k],opts);
 const range=(k,label,min,max,step=1)=>slider(k,label,p[k],min,max,step);
 const swatch=(k,label)=>`<label>${label}<input name="${k}" type="color" value="${p[k]}"></label>`;
 const palettes=[['#ff529a','#fffdf5','#101010'],['#121212','#ff388c','#f5f2ed'],['#eaffa1','#ff8b42','#2235ba'],['#79e2d8','#fce588','#281548']];
 const controls=section('01','动态图形',pick('preset','选择预设',Object.fromEntries(Object.entries(presets).map(([k,v])=>[k,k+' / '+v[0]])))+
 '<div class="seedline"><label>种子 <input type="number" name="seed" min="0" max="99999" value="'+p.seed+'"></label>'+button('随机生成 ↻','shuffle')+'</div>'+
 range('count',presets[p.preset][1],3,64)+range('size','图形大小',.3,2,.05)+range('stroke','线条粗细',1,12,.5)+range('gap','图形间距',.5,2,.05)+range('angle','旋转角度',-180,180))+
 section('02','画幅与运动',pick('aspect','画幅比例',Object.fromEntries(Object.keys(sizes).map(s=>[s,s])))+range('duration','时长（秒）',1,15)+range('speed','运动速度',.25,3,.25)+range('amplitude','运动幅度',0,2,.05)+pick('direction','运动方向',{cw:'正向',ccw:'反向'}))+
 section('03','色彩','<div class="palettes">'+palettes.map((v,i)=>'<button type="button" aria-label="配色 '+(i+1)+'" style="background:linear-gradient(110deg,'+v[0]+' 35%,'+v[1]+' 35% 65%,'+v[2]+' 65%)"></button>').join('')+'</div><div class="swatches">'+swatch('color','主色')+swatch('accent','强调色')+swatch('bg','背景')+'</div>'+range('opacity','不透明度',0,1,.01)+toggle('transparent','透明背景 · PNG',p.transparent));
 Lab.workspaceLayout(app,controls);
 const $=s=>app.querySelector(s);
 $('.tool-number').textContent='02';
 $('.workspace-toolbar h1').innerHTML='Motion Graphics <span>动态图形</span>';
 $('.panel-foot').textContent='EYESBALL ENGINE / 002';
 $('#scene-status').textContent='CANVAS / MOTION GRAPHICS';
 $('.preview-tools span').textContent='拖动时间轴查看每一帧';
 $('#reset-camera').remove();
 $('.timeline-track span:last-child').textContent='MOTION GRAPHICS';
 $('#loading').remove();
 const canvas=document.createElement('canvas'),form=$('#parameters'),timeline=$('#timeline'),play=$('#play');
 $('#stage').append(canvas);canvas.className='motion-art';
 const inputs=form.elements;
 let time=0,raf,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,last=performance.now();
 const stamp=t=>'00:'+t.toFixed(2).padStart(5,'0');
 function paint(){
  draw(canvas,p,time);timeline.value=time;
  $('#time-label').textContent=stamp(time)+' / '+stamp(p.duration);
  play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?'暂停动画':'播放动画');
 }
 function update(){
  for(const el of form.querySelectorAll('input[type=range]')){
   p[el.name]=Math.max(+el.min,Math.min(+el.max,p[el.name]));
   el.value=p[el.name];el.previousElementSibling.querySelector('output').value=el.value;
  }
  inputs.count.previousElementSibling.firstChild.nodeValue=presets[p.preset][1];
  const [w,h]=sizes[p.aspect];if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  $('#frame-label').textContent=w+' × '+h+' / 30 FPS';
  $('#clip-label').textContent=p.preset.toUpperCase();
  timeline.max=p.duration;time=Math.min(time,p.duration);
  $('.ruler').innerHTML=Array.from({length:6},(_,i)=>'<span>'+ +(p.duration*i/5).toFixed(1)+'</span>').join('');
  try{localStorage.setItem(key,JSON.stringify(p))}catch{}
  paint();
 }
 form.oninput=({target:el})=>{
  if(!el.name)return;
  if(el.type==='number'&&!el.validity.valid)return;
  p[el.name]=el.type==='checkbox'?el.checked:typeof p[el.name]==='number'?+el.value:el.value;
  if(el.name==='preset'){p.count=presets[p.preset][2];time=0}
  update();
 };
 form.onsubmit=e=>e.preventDefault();
 $('#shuffle').onclick=()=>{p.seed=Math.floor(Math.random()*1e5);inputs.seed.value=p.seed;update()};
 app.querySelectorAll('.palettes button').forEach((el,i)=>el.onclick=()=>{
  ['color','accent','bg'].forEach((k,j)=>inputs[k].value=p[k]=palettes[i][j]);update();
 });
 $('#reset-params').onclick=()=>{
  Object.assign(p,defaults);time=0;
  for(const el of form.elements)if(el.name)el[el.type==='checkbox'?'checked':'value']=p[el.name];
  update();
 };
 timeline.oninput=()=>{time=+timeline.value;playing=false;paint()};
 play.onclick=()=>{if(time>=p.duration)time=0;playing=!playing;paint()};
 function tick(now){
  if(playing){time+=Math.min((now-last)/1000,.1);
   if(time>=p.duration){if($('#loop').checked)time%=p.duration;else{time=p.duration;playing=false}}
   paint();
  }
  last=now;raf=requestAnimationFrame(tick);
 }
 update();raf=requestAnimationFrame(tick);
 async function png(){try{download(await canvasBlob(canvas),'eyesball-'+p.preset+'.png')}catch(e){toast(e.message)}}
 $('#snapshot').onclick=png;
 $('#export').onclick=()=>{
  const was=playing;playing=false;paint();
  const [width,height]=sizes[p.aspect],frames=p.duration*30;
  const d=modal('导出动态图形',`<p>${width} × ${height}　/　30 FPS　/　${p.duration} 秒</p><p>PNG 保存当前帧，WebM 使用所选背景色。</p>
   <progress max="${frames}" value="0"></progress><p role="status"></p><div class="export-actions">${button('保存 PNG','png')}${button('导出 WebM','webm','primary')}</div>`);
  d.addEventListener('close',()=>{playing=was});
  d.querySelector('#png').onclick=png;
  d.querySelector('#webm').onclick=async e=>{
   const status=d.querySelector('[role=status]'),btn=e.currentTarget;
   btn.disabled=true;status.textContent='正在准备导出…';
   try{
    if(!window.VideoEncoder||!window.VideoFrame)throw Error('此浏览器不支持逐帧视频编码，请使用新版 Chrome 或 Edge。');
    const out=document.createElement('canvas');out.width=width;out.height=height;
    const file=await encodeWebM({renderer:{domElement:out},render:t=>draw(out,p,t,true)},
     {width,height,frames,onProgress:n=>{d.querySelector('progress').value=n;status.textContent='已渲染 '+n+' / '+frames+' 帧'},isCanceled:()=>!d.open||!d.isConnected});
    if(d.open&&d.isConnected){download(file,'eyesball-'+p.preset+'.webm');status.textContent='导出完成'}
   }catch(err){status.textContent=err.message}finally{btn.disabled=false}
  };
 };
 return ()=>cancelAnimationFrame(raf);
}
return {draw,defaults,open};
})();
