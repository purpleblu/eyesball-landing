window.Pupils=(()=>{
  const modes={natural:'自然双生',duo:'冰火异色',cosmos:'星云光环',lens:'机械镜片'};
  const {min,max,sqrt,abs,sin,cos,PI}=Math;
  const clip=x=>max(0,min(1,x));
  const smooth=x=>{x=clip(x);return x*x*(3-2*x)};
  const make=(n)=>{const a=document.createElement('canvas');a.width=a.height=n;return a};
  const scratch=make(1),ctx=scratch.getContext('2d',{willReadFrequently:true});
  const cache=new Map(),thumbs=new Map();
  function sample(c,l,source,n){
    if(scratch.width!==n)scratch.width=scratch.height=n;
    const inverse=c.getTransform().inverse();
    ctx.resetTransform();ctx.clearRect(0,0,n,n);
    ctx.translate(n/2,n/2);ctx.scale(n/(2*l.radius),n/(2*l.radius));
    ctx.transform(inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f);
    ctx.drawImage(source,0,0,c.canvas.width,c.canvas.height);
    ctx.resetTransform();
    return ctx.getImageData(0,0,n,n);
  }
  function texture(url,repaint){
    if(!url||!url.startsWith('data:image/'))return null;
    if(cache.has(url))return cache.get(url);
    const im=new Image();
    im.onload=()=>{cache.set(url,im);repaint?.()};
    cache.set(url,null);im.src=url;return null;
  }
  function draw(c,l,source,p,t){
    const r=l.radius,m=c.getTransform(),scale=Math.hypot(m.a,m.b);
    const size=min(660,max(96,Math.ceil(r*scale)*2));
    const split=l.eyeMotion==='hold'?1:l.eyeMotion==='pulse' ? .5-.5*cos(t*2*PI/2.8):smooth(p*1.6);
    const space=min(.64,l.n/(2*r))*split;
    const mode=l.eyeMode||'natural',custom=l.eyeMode==='custom'&&texture(l.irisURL);
    const orig=sample(c,l,source,size);
    let data=orig.data;
    if(custom){
      ctx.drawImage(custom,0,0,size,size);
      data=ctx.getImageData(0,0,size,size).data;
    }
    const out=ctx.createImageData(size,size),d=out.data;
    const tint=[1,3,5].map(i=>parseInt(l.color.slice(i,i+2),16));
    const phase=t*1.8;
    const amber=[255,139,38];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)*2/size-1,v=(y+.5)*2/size-1;
      const rad=sqrt(u*u+v*v);
      if(rad>=1)continue;
      const idx=4*(y*size+x),side=u<0?-1:1;
      const falloff=1-smooth((rad-.53)/.41);
      const shrink=1-space*.71;
      const a=(u-side*space*falloff)/(1-(1-shrink)*falloff),b=v/(1-(1-shrink)*falloff*.86);
      const rr=sqrt(a*a+b*b);
      const j=(min(size-1,max(0,Math.floor((1+b)*size*.5)))*size+min(size-1,max(0,Math.floor((1+a)*size*.5))))*4;
      const lum=(data[j]*.28+data[j+1]*.6+data[j+2]*.12);
      const edge=(1-smooth((rad-.71)/.27))*(1-smooth((-v-.53)/.22))*(1-smooth((v-.67)/.25));
      const feather=1-smooth(abs(u)/.12);
      const other=min(size-1,max(0,Math.floor((1-a)*size*.5)));
      const mirrored=j-j%(size*4)+other*4;
      const mask=smooth((rr-.235)*17)*(1-smooth((rr-.76)*4));
      let light=0;
      if(mode==='cosmos'||mode==='lens'){
        const phi=Math.atan2(b,a)+phase*side;
        if(mode==='cosmos'){
          const arc=rr-.43-.037*sin(3*phi+rr*6);
          const halo=1/(1+arc*arc*780);
          light=mask*(.16+.8*halo+.13*cos(phi*7-rr*16)+.12*sin(phi*17+rr*18));
        }else{
          const blade=(phi+PI*8)%(PI/4);
          light=mask*(.11+.31*blade+((abs(rr-.42)<.016||abs(rr-.7)<.011||blade<.021||rr>.61&&rr<.66&&sin(phi*64)>.1)?.78:0));
        }
      }
      const gleam=clip((lum-117)/100);
      const mix=smooth(.5+u*3.2);
      for(let k=0;k<3;k++){
        const original=data[j+k]*(1-feather*.5)+data[mirrored+k]*feather*.5;
        let value=original;
        if(mode==='duo')value=value*(1-.75*mask)+mask*(tint[k]*(1-mix)+amber[k]*mix)*lum/119;
        if(mode==='cosmos'||mode==='lens')value=value*(1-mask*.46)+tint[k]*light;
        d[idx+k]=value*(1-gleam)+original*gleam;
      }
      d[idx+3]=orig.data[idx+3]*edge;
    }
    ctx.putImageData(out,0,0);c.drawImage(scratch,-r,-r,r*2,r*2);
  }
  function controls(l){
    return '<div class="pupil-styles">'+Object.entries(modes).map(([id,name])=>
      '<button type="button" data-eye="'+id+'" aria-pressed="'+((l.eyeMode||'natural')===id)+'"><canvas width="168" height="88"></canvas>'+name+'</button>').join('')+'</div>'+
      '<p class="fx-help">拖到瞳孔中心，调虹膜半径，再拉开瞳距。适合眼睛位置稳定的特写。</p>'+
      '<details class="pupil-ai" '+(l.irisURL?'open':'')+'><summary>用 AI 自定义虹膜</summary>'+
      '<p>导出单枚虹膜，交给你常用的 AI 改图。保留居中的圆形瞳孔和正方形构图。</p>'+
      '<div class="ll-actions"><button type="button" data-eye="export">导出虹膜 PNG</button><button type="button" data-eye="prompt">复制提示词</button></div>'+
      '<label class="fx-upload"><input type="file" accept="image/png,image/webp,image/jpeg" id="iris-import"><strong>＋ 导入虹膜图片</strong></label>'+
      (l.irisURL?'<button type="button" data-eye="custom" aria-pressed="'+(l.eyeMode==='custom')+'">使用已导入的虹膜</button>':'')+
      '<p>想改整张图？点素材区「导出原图」，改好后从顶部导入。图片只在本机处理。</p></details>';
  }
  function previews(root,l){
    root.querySelectorAll('[data-eye] canvas').forEach(tile=>{
      const c=tile.getContext('2d'),s=Avenue.eye;
      const key=tile.parentNode.dataset.eye+l.color;
      if(thumbs.has(key)){c.drawImage(thumbs.get(key),0,0);return}
      c.save();c.translate(84,44);c.scale(.25,.25);
      c.drawImage(s,-840,-454);
      // Render against a full-frame source so the preview and main view use the same mapping.
      const full=document.createElement('canvas');full.width=1672;full.height=941;
      const b=full.getContext('2d');b.translate(840,454);
      draw(b,{...l,n:154,radius:182,eyeMotion:'hold',eyeMode:tile.parentNode.dataset.eye},s,.9,.5);
      c.drawImage(full,-840,-454);c.restore();if(thumbs.size>18)thumbs.clear();thumbs.set(key,tile.cloneNode());thumbs.get(key).getContext('2d').drawImage(tile,0,0);
    });
  }
  async function importFile(file){
    const im=await createImageBitmap(file),n=min(im.width,im.height);
    const a=make(640);
    a.getContext('2d').drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,640,640);
    im.close();
    const url=a.toDataURL('image/webp',.94);
    const image=new Image();image.src=url;await image.decode();cache.set(url,image);
    return url;
  }
  function exportIris(l,frame){
    const a=make(768),c=a.getContext('2d'),s=frame.source;
    const w=s.videoWidth||s.width,h=s.videoHeight||s.height;
    const scale=min(w/900,h/540);
    const t=(frame.time-frame.duration*l.start/100)*l.speed;
    const u=clip((100*frame.time/frame.duration-l.start)/(l.end-l.start));
    const r=(s===Avenue.eye ? .80 : 1)*scale*l.size/100*l.radius*(l.move==='grow' ? .15+u*u*(3-2*u)*1.5:1);
    let x=w*l.x/100,y=h*l.y/100;
    if(l.move==='slide')x+=(.5-u*u*(3-2*u))*w;
    if(l.move==='float'){x+=30*scale*sin(t);y+=24*scale*cos(t*2)}
    c.beginPath();c.arc(384,384,384,0,2*PI);c.clip();
    const im=l.eyeMode==='custom'&&texture(l.irisURL);
    if(im)c.drawImage(im,0,0,768,768);
    else c.drawImage(s,x-r,y-r,r*2,r*2,0,0,768,768);
    return a;
  }
  return {draw,controls,previews,texture,importFile,exportIris};
})();
