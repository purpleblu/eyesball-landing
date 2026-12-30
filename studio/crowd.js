// Coordinates stay normalized so the same analysis drives the editor and the export.
window.Crowd=(()=>{
  const modes={
    sequence:['整段编排','从街景展开到点云、墨迹、连线和景深，按片长自动编排。'],
    tiles:['街景展开','白底上，街景碎片从人群脚下向外展开。'],
    boxes:['反色追踪','在原片上切换三色负片框，标注目标编号。'],
    field:['全景点云','按画面明暗和边缘生成点阵，保留街景结构。'],
    dots:['轮廓点云','只显示人群或同类物品的发光轮廓。'],
    ink:['水墨拖影','提取目标剪影，沿运动方向拖出墨迹。'],
    mesh:['坐标连网','以目标为节点，连接相邻坐标并显示数字。'],
    trace:['连网描边','叠加轮廓粒子和实时连线。'],
    fog:['灰阶景深','用画面位置模拟远近，生成雾中剪影。'],
    cutouts:['彩色切片','在灰阶景深上还原每个目标的原片切片。'],
    terminal:['终端扫描','用字符重绘目标，聚焦一处显示实时数据。']
  };
  const cuts=[[0,'tiles'],[.19,'boxes'],[.23,'field'],[.28,'dots'],[.40,'ink'],[.49,'mesh'],[.56,'trace'],[.68,'fog'],[.73,'cutouts'],[.8,'terminal'],[.92,'boxes'],[.96,'field']];
  const defaults={mode:'sequence',target:'auto',limit:36,threshold:30,density:64,trail:60,links:4,color:'#56ff79',labels:true,cycles:1};
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const rand=i=>Math.abs(Math.sin(i*32.13+7.3)*18795)%1;
  const surface=()=>document.createElement('canvas');
  const names={person:'行人',car:'汽车',truck:'卡车',bus:'公交车',bicycle:'自行车',motorcycle:'摩托车',bottle:'瓶子',chair:'椅子',cup:'杯子',boat:'船',bird:'鸟',dog:'狗',cat:'猫',backpack:'背包',umbrella:'雨伞',suitcase:'行李箱',handbag:'手提包','traffic light':'红绿灯',sample:'相似物品',bench:'长椅',airplane:'飞机',horse:'马',bear:'熊',train:'列车',motorbike:'摩托车',sheep:'羊',cow:'牛',book:'书',pottedplant:'盆栽',laptop:'笔记本电脑',tv:'电视',apple:'苹果',orange:'橙子',bowl:'碗'};
  const label=k=>names[k]||k;
  const runtime='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
  const model='https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite';
  let pending;
  function detector(){
    return pending??=(async()=>{
      const {FilesetResolver,ObjectDetector}=await import(runtime+'/vision_bundle.mjs');
      const vision=await FilesetResolver.forVisionTasks(runtime+'/wasm');
      return ObjectDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:model},runningMode:'IMAGE',scoreThreshold:.2,maxResults:80});
    })().catch(e=>{pending=null;throw e});
  }
  function suppress(list){
    const keep=[];
    for(const b of list.sort((a,b)=>b.score-a.score)){
      if(!keep.some(a=>{
        const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
        const dy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
        return a.kind===b.kind&&dx>0&&dy>0&&dx*dy>.57*Math.min(a.w*a.h,b.w*b.h);
      }))keep.push(b);
      if(keep.length>=80)break;
    }
    return keep;
  }
  // Also scan overlapping tiles to help the detector see small, distant subjects.
  function recognize(ai,video,c,detail){
    const W=video.videoWidth,H=video.videoHeight,list=[];
    function scan(x,y,w,h){
      const k=480/Math.max(w,h),cw=c.canvas.width=Math.max(1,Math.round(w*k)),ch=c.canvas.height=Math.max(1,Math.round(h*k));
      c.drawImage(video,x,y,w,h,0,0,cw,ch);
      for(const {boundingBox:b,categories:[cat]} of ai.detect(c.canvas).detections){
        if(!b||!cat)continue;
        const l=b.originX/cw,t=b.originY/ch,r=l+b.width/cw,d=t+b.height/ch;
        if((x>0&&l<.01)||(y>0&&t<.01)||(x+w<W-1&&r>.99)||(y+h<H-1&&d>.99))continue;
        list.push({x:(x+w*clamp(l))/W,y:(y+h*clamp(t))/H,w:w*(clamp(r)-clamp(l))/W,h:h*(clamp(d)-clamp(t))/H,kind:cat.categoryName,score:cat.score});
      }
    }
    scan(0,0,W,H);
    if(detail)for(const i of [0,.38])for(const j of [0,.38])scan(i*W,j*H,.62*W,.62*H);
    return suppress(list.filter(b=>b.w>.006&&b.h>.006));
  }
  function pixels(c,v){
    const k=420/Math.max(v.videoWidth,v.videoHeight);
    const w=c.canvas.width=Math.max(1,Math.round(v.videoWidth*k)),h=c.canvas.height=Math.max(1,Math.round(v.videoHeight*k));
    c.drawImage(v,0,0,w,h);
    return c.getImageData(0,0,w,h);
  }
  // Multi-scale patch matching for objects outside the model's categories.
  function pattern(w,h,stride){
    const offsets=[];
    for(let j=0;j<7;j++)for(let i=0;i<7;i++)offsets.push(4*(Math.floor((j+.5)*h/7)*stride+Math.floor((i+.5)*w/7)));
    return offsets;
  }
  function match(im,ref){
    const {width:W,height:H,data:d}=im,hits=[];
    for(const scale of [1,.81,1.21]){
      const w=Math.max(6,Math.round(ref.w*W*scale)),h=Math.max(6,Math.round(ref.h*H*scale));
      const offsets=pattern(w,h,W),base=ref.data;
      const sx=Math.max(2,Math.round(w/9)),sy=Math.max(2,Math.round(h/9));
      for(let y=0;y<=H-h;y+=sy)for(let x=0;x<=W-w;x+=sx){
        let err=0;
        const start=4*(y*W+x);
        for(let i=0;i<49;i++){
          const p=start+offsets[i],q=3*i;
          err+=Math.abs(d[p]-base[q])+Math.abs(d[p+1]-base[q+1])+Math.abs(d[p+2]-base[q+2]);
          if(err>147*54)break;
        }
        if(err<147*54)hits.push({x:x/W,y:y/H,w:w/W,h:h/H,score:1-err/(147*68),kind:'sample'});
      }
    }
    return suppress(hits);
  }
  function track(frames){
    let serial=0,live=[];
    for(let n=0;n<frames.length;n++){
      const boxes=frames[n],pairs=[],taken=new Set();
      for(const a of live)for(const b of boxes){
        if(a.kind!==b.kind)continue;
        const dt=n-a.frame;
        const gap=Math.hypot((a.x+a.w/2+a.vx*dt-b.x-b.w/2)/(.012+Math.max(a.w,b.w)),(a.y+a.h/2+a.vy*dt-b.y-b.h/2)/(.012+Math.max(a.h,b.h)));
        const cost=gap+.38*Math.abs(Math.log(a.w*a.h/(b.w*b.h)))+.13*(dt-1);
        if(cost<1.12)pairs.push({a,b,cost});
      }
      for(const {a,b} of pairs.sort((u,v)=>u.cost-v.cost)){
        if(b.id||taken.has(a))continue;
        taken.add(a);b.id=a.id;
        const dt=n-a.frame;
        b.vx=.45*a.vx+.55*(b.x-a.x)/dt;b.vy=.45*a.vy+.55*(b.y-a.y)/dt;
        for(let j=1;j<dt;j++)frames[a.frame+j].push(blend(a,b,j/dt));
      }
      for(const b of boxes){
        if(!b.id){b.id=++serial;b.vx=b.vy=0}
        b.frame=n;
      }
      live=live.filter(a=>!taken.has(a)&&n-a.frame<2).concat(boxes);
    }
    return frames;
  }
  function blend(a,b,f){
    const obj={...a};
    for(const k of ['x','y','w','h','score'])obj[k]+=f*(b[k]-a[k]);
    return obj;
  }
  function subjects(p,t){
    const frames=p.frames,pos=clamp(t/p.duration)*(frames.length-1),i=Math.floor(pos),f=pos-i;
    const next=new Map((frames[i+1]||[]).map(a=>[a.id,a])),list=[];
    for(const a of frames[i]){
      if(next.has(a.id)){list.push(blend(a,next.get(a.id),f));next.delete(a.id)}
      else if(f<.5)list.push(a);
    }
    if(f>=.5)list.push(...next.values());
    const target=p.target==='auto'?p.dominant:p.target;
    return list.filter(a=>(target==='all'||target===a.kind)&&a.score>=p.threshold/100).sort((a,b)=>a.id-b.id).slice(0,p.limit);
  }
  // A small, animated plaza scene with known paths. No user media in the demo.
  function plaza(c,t){
    const W=c.canvas.width,H=c.canvas.height,list=[];
    const g=c.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#a8acae');g.addColorStop(.48,'#dedad0');g.addColorStop(1,'#e7e2d8');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    c.save();c.scale(W/900,H/700);c.translate(400,340);c.rotate(-.37);
    for(let i=-10;i<=10;i++)for(let j=-12;j<=12;j++){
      c.fillStyle='rgba(48,42,38,'+rand(i+27*j)*.08+')';c.fillRect(i*112,j*58,112,58);
      c.strokeStyle='#6c62552e';c.strokeRect(i*112,j*58,112,58);
    }
    c.fillStyle='#fffdf2ab';
    for(let i=-12;i<12;i++)c.fillRect(i*68,-410,39,230);
    c.fillStyle='#19263932';c.fillRect(-800,-720,1600,430);c.fillRect(-800,240,1600,600);
    c.restore();
    for(let i=0;i<23;i++){
      const row=Math.floor(i/5),dir=rand(i+21)>.5?1:-1;
      const u=((i%5+.5)/5+dir*(t-3)*(.018+rand(i)*.016)+rand(31+i)*.12+1.94)%1;
      const v=.18+.186*row+.08*rand(8+i)-.08*u;
      const h=Math.min(H*.21,W*.235)*(.55+v*.55),w=h*.41,x=u*W,y=v*H;
      const step=Math.sin(6*t+i*8),coat=['#142338','#393536','#22242b','#b1452c','#796247','#12171c'][i%6];
      c.save();c.translate(x,y);c.scale(h/100,h/100);
      c.fillStyle='#111b2840';c.beginPath();c.ellipse(35,20,47,7,.54,0,7);c.fill();
      c.scale(dir,1);
      c.lineCap='round';c.lineWidth=9;
      for(const sign of [-1,1]){
        c.strokeStyle=sign===1?'#29272a':'#121922';
        c.beginPath();c.moveTo(0,-43);c.lineTo(sign*step*9+3,-23);c.lineTo(step*sign*17,-5-Math.max(0,step*sign*6));c.stroke();
      }
      c.fillStyle=coat;c.beginPath();c.roundRect(-13,-83,26,50,9);c.fill();
      c.strokeStyle=coat;c.lineWidth=8;
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(sign*9,-76);c.lineTo(sign*14,-61);c.lineTo(sign*(13-step*6),-45);c.stroke();
      }
      c.fillStyle='#c68b6d';c.beginPath();c.arc(3,-88,9,0,7);c.fill();
      c.fillStyle='#211e20';c.beginPath();c.arc(0,-92,9,0,7);c.fill();
      c.fillStyle='#ffffff21';c.fillRect(-11,-76,3,34);c.restore();
      list.push({id:i+1,x:u-w/W/2,y:v-h/H,w:w/W,h:h/H,score:.96,kind:'person',vx:dir*.01});
    }
    return list;
  }
  function phase(p,t){
    if(p.mode!=='sequence')return [p.mode,p.mode==='tiles'?clamp(t/Math.min(1.4,p.duration)):1];
    const u=t>=p.duration?.99999:t/p.duration*p.cycles%1;
    const i=cuts.findLastIndex(([s])=>s<=u);
    return [cuts[i][1],(u-cuts[i][0])/((cuts[i+1]?.[0]||1)-cuts[i][0]),i];
  }
  function renderer(canvas){
    const c=canvas.getContext('2d'),demo=surface(),sample=surface().getContext('2d',{willReadFrequently:true}),mask=surface(),tint=surface();
    function render(video,p,t,original=false){
      const W=canvas.width,H=canvas.height,S=Math.max(W,H)/900;
      let [mode,k,chapter]=phase(p,t);
      let src=video,boxes;
      if(!video){
        if(demo.width!==W||demo.height!==H){demo.width=W;demo.height=H}
        boxes=plaza(demo.getContext('2d'),t).slice(0,p.limit);src=demo;
      }else boxes=p.frames?subjects(p,t):[];
      const vw=src.videoWidth||src.width,vh=src.videoHeight||src.height;
      boxes=boxes.map(b=>({...b,X:b.x*W,Y:b.y*H,B:b.w*W,D:b.h*H,cx:(b.x+b.w*.5)*W,cy:(b.y+b.h*.41)*H}));
      // Keep a visible image even when a target leaves frame or is fully occluded.
      if(!boxes.length&&!['tiles','boxes','fog','cutouts'].includes(mode))mode='field';
      const info={mode,count:boxes.length,chapter};
      if(original){c.drawImage(src,0,0,W,H);return info}
      c.save();
      const dark=['field','dots','terminal'].includes(mode);
      c.fillStyle=dark?'#020604':'#fcfcfa';c.fillRect(0,0,W,H);
      c.lineWidth=Math.max(.55,.87*S);c.font='bold '+Math.max(6,8*S)+'px monospace';
      if(mode==='tiles'||mode==='boxes'){
        if(mode==='boxes'||k>.98)c.drawImage(src,0,0,W,H);
        else{
          c.save();c.translate(W*.5,H*.56);c.transform(1,.23,-.53,.68,0,0);
          const d=95*S,tr=c.getTransform().inverse();
          for(let y=-11;y<11;y++)for(let x=-10;x<10;x++){
            const n=rand(y*19+x),q=clamp((k*k*1.58-.133*Math.hypot(x+.5,y+.5)-.21*n+.145)*3);
            if(q<=0)continue;
            const a=(x+.5)*d,b=(y+.5)*d-80*S*(1-q),r=q*d*.503;
            c.fillStyle='#706f6e';c.fillRect(a-r,b-r,r*2,r*2+(1-q)*9*S);
            c.save();c.beginPath();c.rect(a-r,b-r,2*r,2*r);c.clip();c.transform(tr.a,tr.b,tr.c,tr.d,tr.e,tr.f);
            c.drawImage(src,0,-(1-q)*48*S,W,H);c.restore();
          }
          c.restore();
        }
      }
      const fog=mode==='cutouts'||mode==='fog';
      if(fog){
        const g=c.createLinearGradient(0,0,0,H);
        g.addColorStop(0,'#090909');g.addColorStop(.39,'#333');g.addColorStop(1,'#ccc');
        c.fillStyle=g;c.fillRect(0,0,W,H);
        c.save();c.globalAlpha=.2;c.filter='grayscale(1) blur('+3*S+'px)';c.drawImage(src,0,0,W,H);c.restore();
      }
      const contours=['dots','trace','terminal','ink','fog','field'].includes(mode);
      if(contours){
        const scale=(225+3.3*p.density)/Math.max(W,H);
        const w=sample.canvas.width=Math.max(2,Math.round(W*scale)),h=sample.canvas.height=Math.max(2,Math.round(H*scale));
        sample.drawImage(src,0,0,w,h);
        const pixels=sample.getImageData(0,0,w,h).data,L=new Uint8Array(w*h);
        for(let j=0;j<L.length;j++)L[j]=(pixels[4*j]*3+pixels[4*j+1]*6+pixels[4*j+2])/10;
        const pigment=mode==='trace'?'#121212':mode==='field'&&chapter===cuts.length-1?'#fafafa':p.color;
        c.fillStyle=pigment;
        if(mode==='field'){
          for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
            const i=x+w*y,g=Math.abs(L[i-1]-L[i+1])+Math.abs(L[i-w]-L[i+w]);
            if(g<19&&rand(i)>.09)continue;
            c.globalAlpha=clamp(.1+g/110+.07*Math.sin(7*t+y));
            c.fillRect(x/scale,y/scale,1.3/scale,1.3/scale);
          }
        }else{
          const mc=mask.getContext('2d');mask.width=w;mask.height=h;
          const bitmap=mc.createImageData(w,h);
          c.font=Math.max(5,S*8)+'px monospace';
          for(const b of boxes){
            const x0=Math.max(1,Math.floor(b.x*w)),x1=Math.min(w-1,Math.ceil((b.x+b.w)*w));
            const y0=Math.max(1,Math.floor(b.y*h)),y1=Math.min(h-1,Math.ceil((b.y+b.h)*h));
            const stride=mode==='terminal'?4:1;
            for(let y=y0;y<y1;y+=stride){
              const bg=(L[w*y+x0-1]+L[w*y+x1]+L[w*(y-1)+x0-1]+L[w*(y+1)+x1])/4;
              for(let x=x0;x<x1;x+=stride){
                const i=y*w+x,g=Math.abs(L[i-1]-L[i+1])+Math.abs(L[i-w]-L[i+w]);
                const contrast=Math.abs(L[i]-bg);
                if(mode==='ink'||mode==='fog'){
                  const edge=clamp(Math.min(x-x0,x1-x,y-y0,y1-y)/Math.max(1,(x1-x0)*.11));
                  const a=edge*clamp((contrast-17+g*.19)/45);
                  const m=mode==='fog'?Math.round(105+145*(b.y+b.h)):4;
                  bitmap.data.set([m,m,m,Math.round(a*255)],i*4);
                }else if(mode==='terminal'){
                  if(contrast+g*.5>51)c.fillText('10:+/;#'[Math.floor(rand(i+Math.floor(t*7))*7)],x/scale,y/scale);
                }else if(g>39&&rand(i)>.28||contrast>50&&rand(i)<.045){
                  const r=(.4+rand(i+13)*.82)/scale;
                  c.globalAlpha=clamp(.3+g/185+.2*Math.sin(i+t*8));
                  c.fillRect(x/scale,y/scale,r,r);
                }
              }
            }
          }
          if(mode==='ink'||mode==='fog'){
            mc.putImageData(bitmap,0,0);
            if(mode==='ink'){
              c.globalAlpha=.11;
              for(const b of boxes){
                const len=p.trail*2*S*(b.vx>0?-1:1);
                if(!len)continue;
                // Vary the wash by scanline instead of translating a hard rectangle.
                const rows=Math.min(15,Math.ceil(b.h*h/3));
                for(let r=0;r<rows;r++){
                  const span=len*(.48+.32*rand(r+b.id)+.24*Math.sin(r*.65+t*3+b.id));
                  for(let j=10;j>0;j--){
                    const f=j/10,offset=span*f;
                    c.globalAlpha=.15-.1*f;
                    c.drawImage(mask,b.x*w,(b.y+r*b.h/rows)*h,b.w*w,b.h*h/rows,
                      b.X+offset,b.Y+r*b.D/rows+S*f*(9*Math.sin(f*4+b.id+t*3)+rand(r)*4),b.B,b.D/rows+1);
                  }
                }
              }
            }
            c.globalAlpha=1;c.drawImage(mask,0,0,W,H);
          }
          if(mode==='terminal'&&boxes.length){
            const a=boxes[Math.floor(t*2)%boxes.length];
            c.strokeStyle=p.color;c.strokeRect(a.X-3,a.Y-3,a.B+6,a.D+6);
            if(p.labels)c.fillText('TRACK '+a.id+'  '+a.x.toFixed(4)+' / '+a.y.toFixed(4),10*S,H-16*S);
          }
        }
      }
      c.globalAlpha=1;
      if(['mesh','trace','cutouts'].includes(mode)){
        const edges=new Set();
        c.strokeStyle=mode==='cutouts'?'#ffffff63':'#0c151684';c.fillStyle='#0c1516';
        for(const b of boxes){
          const dist=a=>Math.hypot(a.cx-b.cx,a.cy-b.cy);
          const near=boxes.filter(a=>a!==b).sort((a,d)=>dist(a)-dist(d)).slice(0,p.links);
          for(const a of near){
            const key=[a.id,b.id].sort().join('-');if(edges.has(key))continue;edges.add(key);
            c.beginPath();c.moveTo(a.cx,a.cy);c.quadraticCurveTo((a.cx+b.cx)/2,(a.cy+b.cy)/2+.095*dist(a),b.cx,b.cy);c.stroke();
          }
          c.beginPath();c.arc(b.cx,b.cy,2.6*S,0,7);c.fill();
          if(mode==='mesh'&&p.labels&&b.id%3===1)c.fillText(b.x.toFixed(6)+'  '+b.y.toFixed(6),clamp(b.cx+4*S,0,W-90*S),b.cy);
        }
      }
      if(['tiles','boxes','cutouts'].includes(mode)){
        const tc=tint.getContext('2d');
        tint.width=W;tint.height=H;
        if(mode!=='cutouts'){
          tc.drawImage(src,0,0,W,H);tc.globalCompositeOperation='difference';tc.fillStyle='white';tc.fillRect(0,0,W,H);
          tc.globalCompositeOperation='multiply';
        }
        for(const b of boxes){
          if(mode==='tiles'&&Math.hypot(b.x-.5,b.y+b.h-.56)>.095+k*.82)continue;
          const color=['#ff2032','#04e644','#15cdff','#22de46',null][(b.id*7+Math.floor(t*5))%5];
          if(mode!=='cutouts'&&color){
            tc.fillStyle=color;tc.fillRect(b.X,b.Y,b.B,b.D);
            c.drawImage(tint,b.X,b.Y,b.B,b.D,b.X,b.Y,b.B,b.D);
          }else c.drawImage(src,b.x*vw,b.y*vh,b.w*vw,b.h*vh,b.X,b.Y,b.B,b.D);
          c.strokeStyle=mode==='cutouts'?'#171715':color||'#1e2124';c.strokeRect(b.X,b.Y,b.B,b.D);
          if(p.labels){
            const id=String(b.id).padStart(3,'0'),tag=mode==='cutouts'?'#'+id+' '+b.score.toFixed(2):id;
            c.fillStyle='#161715';c.fillRect(b.X,b.Y-10*S,c.measureText(tag).width+4*S,10*S);
            c.fillStyle=mode==='cutouts'?'#fff':color||'#fff';c.fillText(tag,b.X+2*S,b.Y-2*S);
          }
        }
      }
      c.restore();return info;
    }
    return {render};
  }
  const previews=new WeakMap();
  function preview(canvas,mode,t){
    if(!previews.has(canvas))previews.set(canvas,renderer(canvas));
    previews.get(canvas).render(null,{...defaults,duration:6,mode},t);
  }
  function open(app){
    const {section,button,slider,select,toast,download,canvasBlob,modal}=Lab;
    const p={...defaults,crowd:true,duration:6};
    Lab.workspaceLayout(app,section('01','街景素材 / Source',`
      <label class="fx-upload" id="cf-drop"><input id="cf-file" type="file" accept="video/*"><strong>＋ 导入视频</strong><span>多人街景，或一组外观相似的物品</span></label>
      <div class="fx-source-info"><span id="cf-name">广场 · 动态示例</span>${button('示例','cf-demo')}</div>
      <div class="cf-actions">${button('自动识别','cf-auto')}${button('框选同款','cf-match')}</div>
      <p id="cf-status" role="status" class="fx-help"></p><progress id="cf-progress" hidden></progress>
      ${select('target','追踪对象','auto',{auto:'自动 · 行人'})}
      <label class="cf-check"><input type="checkbox" id="cf-detail"> 小目标增强 · 分区识别，耗时更长</label>`)+
      section('02','画面效果 / Looks',`<div class="cf-modes">${Object.entries(modes).map(([id,[name]])=>'<button type="button" data-crowd="'+id+'"><canvas width="154" height="77"></canvas>'+name+'</button>').join('')}</div><p class="fx-help" id="cf-help"></p>`)+
      section('03','细节调整 / Fine tune',
        slider('limit','最多目标',p.limit,1,80)+slider('threshold','匹配门槛',p.threshold,20,90)+slider('cycles','整段重复次数',1,1,8)+slider('density','点云密度',p.density,1,100)+slider('links','近邻连线',p.links,1,10)+slider('trail','拖影长度',p.trail,0,100)+
        '<label class="fx-color">点云与终端<input name="color" type="color" value="'+p.color+'"></label><label class="cf-check"><input name="labels" type="checkbox" checked> 显示编号和坐标</label><p class="fx-help">首次自动识别需要联网加载模型，视频留在本机。遮挡、过小或运动模糊可能造成漏检。框选时请贴紧物品边缘，选择颜色、大小接近的同款。</p>'));
    const $=q=>app.querySelector(q),canvas=surface(),player=renderer(canvas),bar=$('#timeline'),strip=$('.timeline-track'),status=$('#cf-status'),progress=$('#cf-progress'),form=$('#parameters');
    $('.workspace-shell').classList.add('video-workspace','crowd-workspace');
    $('.workspace-toolbar h1').innerHTML='Crowd Lab <span>群像追踪</span>';
    $('.tool-number').textContent='05';$('.saved-label').textContent='本地识别';
    $('.panel-foot').textContent='EYESBALL ENGINE / 005';
    $('#loading').remove();$('#scene-status').textContent='CANVAS / OBJECT TRACKS';
    $('#reset-camera').textContent='原片对照';$('.timeline-unit').textContent='点击色块定位';
    canvas.className='motion-art fx-art';$('#stage').append(canvas);
    let file,video,url,epoch=0,stopped=false,busy=false,exporter,abortScan;
    let original=false,marking=false,origin,t=.72,raf,last=performance.now(),playing=false;
    const clock=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+(v%60).toFixed(2).padStart(5,'0');
    function size(max){
      const w=video?.videoWidth||900,h=video?.videoHeight||700,k=Math.min(video?1:2,max/Math.max(w,h));
      return [w,h].map(v=>Math.max(2,Math.round(v*k/2)*2));
    }
    function controls(){
      const pending=busy||!!exporter,blocked=pending||marking;
      for(const q of ['#export','#snapshot'])$(q).disabled=blocked||!!video&&!p.frames;
      $('#play').disabled=bar.disabled=blocked;
      $('#cf-match').disabled=!video||!!exporter;
      $('#cf-auto').disabled=!video||!!exporter;
      $('#cf-auto').textContent=busy?'取消分析':'自动识别';
      $('#cf-match').textContent=marking?'取消框选':'框选同款';
      $('#cf-detail').disabled=pending;
      $('#reset-camera').disabled=blocked;
      $('#reset-camera').setAttribute('aria-pressed',String(original||marking));
      $('#play').textContent=playing?'Ⅱ':'▶';$('#play').setAttribute('aria-label',playing?'暂停':'播放');
      canvas.classList.toggle('marking',marking);
      progress.hidden=!busy;
      $('#target').disabled=!video||!p.frames||busy;
    }
    function build(){
      [canvas.width,canvas.height]=size(960);
      $('#frame-label').textContent=(video?video.videoWidth+' × '+video.videoHeight:'900 × 700')+' / PREVIEW';
      bar.max=p.duration;
      $('.ruler').innerHTML=Array.from({length:6},(_,i)=>'<span>'+(p.duration*i/5).toFixed(1)+'s</span>').join('');
      strip.replaceChildren();
      const seq=p.mode==='sequence',n=seq?p.cycles:1;
      for(let j=0;j<n;j++)for(const [i,[at,id]] of (seq?cuts:[[0,p.mode]]).entries()){
        const b=document.createElement('button'),span=seq?(cuts[i+1]?.[0]||1)-at:1;
        b.type='button';b.style.flex=span+' 1 0%';b.textContent=span/n<.035?'':modes[id][0];b.title=modes[id][0]+' · '+((j+at)*p.duration/n).toFixed(2)+'s';
        b.onclick=()=>{if(!busy&&!marking)seek((j+at+.35*span)*p.duration/n)};
        strip.append(b);
      }
      for(const el of form.querySelectorAll('[data-crowd]'))el.setAttribute('aria-pressed',String(el.dataset.crowd===p.mode));
      $('#cf-help').textContent=modes[p.mode][1];
      for(const [id,types] of Object.entries({cycles:[],density:['dots','field','trace','terminal'],links:['mesh','trace','cutouts'],trail:['ink'],color:['dots','field','terminal']}))
        form.elements[id].closest('label').hidden=!seq&&!types.includes(p.mode);
      controls();paint();
    }
    function paint(){
      if(stopped||busy||video&&(video.readyState<2||video.seeking))return;
      const info=player.render(video,p,t,original||marking||!!video&&!p.frames);
      $('.preview-tools > span').textContent=marking?'拖出一个框，圈住一个完整物品':original||video&&!p.frames?'原片':info.count?modes[info.mode][0]+'  /  '+info.count+' 个目标':'本帧未匹配 · 试试降低门槛';
      bar.value=t;$('#time-label').textContent=clock(t)+' / '+clock(p.duration);
      const active=info.chapter===undefined?0:Math.min(p.cycles-1,Math.floor(t*p.cycles/p.duration))*cuts.length+info.chapter;
      if(!strip.children[active]?.classList.contains('cf-active')){
        strip.querySelector('.cf-active')?.classList.remove('cf-active');strip.children[active]?.classList.add('cf-active');
      }
    }
    function play(on){
      playing=on&&!busy&&!marking&&!exporter;
      if(playing&&t>=p.duration-.005){t=0;if(video)video.currentTime=0}
      if(video){
        if(playing){const el=video;el.play().catch(()=>{if(el===video&&el.paused)play(false)})}
        else video.pause();
      }
      last=performance.now();controls();
    }
    function seek(v){
      play(false);t=v;
      if(video)video.currentTime=clamp(v,0,Math.max(0,p.duration-.001));
      else paint();
    }
    function tick(now){
      if(playing){
        t=video?video.currentTime:t+Math.min(.1,(now-last)/1000);
        if(t>=p.duration||video?.ended){
          if($('#loop').checked){t=0;if(video){video.currentTime=0;play(true)}}
          else{t=p.duration;play(false)}
        }
        paint();
      }
      last=now;raf=requestAnimationFrame(tick);
    }
    function clearScan(){
      epoch++;abortScan?.();abortScan=null;busy=false;marking=false;origin=null;play(false);
    }
    function release(){
      clearScan();
      if(video){video.onseeked=null;video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
      file=video=url=null;p.frames=null;original=false;p.target='auto';
      $('#target').replaceChildren(new Option('自动 · 行人','auto'));
    }
    function demo(){
      release();p.duration=6;t=.72;
      $('#cf-name').textContent='广场 · 动态示例';status.textContent='导入视频后自动分析。也可以暂停画面，框选一个物品找同款。';
      build();play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function load(f){
      if(!f)return;
      if(f.type&&!f.type.startsWith('video/'))return toast('请导入视频文件');
      release();const current=epoch;
      file=f;url=URL.createObjectURL(f);video=document.createElement('video');video.muted=true;video.playsInline=true;
      t=0;busy=true;controls();$('#cf-match').disabled=$('#cf-auto').disabled=true;
      $('#cf-name').textContent=f.name;status.textContent='读取视频…';
      video.onerror=()=>{if(epoch===current){demo();toast('读不到该视频，建议换用 H.264 MP4')}};
      video.onloadeddata=()=>{
        if(epoch!==current)return;
        if(!Number.isFinite(video.duration)||!video.videoWidth||video.duration<=0){demo();toast('视频时长无效');return}
        p.duration=video.duration;busy=false;
        video.onseeked=()=>{if(!busy)paint()};
        build();analyze();
      };
      video.src=url;
    }
    function waitFrame(el,time,signal){
      if(!el.seeking&&Math.abs(el.currentTime-time)<.0001&&el.readyState>=2)return Promise.resolve();
      return new Promise((resolve,reject)=>{
        const done=err=>{clearTimeout(timer);el.removeEventListener('seeked',ready);signal.removeEventListener('abort',cancel);err?reject(err):resolve()};
        const ready=()=>done(),cancel=()=>done(Error('已取消'));
        const timer=setTimeout(()=>done(Error('视频定位超时，请换用较短的 MP4')),10000);
        signal.addEventListener('abort',cancel,{once:true});el.addEventListener('seeked',ready,{once:true});el.currentTime=time;
      });
    }
    async function analyze(ref){
      clearScan();
      const current=epoch,el=video,controller=new AbortController(),detail=$('#cf-detail').checked;
      abortScan=()=>controller.abort();busy=true;original=false;controls();progress.removeAttribute('value');
      status.textContent=ref?'正在匹配同款…':'加载检测模型，请稍候…';
      const c=surface().getContext('2d',{willReadFrequently:true}),frames=[],counts=new Map();
      const steps=Math.min(1800,Math.max(1,Math.ceil(p.duration*6)));
      try{
        const ai=ref?null:await detector();
        if(current!==epoch)return;
        progress.max=steps+1;
        for(let i=0;i<=steps;i++){
          await waitFrame(el,Math.min(p.duration*i/steps,Math.max(0,p.duration-.015)),controller.signal);
          if(current!==epoch)return;
          const result=ref?match(pixels(c,el),ref):recognize(ai,el,c,detail);
          for(const b of result)counts.set(b.kind,(counts.get(b.kind)||0)+b.score);
          frames.push(result);
          progress.value=i+1;status.textContent=(ref?'匹配同款':'识别目标')+' · '+(i+1)+' / '+(steps+1)+'　当前 '+result.length+' 个';
          if(i%3===0)await new Promise(resolve=>setTimeout(resolve,0));
          if(current!==epoch)return;
        }
        // Suppress isolated weak classifications in the menu, e.g. signage mistaken for objects.
        const sorted=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a));
        const kinds=sorted.filter((kind,i)=>!i||frames.filter(row=>row.some(b=>b.kind===kind&&b.score>=.3)).length>=Math.min(3,frames.length));
        const allowed=new Set(kinds);
        p.frames=kinds.length?track(frames.map(row=>row.filter(b=>allowed.has(b.kind)))):null;p.dominant=kinds[0];p.target='auto';
        $('#target').replaceChildren(new Option(kinds.length?'自动 · '+label(kinds[0]):'暂无目标','auto'),new Option('所有类别','all'),...kinds.map(k=>new Option(label(k),k)));
        status.textContent=kinds.length?'分析完成 · '+label(kinds[0])+'单帧最多 '+Math.max(...frames.map(f=>f.filter(b=>b.kind===kinds[0]&&b.score>=p.threshold/100).length))+' 个。漏检可降低匹配门槛。':'未找到目标。试试小目标增强或重新框选。';
        t=0;
      }catch(e){
        if(current!==epoch)return;
        status.textContent=frames.length?e.message:'自动识别未能启动。请检查网络，或用「框选同款」离线匹配。';
      }finally{
        if(current===epoch){
          busy=false;abortScan=null;seek(t);controls();if(!el.seeking)paint();
          if(p.frames&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true);
        }
      }
    }
    $('#cf-auto').onclick=()=>{
      if(busy){clearScan();seek(t);status.textContent='已取消，可重新分析或框选同款。';return}
      analyze();
    };
    $('#cf-detail').onchange=()=>{if(video&&!busy&&!marking)analyze()};
    $('#cf-match').onclick=()=>{
      const next=!marking;
      clearScan();marking=next;original=false;seek(t);controls();paint();
      status.textContent=next?'在原片上拖框，尽量只圈住一个物品。':'已退出框选。';
    };
    function point(e){
      const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height);
      return {x:clamp(.5+(e.clientX-r.left-r.width/2)/(canvas.width*scale)),y:clamp(.5+(e.clientY-r.top-r.height/2)/(canvas.height*scale))};
    }
    canvas.onpointerdown=e=>{if(marking&&!video.seeking&&video.readyState>=2){origin=point(e);canvas.setPointerCapture(e.pointerId)}};
    canvas.onpointermove=e=>{
      if(!origin)return;
      paint();const q=point(e),c=canvas.getContext('2d');
      c.save();c.lineWidth=3;c.strokeStyle='#ff3994';c.strokeRect(origin.x*canvas.width,origin.y*canvas.height,(q.x-origin.x)*canvas.width,(q.y-origin.y)*canvas.height);c.restore();
    };
    canvas.onpointercancel=()=>{origin=null;paint()};
    canvas.onpointerup=e=>{
      if(!origin)return;
      const q=point(e),x=Math.min(q.x,origin.x),y=Math.min(q.y,origin.y),w=Math.abs(q.x-origin.x),h=Math.abs(q.y-origin.y);
      origin=null;
      const im=pixels(surface().getContext('2d'),video),data=[];
      if(Math.min(w*im.width,h*im.height)<6){toast('框太小，请重新圈选');paint();return}
      const start=4*(Math.floor(y*im.height)*im.width+Math.floor(x*im.width));
      for(const d of pattern(w*im.width,h*im.height,im.width))data.push(...im.data.slice(start+d,start+d+3));
      if(![0,1,2].some(k=>{const ch=data.filter((_,i)=>i%3===k);return Math.max(...ch)-Math.min(...ch)>14})){toast('样本缺少纹理，请带上一点边缘');paint();return}
      analyze({w,h,data});
    };
    $('#cf-demo').onclick=demo;
    $('#cf-file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
    const drop=$('#cf-drop');
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};
    drop.ondragleave=()=>drop.classList.remove('dragging');
    drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');load(e.dataTransfer.files[0])};
    for(const el of form.querySelectorAll('[data-crowd]')){
      preview(el.firstChild,el.dataset.crowd,el.dataset.crowd==='tiles'?.72:1.05);
      el.onclick=()=>{
        p.mode=el.dataset.crowd;original=false;
        if(p.mode==='tiles'&&t>1.4&&!busy&&!marking)seek(.42);
        build();
      };
    }
    form.oninput=e=>{
      const el=e.target,k=el.name;if(!Object.hasOwn(defaults,k))return;
      p[k]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;
      if(el.type==='range')el.closest('label').querySelector('output').value=p[k];
      if((k==='target'||k==='threshold')&&p.frames){
        const kind=p.target==='auto'?p.dominant:p.target;
        const n=Math.max(...p.frames.map(f=>f.filter(b=>(kind==='all'||b.kind===kind)&&b.score>=p.threshold/100).length));
        status.textContent=(kind==='all'?'所有类别':label(kind))+'单帧最多 '+n+' 个。漏检可降低匹配门槛。';
      }
      if(k==='cycles')build();else paint();
    };
    $('#reset-params').onclick=()=>{
      Object.assign(p,defaults);original=false;
      for(const [k,v] of Object.entries(defaults)){
        const el=form.elements[k];if(!el)continue;
        if(el.type==='checkbox')el.checked=v;else el.value=v;
        if(el.type==='range')el.closest('label').querySelector('output').value=v;
      }
      build();
    };
    $('#reset-camera').onclick=()=>{original=!original;controls();paint()};
    $('#play').onclick=()=>play(!playing);bar.oninput=()=>seek(+bar.value);
    $('#snapshot').onclick=async()=>{
      const out=surface();[out.width,out.height]=size(1920);
      renderer(out).render(video,p,t);download(await canvasBlob(out),'eyesball-crowd.png');
    };
    $('#export').onclick=()=>{
      const resume=playing;play(false);
      const [width,height]=size(1920);
      const d=modal('导出群像追踪',`<p>${width} × ${height} · ${clock(p.duration)}</p><p class="fx-help">实时导出 WebM，保留原片声音。请保持标签页可见。</p><progress max="${p.duration}" value="0"></progress><p role="status">准备就绪</p><div class="export-actions">${button('开始导出 WebM','cf-start','primary')}</div>`);
      d.addEventListener('close',()=>{exporter?.abort();if(!stopped&&!exporter)play(resume)});
      const start=d.querySelector('#cf-start'),msg=d.querySelector('[role=status]');
      start.onclick=async()=>{
        exporter=new AbortController();start.disabled=true;controls();
        try{
          const blob=await VideoWorkspace.record({file,p:{...p},width,height,duration:p.duration,signal:exporter.signal,onProgress:v=>{msg.textContent='正在渲染 '+clock(v);d.querySelector('progress').value=v}});
          if(!exporter.signal.aborted&&!stopped){download(blob,'eyesball-crowd.webm');msg.textContent='导出完成'}
        }catch(e){msg.textContent=e.message}
        finally{exporter=null;start.disabled=false;if(!stopped){controls();if(!d.open)play(resume)}}
      };
    };
    demo();raf=requestAnimationFrame(tick);
    return ()=>{stopped=true;exporter?.abort();cancelAnimationFrame(raf);release()};
  }
  return {open,modes,preview,renderer};
})();
