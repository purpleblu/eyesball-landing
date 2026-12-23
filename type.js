// Small extruded letter meshes. Project and depth-sort the faces without a WebGL dependency.
function typeStudio(el){
 const outlines=[
 [[0,0],[92,0],[92,32],[64,32],[64,130],[28,130],[28,32],[0,32]],
 [[0,0],[37,0],[50,43],[64,0],[100,0],[68,78],[68,130],[32,130],[32,78]],
 [[0,0],[68,0],[89,19],[89,66],[70,85],[36,85],[36,130],[0,130]],
 [[0,0],[85,0],[85,30],[36,30],[36,48],[77,48],[77,78],[36,78],[36,99],[85,99],[85,130],[0,130]]
 ];
 const hole=[[36,28],[36,57],[54,57],[57,53],[57,31],[54,28]];
 const offsets=[[-140,-54,1],[-49,52,-1],[47,-62,1],[144,59,-1]];
 let yaw=-.42,pitch=-.29,drag=null,fly={amount:0},spread=false,lock=0;
 const button=document.querySelector('#scatter');
 function change(value){
   engaged=true;spread=value;button.textContent=value?'聚回字母':'散开字母';button.setAttribute('aria-pressed',value);
   gsap.to(fly,{amount:+value,duration:reduced?.01:1.12,ease:'power2.inOut',overwrite:true});
   cue(value?230:110);
 }
 button.onclick=()=>change(!spread);
 document.querySelector('#reset').onclick=()=>{yaw=-.42;pitch=-.29;change(false);lock=performance.now()+1400};
 el.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   engaged=true;
   el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
 };
 el.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return;
   yaw=drag.yaw+(e.clientX-drag.x)/el.clientWidth*6;
   pitch=drag.pitch-(e.clientY-drag.y)/el.clientWidth*5;
 };
 el.onlostpointercapture=()=>{drag=null;lock=performance.now()+2200};
 el.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();yaw+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0;
  pitch+=e.key==='ArrowDown'?-.2:e.key==='ArrowUp'?.2:0; lock=performance.now()+2000;
 };
 let c,w,h,ratio,previous=0,engaged=false;
 return (t,arrive)=>{
  if(w!==el.clientWidth||h!==el.clientHeight){
   w=el.clientWidth;h=el.clientHeight;ratio=Math.min(devicePixelRatio,2);
   c=layer(w,h,ratio,el);c.translate(w/2,h/2);let scale=Math.min(w/505,h/315);
   c.scale(scale,scale);c.rotate(-.08);c.lineJoin='round';
  }
  if(engaged)arrive=1;
  let dt=Math.min(.05,t-previous);previous=t;
  if(!drag&&performance.now()>lock&&!reduced){
    yaw+=(-.42+Math.sin(.72*t)*.22-yaw+TAU*Math.round(yaw/TAU))*dt*1.4;
    pitch+=(-.29+Math.sin(t*.53)*.10-pitch+TAU*Math.round(pitch/TAU))*dt*1.4;
  }
  c.save();c.resetTransform();c.clearRect(0,0,el.width,el.height);c.restore();
  let faces=[],f=fly.amount;
  const turn=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  outlines.forEach((path,i)=>{
   let [dx,dy,sign]=offsets[i], phase=t*.86+i*2, a=1-smooth((arrive-i*.05)/.85);
   function project([u,v],z){
    let x=u-46,y=v-65;
    [x,y]=turn(x,y,sign*(.45*f*Math.sin(phase)+1.5*a));
    [x,z]=turn(x,z,f*(1.68*Math.sin(phase)+sign*.56)+3*a);
    [y,z]=turn(y,z,pitch+f*Math.sin(phase)*.55);
    x+=dx+f*13*Math.cos(phase);
    y+=dy*f+Math.sin(phase)*f*20+sign*220*a;
    [x,z]=turn(x,z,yaw);
    z+=a*230+f*35*Math.cos(phase);
    let k=(1-f*.13)*(1-.28*Math.abs(Math.sin(pitch)))*820/(820-z);
    return [x*k,y*k,z];
   }
   let edges=i===2?[path,hole]:[path];
   function face(paths,kind){
    let pts=paths[0],depth=pts.reduce((sum,p)=>sum+p[2],0)/pts.length;
    let area=pts.reduce((s,[x,y],j)=>{let q=pts[(j+1)%pts.length];return s+x*q[1]-y*q[0]},0);
    if(area>0)faces.push({paths,kind,depth});
   }
   face(edges.map(edge=>edge.map(p=>project(p,23))),0);
   face(edges.map(edge=>edge.map(p=>project(p,-23)).reverse()),1);
   edges.forEach(edge=>edge.forEach((p,j)=>{
     let q=edge[(j+1)%edge.length];
     face([[project(q,23),project(p,23),project(p,-23),project(q,-23)]],2);
   }));
  });
  faces.sort((a,b)=>a.depth-b.depth);
  for(let {paths,kind} of faces){
    c.beginPath();for(let path of paths){path.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
    c.fillStyle=kind===2?pink:paper;c.fill('evenodd');c.strokeStyle=ink;c.lineWidth=2.3;c.stroke();
    if(kind===2){
      let [a,b,d,e]=paths[0];
      const mix=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
      for(let u=.03;u<1;u+=.08)line(c,[mix(a,b,u),mix(e,d,Math.min(1,u+.08))],.8,ink);
    }
  }
 }
}
