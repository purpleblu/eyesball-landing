window.EditTimeline = function(shell,p,names,actions){
  const box=shell.querySelector('.timeline');
  shell.classList.add('layer-editor');
  const area=document.createElement('div');
  area.className='et';
  area.innerHTML='<div class="et-scroll"><div class="et-sheet"><div class="et-head"><b>图层 · 时长</b><div class="et-ruler"></div></div><div class="et-rows"></div><div class="et-line"></div></div></div>';
  box.append(area);
  const tools=document.createElement('div');
  tools.className='et-tools';
  tools.innerHTML='<span>拖中间移动 · 拖两端裁剪</span><button type="button" aria-label="缩小时间轴">−</button><button type="button" title="适应完整视频">1×</button><button type="button" aria-label="放大时间轴">＋</button><button type="button" aria-label="展开时间轴" title="展开或收起轨道">↕</button>';
  box.querySelector('.transport').append(tools);
  const $=s=>area.querySelector(s),scroller=$('.et-scroll'),sheet=$('.et-sheet'),rows=$('.et-rows'),ruler=$('.et-ruler');
  const [minus,fit,plus,expand]=tools.querySelectorAll('button');
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const seconds=v=>v*p.duration/100;
  const stamp=v=>seconds(v).toFixed(2)+'s';
  const colors=['#e7c1dc','#b2d3f3','#9fdfd3','#f6ca98','#cdc4f6','#f2bfc0'];
  let zoom=1,position=0,duration,drag,selected=-1,auto=true,following=-1;
  function axis(){
    duration=p.duration;
    const target=duration/Math.max(2,ruler.clientWidth/68);
    const power=Math.pow(10,Math.floor(Math.log10(target)));
    const step=[1,2,2.5,5,10].find(v=>v*power>=target)*power;
    const count=Math.max(1,Math.min(500,Math.ceil(duration/step)));
    ruler.innerHTML=Array.from({length:count},(_,i)=>i*step>duration-.63*step?'':'<span style="left:'+i*step/duration*100+'%">'+Number((i*step).toFixed(4))+'s</span>').join('')+'<span style="left:100%">'+Number(duration.toFixed(2))+'s</span>';
    ruler.style.backgroundSize=20*step/duration+'% 5px';
  }
  function zoomTo(value){
    const at=(position/100)*ruler.clientWidth-scroller.scrollLeft;
    zoom=clamp(value,1,32);fit.textContent=zoom+'×';minus.disabled=zoom===1;plus.disabled=zoom===32;
    sheet.style.width='calc('+100*zoom+'% - var(--left) * '+(zoom-1)+')';
    axis();
    scroller.scrollLeft=position/100*ruler.clientWidth-clamp(at,0,scroller.clientWidth-parseFloat(getComputedStyle(area).getPropertyValue('--left')));
  }
  minus.onclick=()=>zoomTo(zoom/2);plus.onclick=()=>zoomTo(zoom*2);fit.onclick=()=>zoomTo(1);
  expand.onclick=()=>{area.classList.toggle('expanded');expand.setAttribute('aria-pressed',String(area.classList.contains('expanded')))};
  function write(i){
    const l=p.layers[i],row=rowsById[i];
    if(!row||!l)return;
    const clip=row.querySelector('.et-clip');
    clip.style.left=l.start+'%';clip.style.width=(l.end-l.start)+'%';
    const size=(l.end-l.start)*ruler.clientWidth/100;
    clip.classList.toggle('tiny',size<34);
    clip.classList.toggle('short',size<91);
    clip.classList.toggle('first',l.start*ruler.clientWidth/100<11);
    clip.classList.toggle('last',(100-l.end)*ruler.clientWidth/100<11);
    row.querySelector('small').textContent=stamp(l.end-l.start);
    clip.title=names[l.type]+'  '+stamp(l.start)+' – '+stamp(l.end)+' · 时长 '+stamp(l.end-l.start);
    clip.setAttribute('aria-label',clip.title);
    clip.querySelector('span').textContent=stamp(l.start)+' – '+stamp(l.end);
  }
  function reveal(row){
    if(!row||row.hidden)return;
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if(top<scroller.scrollTop+24||bottom>scroller.scrollTop+scroller.clientHeight)
      scroller.scrollTop=top-scroller.clientHeight*.46;
  }
  let rowsById=[];
  function rebuild(i){
    selected=i;
    if(!drag){
      following=-1;
      const y=scroller.scrollTop;
      rows.innerHTML=p.layers.map((l,j)=>{
        const color=colors[Object.keys(names).indexOf(l.type)%colors.length];
        return '<div class="et-row'+(l.hidden?' muted':'')+'" data-row="'+j+'"><button type="button" class="et-name" title="'+names[l.type]+'"><span>'+names[l.type]+'</span><small></small></button><div class="et-lane"><button type="button" class="et-clip" style="background:'+color+'"><i data-edge="start"></i><span></span><i data-edge="end"></i></button></div></div>';
      }).reverse().join('')||'<div class="et-empty">从特效库添加图层，即可调整时间</div>';
      rowsById=Array.from(rows.children).reverse();
      p.layers.forEach((_,j)=>write(j));scroller.scrollTop=y;
    }
    rows.querySelector('.chosen')?.classList.remove('chosen');
    const row=rows.querySelector('[data-row="'+i+'"]');
    row?.classList.add('chosen');
    if(!drag)reveal(row);
  }
  function update(at){
    if(duration!==p.duration){axis();p.layers.forEach((_,i)=>write(i))}
    position=at;sheet.style.setProperty('--at',at/100);
    if(auto&&!drag&&shell.querySelector('#play').textContent==='Ⅱ'){
      const l=p.layers[following];
      if(!l||l.hidden||at<l.start||at>=l.end){
        following=p.layers.findLastIndex(v=>!v.hidden&&at>=v.start&&at<v.end);
        reveal(rows.querySelector('[data-row="'+following+'"]'));
      }
    }
    if(zoom>1&&auto&&!drag){
      const x=at/100*ruler.clientWidth-scroller.scrollLeft;
      if(x<0||x>scroller.clientWidth-ruler.offsetLeft)scroller.scrollLeft=at/100*ruler.clientWidth-24;
    }
  }
  const pct=e=>clamp((e.clientX-ruler.getBoundingClientRect().left)/ruler.clientWidth*100,0,100);
  function pick(i,focus){
    const l=p.layers[i];
    if(!l)return;
    actions.select(i);
    if(focus&&(position<l.start||position>=l.end))actions.seek((l.start+l.end)/2);
  }
  scroller.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const clip=e.target.closest('.et-clip'),row=e.target.closest('[data-row]');
    if(!clip&&!e.target.closest('.et-lane,.et-ruler'))return;
    if(!clip&&e.pointerType==='touch'&&row)return;
    e.preventDefault();scroller.setPointerCapture(e.pointerId);
    if(!clip){drag={id:e.pointerId,scrub:true};actions.seek(pct(e));return}
    const i=Number(row.dataset.row),l=p.layers[i];
    drag={id:e.pointerId,i,x:e.clientX,start:l.start,end:l.end,edge:e.target.dataset.edge};
    actions.pause();pick(i,false);
  };
  scroller.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.scrub){actions.seek(pct(e));return}
    const d=drag,l=p.layers[d.i],dx=e.clientX-d.x;
    if(!l||(!d.moved&&Math.abs(dx)<2))return;
    if(!d.moved){actions.remember();d.moved=true}
    const delta=100*dx/ruler.clientWidth;
    const min=Math.min(d.end-d.start,100/(p.duration*60),.1);
    if(d.edge==='start')l.start=clamp(d.start+delta,0,d.end-min);
    else if(d.edge==='end')l.end=clamp(d.end+delta,d.start+min,100);
    else{
      l.start=clamp(d.start+delta,0,100-(d.end-d.start));
      l.end=Math.min(100,l.start+(d.end-d.start));
    }
    l.start=+l.start.toFixed(5);l.end=+l.end.toFixed(5);
    write(d.i);
    const inside=d.edge==='start'?.02:d.edge==='end'?.98:.5;
    actions.change(d.i,l.start+inside*(l.end-l.start));
    tools.firstChild.textContent=stamp(l.start)+' – '+stamp(l.end)+' · '+stamp(l.end-l.start);
  };
  scroller.onlostpointercapture=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(!d.scrub&&!d.moved)pick(d.i,true);
    if(d.scrub){
      const i=p.layers.findLastIndex(v=>!v.hidden&&position>=v.start&&position<v.end);
      if(i>=0)reveal(rowsById[i]);
    }
    tools.firstChild.textContent='拖中间移动 · 拖两端裁剪';
  };
  rows.onclick=e=>{
    const row=e.target.closest('[data-row]');
    if(!row||drag)return;
    if(e.target.closest('.et-name')||(e.detail===0&&e.target.closest('.et-clip'))){
      actions.pause();pick(+row.dataset.row,true);
    }else if(e.target.closest('.et-lane')&&!e.target.closest('.et-clip')&&e.pointerType==='touch')actions.seek(pct(e));
  };
  scroller.onwheel=()=>auto=false;
  scroller.ontouchstart=()=>auto=false;
  box.querySelector('#play').addEventListener('click',()=>{auto=true;following=-1});
  function filter(i,hide){
    const row=rowsById[i];if(row&&row.hidden!==hide)row.hidden=hide;
  }
  const observer=new ResizeObserver(()=>{axis();p.layers.forEach((_,j)=>write(j))});
  observer.observe(scroller);zoomTo(1);
  return {rebuild,write,update,filter,dispose:()=>observer.disconnect()};
};
