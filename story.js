const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pages=$$('section'), eyes=$$('.eye'), menu=$('#menu'),nav=$('#chapters'), sound=$('#sound');
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ignoreMobileResize:true});
let context,enabled=false;
function cue(freq=85){
 if(!enabled)return;
 const t=context.currentTime,osc=context.createOscillator(),vol=context.createGain();
 osc.type='sine';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(42,t+.6);
 vol.gain.setValueAtTime(.001,t);vol.gain.exponentialRampToValueAtTime(.19,t+.03);
 vol.gain.exponentialRampToValueAtTime(.001,t+.77);
 osc.connect(vol).connect(context.destination);osc.start(t);osc.stop(t+.8);
}
sound.onclick=()=>{
 context??=new AudioContext();enabled=!enabled;
 if(enabled)context.resume();else context.suspend();
 sound.setAttribute('aria-pressed',enabled);sound.lastElementChild.textContent=enabled?'SOUND ON':'SOUND OFF';cue(180);
};
function showMenu(open){
 nav.hidden=!open;menu.setAttribute('aria-expanded',open);menu.firstElementChild.textContent=open?'CLOSE':'CHAPTERS';
 $('main').inert=open;document.body.style.overflowY=open?'hidden':'';
 if(open)nav.querySelector('button').focus({preventScroll:true});
}
menu.onclick=()=>showMenu(nav.hidden);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!nav.hidden){showMenu(false);menu.focus()}});
$$('[data-go]').forEach(b=>b.onclick=()=>{
 let i=+b.dataset.go, page=pages[i];showMenu(false);
 let distance=page.offsetHeight-page.firstElementChild.offsetHeight;
 scrollTo({top:page.offsetTop+distance*[0,b.id==='next'?.04:.86,.73,.87,1][i],behavior:reduced?'instant':'smooth'});
});
for(let [key,id,label] of [['product','#product','产品'],['homepage','#home','个人主页']]){
 let link=$(id);link.href=CONFIG[key]||'#end';
 if(!CONFIG[key])link.onclick=e=>{e.preventDefault();$('#notice').textContent=label+'链接暂未开放'};
}
function grain(){
 const el=$('.dust'),w=innerWidth,h=innerHeight,ctx=layer(w,h,1,el),d=ctx.createImageData(w,h);
 const rand=randomSource(80);
 for(let i=0;i<d.data.length;i+=4){
   const v=rand()**4*145;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;
 }
 ctx.putImageData(d,0,0);etch($('#rays'));
}
grain();
let resizeTimer;
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(grain,180)});
const drawEye=makeEye(),drawMovie=remix($('#movie')),drawType=typeStudio($('#letters'));
const eyeContexts=eyes.map((el,i)=>layer(1120,610,(i===0?1.55:.8)*(innerWidth<720?.6:1),el));
for(let ctx of eyeContexts.slice(1))ctx.drawImage(drawEye(1,0,0),0,0,1120,610);
let progress=[0,0,0,0,0],active=0,impact=false,blinkAt=5.4,opening=performance.now();
let target=[0,0],look=[0,0],lastFrame=0,lastEye,eyeKey;
addEventListener('pointermove',e=>{target=[(e.clientX/innerWidth-.5)*140,(e.clientY/innerHeight-.39)*60]});
function updateChapter(i){
 if(i!==active){
   active=i;$('.counter span').textContent='0'+(i+1);cue(115);
 }
 $$('#chapters button').forEach((b,j)=>b.toggleAttribute('aria-current',i===j));
}
pages.forEach((s,i)=>{
 let page=s.firstElementChild;
 ScrollTrigger.create({trigger:s,start:'top top',end:'bottom bottom',onUpdate:self=>progress[i]=self.progress});
 ScrollTrigger.create({trigger:s,start:'top 50%',end:'bottom 50%',onEnter:()=>updateChapter(i),onEnterBack:()=>updateChapter(i)});
 if(reduced)return;
 let tl=gsap.timeline({scrollTrigger:{trigger:s,start:'top top',end:'bottom bottom',scrub:.3}});
 tl.to({},{duration:1},0);
 if(!i){
   tl.to('.watch',{scale:1.24,duration:1,ease:'power1.in'},0)
    .to('#next',{autoAlpha:0,duration:.35},0).to('.hero-copy',{yPercent:22,duration:1},0);
 }else if(i===4){
   tl.from('#end h2',{yPercent:-250,autoAlpha:0,duration:.52,ease:'power3.in'},0)
     .from('.action',{autoAlpha:0,y:18,duration:.26},.55)
     .from('footer',{autoAlpha:0,duration:.19},.79);
 }else{
   let lines=s.querySelectorAll('h2 span');
   tl.from(lines[1],{autoAlpha:0,y:25,duration:.25},i===1?.45:.13)
     .from(s.querySelector('.panel-copy p'),{autoAlpha:0,y:15,duration:.22},i===1?.65:.37);
   if(i===3)tl.from('.shard',{scale:.82,autoAlpha:0,duration:.22,stagger:.13},0);
 }
});
if(!reduced)gsap.timeline().from('#rays',{opacity:0,duration:1.1},0)
 .from('.note',{autoAlpha:0,duration:.5},.35)
 .from('.hero-copy h1,.slash,.hero-copy p,#next',{autoAlpha:0,y:15,stagger:.14,duration:.6,ease:'power2.out'},.45);
let endBlink=false;
function animate(now){
 const t=(now-opening)/1000, seconds=reduced?0:t;
 let p=reduced?(active>0?1:0):progress[1];
 let color=p>.47;
 if(impact!==color){impact=color;document.body.classList.toggle('color',color);if(color)cue(140)}
 if(active===4&&progress[4]>=.52&&!endBlink){blinkAt=t+.2;endBlink=true;cue(94)}
 if(active!==4||progress[4]<.52)endBlink=false;
 if(t>blinkAt+.35)blinkAt=t+4.5+Math.random()*3;
 let blink=clamp((t-blinkAt)/.34);
 let open=reduced?1:smooth(t/1.32)*(1-Math.sin(Math.PI*blink)**2);
 let index=active<2?active:active===4?2:-1;
 if(index>=0&&(now-lastFrame>32||lastEye!==index)){
   lastFrame=now;
   let goal=active===1?[70,33]:reduced?[0,0]:target;
   look=look.map((v,i)=>v+(goal[i]-v)*.15);
   let art=drawEye(open,...look),key=[open.toFixed(3),...look.map(Math.round),index,CONFIG.eye?now:0].join();
   if(key!==eyeKey||index!==lastEye){
    const ctx=eyeContexts[index];ctx.clearRect(0,0,1120,610);ctx.drawImage(art,0,0,1120,610);eyeKey=key;lastEye=index;
   }
 }
 if(active<3||CONFIG.demo){
   const onFilm=active===1||(active===0&&pages[1].getBoundingClientRect().top<innerHeight)||
      (active===2&&pages[2].getBoundingClientRect().top>0);
   drawMovie(seconds,p,onFilm);
 }
 if(Math.abs(active-2)<=1&&pages[2].getBoundingClientRect().top<innerHeight&&pages[2].getBoundingClientRect().bottom>0)
   drawType(seconds,reduced?1:clamp(progress[2]*2.55+.69-Math.max(0,pages[2].getBoundingClientRect().top)/innerHeight));
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

