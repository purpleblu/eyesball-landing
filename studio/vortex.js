// Reference timeline uses 24 fps, starting at the first unobstructed frame of motion.
window.Vortex = (() => {
  const red='#ff243f', blush='#ffbcc9', white='#fffdfa', ink='#100d14', teal='#00d7ce';
  const code='if (time > 0) { return value; } else { loop(); } ';
  const items={
    arcType:['弧形排字',ink,'弧度',162,20,350,{text:'SOURCE / MOTION / EYESBALL / '}],
    smear:['像素拉伸',ink,'拉伸宽度',56,1,100],
    iris:['虹膜光场',white,'光圈半径',235,60,520,{alt:'#211c20'}],
    orb:['条纹星球',red,'条纹数',14,0,48,{alt:'#390619',flight:'still'}],
    shards:['碎片穿梭',red,'碎片数',108,10,240,{alt:white}],
    doubleEye:['双瞳分裂','#439eff','瞳距',90,0,240,{radius:56}],
    verify:['验证卡片',ink,'方框大小',38,12,80,{text:"I'm not a robot",alt:white}],
    scatter:['文字解体',ink,'散开幅度',95,0,240,{text:"I'm not a robot"}],
    stain:['液滴色斑','#93071c','液滴数',22,1,80],
    diptych:['反相双窗',ink,'窗口宽度',291,90,440,{text:'[ INVERTED ]',alt:white}],
    star:['折纸星芒',teal,'尖角数',9,3,20],
    glyph:['字符剪影',white,'采样间距',10,6,24,{text:'01:*/#ABC'}],
    tunnel:['代码漩涡',white,'螺旋圈数',4,1,9,{text:code,alt:blush}],
    burst:['放射拉丝',blush,'射线数',120,12,320],
    helix:['方框螺旋',white,'螺旋圈数',5,1,10,{weight:1}],
    stream:['横向光束',white,'光束宽度',185,40,540],
    lens:['玻璃星球','#62d1dd','折射强度',45,0,90],
    twirl:['局部旋涡',white,'旋转强度',250,-600,600]
  };
  const names={},defaults={},specs={};
  for(const [id,[label,color,name,n,min,max,more]] of Object.entries(items)){
    names[id]=label;defaults[id]={color,n,...more};specs[id]=[name,min,max];
  }
  const chapters=[['光场',12],['碎片',27],['双瞳',38],['解体',54],['双窗',75],['代码',96],['星球',110],['螺旋',131],['冲出',143]];
  function recipe(make){
    const ls=[];
    const add=(type,a,b,x=50,y=50,size=100,o={})=>{
      ls.push(make(type,x,y,size,+(100*a/156).toFixed(3),+(100*b/156).toFixed(3),{vortex:true,...o}));
    };
    const bg=(a,b,color)=>add('paper',a,b,50,50,100,{color});
    add('iris',0,24);
    add('tunnel',0,24,50,50,131,{color:'#8b1225',alt:'#4b1322',alpha:28,n:3});
    add('orb',0,24,50,50,103,{flight:'away',color:'#9e0014',alt:'#170611'});
    bg(24,30,'#f1eded');
    add('shards',24,30,50,50,100,{color:'#ed4c60',n:204});
    add('orb',24,30,50,50,24,{color:'#771527'});
    add('paper',30,32,50,50,100,{color:ink});
    add('shards',30,31,50,50,100,{color:teal,alt:ink,hidden:true,flash:true});
    add('doubleEye',32,41,50,50,100);
    bg(41,60,white);
    add('scan',41,50,90,12,55,{n:9});
    add('verify',41,50,50,71,100);
    add('scatter',50,60,50,40,98);
    add('invert',46,48,50,50,100,{hidden:true,flash:true});
    add('invert',57,59,50,50,100,{hidden:true,flash:true});
    bg(60,66,'#e21124');add('stain',60,66,50,50,100,{fade:30});
    bg(66,102,ink);
    add('diptych',66,102);
    add('orbit',66,102,50,48,100,{alpha:26});
    add('arcType',70,73,50,77,152,{fade:15});
    add('smear',71,74,33,50,100,{n:67});
    add('star',74,84,76,48,86,{fade:24});
    add('glyph',78,102,26,21,69,{fade:12});
    add('tunnel',82,103,50,34,120,{fade:8});
    add('orb',82,103,50,34,134,{flight:'zoom',color:white,alt:blush});
    bg(102,122,ink);
    add('tunnel',102,115,34,33,103,{color:white,alt:blush,angle:-54,n:3,fade:14});
    add('burst',102,121,64,43,120,{color:blush});
    add('shards',102,121,64,43,110,{color:blush,alt:ink});
    add('orb',102,121,64,43,91,{color:white,alt:blush,flight:'away'});
    add('burst',110,121,56,46,130,{color:red,n:190,fade:20});
    add('twirl',113,116,64,43,128);
    add('edge',147,149,50,50,100,{color:'#706976'});
    bg(136,147,'#070509');add('edge',136,147,50,50,100,{color:'#766775',alpha:72});
    add('lens',121,149,75,32,68);
    add('stream',122,148,9,55);
    add('helix',122,149,45,56,101);
    add('tunnel',138,149,58,95,148,{color:red,alt:'#8b0520',angle:23});
    add('orb',139,149,53,55,142,{flight:'fly',alt:'#ac0924'});
    bg(149,154,ink);add('title',149,154,50,50,27,{text:'END',color:white});
    add('iris',154,156,50,50,100,{speed:0,n:275,alt:'#050505',open:true});
    add('orb',154,156,50,50,90,{color:'#53525d',alt:ink});
    return ls;
  }
  const {sin,cos,PI}=Math,T=2*PI,rand=i=>Math.abs(sin(231.3*i+91)*43758)%1;
  const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const pool=new WeakMap();
  function scratch(c,w,h){
    if(!pool.has(c.canvas))pool.set(c.canvas,document.createElement('canvas'));
    const s=pool.get(c.canvas);
    if(s.width!==w||s.height!==h){s.width=w;s.height=h}
    return s.getContext('2d',{willReadFrequently:true});
  }
  function draw(c,l,source,u,t){
    const {type,color,alt,n,text}=l;
    const p=clamp(u*l.speed),a=t*T;
    const w=source.videoWidth||source.width,h=source.videoHeight||source.height;
    const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,T);c.fill()};
    const line=(x,y,X,Y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
    const shade=(x,y,r,...colors)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    };
    const sample=(x,y,r,zoom)=>{
      c.save();c.beginPath();c.arc(x,y,r,0,T);c.clip();
      const tr=c.getTransform(),s=Math.hypot(tr.a,tr.b);
      c.translate(x,y);c.rotate(-l.angle*PI/180);
      c.drawImage(source,-tr.e*zoom/s,-tr.f*zoom/s,c.canvas.width*zoom/s,c.canvas.height*zoom/s);c.restore();
    };
    c.fillStyle=c.strokeStyle=color;c.textAlign='center';c.textBaseline='middle';
    switch(type){
      case 'arcType':{
        const letters=Array.from(text);
        const sweep=n*PI/180;
        c.scale(1,.66);
        c.font='900 '+Math.min(56,310*sweep/Math.max(1,letters.length))+'px Arial';
        letters.forEach((ch,i)=>{
          const b=sweep*((i+.5)/letters.length-.5)+.27*sin(t*3);
          c.save();c.rotate(b);c.fillText(ch,0,-224);c.restore();
        });break;
      }
      case 'smear':{
        const W=c.canvas.width,H=c.canvas.height,b=scratch(c,W,H),m=c.getTransform();
        b.drawImage(c.canvas,0,0);
        const x=Math.max(0,Math.min(W-1,Math.round(m.e))),span=Math.min(W-x,W*n/100);
        c.resetTransform();
        const length=span*Math.max(.01,sin(PI*p));
        c.drawImage(b.canvas,x,0,1,H,x,0,length,H);
        break;
      }
      case 'iris':{
        const r=l.open?n:Math.max(1,n*(.18+2.9*p**4));
        const g=c.createRadialGradient(0,0,r*.74,0,0,r*1.18);
        g.addColorStop(0,color);g.addColorStop(.46,color+'df');g.addColorStop(1,alt);
        c.fillStyle=g;c.fillRect(-4000,-4000,8000,8000);break;
      }
      case 'orb':{
        const k=l.flight;
        if(k==='fly')c.translate(-175*p*p,210*p*p);
        const r=88*(k==='away'?1-.79*smooth(p):k==='zoom'?.09+4.9*p**15:k==='fly'?.08+1.44*p:1);
        c.fillStyle=shade(-r*.32,-r*.4,r*1.5,color,color,alt);circle(0,0,r);
        c.clip();c.rotate(.25*sin(t*2));
        for(let i=0;i<n;i++){
          const y=r*(2*((rand(i)+t*.37)%1)-1);
          c.fillStyle=(i%3?alt:white)+(i%2?'40':'90');
          c.fillRect(-r,y,2*r*rand(i+5),r*(.005+rand(i+22)*.052));
        }
        c.strokeStyle=white+'88';c.lineWidth=1.5;c.stroke();break;
      }
      case 'shards':
      case 'burst':{
        for(let i=0;i<n;i++){
          const z=(rand(i+71)+t*.82)%1,b=rand(i)*T+.27*t;
          const r=18+z*z*555,s=12+rand(i+61)*r;
          c.save();c.rotate(b);c.translate(r,0);c.rotate(.55*sin(i*2+t));
          c.globalAlpha*=.28+.7*rand(i+31);
          if(type==='burst'){
            c.lineWidth=.7+rand(i+5)**3*16;line(-r*.65,0,s*2,rand(i+5)*12);
            line(0,5,s*1.6,4);
          }else{
            c.fillStyle=i%5?color:alt;
            c.beginPath();c.moveTo(-.2*s,0);c.lineTo(s,-.34*s);c.lineTo(s*.51,-.14*s);c.lineTo(s,.04*s);
            c.lineTo(s*.38,-.067*s);c.closePath();i%3?c.fill():c.stroke();
            if(i%7===0){c.font='900 '+Math.max(6,s*.26)+'px Arial';c.fillText('0'+i,0,0)}
          }
          c.restore();
        }break;
      }
      case 'doubleEye':{
        const d=n*smooth(p*1.35)/2,r=l.radius;
        for(const x of [-d,d]){
          sample(x,0,r,1);
          c.fillStyle=shade(x,0,r,'#020719ee','#070822bb',color+'55','#00000000');circle(x,0,r);
          c.save();c.translate(x,-r*.15);c.rotate(.22);c.fillStyle=color+'99';c.fillRect(-r*.25,-r*.19,r*.5,r*.39);c.restore();
        }break;
      }
      case 'verify':{
        c.rotate(.16*smooth((p-.71)*4));c.fillStyle=alt;c.fillRect(-235,-66,470,132);
        c.strokeStyle=color+'55';c.strokeRect(-235,-66,470,132);
        c.fillStyle=color;c.font='26px Arial';c.fillText(text,0,0,270);
        const k=smooth((p-.1)*2);
        c.save();c.translate(-180-k*145,k*65);c.rotate(-.45*k);c.strokeRect(-n/2,-n/2,n,n);c.restore();
        c.lineWidth=6;c.strokeStyle=color;c.translate(179,-280+280*smooth((p-.45)*2));c.rotate(.18*p);
        c.strokeRect(-n*1.1,-n*1.1,n*2.2,n*2.2);break;
      }
      case 'scatter':{
        const letters=Array.from(text);c.font='32px monospace';
        const k=smooth(p);
        for(let i=0;i<letters.length;i++){
          c.save();c.translate((i-letters.length/2)*19+sin(i*2)*n*k*.45,n*k*cos(i*.48));
          c.rotate(k*sin(i*8)*2.2);c.globalAlpha*=1-k*rand(i);c.fillText(letters[i],0,0);c.restore();
        }break;
      }
      case 'stain':
        for(let i=0;i<n;i++){
          c.beginPath();c.ellipse((rand(i)-.5)*1100,(rand(i+1)-.5)*640,24+rand(i)*114,15+rand(i+5)*44,t+i,0,T);c.fill();
        }break;
      case 'diptych':{
        const down=smooth((p-.32)*2.6);
        if(down>0){
          const g=c.createLinearGradient(0,-270,0,-270+320*down);
          g.addColorStop(0,'#b5b2b7');g.addColorStop(1,'#0f0c13');
          c.fillStyle=g;c.fillRect(-1000,-270,2000,320*down);
        }
        c.translate(0,320*down);
        c.fillStyle=alt;c.fillRect(-1024,-270,2048,540);
        for(const side of [-1,1]){
          c.save();c.translate(side*244,0);
          c.filter=side<0?'grayscale(1) invert(1)':'grayscale(1)';
          const sw=Math.min(w,h*n/355);
          c.drawImage(source,(w-sw)/2,0,sw,h,-n/2,-178,n,355);
          c.filter='none';c.fillStyle=color;c.font='bold 21px monospace';
          if(side>0)c.rotate(PI);c.fillText(text,0,-211);c.restore();
        }break;
      }
      case 'star':
        c.rotate(t*1.8);c.beginPath();
        for(let i=0;i<2*n;i++){
          const r=i%2?38:122+44*sin(i*52);
          c.lineTo(r*cos(i*PI/n),r*sin(i*PI/n));
        }c.fill();break;
      case 'glyph':{
        if(!text)break;
        const b=scratch(c,Math.ceil(510/n),Math.ceil(355/n)),{width:W,height:H}=b.canvas;
        b.drawImage(source,0,0,W,H);
        const d=b.getImageData(0,0,W,H).data;
        c.font='bold '+n+'px monospace';
        for(let i=0;i<W*H;i++){
          if(d[i*4+1]>148)continue;
          c.fillText(text[(i+Math.floor(9*t))%text.length],(i%W-W/2)*n,(Math.floor(i/W)-H/2)*n);
        }break;
      }
      case 'tunnel':{
        if(!text)break;
        const letters=Array.from(text);
        c.font='bold 18px monospace';
        const k=l.vortex?(.44+3.5*p**5):1;
        for(let j=0;j<3;j++){
          c.fillStyle=j===1?alt:color;
          for(let i=0;i<48*n;i++){
            const f=i/(48*n),b=T*(f*n*.65+j/3)+a*.28;
            const r=k*(12+255*f**2),x=r*cos(b),y=.55*r*sin(b*1.32);
            c.save();c.translate(x,y);c.rotate(b+1.57);const z=k*(.19+f*f*1.9);
            c.scale(z,z*(1+.46*cos(2*b)));c.fillText(letters[i%letters.length],0,0);c.restore();
          }
        }break;
      }
      case 'helix':{
        const k=l.vortex?(.12+.88*smooth(p*3)+1.1*smooth((p-.65)*3)):1;
        c.lineWidth=l.weight;
        for(let i=0;i<94*n;i++){
          const f=i/(94*n),b=f*T*n+a*.46,r=(22+173*f*f)*k;
          const depth=f*f,shake=sin(i*82.1+t)*f*4;
            const x=(r+shake)*cos(b)-145*depth+25*sin(b*.44)*depth;
            const y=(r+shake)*sin(b)-122*depth**3+21*depth*cos(b*2.4);
          c.save();c.translate(x,y);c.rotate(b*.7+t+f*sin(i*.72)*.67);
          const s=k*(2+23*f**3)*(l.vortex?1+1.3*smooth((p-.52)*5):1);
          c.scale(.44+.56*Math.abs(sin(b*.52)),1);
            c.strokeRect(-s*.5,-s*.5,s,s);c.restore();
        }break;
      }
      case 'stream':
        for(let i=0;i<30;i++)c.fillRect(-n,(i-15)*1.9,n*(1+rand(i+Math.floor(t*13))*.48),1+rand(i)*2);
        break;
      case 'lens':{
        const r=72;
        for(let i=0;i<9;i++)sample(0,0,r*(1-i/10),.85+(n/80)*(1-i/10)**2);
        c.fillStyle=shade(-21,-32,110,'#ffffffcc',color+'28','#120e2099',color+'ba');circle(0,0,r);
        c.lineWidth=2;c.stroke();break;
      }
      case 'twirl':{
        // Sample the accumulated frame once and rotate concentric slices with a soft falloff.
        const W=c.canvas.width,H=c.canvas.height,b=scratch(c,W,H),m=c.getTransform();
        b.drawImage(c.canvas,0,0);
        const s=Math.hypot(m.a,m.b);
        const amount=n*PI/180*sin(PI*p);
        for(let i=0;i<95;i++){
          c.save();c.beginPath();c.arc(0,0,235*(1-i/95),0,T);c.clip();
          c.rotate(amount*(i/95)**2-l.angle*PI/180);
          c.drawImage(b.canvas,-m.e/s,-m.f/s,W/s,H/s);c.restore();
        }break;
      }
    }
  }
  // A procedural close-up makes the alignment controls usable without importing footage.
  let eyeCanvas;
  function eye(){
    if(eyeCanvas)return eyeCanvas;
    eyeCanvas=document.createElement('canvas');
    eyeCanvas.width=1280;eyeCanvas.height=720;
    const c=eyeCanvas.getContext('2d');c.translate(640,360);c.scale(4/3,4/3);
    c.fillStyle=shade(0,-52,600,['#52648b','#2b3453','#070b18']);c.fillRect(-480,-270,960,540);
    function shade(x,y,r,colors){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
    }
    function outline(){
      c.beginPath();c.moveTo(-240,33);
      c.bezierCurveTo(-70,-125,89,-118,226,37);
      c.bezierCurveTo(104,75,-70,97,-240,33);c.closePath();
    }
    c.shadowColor='#030513';c.shadowBlur=50;
    outline();c.fillStyle=shade(0,38,217,['#aedaff','#6c9fc9','#212647']);c.fill();
    c.save();c.clip();c.shadowBlur=0;
    c.fillStyle=shade(0,0,88,['#080c21','#020613','#244871','#050b1c']);
    c.beginPath();c.arc(0,0,88,0,T);c.fill();
    for(let i=0;i<480;i++){
      const b=i*T/480,r=46+rand(i)*26;
      c.strokeStyle=i%2?'#87bcfc38':'#00051970';c.beginPath();c.moveTo(r*cos(b),r*sin(b));c.lineTo(85*cos(b),85*sin(b));c.stroke();
    }
    c.restore();c.strokeStyle='#0e1129';c.lineWidth=8;outline();c.stroke();
    c.lineWidth=15;c.beginPath();c.moveTo(-240,33);c.bezierCurveTo(-70,-125,89,-118,226,37);c.stroke();
    c.shadowBlur=6;c.lineWidth=3;
    for(let i=0;i<125;i++){
      const x=-222+rand(i)*435,y=-91+x*x*.0024;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x*.99,y-10,x*1.1,y-13-rand(i+11)*18);c.stroke();
    }
    c.shadowBlur=24;c.lineWidth=27;c.beginPath();c.moveTo(-274,-106);c.quadraticCurveTo(-50,-278,265,-149);c.stroke();
    return eyeCanvas;
  }
  return {names,defaults,specs,draw,recipe,chapters,eye};
})();
