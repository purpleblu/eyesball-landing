const app=document.querySelector('#app');
const portfolio='https://purpleblu.github.io/roaming-cinema/portfolio/#eyesball';
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
window.studioNav=()=>`<header class="lab-nav">
  <a class="wordmark" href="#/" aria-label="Eyesball 创作平台首页"><img src="../assets/mark.svg" alt="">EYESBALL</a>
  <nav><button class="lib-open" type="button">特效库</button>${location.hash.startsWith('#/')&&location.hash!=='#/'&&location.hash!=='#/library'?'<a href="#/">← 工具首页</a>':'<a href="'+portfolio+'">作品集 ↗</a>'}
  <a href="../">交互官网 ↗</a></nav>
</header>`;

async function studio(){
 app.innerHTML=studioNav()+`<main class="lab-home">
 <section class="mast-art">
 <h1>STUDIO<span>.</span></h1>
 <div class="eye-print" aria-hidden="true"></div>
 <p>从<span>文字</span>、<span>图形</span>或<span>视频</span>开始，<br>做一段会动的画面。</p>
 </section>
 <div class="tools-pair">
 <article>
 <div class="screen type-screen">
 <div id="sample3d"></div>
 <button id="pause" aria-label="暂停预览">Ⅱ</button>
 <span>轻点进入 · 拖动旋转</span></div>
 <a href="#/typography"><em>01</em><div><h2>3D Typography</h2><p>三维动态文字　/　输入英文，让字母散开再重组</p></div><b>↗</b></a>
 </article>
 <article>
 <a class="screen motion-screen" href="#/motion" aria-label="打开动态图形工作台"><canvas width="1200" height="600"></canvas></a>
 <a href="#/motion"><em>02</em><div><h2>Motion Graphics</h2><p>动态图形　/　从六种预设开始，调出自己的节奏</p></div><b>↗</b></a>
 </article>
 <article>
 <a class="screen fx-screen" href="#/effects" aria-label="打开视频特效工作台"><canvas width="216" height="384"></canvas><span>GLITCH JUMP<br><small>VIDEO FX</small></span></a>
 <a href="#/effects"><em>03</em><div><h2>Video Effects</h2><p>视频特效　/　导入人物素材，叠加点线、标签与表情</p></div><b>↗</b></a>
 </article>
 <article>
 <a class="screen layer-screen" href="#/layers" aria-label="打开图层合成"><canvas width="780" height="390"></canvas></a>
 <a href="#/layers"><em>04</em><div><h2>Layer Lab</h2><p>图层合成　/　叠加图形、文字与视频转场</p></div><b>↗</b></a>
 </article>
 <article class="cf-home">
 <a class="screen layer-screen" href="#/crowd" aria-label="打开群像追踪"><canvas width="780" height="390"></canvas></a>
 <a href="#/crowd"><em>05</em><div><h2>Crowd Lab</h2><p>群像追踪　/　识别人群或同款物品，生成点云、墨迹与连线</p></div><b>↗</b></a>
 </article>
 </div>
 <footer><span>本地渲染 · PNG / WebM</span><img class="artist-credit" src="../assets/eyesball-x-artist-name-white.png" alt="Eyesball × 锁骨荡秋千"></footer>
 </main>`;
 const draw=makeEye(),eye=app.querySelector('.eye-print');
 eye.append(draw(1,0,0));
 const host=app.querySelector('#sample3d'),motion=app.querySelector('.motion-screen canvas');
 const art=app.querySelector('.layer-screen canvas').getContext('2d'),layers=LayerLab.recipe('print');
 Crowd.preview(app.querySelector(".cf-home canvas"),"boxes",2);
 const effects=new VideoEffects.Renderer(app.querySelector('.fx-screen canvas'));
 const p={...Lab.defaults,text:'eyesball',font:'code',size:2.65,depth:.55,bevel:.055,color:'#ff529a',animation:'assemble',rotateX:-14,rotateY:-18,rotateZ:-10,background:'#101010',material:'plastic',transparent:true};
 let press;
 host.onpointerdown=e=>{press=[e.clientX,e.clientY]};
 host.onpointerup=e=>{
  if(press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])<5)location.hash='/typography';
  press=null;
 };
 host.onpointercancel=()=>{press=null};
 const ctrl=app.querySelector('#pause');
 let paused=reduced,scene,frame,time=0,last=performance.now(),mx=0,my=0,dirty=true;
 function label(){ctrl.textContent=paused?'▶':'Ⅱ';ctrl.setAttribute('aria-label',paused?'播放预览':'暂停预览')}
 label();ctrl.onclick=()=>{paused=!paused;label()};
 const point=e=>{mx=(e.clientX/innerWidth-.5)*100;my=(e.clientY/innerHeight-.5)*65;dirty=true};
 window.addEventListener('pointermove',point);
 const preset={...Motion.defaults,preset:'Orbit',count:13,size:1.16,angle:-19,bg:'#f5f2ed',color:'#0c0c0c',accent:'#ff388c'};
 function tick(now){
  frame=requestAnimationFrame(tick);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.hidden||(paused&&!dirty))return;
  if(!paused)time+=dt;
  dirty=false;
  draw(1-Math.sin(Math.min(1,(time%5)/.3)*Math.PI)**6,mx,my);
  Motion.draw(motion,preset,time);
  LayerLab.draw(art,motion,layers,time,Infinity);
  effects.render(null,VideoEffects.defaults,time%VideoEffects.demoDuration);
  if(scene&&!paused&&!scene.interacting&&now-(scene.lastInteraction||-1e4)>1500){
   p.rotateY+=dt*13;scene.render(p.duration);
  }
 }
 tick(last);
 try{
  scene=new Lab.TypographyScene(host,p);scene.orbit.radius=12.6;scene.updateCamera();
  await scene.rebuild();scene.render(p.duration);
 }catch(e){host.textContent='eyesball';host.parentNode.querySelector('span').textContent='3D 预览需要 WebGL 2';scene=null}
 return ()=>{cancelAnimationFrame(frame);window.removeEventListener('pointermove',point);scene?.dispose()};
}
let cleanup,generation=0;
async function route(){
 const current=++generation;
 cleanup?.();cleanup=null;document.querySelectorAll('dialog').forEach(d=>d.remove());
 const [page,query]=location.hash.slice(2).split('?');
 const fn=page==='crowd'?Crowd.open:page==='typography'?Lab.workspace:page==='motion'?Motion.open:page==='layers'?app=>VideoWorkspace.open(app,true):page==='effects'?VideoWorkspace.open:studio;
 document.title=({crowd:'群像追踪',typography:'三维动态文字',motion:'动态图形',layers:'图层合成',effects:'视频特效'})[page]||'视觉创作平台';
 document.title+=' · Eyesball Studio';
 document.body.classList.toggle('is-studio',fn===studio);
 window.scrollTo(0,0);
 if(page==='layers'||page==='library'||fn===studio){
   await Avenue.ready;
   if(current!==generation)return;
 }
 const work=fn(app);
 const library=app.querySelector('.lib-open');
 if(library)library.onclick=()=>FXLibrary.open(fn===studio?'':page);
 if(page==='library'){
   history.replaceState(null,'','#/');
   FXLibrary.open('');
 }
 const dispose=await work;
 if(current===generation)FXLibrary.mount(page,new URLSearchParams(query).get('fx'));
 if(current===generation)cleanup=dispose;else dispose?.();
}
window.addEventListener('hashchange',route);
route();
