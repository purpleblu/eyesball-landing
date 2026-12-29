// Original looping seascape. The distant coast is cached, while water, sails and birds move.
window.Coast = (()=>{
  const W=1280,H=720,horizon=409;
  const {sin,cos,PI}=Math,T=2*PI;
  const rand=i=>Math.abs(sin(i*453.92+37.5)*10849)%1;
  const layer=()=>{const a=document.createElement('canvas');a.width=W;a.height=H;return a};
  const sky=layer(),front=layer(),scene=layer();
  let ready=false;
  function gradient(c,y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function path(c,col,points){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=col;c.fill();
  }
  function stroke(c,col,width,...points){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.lineWidth=width;c.strokeStyle=col;c.stroke();
  }
  function dot(c,col,x,y,r){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,T);c.fill();
  }
  function aura(c,x,y,r,fill){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,fill);g.addColorStop(1,fill.slice(0,7)+'00');dot(c,g,x,y,r);
  }
  function ridge(c,anchors,bottom,col,roughness){
    const pts=[];
    for(let i=1;i<anchors.length;i++){
      const [x0,y0]=anchors[i-1],[x1,y1]=anchors[i];
      for(let x=x0;x<x1;x+=2){
        const k=(x-x0)/(x1-x0),r=roughness*(.45*sin(x*.087)+.14*cos(x*.31)+.4*rand(x)+.35*sin(x*.022));
        pts.push([x,y0+(y1-y0)*k+r]);
      }
    }
    path(c,col,[...pts,[anchors.at(-1)[0],bottom],[anchors[0][0],bottom]]);
  }
  function pine(c,x,y,h,col){
    stroke(c,col,h*.024,[x,y],[x,y-h]);
    for(let j=0;j<16;j++){
      const k=j/16,r=h*(.016+.17*k),b=y-h+h*k*.87;
      for(const s of [-1,1]){
        const dx=r*(.65+.47*rand(x+j*s));
        path(c,col,[[x,b-.07*h],[x+s*dx,b+.1*h],[x+s*dx*.45,b+.08*h],[x,b+.14*h]]);
      }
    }
  }
  function build(){
    ready=true;
    const c=sky.getContext('2d');
    c.fillStyle=gradient(c,0,horizon,['#345699','#897eca','#e698b8','#ffb48c','#ffdb97']);
    c.fillRect(0,0,W,H);
    aura(c,425,313,360,'#ffb05497');
    for(let i=0;i<54;i++){
      const x=rand(i)*W,y=15+rand(i+104)*163;
      dot(c,'#ffede896',x,y,.35+rand(i+251));
    }
    for(let i=0;i<38;i++){
      const x=rand(i+71)*1650-260,y=44+rand(i+57)*245,span=60+rand(i+32)*410;
      const thick=(1-y/400)*(6+rand(i+5)*33);
      const pts=[];
      for(let j=0;j<=60;j++){
        const a=j/60;
        pts.push([x+a*span,y-a*span*.062-thick*sin(PI*a)*(.64+.29*sin(j*.25+i)+.15*rand(j))]);
      }
      path(c,i%3?'#ffbeb24d':'#ffe0c573',pts);
      stroke(c,'#ffdbb76e',1.1,[x,y],[x+span,y-span*.062]);
    }
    aura(c,425,297,171,'#ffdb81d4');dot(c,'#fff6c2',425,297,59);
    for(let i=0;i<22;i++){
      const x=170+rand(i)*650,y=302+rand(i+40)*64;
      c.fillStyle='#ffac8180';c.fillRect(x,y,rand(i+10)*185,1+rand(i+11)*3);
    }
    ridge(c,[[0,299],[140,328],[213,313],[359,371],[475,394],[670,310],[726,318],[820,267],[918,340],[1100,253],[1280,320]],horizon,'#b0799d',6);
    ridge(c,[[0,286],[111,310],[222,339],[303,375],[439,405],[580,384],[745,333],[852,355],[1140,256],[1280,311]],horizon,'#775e90',7);
    ridge(c,[[0,269],[71,311],[196,356],[370,408],[486,412],[630,397],[827,367],[1012,302],[1280,301]],horizon,'#464779',5);
    for(let i=0;i<340;i++){
      const x=rand(i+502)*W,y=398+rand(i+700)*10;
      if(x<289||x>665){
        const h=rand(i+600)*17;
        c.fillStyle='#353860';c.fillRect(x,y-h,4+rand(i+451)*10,h+10);
        c.fillStyle='#ffcd85';c.fillRect(x+2,y-h+2,2,1.7);
      }
    }
    ridge(c,[[765,414],[888,382],[946,342],[1040,309],[1110,311],[1225,266],[1280,286]],425,'#262b50',8);
    for(let i=0;i<84;i++){
      const x=1098+rand(i)*186;pine(c,x,330-(x-1098)*.24,20+rand(i+149)*69,'#262b50');
    }
    c.fillStyle='#222641';c.fillRect(991,292,113,27);
    path(c,'#392441',[[980,293],[1002,274],[1080,274],[1110,293]]);
    for(let i=0;i<7;i++){c.fillStyle='#ffdb91';c.fillRect(996+i*14,297,6,8)}
    path(c,'#ffdcaf',[[1022,311],[1030,206],[1053,206],[1065,311]]);
    path(c,'#8b5573',[[1043,206],[1053,206],[1065,311],[1046,311]]);
    path(c,'#c3495e',[[1027,244],[1058,234],[1060,258],[1025,268]]);
    c.fillStyle='#26213e';c.fillRect(1019,201,45,8);c.fillRect(1027,174,29,27);
    c.fillStyle='#ffe994';c.fillRect(1030,178,23,21);
    path(c,'#27213c',[[1020,175],[1041,159],[1063,175]]);
    stroke(c,'#28213b',2,[1041,162],[1041,148]);
    for(let j=0;j<3;j++)stroke(c,'#35304a',2,[1030+j*11,178],[1030+j*11,199]);
    for(let i=0;i<78;i++){
      const x=rand(i)*W,y=215+rand(i+55)*170;
      if(x<310||x>820)continue;
      c.fillStyle='#ffc58a77';c.fillRect(x,y,rand(i+8)*29,1);
    }
    const f=front.getContext('2d');
    ridge(f,[[0,474],[90,492],[151,554],[298,631],[515,684],[630,722]],720,'#171d39',22);
    ridge(f,[[819,725],[987,655],[1085,644],[1208,562],[1280,548]],720,'#1e213e',17);
    for(let i=0;i<63;i++){
      const x=rand(i+49)*420;
      pine(f,x,514+x*.49,(1-x/510)*(65+rand(i+97)*258),'#141c37');
      pine(f,1280-x*.74,582+x*.47,(1-x/450)*(34+rand(i+20)*122),'#171b33');
    }
    for(let i=0;i<270;i++){
      const x=rand(i+677)*W,y=H-130+rand(i+552)*140;
      if(x<350||x>1080)stroke(f,'#10162c',3,[x,y+100],[x+17*sin(i),y]);
    }
  }
  function draw(t){
    if(!ready)build();
    const c=scene.getContext('2d'),a=T*t/5.95145;
    c.drawImage(sky,0,0);
    c.fillStyle=gradient(c,horizon,H-horizon,['#e48a97','#8674a8','#415389','#29335e','#171e40']);
    c.fillRect(0,horizon,W,H-horizon);
    c.save();c.globalAlpha=.46;
    for(let i=0;i<178;i++){
      const dy=i*1.8,dx=sin(i*.74+a*2)*(3+i*.08)+sin(.22*i-a*3)*6;
      c.drawImage(sky,0,406-dy*.83,W,2,dx-16,horizon+dy,W+32,2.2);
    }
    c.restore();
    for(let i=0;i<1550;i++){
      const y=rand(i+2000),x=rand(i+3800)*W+6*sin(a*2+i);
      c.fillStyle=i%4?'#2a2b5e44':'#ffcfaf63';
      c.fillRect(x,horizon+y*310,3+rand(i)*y*80,1+y);
    }
    for(let i=0;i<455;i++){
      const y=rand(i+666),x=425+(rand(i+290)-.5)*(45+y*280)+11*sin(a*3+i);
      c.fillStyle=['#fff8bd','#ffb281','#ffdfa6','#ff9b78'][i%4];
      c.globalAlpha=.5+.45*sin(a*3+i);
      c.fillRect(x,horizon+y*298,rand(i)*36+3,1+2*y);
    }
    c.globalAlpha=1;
    const x=710-67*cos(a),y=496+2*sin(a*3);
    for(let i=0;i<36;i++){
      c.fillStyle='#e3a9af69';c.fillRect(x-24+sin(a*3+i)*12,y+8+i*2,rand(i)*52,1.3);
    }
    c.save();c.translate(x,y);c.rotate(.024*sin(a*3));
    path(c,'#241d38',[[-56,-8],[47,-8],[35,5],[-41,5]]);
    stroke(c,'#252144',2,[0,-131],[0,0]);
    path(c,'#ffefd2',[[-4,-123],[-54,-15],[-4,-20]]);
    path(c,'#ffa578',[[4,-110],[43,-15],[4,-20]]);
    path(c,'#e3545e',[[0,-131],[23,-126],[0,-121]]);c.restore();
    aura(c,1041,188,43+16*cos(a*2),'#fff4aab3');
    for(let i=0;i<7;i++){
      const x=487+180*sin(a*.999999)+i*40,y=133+43*sin(a+i*.4)+rand(i)*52;
      const s=5+rand(i+11)*10;
      c.beginPath();c.moveTo(x-s,y-4*cos(a*5+i));c.quadraticCurveTo(x-4,y-3,x,y+4);
      c.quadraticCurveTo(x+4,y-3,x+s,y-4*cos(a*5+i));c.strokeStyle='#392947';c.lineWidth=1.8;c.stroke();
    }
    c.drawImage(front,0,0);
    return scene;
  }
  return {draw};
})();
