window.LayerLab = (() => {
  const names = {
    ...Vortex.names,
    lamp:'路灯',pulse:'脉冲折线',sign:'街道路牌',disc:'实心圆',brush:'笔刷环',fan:'透视扇网',edge:'实拍描边',paper:'纯色底板', ink:'实拍剪影', sky:'天空染色', crop:'实拍切片', staff:'透视五线谱', notes:'漂浮音符',
    grid:'透视线网', orbit:'同心轨道', cloud:'等高线', cut:'负形弧面', check:'透明格纹', ribbon:'点阵线束',
    scan:'扫描细线', ring:'渐变环', glow:'柔光球', beads:'残影圆点', chip:'色卡与色值', title:'动态文字',
    windows:'窗口回声', spin:'整体旋转', mirror:'对称拼贴', glitch:'横向撕裂', invert:'黑白反相', wipe:'液态开窗'
  };
  const filters = ['edge','spin','mirror','glitch','invert','wipe'];
  const cyan='#00fff3', blue='#100aff', white='#ffffff', black='#0c0b10';
  const defaults = {
    ...Vortex.defaults,
    sign:{text:'60'},disc:{alt:black},fan:{n:25},brush:{n:9},paper:{color:white}, sky:{color:blue,n:50,y:32,mask:'sky'}, ink:{n:50},crop:{n:48},
    staff:{color:white,n:5}, notes:{color:white,n:10}, grid:{n:11}, orbit:{n:3},
    cloud:{n:5}, ribbon:{n:11},scan:{n:72,alpha:40},ring:{color:cyan,n:35},
    glow:{color:cyan}, beads:{n:6},chip:{color:cyan,alt:blue},title:{text:'[MATTE]',n:1},
    windows:{n:15},spin:{n:72,color:white},mirror:{n:2},glitch:{n:35},wipe:{n:6},check:{n:20}
  };
  function make(type,x=50,y=50,size=100,start=0,end=100,extra={}) {
    return {type,x,y,size,start,end,angle:0,alpha:100,speed:1,color:black,alt:white,n:1,
      blend:'source-over',hidden:false,move:'none',fade:0,...defaults[type],...extra};
  }
  function recipe(key) {
    if(key==='vortex')return Vortex.recipe(make);
    const city=[make('sky',50,30,110,0,100,{fade:15}),make('staff',25,72,105),
      make('staff',76,79,120,0,100,{angle:180,color:blue,n:8}),make('notes',43,64)];
    const print=[make('paper'),make('scan',31,33),make('ribbon',39,69,90),
      make('ribbon',35,34,90,0,100,{angle:86,n:5,alpha:55}),
      make('ring',42,60,100),make('glow',69,54),make('chip',40,51),make('title',61,69)];
    const dark=[make('ink',50,50,100,0,100,{color:white,alt:black}),make('windows',61,45,110,0,100,{color:white}),
      make('cloud',32,45,120,0,100,{color:white}),make('ring',77,57,135,0,100,{color:white}),
      make('glitch',50,50,100,0,100,{n:20})];
    if(key==='print')return print;
    if(key==='city')return city;
    if(key==='dark')return dark;
    if(key==='clear')return [];
    // Source recording timestamps in seconds. Scale the complete edit to the new clip.
    const list=[], put=(type,a,b,x=50,y=50,z=100,o={})=>{
      const layer=make(type,x,y,z,+(a/5.95145*100).toFixed(2),Math.min(100,+(b/5.95145*100).toFixed(2)),o);
      list.push(layer);return layer;
    };
    function street(a,b){
      put('sky',a,b,50,28,92,{fade:24});
      put('staff',a,b,24,72,107,{color:white,fade:22});
      put('notes',a,b,39,62,112,{fade:25});
      put('staff',a,b,80,78,115,{angle:180,color:blue,n:8,fade:30});
    }
    function bridge(a,b){
      put('sky',a,b,61,17,95,{color:cyan,fade:30});
      put('edge',a,b,50,50,100,{color:white,alpha:62});
      put('fan',a,b,49,51,120,{color:white,n:26});
      put('staff',a,b,24,33,110,{angle:24,n:9,fade:15});
    }
    function poster(a,b,turn){
      put('paper',a,b);
      put('scan',a,b,32,32,99);
      put('ribbon',a,b,39,70,88);
      put('ribbon',a,b,34,25,86,{angle:85,n:6,alpha:55});
      put('chip',a,b,41,51);
      put('glow',a,b,68,54);
      put('title',a,b,61,70);
      const f=(b-a)/.62;
      put('cut',a+.15*f,b,72,62,96);
      put('orbit',a+.21*f,b,52,65);
      put('grid',a+.21*f,b,52,65,100,{n:5,alpha:57});
      put('check',a+.21*f,b,61,66,82);
      put('ring',a+.38*f,b,42,56,95);
      put('disc',a+.40*f,a+.5*f,72,58,100,{color:white});
      put('disc',a+.41*f,a+.52*f,69,83,94,{color:white});
      put('disc',a+.42*f,a+.53*f,87,88,88,{color:white});
      put('beads',a+.40*f,a+.51*f,73,60,90);
      put('spin',a+.4*f,b,50,50,100,{n:turn});
    }
    function loop(a){
      bridge(a,a+.315);
      put('brush',a,a+.2,60,50,130,{color:white,move:'slide'});
      put('paper',a+.315,a+.366,50,50,100,{color:black,hidden:true,flash:true});
      put('paper',a+.366,a+.399,50,50,100,{hidden:true,flash:true});
    }
    loop(.034);
    street(.433,1.266);
    put('mirror',1.266,1.299);
    put('paper',1.299,2.182);
    put('lamp',1.299,1.65,31,36,91,{move:'slide'});
    put('pulse',1.299,1.82,34,51,94,{color:blue,move:'slide'});
    put('scan',1.466,2.182,62,52,112);
    put('sign',1.568,2.182,53,32,105,{color:blue,move:'slide'});
    put('cloud',1.65,2.182,30,53,100,{alpha:25});
    put('ring',1.702,2.149,74,55,108,{move:'slide'});
    put('ribbon',1.998,2.182,41,73,85,{move:'grow'});
    poster(2.182,2.884,85);
    bridge(2.934,3.465);
    put('paper',3.465,3.532);
    put('glow',3.465,3.532,98,67,540);
    put('glitch',3.532,3.549,50,50,100,{n:120});
    poster(3.549,4.083,42);
    put('lamp',3.549,3.616,70,31,77);
    put('sign',3.832,3.95,51,34,95,{color:blue});
    put('glitch',3.73,4.083);
    put('brush',3.966,4.083,82,55,97);
    put('wipe',4.083,4.184,39,52,60,{color:white,alt:black});
    put('lamp',4.083,4.15,39,47,65);
    put('scan',4.083,4.15,48,60,122,{n:86});
    put('brush',4.134,4.166,76,48,106,{color:white});
    put('ink',4.217,4.7,50,50,100,{color:white,alt:black,n:24});
    put('edge',4.217,4.7,50,50,100,{color:white});
    put('windows',4.217,4.7,63,39,128,{color:white});
    put('fan',4.217,4.7,51,55,128,{color:white});
    put('brush',4.217,4.39,77,55,117,{color:white});
    put('cut',4.584,4.7,74,60,90,{color:white});
    put('title',4.584,4.7,70,70,83,{color:white});
    put('glitch',4.7,4.715,50,50,100,{n:144});
    poster(4.715,5.249,46);
    put('spin',4.715,5.249,50,50,100,{angle:180,n:0});
    put('sign',4.983,5.115,53,66,88,{angle:180,color:blue});
    put('mirror',5.05,5.249);
    put('glitch',4.783,5.249,50,50,100,{n:49});
    put('wipe',5.249,5.349,39,52,60,{color:white,alt:black});
    loop(5.398);street(5.818,5.952);
    return list;
  }

  const {sin,cos,PI}=Math,T=2*PI;
  const rand=i=>Math.abs(sin(i*412.37)*18001)%1;
  const ease=u=>u*u*(3-2*u);
  function blob(c,r,t,n) {
    c.beginPath();
    for(let i=0;i<=240;i++){
      const a=T*i/240,d=r*(1+.13*sin(3*a+t)+.09*cos(n*a-t)+.05*sin(9*a+t));
      c.lineTo(cos(a)*d,sin(a)*d*.83);
    }
    c.closePath();
  }
  function graphic(c,l,t,source) {
    const {color,alt,n}=l;
    c.strokeStyle=c.fillStyle=color;
    c.lineWidth=.85;
    const line=(x,y,a,b)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()};
    const circle=(x,y,r,fill=false)=>{c.beginPath();c.arc(x,y,r,0,T);fill?c.fill():c.stroke()};
    switch(l.type){
            case 'disc':circle(0,0,75,true);c.strokeStyle=alt;circle(0,0,75);break;
      case 'fan':
        c.lineWidth=.63;
        for(let i=0;i<n;i++){
          const v=i/n;c.beginPath();c.moveTo(-480,-230+50*v);
          c.bezierCurveTo(-130,-100,60,20*sin(t+v),0,0);
          c.bezierCurveTo(-75,160*v,-390+550*v,120,-480+790*v,360);
          c.stroke();
        }break;
      case 'brush':
        for(let i=0;i<n*12;i++){
          c.beginPath();c.lineWidth=1+rand(i)*8;
          const a=rand(i*3)*T+t;
          c.arc(0,0,100+rand(i+56)*69,a,a+rand(i+2)*2.3);c.stroke();
        }break;
      case 'lamp':
        c.fillRect(-3,-120,6,240);c.fillRect(-97,-94,97,3);c.fillRect(-118,-99,45,13);
        c.fillRect(-12,0,24,19);circle(0,-120,6,true);break;
      case 'pulse':
        c.lineWidth=6;c.beginPath();
        for(let i=-163;i<164;i++)c.lineTo(i,Math.max(0,1-t*6)*(i<0?i*.44:55*sin(i*.09)*Math.exp(-i/58)));
        c.stroke();break;
      case 'sign':
        c.fillRect(-265,0,530,3);c.fillRect(-225,-6,85,34);c.fillRect(92,-6,100,35);
        c.fillRect(-8,-44,87,87);c.strokeStyle=c.fillStyle=alt;c.lineWidth=2;
        circle(35,0,39);c.font='bold 37px monospace';c.textAlign='center';c.fillText(l.text,35,13);
        c.fillStyle=color;c.beginPath();c.moveTo(-65,-54);c.lineTo(-110,28);c.lineTo(-20,28);c.fill();
        c.fillStyle=alt;circle(-65,-20,5,true);c.lineWidth=5;line(-65,-13,-69,2);line(-69,2,-79,15);line(-69,2,-57,14);line(-77,-3,-55,-7);
        break;
      case 'paper': c.fillRect(-1800,-1800,3600,3600);break;
      case 'grid':
        for(let i=-n;i<=n;i++)line(0,-600,120*i,800);
        for(let i=1;i<=n;i++)line(-1400,-600+1300*(i/n)**2,1400,-600+1300*(i/n)**2);
        break;
      case 'orbit':
        for(let i=0;i<n;i++)circle(0,0,125+i*39+10*sin(t+i));
        line(-900,0,900,0);line(0,-900,0,900);break;
      case 'cloud':
        for(let i=1;i<=n;i++){blob(c,260*i/n,t+i*.16,6);c.stroke()}break;
      case 'cut':
        c.beginPath();c.rect(-115,-240,230,480);c.moveTo(50,0);c.arc(-240+35*sin(t),0,290,0,T);
        c.save();c.clip('evenodd');c.fillRect(-115,-240,230,480);c.restore();break;
      case 'check':
        c.globalAlpha*=.2;
        for(let i=0;i<n;i++)for(let j=0;j<n;j++)if((i+j)%2)c.fillRect(-70+i*140/n,-70+j*140/n,140/n,140/n);
        break;
      case 'ribbon':
        for(let i=0;i<n;i++){
          const v=i/Math.max(1,n-1),p=t*.74+v*1.9;
          for(let j=0;j<340;j++){
            const a=T*j/340,b=sin(2*a+p)*cos(a+.6);
            const x=(155+68*v)*cos(a)+62*b+22*sin(3*a+p);
            const y=85*sin(2*a+.48*p)+68*sin(a+p)+25*b;
            c.fillRect(x,y,1.15,1.15);
          }
        }break;
      case 'scan':
        c.lineWidth=.55;
        for(let i=1;i<=n;i++){
          let x=260-490*rand(i),y=190*rand(i+200)-95;
          line(x-55*sin(t+i),y,260,y);c.fillRect(x,y-2,1,4);
        }break;
      case 'ring':{
        c.rotate(t);const g=c.createConicGradient(0,0,0);
        g.addColorStop(0,color+'00');g.addColorStop(.38,color+'ee');g.addColorStop(.72,color+'99');g.addColorStop(1,color+'00');
        c.strokeStyle=g;
        const radius=148+12*sin(2*t);
        c.save();c.globalAlpha*=.19;
        for(let j=0;j<8;j++){c.lineWidth=2*n*(.61+.104*j);circle(0,0,radius,false)}
        c.restore();break;
      }
      case 'glow':{
        const r=41+7*cos(3*t),g=c.createRadialGradient(0,0,0,0,0,r);
        g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;circle(0,0,r,true);break;
      }
      case 'beads':
        for(let i=0;i<n;i++){c.fillStyle=color+Math.round(255*((i+1)/n)).toString(16).padStart(2,'0');circle(35*i,30*sin(t*2+i*.45),16,true)}
        break;
      case 'chip':
        c.font='10px monospace';
        [color,alt].forEach((v,i)=>{
          const x=(i-.5)*(58+16*sin(t*3))-26;
          c.fillStyle=v;c.fillRect(x,-12,52,24);c.fillStyle=black;c.fillText(v.toUpperCase(),x+(i?22:-22),26+i*9);
        });break;
      case 'title':
        c.font='900 34px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText(l.text.repeat(n),0,0);break;
      case 'windows':
        c.font='9px monospace';
        for(let i=0;i<n;i++){
          const d=12*(i+(t%1));c.strokeRect(-240-d,-130+d,480,260);
          line(-240-d,-112+d,240-d,-112+d);
          if(i%3===0){
            c.save();c.globalAlpha*=.62;
            for(let j=0;j<9;j++){
              const y=-88+d+21*j;
              c.fillText('▣  '+String(j+1).padStart(2,'0')+'   Layer  /  '+String(i+j),-233-d,y);
              line(-240-d,y+5,-114-d,y+5);
              c.fillRect(-100-d+rand(j)*42,y-3,rand(j+i)*155,2);
            }
            c.restore();
          }c.fillText('○ ○ ○    COMPOSITION / '+String(i+1).padStart(2,'0'),-232-d,-118+d);
        }break;
      case 'notes':
      case 'staff':
        for(let i=0;i<n;i++){
          const note=l.type==='notes';
          c.beginPath();c.lineWidth=1.65;
          for(let j=0;j<=(note?0:160);j++){
            const u=note?(rand(i+2)+t*.2)%1:j/160;
            const x=540*(u-.5),y=55*sin(u*4+t)-84*u+(1-u)*(note?90*(rand(i)-.5):10*(i-n/2))+13*sin(15*u+t*2);
            if(note){c.font=(17+30*(1-u))+'px "Segoe UI Symbol",serif';c.fillText(['♪','♫','♩'][i%3],x,y)}
            else c.lineTo(x,y);
          }
          c.stroke();
        }break;
      case 'crop':{
        const w=source.videoWidth||source.width,h=source.videoHeight||source.height;
        c.drawImage(source,w*(1-n/100)*.5,h*.06,w*n/100,h*.6,-165,-110,330,220);break;
      }
    }
  }

  const buffers=new WeakMap();
  function buffer(canvas) {
    if(!buffers.has(canvas)) buffers.set(canvas,document.createElement('canvas'));
    const tmp=buffers.get(canvas);
    if(tmp.width!==canvas.width||tmp.height!==canvas.height){tmp.width=canvas.width;tmp.height=canvas.height}
    return tmp;
  }
  function process(c,l,t,u,source) {
    const {width:w,height:h}=c.canvas, tmp=buffer(c.canvas),b=tmp.getContext('2d',{willReadFrequently:true});
    const {type,n,color,alt}=l;
    b.drawImage(['sky','ink','edge'].includes(type)?source:c.canvas,0,0,w,h);
    if(type==='spin'){
      if(l.blend==='source-over'){
        c.fillStyle=l.color;c.fillRect(0,0,w,h);
      }
      c.translate(w/2,h/2);c.rotate((l.angle+n*ease(u)*l.speed)*PI/180);
      c.drawImage(tmp,-w/2,-h/2);
    }else if(type==='mirror'){
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        c.save();c.translate((i+i%2)*w/n,(j+j%2)*h/n);c.scale(i%2?-1:1,j%2?-1:1);
        c.drawImage(tmp,0,0,w/n,h/n);c.restore();
      }
    }else if(type==='glitch'){
      const f=Math.floor(t*15);
      for(let i=1;i<=n;i++){
        const y=rand(i+f*71)*h,hh=1+rand(i+f)*h*.043,dx=(rand(i*72+f)-.5)*w*.33;
        c.drawImage(tmp,0,y,w,hh,dx,y,w,hh);
      }
    }else if(type==='wipe'){
      c.translate(w*l.x/100,h*l.y/100);
      const r=(1-ease(u))*Math.hypot(w,h)*l.size/100;
      blob(c,r,t,n);c.fillStyle=color;c.fill();
      c.strokeStyle=alt;c.lineWidth=w/1100;
      for(let i=1;i<6;i++){blob(c,r*i/6,t+i*.12,n);c.stroke()}
    }else{
      const im=b.getImageData(0,0,w,h),d=im.data;
      const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),fg=rgb(color),bg=rgb(alt);
      for(let i=0;i<d.length;i+=4){
        const v=d[i]*.299+d[i+1]*.587+d[i+2]*.114;
        if(type==='edge'){
          const j=i+4*w;
          const diff=Math.abs(d[i+1]-d[i+5])+Math.abs(d[i+1]-d[j+1]);
          d[i+3]=Math.max(0,(diff-12)*4);
          d[i]=fg[0];d[i+1]=fg[1];d[i+2]=fg[2];
        }else if(type==='sky'){
          const x=(i/4%w)/w-l.x/100,y=Math.floor(i/4/w)/h-l.y/100;
          const a=Math.max(0,1-(x*x+y*y)*34000/(l.size*l.size));
          const blue=d[i+2]-d[i],green=d[i+1]-d[i];
          const key=l.mask==='sky'?Math.min(1,Math.max(0,(blue-22+n*.28)/28))*Math.min(1,Math.max(0,(green+3)/16)):1;
          d[i+3]=255*a*key*Math.min(1,Math.max(0,(v+Math.max(0,blue)-255+n*2.55)/35));
          d[i]=fg[0];d[i+1]=fg[1];d[i+2]=fg[2];
        }else if(type==='ink'){
          const k=v<n*2.55?fg:bg;d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2];
        }else d[i]=d[i+1]=d[i+2]=255-v;
      }
      b.putImageData(im,0,0);c.drawImage(tmp,0,0);
    }
  }
  const rendered=new WeakMap();
  function hitLayers(canvas,x,y,layers,tolerance){
    const frame=rendered.get(canvas);
    if(!frame)return [];
    const {source,time,duration}=frame,at=100*time/duration;
    const w=canvas.width,h=canvas.height,probe=document.createElement('canvas');
    probe.width=w;probe.height=h;
    const c=probe.getContext('2d',{willReadFrequently:true});
    const hits=[],near=[],base=[];
    let xx=1,xy=0,yx=0,yy=1;
    for(let i=layers.length-1;i>=0;i--){
      const l=layers[i];
      if(l.hidden||!l.alpha||at<l.start||(at>=l.end&&l.end<100))continue;
      const u=(at-l.start)/(l.end-l.start),t=(time-duration*l.start/100)*l.speed;
      const hit={i,xx,xy,yx,yy};
      if(l.type==='spin'){
        const b=-(l.angle+l.n*ease(u)*l.speed)*PI/180,cs=cos(b),sn=sin(b),a=x-w/2,d=y-h/2;
        x=cs*a-sn*d+w/2;y=sn*a+cs*d+h/2;
        [xx,xy,yx,yy]=[cs*xx-sn*yx,cs*xy-sn*yy,sn*xx+cs*yx,sn*xy+cs*yy];
        if(x<0||x>=w||y<0||y>=h){base.push(hit);break}
        continue;
      }
      if(l.type==='mirror'){
        const a=l.n*x/w,b=l.n*y/h,sx=Math.floor(a)%2?-1:1,sy=Math.floor(b)%2?-1:1;
        x=w*(sx<0?1-a%1:a%1);y=h*(sy<0?1-b%1:b%1);
        xx*=sx*l.n;xy*=sx*l.n;yx*=sy*l.n;yy*=sy*l.n;
        continue;
      }
      if(l.type==='glitch'){
        const f=Math.floor(t*15);
        for(let j=l.n;j>0;j--){
          const top=rand(j+f*71)*h,dx=(rand(j*72+f)-.5)*w*.33;
          if(y>=top&&y<top+1+rand(j+f)*h*.043&&x-dx>=0&&x-dx<w){x-=dx;break}
        }
        continue;
      }
      if(['invert','twirl','smear'].includes(l.type))continue;
      if(['iris','paper','ink'].includes(l.type)){base.push(hit);if(l.alpha===100&&l.blend==='source-over')break;continue}
      c.clearRect(0,0,w,h);
      draw(c,source,[{...l,blend:'source-over'}],time,duration,true);
      const r=Math.ceil(tolerance),size=2*r+1,rgba=c.getImageData(Math.floor(x)-r,Math.floor(y)-r,size,size).data;
      let dist=Infinity;
      for(let j=3;j<rgba.length;j+=4)if(rgba[j]>10){
        const k=(j-3)/4;
        dist=Math.min(dist,(k%size-r)**2+(Math.floor(k/size)-r)**2);
      }
      if(dist>r*r)continue;
      if(['sky','edge','wipe','diptych'].includes(l.type))base.push(hit);
      else (dist<=4?hits:near).push(hit);
    }
    return [...hits,...near,...base];
  }

  function draw(c,source,layers,time,duration,solo=false) {
    const {width:w,height:h}=c.canvas,scale=Math.min(w/900,h/540);
    const at=100*time/duration;

    if(!solo){
      rendered.set(c.canvas,{source,time,duration});
      c.drawImage(source,0,0,w,h);
    }
    for(const l of layers){
      if(l.hidden||at<l.start||(at>=l.end&&l.end<100))continue;
      const u=Math.min(1,(at-l.start)/(l.end-l.start)),t=(time-(l.start?duration*l.start/100:0))*l.speed;
      c.save();c.globalCompositeOperation=l.blend;
      c.globalAlpha=l.alpha/100*(l.fade?Math.min(1,Math.min(u,1-u)*100/l.fade):1);
      if(filters.includes(l.type)||['sky','ink'].includes(l.type))process(c,l,t,u,source);
      else {
        c.translate(w*l.x/100,h*l.y/100);
        if(l.move==='slide')c.translate((.5-ease(u))*w,0);
        if(l.move==='float')c.translate(30*scale*sin(t),24*scale*cos(t*2));
        c.rotate(l.angle*PI/180+(l.move==='turn'?t:0));
        const z=scale*l.size/100*(l.move==='grow'?.15+ease(u)*1.5:1);
        c.scale(z,z);
        if(Object.hasOwn(Vortex.names,l.type))Vortex.draw(c,l,source,u,l.vortex?u*l.speed*(l.end-l.start)*.065:t);
        else graphic(c,l,t,source);
      }
      c.restore();
    }
  }
  const specs={...Vortex.specs,fan:['线数',2,65],brush:['笔触',1,25],
    sky:['亮部范围',1,100],ink:['明暗分界',1,99],crop:['取样宽度 %',5,100],staff:['线条数',1,18],
    notes:['音符数',1,44],grid:['网格数',3,32],orbit:['圈数',1,10],cloud:['轮廓数',1,20],check:['格数',4,50],
    ribbon:['线束数',1,28],scan:['划线数',1,180],ring:['环宽',1,100],beads:['圆点数',1,30],title:['重复',1,6],
    windows:['窗口数',1,35],spin:['转角 °',-360,360],mirror:['分屏',2,5],glitch:['切片数',1,160],wipe:['波峰数',3,15]
  };
  function guide(shell){
    const key='eyesball.layers.guide.v1';
    const host=shell.querySelector('.preview-tools > span');
    host.innerHTML='<button type="button" class="button" aria-expanded="false" aria-controls="ll-guide">? 新手指引</button>';
    const trigger=host.firstElementChild;
    const card=document.createElement('aside');
    card.id='ll-guide';
    card.hidden=true;
    card.setAttribute('aria-label','图层合成新手指引');
    card.innerHTML='<div aria-live="polite"><strong></strong><p></p></div>'+
      '<div class="ll-buttons"><button type="button">跳过</button><button type="button">上一步</button><button type="button">下一步 →</button></div>';
    shell.append(card);
    const [skip,back,next]=card.querySelectorAll('button');
    const steps=[
      ['#fx-upload','先试试示例','点 ▶ 看效果，也可以点「导入视频」换成自己的素材。'],
      ['#ll-add','叠加一个效果','打开「特效库」看缩略图，点卡片添加。也可以用旁边的分类菜单。'],
      ['#ll-list','调整图层','点画面选中元素。时间轴上拖色条移动，拖两端改时长。']
    ];
    let step=0,target;
    function closeGuide(){
      target?.classList.remove('ll-focus');
      card.hidden=true;
      trigger.setAttribute('aria-expanded','false');
      try{localStorage.setItem(key,'done')}catch{}
    }
    function show(i,manual=true){
      target?.classList.remove('ll-focus');
      step=i;
      const [selector,title,tip]=steps[i];
      target=shell.querySelector(selector);
      if(i===1)target=target.parentElement;
      if(manual){
        target.closest('details').open=true;
        target.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      target.classList.add('ll-focus');
      card.querySelector('strong').textContent=(i+1)+' / 3　'+title;
      card.querySelector('p').textContent=tip;
      back.hidden=!i;
      next.textContent=i===2?'知道了':'下一步 →';
      skip.textContent=i===2?'关闭':'跳过';
      card.hidden=false;
      trigger.setAttribute('aria-expanded','true');
      if(manual&&matchMedia('(max-width:900px)').matches){
        target.scrollIntoView({block:'center',behavior:'instant'});
        card.classList.toggle('at-top',target.getBoundingClientRect().top>innerHeight/2);
      }else card.classList.toggle('at-top',!manual&&matchMedia('(max-width:900px)').matches);
    }
    trigger.onclick=()=>card.hidden?show(0):closeGuide();
    skip.onclick=closeGuide;
    back.onclick=()=>show(step-1);
    next.onclick=()=>step===2?closeGuide():show(step+1);
    shell.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!card.hidden)closeGuide();
    });
    try{if(!localStorage.getItem(key)){show(0,false);localStorage.setItem(key,'seen')}}catch{}
  }

  function mount(root,canvas,p,paint,now,seek,pause){
    const $=s=>root.querySelector(s);
    const btn=(a,s)=>'<button type="button" data-action="'+a+'">'+s+'</button>';
    const opts=o=>Object.entries(o).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
    root.innerHTML='<div class="ll-actions">'+btn('vortex','新 · 星球穿梭')+btn('mix','街景转场')+btn('replay','▶ 从头播放')+'</div><div class="ll-actions">'+btn('print','白底线稿')+btn('dark','黑白回声')+btn('city','街景音轨')+'</div>'+
      '<p class="fx-help">组合会替换当前图层，可撤销。蓝色条表示图层时段，亮点表示正在显示。快速闪切默认关闭。'+btn('flash','切换闪切')+'</p>'+
      '<div class="ll-actions">'+btn('library','特效库')+'<select id="ll-add" aria-label="选择元素">'+Object.entries(FXLibrary.groups).map(([group,ids])=>'<optgroup label="'+group+'">'+opts(Object.fromEntries(ids.split(' ').map(id=>[id,names[id]])))+'</optgroup>').join('')+'</select>'+btn('add','＋ 添加')+'</div>'+
      '<div class="ll-actions">'+btn('active','定位当前')+btn('undo','撤销')+btn('redo','重做')+btn('save','存组合')+btn('load','读取')+btn('clear','清空')+'</div>'+
      '<div class="ll-find"><input type="search" id="ll-find" placeholder="搜索已有图层" aria-label="搜索已有图层"><label><input type="checkbox" id="ll-live">只看当前画面</label></div><div id="ll-list"></div><p id="ll-none" hidden>没有匹配的图层</p><div id="ll-edit"></div>';
    const find=$('#ll-find'),liveOnly=$('#ll-live'),empty=$('#ll-none');
    find.oninput=liveOnly.onchange=()=>listTime(now());
    $('#ll-add').value='ribbon';
    guide(canvas.closest('.workspace-shell'));
    const nav=document.createElement('div');
    nav.className='ll-nav';
    const chapters=[['街景',.74],['路牌',1.78],['线稿',2.47],['旋转',2.67],['扇网',3.28],['撕裂',3.88],['反相',4.46],['镜像',5.13],['开窗',5.28]];
    let vortexMode;
    function chaptersFor(mode){
      if(vortexMode===mode)return;
      vortexMode=mode;
      nav.innerHTML=(mode?Vortex.chapters:chapters).map(([title,t])=>'<button type="button" data-jump="'+t+'">'+title+'</button>').join('');
    }
    canvas.closest('.workspace-shell').querySelector('.timeline-track').replaceChildren(nav);
    const track=canvas.closest('.workspace-shell').querySelector('.timeline-track');
    const label=document.createElement('span');label.id='clip-label';label.hidden=true;track.append(label);
    const caption=document.createElement('b');caption.textContent='自由合成';track.append(caption);
    nav.onclick=e=>{
      if(!e.target.dataset.jump)return;
      const pct=100*Number(e.target.dataset.jump)/(vortexMode?156:5.95145);
      seek(pct);
      const i=p.layers.findLastIndex(l=>!l.hidden&&l.start<=pct&&pct<l.end);
      if(i>=0){index=i;refresh();if(current()?.type==='doubleEye')showOptions()}
    };
    let index=p.layers.findIndex(l=>l.type==='staff'&&l.start<=now()&&l.end>now()),past=[],future=[],drag;
    const current=()=>p.layers[index];
    const snap=()=>JSON.stringify([p.layers,index]);
    function push(s){if(past.at(-1)!==s)past.push(s);if(past.length>60)past.shift();future=[]}
    function restore(s){[p.layers,index]=JSON.parse(s);for(const l of p.layers)if(l.irisURL)Pupils.texture(l.irisURL,paint)}
    const timeline=EditTimeline(canvas.closest('.workspace-shell'),p,names,{
      seek,pause,remember:()=>push(snap()),
      select(i){index=i;refresh();if(current()?.type==='doubleEye'&&matchMedia('(min-width:901px)').matches)showOptions()},
      change(i,at){
        const l=p.layers[i];
        for(const k of ['start','end']){
          const input=$('[data-k='+k+']');
          input.value=l[k];input.nextElementSibling.value=(+l[k].toFixed(2))+'%';
        }
        const bar=$('.selected i');bar.style.left=l.start+'%';bar.style.width=l.end-l.start+'%';
        seek(at);listTime(at);
      }
    });
    function refresh(){
      timeline.rebuild(index);
      chaptersFor(p.layers.some(l=>l.vortex));
      nav.hidden=!p.layers.some(l=>l.flash||l.vortex);caption.hidden=!nav.hidden;
      const l=current(),list=$('#ll-list');
      list.innerHTML=p.layers.map((item,i)=>'<div class="ll-row '+(i===index?'selected':'')+'">'+
        btn('eye'+i,item.hidden?'隐藏':'显示')+'<button type="button" data-id="'+i+'" data-action="pick'+i+'">'+(i+1)+'　'+names[item.type]+
        '<i style="left:'+item.start+'%;width:'+(item.end-item.start)+'%"></i></button>'+btn('up'+i,'↑')+btn('down'+i,'↓')+'</div>').reverse().join('');
      listTime(now());const row=list.querySelector('.selected');
      if(row)list.scrollTop=row.offsetTop-list.clientHeight/2;
      const edit=$('#ll-edit');
      if(!l){canvas.style.cursor="default";edit.textContent='选择一个元素，点击「＋ 添加」开始。';paint();return}
      const type=l.type;
      const range=(key,label,min,max,step=1)=>'<label>'+label+'<input data-k="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+l[key]+'"><output>'+l[key]+'</output></label>';
      const color=(key,label)=>'<label>'+label+'<input type="color" data-k="'+key+'" value="'+l[key]+'"></label>';
      const select=(k,label,o)=>'<label>'+label+'<select data-k="'+k+'">'+opts(o)+'</select></label>';
      const movable=!['spin','mirror','glitch','invert','ink','edge','paper'].includes(type);
      edit.innerHTML='<div class="ll-actions"><strong>'+names[type]+'</strong>'+btn('copy','复制')+btn('del','删除')+'</div>'+
        (movable?'<p class="fx-help">点选并拖动元素，重复点选可切换重叠图层。</p>':'')+
        (typeof l.text==='string'?'<input class="fx-text" data-k="text" maxlength="80" aria-label="标题文字">':'')+
        (specs[type]?range('n',...specs[type]):'')+
        (type==='sky'?select('mask','染色范围',{sky:'优先蓝天 · 保护建筑',full:'全部亮部 · 适合阴天'}):'')+
        (type==='doubleEye'?Pupils.controls(l)+select('eyeMotion','分裂动作',{split:'逐渐分开',pulse:'往复开合',hold:'保持双瞳'})+range('radius','虹膜半径',5,230):'')+
        (type==='orb'?select('flight','飞行',{still:'原位',away:'远离',zoom:'冲向镜头',fly:'斜向飞出'}):'')+
        (type==='helix'?range('weight','线宽',.2,5,.1):'')+
        (!['mirror','glitch','invert','crop','twirl','smear'].includes(type)&&!(type==='doubleEye'&&['natural','custom'].includes(l.eyeMode||'natural'))?color('color','主色'):'')+
        (['chip','ink','wipe','sign','disc'].includes(type)||Vortex.defaults[type]?.alt?color('alt','辅色'):'')+
        range('alpha','不透明度',0,100)+select('blend','混合',{ 'source-over':'正常',multiply:'正片叠底',screen:'滤色',difference:'差值',overlay:'叠加',lighter:'加亮'})+
        (type==='smear'?range('x','取样位置 %',0,99):movable?range('size','缩放 %',5,340)+range('x','水平 %',-50,150)+range('y','垂直 %',-50,150):'')+
        (movable&&!['sky','wipe'].includes(type)?range('angle','旋转 °',-180,180)+select('move','运动',{none:'原位',turn:'自转',slide:'横移',float:'漂浮',grow:'放大'}):'')+
        (!['mirror','invert','ink','edge','sky','paper'].includes(type)?range('speed','速度',0,4,.05):'')+
        '<div class="ll-actions">'+btn('start','此处入')+btn('end','此处出')+btn('jump','定位')+'</div>'+
        range('start','开始 %',0,99.9,.1)+range('end','结束 %',.1,100,.1)+range('fade','淡入出 %',0,50);
      edit.querySelectorAll('[data-k]').forEach(el=>el.value=l[el.dataset.k]);
      if(type==='doubleEye'){
        Pupils.previews(edit,l);
        $('#iris-import').onchange=async e=>{
          const file=e.target.files[0];if(!file)return;
          try{
            const url=await Pupils.importFile(file);
            if(!root.isConnected||current()!==l)return;
            push(snap());l.irisURL=url;l.eyeMode='custom';refresh();
          }catch{Lab.toast('图片无法读取，请使用 PNG、JPG 或 WebP')}
        };
      }
      canvas.style.cursor=movable?'move':'default';
      paint();
    }

    function showOptions(){
      const panel=root.closest('.parameters');
      if(!panel)return;
      if(matchMedia('(min-width:901px)').matches)panel.scrollTop+=$('#ll-edit').getBoundingClientRect().top-panel.getBoundingClientRect().top-48;
      else $('#ll-edit').scrollIntoView({block:'nearest'});
    }
    function locate(){
      const l=current();
      if(l)seek((l.start+l.end)/2);
    }
    root.onclick=async e=>{
      const style=e.target.closest('[data-eye]')?.dataset.eye;
      if(style){
        const layer=current();
        if(style==='export'){
          pause();
          const frame=rendered.get(canvas);
          if(!frame||now()<layer.start||now()>layer.end){Lab.toast('请先点「定位」进入双瞳片段');return}
          try{Lab.download(await Lab.canvasBlob(Pupils.exportIris(layer,frame)),'eyesball-iris.png')}catch{Lab.toast('导出失败，请重试')}
        }else if(style==='prompt'){
          const prompt='请只修改这张单枚虹膜纹理。保留正方形画幅、居中的圆形黑瞳孔和完整的圆形外缘，虹膜填满画面，背景透明，无眼睑、睫毛或文字。保留放射状纤维和自然细节。希望的风格是：';
          try{await navigator.clipboard.writeText(prompt);Lab.toast('已复制，请在末尾加上想要的风格')}catch{window.prompt('复制提示词',prompt)}
        }else{
          push(snap());layer.eyeMode=style;refresh();
        }
        return;
      }
      const a=e.target.closest('button')?.dataset.action;
      if(!a)return;
      const l=current(),i=Number(a.match(/\d+/)?.[0]),ls=p.layers;
      if(a==='library'){FXLibrary.open('layers',true);return}
      if(['add','mix','vortex','city','dark','print','clear','load'].includes(a))find.value='';
      if(a==='add')FXLibrary.recent('layer-'+$('#ll-add').value);
      if(['mix','vortex','city','dark','print'].includes(a))FXLibrary.recent('set-'+a);
      if(a==='active'){
        seek(now());
        const live=ls.map((l,i)=>!l.hidden&&l.start<=now()&&now()<l.end?i:-1).filter(i=>i>=0);
        const i=live.includes(index)?live[(live.indexOf(index)+live.length-1)%live.length]:live.at(-1);
        if(i>=0){index=i;refresh();if(current()?.type==='doubleEye')showOptions()}else Lab.toast('此处仅有原片');
        return;
      }
      if(a==='replay'){
        seek(0);
        canvas.closest('.workspace-shell').querySelector('#play').click();
        return;
      }
      if(a==='save'){
        try{localStorage.setItem('eyesball.layers.1',snap());Lab.toast('组合已保存在此浏览器，不含视频')}
        catch{Lab.toast('无法使用本地存储')}return;
      }
      if(a==='flash'){
        push(snap());
        const flash=ls.filter(l=>l.flash);
        if(!flash.length){Lab.toast('请先选择星球穿梭或街景转场');return}
        const hide=flash.some(l=>!l.hidden);
        flash.forEach(l=>l.hidden=hide);
        Lab.toast(hide?'已关闭快速闪切':'已开启快速闪切');refresh();return;
      }
      if(a==='jump'){locate();return}
      if(a.startsWith('pick')){index=i;locate();refresh();if(current().type==='doubleEye')showOptions();return}
      if(a==='undo'||a==='redo'){
        const [src,dst]=a==='undo'?[past,future]:[future,past];
        if(!src.length)return;
        dst.push(snap());restore(src.pop());
      }else{
        push(snap());
        if(a==='load'){
          try{const s=localStorage.getItem('eyesball.layers.1');if(!s)throw Error();restore(s)}
          catch{Lab.toast('还没有保存的组合');return}
        }else if(a==='copy'){ls.splice(index+1,0,{...l,x:l.x+3});index++}
        else if(a==='del'){ls.splice(index,1);index=Math.min(index,ls.length-1)}
        else if(a==='add'){
          index=ls.push(make($('#ll-add').value))-1;
          if(current().type==='doubleEye')seek(67);
        }
        else if(a==='start')l.start=+Math.max(0,Math.min(l.end-.1,now())).toFixed(2);
        else if(a==='end')l.end=+Math.min(100,Math.max(l.start+.1,now())).toFixed(2);
        else if(a.startsWith('eye'))ls[i].hidden=!ls[i].hidden;
        else if(Number.isInteger(i)){
          const j=i+(a.startsWith('up')?1:-1);
          if(!ls[j])return;
          [ls[j],ls[i]]=[ls[i],ls[j]];index=j;
        }else if(a==='vortex'){
          p.layers=recipe(a);index=p.layers.findIndex(l=>l.type==='helix');seek(84);
        }else{p.layers=recipe(a);index=a==='mix'?p.layers.findIndex(l=>l.type==='chip'):p.layers.length-1;seek(a==='mix'?41:38)}
      }
      refresh();
      if(a==='add'&&current()?.type==='doubleEye')showOptions();
    };
    let before;
    root.addEventListener('focusin',()=>before=snap());
    root.onpointerdown=()=>before=snap();
    root.oninput=e=>{
      const el=e.target,k=el.dataset.k,l=current();
      if(!k)return;
      if(before){push(before);before=null}
      l[k]=el.type==='range'?+el.value:el.value;
      if(k==='start')l.start=+Math.min(l.start,l.end-.1).toFixed(1);
      if(k==='end')l.end=+Math.max(l.end,l.start+.1).toFixed(1);
      if(el.type==='range'){el.value=l[k];el.nextElementSibling.value=el.value}
      if(k==='start'||k==='end'){
        timeline.write(index);const bar=$('.selected i');bar.style.left=l.start+'%';bar.style.width=(l.end-l.start)+'%';listTime(now());
      }
      paint();
    };
    root.onchange=()=>before=snap();
    canvas.style.touchAction='none';
    let prior;
    canvas.onpointerdown=e=>{
      if(e.button!==0||drag||canvas.closest('.workspace-shell').querySelector('#reset-camera').getAttribute('aria-pressed')==='true')return;
      const r=canvas.getBoundingClientRect(),s=Math.min(r.width/canvas.width,r.height/canvas.height);
      const x=(e.clientX-r.left-r.width/2)/s+canvas.width/2,y=(e.clientY-r.top-r.height/2)/s+canvas.height/2;
      if(x<0||y<0||x>=canvas.width||y>=canvas.height)return;
      pause();
      const hits=hitLayers(canvas,x,y,p.layers,Math.min(24,(e.pointerType==='touch'?10:5)/s));
      const cycle=prior&&Math.hypot(x-prior.x,y-prior.y)<5/s&&performance.now()-prior.when<1200;
      let hit=hits[cycle?(hits.findIndex(o=>o.i===index)+1)%hits.length:0];
      if(!hit)return;
      find.value='';
      prior={x,y,when:performance.now()};
      index=hit.i;refresh();
      const panel=root.closest('.parameters'),edit=$('#ll-edit');
      if(panel&&matchMedia('(min-width:901px)').matches){
        const dy=edit.getBoundingClientRect().top-panel.getBoundingClientRect().top;
        if(dy>panel.clientHeight-145||dy<0)panel.scrollTop+=dy-185;
      }
      if(canvas.style.cursor!=='move')return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,a:current().x,b:current().y,w:s*canvas.width,h:s*canvas.height,hit};
    };
    canvas.onpointermove=e=>{
      if(!drag||!current())return;
      const d=drag,l=current(),dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(!d.moved&&Math.hypot(dx,dy)<3)return;
      if(!d.moved){push(snap());d.moved=true;prior=null}
      const {xx,xy,yx,yy}=d.hit;
      l.x=Math.max(-50,Math.min(150,Math.round(d.a+100*(xx*dx+xy*dy)/d.w)));
      l.y=Math.max(-50,Math.min(150,Math.round(d.b+100*(yx*dx+yy*dy)/d.h)));
      for(const k of ['x','y']){
        const input=$('[data-k='+k+']');if(!input)continue;input.value=l[k];input.nextElementSibling.value=l[k];
      }
      paint();
    };
    canvas.onlostpointercapture=()=>drag=null;
    refresh();
    let last=-1;
    return {dispose:timeline.dispose,
      eye(){
        push(snap());find.value='';liveOnly.checked=false;
        p.layers=[make('doubleEye')];index=0;seek(67);refresh();showOptions();
      },
      city(){
        push(snap());p.layers=p.layers.filter(l=>l.type!=='doubleEye');index=p.layers.length-1;refresh();
      },
      reset(){push(snap());p.layers=recipe('mix');index=0;refresh()},
      update(at){
        timeline.update(at);
        if(Math.abs(last-at)<.001)return;
        last=at;
        listTime(at);
      }};
    function listTime(at){
      const q=find.value.trim().toLowerCase();
      let visible=0;
      root.querySelectorAll('[data-id]').forEach(b=>{
        const l=p.layers[+b.dataset.id];
        const active=!!l&&!l.hidden&&l.start<=at&&(at<l.end||l.end===100);
        b.classList.toggle('live',active);
        const hide=!l||(liveOnly.checked&&!active)||!!(q&&!(names[l.type]+' '+l.type+' '+(l.text||'')).toLowerCase().includes(q));
        if(b.parentElement.hidden!==!!hide)b.parentElement.hidden=!!hide;
        timeline.filter(+b.dataset.id,!!hide);
        if(!hide)visible++;
      });
      empty.hidden=visible>0||!p.layers.length;
    }
  }

  function demo(t,p){
    if(p?.still)return p.still;
    const at=p?100*t/p.duration:0;
    if(p?.layers.some(l=>l.type==='doubleEye'&&l.start<=at&&(at<l.end||l.end===100)))return Vortex.eye();
    return Avenue.draw(t);
  }
  return {draw,mount,recipe,demo,make,names};
})();
