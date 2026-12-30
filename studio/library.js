window.FXLibrary=(()=>{
  const groups={
    '人像特效':'glyph',
    '改造原片':'edge ink sky crop diptych',
    '转场与故障':'glitch smear invert wipe spin mirror twirl shards windows',
    '文字与标签':'title arcType scatter tunnel verify sign chip',
    '光影与星球':'orb lens iris glow ring beads burst stream',
    '线条与轨迹':'ribbon helix fan grid orbit cloud scan staff pulse',
    '形状与装饰':'disc paper brush cut check notes lamp stain star'
  };
  const hints={
    arcType:'文字沿圆弧弯曲排列',smear:'取一列画面横向拖长',
    glyph:'明暗生成字符画 ASCII',edge:'提取视频边缘轮廓',ink:'黑白双色阈值剪影',sky:'天空换色 · 蓝天渐变',crop:'截取局部画面放大',diptych:'左右分屏 · 正负片',
    glitch:'水平切片错位 glitch',invert:'黑白负片反色',wipe:'波浪遮罩揭开画面',spin:'旋转下方所有图层',mirror:'镜像分屏 · 万花筒',twirl:'局部扭曲漩涡',shards:'飞散的尖角和数字',windows:'重叠窗口 · 复古界面',
    title:'自定义标题字幕',scatter:'文字散开 · 字母解散',tunnel:'旋转代码 · 文字隧道',verify:'验证框与文字动画',sign:'自定义数字路标',chip:'双色样本与色号',
    orb:'带纹理的球体飞行',lens:'玻璃折射 · 放大镜',iris:'扩张光圈 · 聚光灯',glow:'模糊发光圆点',ring:'渐隐旋转圆环',beads:'圆点拖尾 · 残影',burst:'速度线 · 爆炸冲击',stream:'水平扫光 · 光带',
    ribbon:'流动粒子曲线',helix:'方框组成螺旋隧道',fan:'线条汇聚到消失点',grid:'纵深空间网格',orbit:'同心圆与十字线',cloud:'不规则波浪轮廓',scan:'横向细线与刻度',staff:'弯曲乐谱线',pulse:'心跳波形 · 蓝色折线',
    disc:'圆形色块',paper:'纯色背景 · 覆盖下层',brush:'手绘笔触圆圈',cut:'带弧形缺口的色块',check:'棋盘格纹理',notes:'音乐符号漂移',lamp:'街道路灯剪影',stain:'不规则墨点',star:'旋转多角星'
  };
  const sets={mix:'街景转场',vortex:'星球穿梭',print:'白底线稿',dark:'黑白回声',city:'街景音轨'};
  const motion={Sunburst:'放射',Orbit:'轨道','Flow Lines':'流线','Grid Pulse':'脉冲网格',Concentric:'同心波纹',Ribbons:'丝带'};
  const type={assemble:'空间重组',explode:'字符散开',random:'自由漂浮',crazy:'疯狂运动'};
  const pages={crowd:'群像追踪',layers:'图层合成',effects:'视频特效',typography:'三维文字',motion:'动态图形'};
  const aliases={
    helix:'盘旋 漩涡 旋涡',ring:'光环 光圈 圆圈',orb:'圆球 红球 行星',glyph:'乱码 数字',ribbon:'点线 波浪',sky:'天空变色 天空替换',glitch:'抖动 干扰 glitch',tunnel:'乱码 环绕 旋涡 漩涡',tags:'标签 数字 贴纸',emoji:'表情包 贴纸 图案',scatter:'爆炸 分解',diptych:'反色 黑白 双画面',mirror:'镜面 克隆 多屏'
  };
  const entries=[];
  const add=(page,key,name,group,tip,kind='tool')=>entries.push({page,key,name,group,tip,kind,id:kind+'-'+key});
  for(const [id,name] of Object.entries(sets))add('layers',id,name,'一键组合','替换整组图层 · 可撤销','set');
  for(const [group,ids] of Object.entries(groups))for(const id of ids.split(' '))add('layers',id,LayerLab.names[id],group,hints[id],'layer');
  for(const [id,o] of Object.entries(VideoEffects.presets))add('effects',id,o.name,'人像特效',o.description);
  for(const [id,name] of Object.entries(motion))add('motion',id,name,'动态图形',id+' · 可单独导出');
  for(const [id,name] of Object.entries(type))add('typography',id,name,'文字与标签','3D 三维文字 · '+id);
  for(const [key,[name,tip]] of Object.entries(Crowd.modes))add('crowd',key,name,'群像追踪',tip,'crowd');
  const read=k=>{try{const a=JSON.parse(localStorage.getItem('eyesball.fx.'+k));if(Array.isArray(a))return a}catch{}return []};
  function save(k,a){try{localStorage.setItem('eyesball.fx.'+k,JSON.stringify(a))}catch{}}
  const recent=id=>save('recent',[id,...read('recent').filter(v=>v!==id)].slice(0,12));
  function select(entry){
    const {page,key,kind}=entry;
    if(kind==='layer'){
      document.querySelector('#ll-add').value=key;
      document.querySelector('[data-action="add"]').click();
    }else if(kind==='set')document.querySelector('[data-action="'+key+'"]').click();
    else if(page==='crowd')document.querySelector('[data-crowd="'+key+'"]').click();
    else if(page==='effects')document.querySelector('[data-preset="'+key+'"]').click();
    else{
      const input=document.querySelector('#parameters [name="'+(page==='motion'?'preset':'animation')+'"]');
      input.value=key;input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    recent(entry.id);
  }
  const images=new Map();
  function preview(o,c,t){
    const ctx=c.getContext('2d'),{key,kind,page}=o;
    if(page==='crowd')Crowd.preview(c,key,t);
    else if(page==='motion')Motion.draw(c,{...Motion.defaults,preset:key},t);
    else if(page==='effects'){
      const thumb=document.createElement('canvas');thumb.width=90;thumb.height=160;
      new VideoEffects.Renderer(thumb).render(null,{...VideoEffects.defaults,preset:key},t);
      ctx.fillStyle='#eeeae6';ctx.fillRect(0,0,288,160);ctx.drawImage(thumb,99,0);
    }else if(page==='typography'){
      ctx.fillStyle='#18181b';ctx.fillRect(0,0,288,160);
      [...'TYPE'].forEach((letter,i)=>{
        ctx.save();ctx.translate(35+i*61,83);
        const s=Math.sin(t*2+i);
        ctx.rotate(key==='crazy'?s*.9:s*.18);ctx.font='900 70px Arial';ctx.textAlign='center';
        for(let j=7;j>=0;j--){ctx.fillStyle=j?'#b52461':'#ff76b1';ctx.fillText(letter,j,20+j+s*({explode:36,random:20,assemble:4,crazy:23}[key]))}
        ctx.restore();
      });
    }else{
      const layers=kind==='set'?LayerLab.recipe(key):[LayerLab.make(key)];
      let src=LayerLab.demo(t);
      if(kind==='layer'&&!['edge','ink','sky','crop','diptych','smear','glitch','invert','wipe','spin','mirror','twirl','lens','glyph'].includes(key)){
        const l=layers[0],bg=document.createElement('canvas');bg.width=288;bg.height=160;
        const b=bg.getContext('2d');b.fillStyle=['#0c0b10','#100d14','#390619'].includes(l.color)?'#f5f2ec':'#17171b';b.fillRect(0,0,288,160);src=bg;
        if(key==='arcType'){l.size=84;l.y=74}
        if(['chip','title','disc','glow','notes','lamp','check','beads'].includes(key))l.size=175;
      }
      LayerLab.draw(ctx,src,layers,t,6.5);
    }
  }
  async function open(page,only=false){
    await Promise.all([Avenue.ready,Crowd.ready]);
    const d=document.createElement('dialog');d.className='fxlib';d.setAttribute('aria-label','特效库');
    d.innerHTML='<header><strong>特效库</strong><input type="search" placeholder="搜索效果，如 圆环、分屏、人群" aria-label="搜索特效" autofocus><button aria-label="关闭">×</button></header><div class="lib-tabs"></div><div class="lib-meta"><span role="status"></span><label><input type="checkbox"> 只看可叠加图层</label></div><div class="lib-grid"></div>';
    document.body.append(d);
    const $=s=>d.querySelector(s),input=$('input'),limit=$('[type=checkbox]'),grid=$('.lib-grid');
    let group='全部',favorites=read('favorites'),frame,active,last=0,begin;
    limit.checked=only;
    const cats=['全部','★ 收藏','最近使用','一键组合',...Object.keys(groups),'群像追踪','动态图形'];
    $('.lib-tabs').innerHTML=cats.map(s=>'<button>'+s+'</button>').join('');
    function animate(now){
      if(!active||!d.open)return;
      if(now-last>75){
        last=now;
        const t=active.kind==='set'?(active.time+(now-begin)/1000)%6.5:1+(now-begin)/1000%4;
        preview(active.o,active.c,t);
      }
      frame=requestAnimationFrame(animate);
    }
    function show(){
      cancelAnimationFrame(frame);active=null;
      const q=input.value.trim().toLowerCase().split(/\s+/),rec=read('recent');
      const list=entries.filter(o=>(!limit.checked||o.kind==='layer')&&
        (group==='全部'||group===o.group||(group==='★ 收藏'&&favorites.includes(o.id))||(group==='最近使用'&&rec.includes(o.id)))&&
        q.every(word=>[o.name,o.key,o.tip,o.group,pages[o.page],o.kind==='layer'?'添加图层':'',aliases[o.key]||''].join(' ').toLowerCase().includes(word)));
      if(group==='最近使用')list.sort((a,b)=>rec.indexOf(a.id)-rec.indexOf(b.id));
      for(const b of d.querySelectorAll('.lib-tabs button'))b.setAttribute('aria-pressed',String(group===b.textContent));
      $('.lib-meta span').textContent=list.length+' 项 · '+(page?'↗ 在新标签页打开其他工具':'选择效果进入工作台');
      grid.replaceChildren();grid.scrollTop=0;
      if(!list.length&&limit.checked&&(input.value.trim()||['★ 收藏','最近使用'].includes(group))){
        limit.checked=false;show();return;
      }
      if(!list.length){
        grid.innerHTML='<div class="lib-empty">'+(group==='★ 收藏'?'点卡片上的 ☆ 收藏常用效果':group==='最近使用'?'使用过的效果会出现在这里':'没有匹配的效果')+'<br><button>查看全部</button></div>';
        grid.querySelector('button').onclick=()=>{input.value='';limit.checked=false;group='全部';show()};
      }
      for(const o of list){
        const other=page&&page!==o.page;
        const card=document.createElement('article');
        const action=other?pages[o.page]+' ↗':o.kind==='layer'?'＋ 添加':o.kind==='set'?'套用组合':pages[o.page];
        card.innerHTML='<button class="lib-card"><canvas width="288" height="160"></canvas><span><b>'+o.name+'</b><small>'+action+'</small></span><em>'+o.tip+'</em></button><button class="lib-star"></button>';
        const c=card.querySelector('canvas'),star=card.lastElementChild;
        function mark(){
          const on=favorites.includes(o.id);star.textContent=on?'★':'☆';
          star.setAttribute('aria-label',(on?'取消收藏':'收藏')+o.name);star.setAttribute('aria-pressed',String(on));
        }
        mark();
        star.onclick=()=>{favorites=favorites.includes(o.id)?favorites.filter(x=>x!==o.id):[o.id,...favorites];save('favorites',favorites);mark();if(group==='★ 收藏')show()};
        const time=o.kind==='set'?({mix:2.71,vortex:4.57}[o.key]||2.1):o.key==='verify'?.6:o.key==='wipe'?4.4:3.05;
        if(!images.has(o.id)){
          preview(o,c,time);const thumb=document.createElement('canvas');thumb.width=288;thumb.height=160;
          thumb.getContext('2d').drawImage(c,0,0);images.set(o.id,thumb);
        }else c.getContext('2d').drawImage(images.get(o.id),0,0);
        card.firstElementChild.onclick=()=>{
          if(other){window.open('#/'+o.page+'?fx='+encodeURIComponent(o.id),'_blank','noopener');return}
          d.close();
          if(!page)location.hash='/'+o.page+'?fx='+encodeURIComponent(o.id);
          else select(o);
        };
        card.onpointerenter=e=>{
          if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
          cancelAnimationFrame(frame);active={o,c,time,kind:o.kind};begin=performance.now();frame=requestAnimationFrame(animate);
        };
        card.onpointerleave=()=>{if(active?.c===c){cancelAnimationFrame(frame);active=null;c.getContext('2d').drawImage(images.get(o.id),0,0)}};
        grid.append(card);
      }
    }
    $('.lib-tabs').onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      group=e.target.textContent;
      if(['一键组合','群像追踪','动态图形','全部'].includes(group))limit.checked=false;
      show();
    };
    input.oninput=()=>{group='全部';show()};
    limit.onchange=show;
    $('header button').onclick=()=>d.close();
    d.onclose=()=>{cancelAnimationFrame(frame);d.remove()};
    d.showModal();show();
  }
  function mount(page,id){
    const current=document.getElementById('parameters');
    if(current&&['motion','effects','typography'].includes(page)){
      current.addEventListener('input',e=>{
        if(['preset','animation'].includes(e.target.name))recent('tool-'+e.target.value);
      });
      current.addEventListener('click',e=>{
        const btn=e.target.closest('[data-preset]');
        if(btn)recent('tool-'+btn.dataset.preset);
      });
    }
    const entry=entries.find(o=>o.page===page&&o.id===id);
    if(!entry)return;
    if(entry.kind==='layer')document.querySelector('[data-action="clear"]').click();
    select(entry);
    history.replaceState(null,'','#/'+page);
  }
  return {open,mount,groups,recent};
})();
