// Street, left facade and right facade meet at a shared vanishing point.
// Project the incoming camera ray onto the nearest plane in the reference view.
window.Avenue=(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=1672;canvas.height=941;
  const c=canvas.getContext('2d'),frame=document.createElement('canvas');
  frame.width=canvas.width;frame.height=canvas.height;
  const {cos,sin,PI}=Math,tau=PI*2;
  const rand=i=>Math.abs(10793*sin(i*38.2+41))%1;
  let scene,gl,travel,previous;
  function image(path){
    const im=new Image();im.src=path;
    return im.decode().then(()=>im).catch(()=>null);
  }
  const eye=document.createElement('canvas');eye.width=1672;eye.height=941;
  function setup(){
    gl=frame.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!gl)return;
    const program=gl.createProgram();
    function shader(type,code){
      const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    shader(gl.VERTEX_SHADER,`#version 300 es
      out vec2 uv;
      void main(){
        vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        uv=vec2(v.x,1.-v.y);
        gl_Position=vec4(v*2.-1.,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D photo;
      uniform float dolly;
      out vec4 result;
      void main(){
        vec2 center=vec2(.497,.703);
        vec2 ray=uv-center;
        float inverseDepth=max(abs(ray.x)*.28,ray.y*1.42);
        vec2 src=center+ray/(1.+dolly*inverseDepth);
        result=texture(photo,src);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Street shader unavailable');
    gl.useProgram(program);
    travel=gl.getUniformLocation(program,'dolly');
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,scene);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  }
  const ready=Promise.all([image('avenue.webp'),image('iris.webp')]).then(([street,iris])=>{
    scene=street;
    if(iris)eye.getContext('2d').drawImage(iris,0,0);
    if(street)try{setup()}catch{gl=null}
    return {street:!!street,iris:!!iris};
  });
  function glow(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'d8');g.addColorStop(.25,col+'69');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function draw(t){
    if(!scene)return canvas;
    if(previous===t)return canvas;
    previous=t;
    const a=t*tau/5.95145,k=(1-cos(a))*.39;
    if(gl&&!gl.isContextLost()){
      gl.uniform1f(travel,k);gl.drawArrays(gl.TRIANGLES,0,3);
      c.drawImage(frame,0,0);
    }else c.drawImage(scene,0,0);
    c.save();c.globalCompositeOperation='screen';
    for(const [x,y] of [[575,470],[1156,533],[725,606],[759,637],[775,651]]){
      const z=gl?1/(1-k*Math.abs(x-831)*.28/1672):1;
      glow(831+(x-831)*z,662+(y-662)*z,(x===575||x===1156?32:12)*(1+.19*sin(2*a+x)),'#ff1433');
    }
    // Warm and cool trails on opposite sides, with much softer road reflections.
    for(let i=0;i<8;i++){
      const side=i%2?1:-1,phase=(t/5.95145+rand(i+40))%1;
      const q=side===1?1-phase:phase;
      const scale=1/(1-.955*q),dx=side*(24+14*rand(i))*scale;
      const x=830+dx,y=662+6*scale;
      c.globalAlpha=Math.min(1,q*7,(1-q)*7)*.85;
      const col=side===1?'#ff3522':'#fff0c7';
      for(const sign of [-1,1]){
        const xx=x+sign*4*scale;
        glow(xx,y,4*scale,col);
        const length=5+scale*scale*1.6;
        const dx2=-side*length,dy2=-length*6/(24+14*rand(i));
        const g=c.createLinearGradient(xx,y,xx+dx2,y+dy2);
        g.addColorStop(0,col);g.addColorStop(1,col+'00');
        c.strokeStyle=g;c.lineWidth=1+.36*scale;
        c.beginPath();c.moveTo(xx,y);c.lineTo(xx+dx2,y+dy2);c.stroke();
        c.save();c.translate(xx,y+scale*6);c.scale(1,4);c.globalAlpha*=.25;glow(0,0,scale*2.3,col);c.restore();
      }
    }
    for(let i=0;i<450;i++){
      const d=rand(i+370),x=rand(i+31)*1850-70,y=1060*((t/5.95145*(1+Math.floor(d*3))+rand(i+45))%1)-50;
      c.globalAlpha=.025+d*d*.14;c.lineWidth=.45+d;
      c.strokeStyle='#d6e4ff';c.beginPath();c.moveTo(x-y*.09,y);c.lineTo(x-y*.09-1-d*2,y+6+d*d*24);c.stroke();
    }
    for(let i=0;i<98;i++){
      const age=(rand(i+70)+t*3/5.95145)%1,x=rand(i+24)*1672;
      c.globalAlpha=.23*(1-age);c.strokeStyle='#ffc69f';c.lineWidth=1;
      c.beginPath();c.ellipse(x,725+rand(i+23)*216,22*age,2.3*age,0,0,tau);c.stroke();
    }
    c.restore();
    return canvas;
  }
  return {draw,ready,eye};
})();
