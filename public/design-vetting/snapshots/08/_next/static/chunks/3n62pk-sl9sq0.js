(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,55764,a=>{"use strict";var b=a.i(43476),c=a.i(71645),d=a.i(91850);let e=`#version 300 es
in vec2 aXZ;
in float aH;
in vec3 aN;
uniform mat4 uM;
uniform float uFlat;
uniform float uFloor;
out vec2 vXZ;
out float vH;
out vec3 vN;
void main() {
  vXZ = aXZ;
  vH = aH;
  vN = aN;
  gl_Position = uM * vec4(aXZ.x, mix(aH, uFloor, uFlat), aXZ.y, 1.0);
}`,f=`#version 300 es
precision highp float;
in vec2 vXZ;
in float vH;
in vec3 vN;
uniform float uFlat;
uniform float uHeight;
uniform float uPx;
uniform vec3 uLight;
uniform vec3 uInk;
uniform vec3 uLow;
uniform vec3 uHigh;
out vec4 outColor;

// Coverage of a line of the given pixel width at every integer value of v.
float lines(float v, float width) {
  float d = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-5);
  return clamp(width * 0.5 + 0.5 - d, 0.0, 1.0);
}

void main() {
  float t = clamp(vH / uHeight, 0.0, 1.0);
  // Levels on a square-root scale, so the basins get more lines than the
  // steep rim. Every fifth is an index contour, as on a survey map.
  float level = sqrt(t) * 20.0;
  float contour = lines(level, 0.9 * uPx);
  float index = lines(level / 5.0, 1.25 * uPx);

  if (uFlat > 0.5) {
    float a = max(contour * 0.2, index * 0.4);
    if (a < 0.004) discard;
    outColor = vec4(uInk * a, a);
    return;
  }

  vec3 n = normalize(vN);
  float diffuse = max(dot(n, uLight), 0.0);
  vec3 color = mix(uLow, uHigh, smoothstep(0.0, 0.85, t)) * (0.8 + 0.2 * diffuse);
  float grid = max(lines(vXZ.x * 10.0, 0.75 * uPx), lines(vXZ.y * 10.0, 0.75 * uPx));
  color = mix(color, uInk, grid * 0.09);
  color = mix(color, uInk, max(contour * 0.26, index * 0.5));
  outColor = vec4(color, 1.0);
}`,g=`#version 300 es
in vec3 aA;
in vec3 aB;
// x: which end of the segment (0 = A, 1 = B); y: which side (-1 or 1).
in vec2 aCorner;
in float aStep;
uniform mat4 uM;
uniform vec2 uRes;
uniform float uWidth;
uniform float uFlat;
uniform float uFloor;
uniform float uLift;
out float vStep;
out float vEdge;

vec3 place(vec3 p) {
  return vec3(p.x, mix(p.y + uLift, uFloor + 0.002, uFlat), p.z);
}

void main() {
  vec4 a = uM * vec4(place(aA), 1.0);
  vec4 b = uM * vec4(place(aB), 1.0);
  vec2 d = (b.xy - a.xy) * uRes;
  vec2 dir = length(d) > 1e-4 ? normalize(d) : vec2(1.0, 0.0);
  vec2 normal = vec2(-dir.y, dir.x);
  // One pixel past the width for the antialiased edge, and the same past
  // each end so neighbouring segments overlap instead of leaving seams.
  float ext = uWidth * 0.5 + 1.0;
  vec4 p = mix(a, b, aCorner.x);
  vec2 offset = normal * aCorner.y * ext + dir * (aCorner.x * 2.0 - 1.0) * ext;
  p.xy += offset * 2.0 / uRes;
  gl_Position = p;
  vStep = aStep;
  vEdge = aCorner.y * ext;
}`,h=`#version 300 es
precision highp float;
in float vStep;
in float vEdge;
uniform float uReveal;
uniform float uWidth;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  if (vStep > uReveal) discard;
  // Soft one-pixel edge for antialiasing.
  float a = clamp(uWidth * 0.5 + 0.5 - abs(vEdge), 0.0, 1.0);
  if (a < 0.01) discard;
  outColor = uColor * a;
}`,i=`#version 300 es
in vec3 aP;
in float aSize;
in vec4 aFill;
in vec4 aRing;
uniform mat4 uM;
uniform float uPx;
uniform float uLift;
out vec4 vFill;
out vec4 vRing;
out float vSize;
void main() {
  gl_Position = uM * vec4(aP.x, aP.y + uLift, aP.z, 1.0);
  // Pull markers slightly towards the camera so a ball resting in a basin
  // isn't clipped by the walls around it.
  gl_Position.z -= 0.01;
  gl_PointSize = aSize * uPx;
  vSize = aSize * uPx;
  vFill = aFill;
  vRing = aRing;
}`,j=`#version 300 es
precision highp float;
in vec4 vFill;
in vec4 vRing;
in float vSize;
uniform float uPx;
out vec4 outColor;
void main() {
  // Distance from the centre in device pixels.
  float r = length(gl_PointCoord - 0.5) * vSize;
  float outer = vSize * 0.5 - 0.5;
  float ringWidth = 1.5 * uPx;
  float coverage = clamp(outer - r + 0.5, 0.0, 1.0);
  if (coverage <= 0.0) discard;
  float inRing = clamp(r - (outer - ringWidth) + 0.5, 0.0, 1.0);
  vec4 color = mix(vFill, vRing, inRing);
  outColor = vec4(color.rgb * color.a, color.a) * coverage;
}`,k=2*Math.PI/100,l=1e3/30-2,m=1e6,n=u([-.45,.85,.3]),o=a=>[parseInt(a.slice(1,3),16)/255,parseInt(a.slice(3,5),16)/255,parseInt(a.slice(5,7),16)/255],p=(a,b=1)=>[...o(a),b],q="#fdfdfb",r="#1c1c1a",s="#1f6fae",t="#bd5b3a";function u([a,b,c]){let d=Math.hypot(a,b,c);return[a/d,b/d,c/d]}let v=(a,b,c)=>a.loss(b,c)/d.b*.72;class w{options;gl;programs;surfaceMesh;edgeMesh;frameMesh;markerMesh;runMeshes;landscape;runs;reveal;width;height;cssWidth;cssHeight;dpr;yaw;camera;raf;last;visible;lost;reducedMotion;spinResumesAt;pointer;hoverAt;hover;cleanup;static create(a){let b=a.canvas.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0,powerPreference:"low-power"});return b?new w(b,a):null}constructor(a,b){this.options=b,this.surfaceMesh=null,this.edgeMesh=null,this.frameMesh=null,this.runMeshes=new Map,this.landscape=null,this.runs=[],this.reveal=0,this.width=1,this.height=1,this.cssWidth=1,this.cssHeight=1,this.dpr=1,this.yaw=-.62,this.camera=null,this.raf=0,this.last=0,this.visible=!0,this.lost=!1,this.reducedMotion=!1,this.spinResumesAt=0,this.pointer=null,this.hoverAt=null,this.hover=null,this.cleanup=[],this.requestFrame=()=>{this.raf||!this.visible||this.lost||(this.raf=requestAnimationFrame(this.tick))},this.tick=a=>{this.raf=0;let b=this.revealEnd();if(!(this.reveal<b||null!==this.pointer||null!==this.hoverAt)&&this.spinning(a)&&a-this.last<l)return void this.requestFrame();let c=Math.min(.05,Math.max(0,(a-this.last)/1e3));this.last=a;let d=!1;if(this.spinning(a)){let b=Math.min(1,(a-this.spinResumesAt)/1500);this.yaw+=k*c*b,d=!0}this.reveal<b&&(this.reveal=Math.min(b,this.reveal+90*c),d=!0),this.draw(),d&&this.requestFrame()},this.gl=a,this.createResources(),this.listen()}setLandscape(a){this.landscape=a,this.buildSurface(),this.requestFrame()}setRuns(a){let b=this.runs[this.runs.length-1]?.id,c=new Set(a.map(a=>a.id));for(let[a,b]of this.runMeshes)c.has(a)||(this.deleteMesh(b.adam),this.deleteMesh(b.sgd),this.runMeshes.delete(a));for(let b of(this.runs=a,a))this.runMeshes.has(b.id)||this.buildRun(b);let d=a[a.length-1];d&&d.id!==b&&(this.reveal=this.reducedMotion?this.revealEnd():0),this.requestFrame()}turn(a){this.yaw+=a,this.spinResumesAt=performance.now()+4e3,this.requestFrame()}dispose(){for(let a of(cancelAnimationFrame(this.raf),this.raf=0,this.cleanup))a();this.cleanup=[],this.lost||this.deleteResources()}createResources(){let a=this.gl;for(let b of(this.programs={surface:this.compile(e,f),line:this.compile(g,h),marker:this.compile(i,j)},this.markerMesh=this.createMarkerMesh(),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),a.enable(a.DEPTH_TEST),a.depthFunc(a.LEQUAL),this.landscape&&this.buildSurface(),this.runs))this.buildRun(b)}deleteResources(){let a=this.gl;for(let a of[this.surfaceMesh,this.edgeMesh,this.frameMesh,this.markerMesh])a&&this.deleteMesh(a);for(let a of this.runMeshes.values())this.deleteMesh(a.adam),this.deleteMesh(a.sgd);for(let{program:b}of(this.runMeshes.clear(),this.surfaceMesh=this.edgeMesh=this.frameMesh=null,Object.values(this.programs)))a.deleteProgram(b)}compile(a,b){let c=this.gl,d=(a,b)=>{let d=c.createShader(a);if(c.shaderSource(d,b),c.compileShader(d),!c.getShaderParameter(d,c.COMPILE_STATUS)&&!c.isContextLost())throw Error(c.getShaderInfoLog(d)??"Shader failed to compile");return d},e=d(c.VERTEX_SHADER,a),f=d(c.FRAGMENT_SHADER,b),g=c.createProgram();if(c.attachShader(g,e),c.attachShader(g,f),c.linkProgram(g),!c.getProgramParameter(g,c.LINK_STATUS)&&!c.isContextLost())throw Error(c.getProgramInfoLog(g)??"Program failed to link");c.deleteShader(e),c.deleteShader(f);let h={},i=c.getProgramParameter(g,c.ACTIVE_UNIFORMS);for(let a=0;a<i;a++){let b=c.getActiveUniform(g,a).name;h[b]=c.getUniformLocation(g,b)}let j={},k=c.getProgramParameter(g,c.ACTIVE_ATTRIBUTES);for(let a=0;a<k;a++){let b=c.getActiveAttrib(g,a).name;j[b]=c.getAttribLocation(g,b)}return{program:g,uniforms:h,attributes:j}}createMesh(a,b,c,d,e,f=this.gl.STATIC_DRAW){let g=this.gl,h=g.createVertexArray();g.bindVertexArray(h);let i=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,i),g.bufferData(g.ARRAY_BUFFER,c,f);let j=4*b.reduce((a,[,b])=>a+b,0),k=0;for(let[c,d]of b){let b=a.attributes[c];void 0!==b&&b>=0&&(g.enableVertexAttribArray(b),g.vertexAttribPointer(b,d,g.FLOAT,!1,j,k)),k+=4*d}let l=[i];if(d){let a=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,a),g.bufferData(g.ELEMENT_ARRAY_BUFFER,d,g.STATIC_DRAW),l.push(a)}return g.bindVertexArray(null),{vao:h,buffers:l,count:e}}deleteMesh(a){for(let b of(this.gl.deleteVertexArray(a.vao),a.buffers))this.gl.deleteBuffer(b)}buildSurface(){let a=this.landscape;if(!a)return;for(let a of[this.surfaceMesh,this.edgeMesh,this.frameMesh])a&&this.deleteMesh(a);let b=new Float32Array(87846),c=.72/d.b;for(let d=0;d<121;d++)for(let e=0;e<121;e++){let f=-1+2*e/120,g=-1+2*d/120,[h,i]=a.gradient(f,g),[j,k,l]=u([-h*c,1,-i*c]);b.set([f,g,a.loss(f,g)*c,j,k,l],(121*d+e)*6)}let e=new Uint16Array(86400),f=0;for(let a=0;a<120;a++)for(let b=0;b<120;b++){let c=121*a+b,d=c+1,g=c+121,h=g+1;e.set([c,g,d,d,g,h],f),f+=6}this.surfaceMesh=this.createMesh(this.programs.surface,[["aXZ",2],["aH",1],["aN",3]],b,e,e.length);let g=[[],[],[],[]];for(let b=0;b<=120;b++){let c=-1+2*b/120;for(let[b,d,e]of[[0,c,-1],[1,1,c],[2,-c,1],[3,-1,-c]])g[b].push(d,v(a,d,e),e)}this.edgeMesh=this.lineMesh(g.map(a=>({points:a})));let h=[[-1,-1],[1,-1],[1,1],[-1,1]],i=h.flatMap(([a,b])=>[a,-.42,b]);this.frameMesh=this.lineMesh([{points:[...i,...i.slice(0,3)]},...h.map(([b,c])=>({points:[b,-.42,c,b,v(a,b,c),c]}))])}buildRun(a){let b=this.landscape;if(!b)return;let c=a=>{let c=[],d=[],{points:e}=a;for(let a=0;a<e.length/2;a++){let f=e[2*a],g=e[2*a+1];if(a>0){let h=e[2*a-2],i=e[2*a-1],j=Math.ceil(Math.hypot(f-h,g-i)/.015);for(let e=1;e<j;e++){let k=h+(f-h)*e/j,l=i+(g-i)*e/j;c.push(k,v(b,k,l),l),d.push(a-1+e/j)}}c.push(f,v(b,f,g),g),d.push(a)}return this.lineMesh([{points:c,steps:d}])};this.runMeshes.set(a.id,{adam:c(a.adam),sgd:c(a.sgd)})}lineMesh(a){let b=[],c=[];for(let{points:d,steps:e}of a)for(let a=0;a+5<d.length;a+=3){let f=d.slice(a,a+3),g=d.slice(a+3,a+6),h=e?e[a/3+1]:0,i=b.length/9;for(let[a,c]of[[0,-1],[0,1],[1,-1],[1,1]])b.push(...f,...g,a,c,h);c.push(i,i+1,i+2,i+1,i+3,i+2)}return this.createMesh(this.programs.line,[["aA",3],["aB",3],["aCorner",2],["aStep",1]],new Float32Array(b),new Uint32Array(c),c.length)}createMarkerMesh(){return this.createMesh(this.programs.marker,[["aP",3],["aSize",1],["aFill",4],["aRing",4]],new Float32Array(0),null,0,this.gl.DYNAMIC_DRAW)}updateCamera(){let a=Math.cos(this.yaw),b=Math.sin(this.yaw),c=[.8775825618903728*b,.479425538604203,.8775825618903728*a],d=[a,0,-b],e=[-.479425538604203*b,.8775825618903728,-.479425538604203*a],f=Math.SQRT2,g=Math.min(this.width/(2*(f+.12)),this.height/(2*(.5002220602775125+.479425538604203*f+.06))),h=2*g/this.width,i=2*g/this.height,j=1/3,k=new Float32Array(16),l=[[...d.map(a=>a*h),-(.15*d[1])*h],[...e.map(a=>a*i),-(.15*e[1])*i],[...c.map(a=>-a*j),.15*c[1]*j],[0,0,0,1]];for(let a=0;a<4;a++)for(let b=0;b<4;b++)k[4*b+a]=l[a][b];return this.camera={matrix:k,right:d,up:e,back:c,scaleX:h,scaleY:i},this.camera}project([a,b,c]){let{right:d,up:e,scaleX:f,scaleY:g}=this.camera,h=d[0]*a+d[2]*c,i=e[0]*a+e[1]*(b-.15)+e[2]*c;return[(h*f+1)/2*this.cssWidth,(1-i*g)/2*this.cssHeight]}pick(a,b){let c=this.landscape,d=this.camera;if(!c||!d)return null;let{right:e,up:f,back:g,scaleX:h,scaleY:i}=d,j=(a/this.cssWidth*2-1)/h,k=(1-b/this.cssHeight*2)/i,l=[0,1,2].map(a=>e[a]*j+f[a]*k+.15*(1===a)+3*g[a]),m=a=>l.map((b,c)=>b-g[c]*a),n=a=>1>=Math.abs(a[0])&&1>=Math.abs(a[2]),o=a=>n(a)&&a[1]<=v(c,a[0],a[2]);for(let a=0;a<6;a+=.01){let b=m(a);if(o(b)){let b=a-.01,d=a;for(let a=0;a<16;a++){let a=(b+d)/2;o(m(a))?d=a:b=a}let e=m(d);return[e[0],v(c,e[0],e[2]),e[2]]}if(b[1]<-.42){let a=m((l[1]- -.42)/g[1]);return n(a)?[a[0],-.42,a[2]]:null}}return null}revealEnd(){let a=this.runs[this.runs.length-1];return a?Math.max(a.adam.steps,a.sgd.steps):0}spinning(a){return!this.reducedMotion&&!this.pointer?.dragging&&a>=this.spinResumesAt}requestFrame;tick;draw(){let a=this.gl;if(a.isContextLost())return;let b=this.updateCamera(),{surface:c,line:d,marker:e}=this.programs,f=this.dpr;a.viewport(0,0,this.width,this.height),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT|a.DEPTH_BUFFER_BIT),this.hoverAt&&(this.hover=this.pick(...this.hoverAt));let g=d=>{a.useProgram(c.program);let e=c.uniforms;a.uniformMatrix4fv(e.uM,!1,b.matrix),a.uniform1f(e.uFlat,d),a.uniform1f(e.uFloor,-.42),a.uniform1f(e.uHeight,.72),a.uniform1f(e.uPx,f),a.uniform3fv(e.uLight,n),a.uniform3fv(e.uInk,o(r)),a.uniform3fv(e.uLow,o("#e3e9ec")),a.uniform3fv(e.uHigh,o("#fbf8f0"))},h=(c,{color:e,width:g,flat:h=0,lift:i=0,reveal:j=m})=>{if(!c||0===c.count)return;a.useProgram(d.program);let k=d.uniforms;a.uniformMatrix4fv(k.uM,!1,b.matrix),a.uniform2f(k.uRes,this.width,this.height),a.uniform1f(k.uWidth,g*f),a.uniform1f(k.uFlat,h),a.uniform1f(k.uFloor,-.42),a.uniform1f(k.uLift,i),a.uniform1f(k.uReveal,j);let[l,n,o,p]=e;a.uniform4f(k.uColor,l*p,n*p,o*p,p),a.bindVertexArray(c.vao),a.drawElements(a.TRIANGLES,c.count,a.UNSIGNED_INT,0)},i=this.runs.length-1,j=(a,b)=>{let c=i-a;return 0===c?p(b):((a,b,c)=>{let[d,e,f]=o(a),[g,h,i]=o(b);return[d+(g-d)*c,e+(h-e)*c,f+(i-f)*c,1]})(b,q,Math.min(.82,.5+.1*c))};a.depthMask(!1),this.surfaceMesh&&(g(1),a.bindVertexArray(this.surfaceMesh.vao),a.drawElements(a.TRIANGLES,this.surfaceMesh.count,a.UNSIGNED_SHORT,0)),h(this.frameMesh,{color:p(r,.22),width:1}),this.runs.forEach((a,b)=>{let c=this.runMeshes.get(a.id);if(!c)return;let d=b===i?this.reveal:m;for(let[a,e]of[[c.sgd,t],[c.adam,s]]){let[c,f,g]=j(b,e);h(a,{color:[c,f,g,.3],width:1.25,flat:1,reveal:d})}}),a.depthMask(!0),this.surfaceMesh&&(g(0),a.enable(a.POLYGON_OFFSET_FILL),a.polygonOffset(1,2),a.bindVertexArray(this.surfaceMesh.vao),a.drawElements(a.TRIANGLES,this.surfaceMesh.count,a.UNSIGNED_SHORT,0),a.disable(a.POLYGON_OFFSET_FILL)),h(this.edgeMesh,{color:p(r,.55),width:1,lift:.002}),this.runs.forEach((a,b)=>{let c=this.runMeshes.get(a.id);if(!c)return;let d=b===i,e=d?this.reveal:m;h(c.sgd,{color:j(b,t),width:d?2.25:1.5,lift:.006,reveal:e}),h(c.adam,{color:j(b,s),width:d?2.25:1.5,lift:.007,reveal:e})});let k=this.landscape,l=[],u=(a,b,c,d)=>l.push(...a,b,...c,...d),w=(a,b)=>{let c=a.points,d=c.length/2-1,e=Math.min(Math.floor(b),d),f=Math.min(e+1,d),g=Math.min(1,b-e),h=c[2*e]+(c[2*f]-c[2*e])*g,i=c[2*e+1]+(c[2*f+1]-c[2*e+1])*g;return[h,k?v(k,h,i):0,i]};if(k){this.runs.forEach((a,b)=>{if(b!==i)for(let[c,d]of[[a.sgd,t],[a.adam,s]]){let a=j(b,d);u(w(c,1/0),6,a,a)}});let a=this.runs[i];if(a){let[b,c]=a.start;u([b,v(k,b,c),c],10,p(q),p(r)),u(w(a.sgd,this.reveal),11,p(t),p(q)),u(w(a.adam,this.reveal),11,p(s),p(q))}}this.hover&&!this.pointer?.dragging&&u(this.hover,14,[0,0,0,0],p(r,.7)),a.depthMask(!1),a.useProgram(e.program),a.uniformMatrix4fv(e.uniforms.uM,!1,b.matrix),a.uniform1f(e.uniforms.uPx,f),a.uniform1f(e.uniforms.uLift,.01),a.bindVertexArray(this.markerMesh.vao),a.bindBuffer(a.ARRAY_BUFFER,this.markerMesh.buffers[0]),a.bufferData(a.ARRAY_BUFFER,new Float32Array(l),a.DYNAMIC_DRAW),a.drawArrays(a.POINTS,0,l.length/12),a.depthMask(!0),a.bindVertexArray(null),this.placeLabels()}placeLabels(){let{back:a}=this.camera,{x:b,z:c}=this.options.labels,d=(a,b,c)=>{let[d,e]=this.project(b);a.style.transform=`translate(${d}px, ${e}px) translate(-50%, -50%)`,a.style.opacity=String(Math.min(1,Math.max(0,(Math.abs(c)-.12)/.2)))};d(b,[0,-.42,1.2*Math.sign(a[2])],a[2]),d(c,[1.2*Math.sign(a[0]),-.42,0],a[0])}listen(){let{canvas:a,surface:b}=this.options,c=(a,b,c)=>{a.addEventListener(b,c),this.cleanup.push(()=>a.removeEventListener(b,c))},d=b=>{let c=a.getBoundingClientRect();return[b.clientX-c.left,b.clientY-c.top]},e=()=>{b.style.cursor=this.pointer?.dragging?"grabbing":this.hover?"crosshair":"grab"};c(b,"pointerdown",a=>{if(0!==a.button||this.pointer)return;let[b,c]=d(a);this.pointer={id:a.pointerId,x:b,y:c,yaw:this.yaw,dragging:!1}}),c(b,"pointermove",a=>{let[c,f]=d(a),g=this.pointer;g&&g.id===a.pointerId&&(!g.dragging&&Math.abs(c-g.x)>6&&(g.dragging=!0,b.setPointerCapture(a.pointerId)),g.dragging&&(this.yaw=g.yaw+(c-g.x)/this.cssWidth*Math.PI*1.4)),"mouse"===a.pointerType&&(this.hoverAt=[c,f]),this.requestFrame(),"mouse"===a.pointerType&&requestAnimationFrame(e)});let f=(a,b)=>{let c=this.pointer;if(c&&c.id===a.pointerId){if(this.pointer=null,c.dragging)this.spinResumesAt=performance.now()+4e3;else if(b){let b=this.pick(...d(a));b&&this.options.onPick([b[0],b[2]])}e(),this.requestFrame()}};c(b,"pointerup",a=>f(a,!0)),c(b,"pointercancel",a=>f(a,!1)),c(b,"pointerleave",a=>{"mouse"===a.pointerType&&(this.hoverAt=null,this.hover=null,this.requestFrame())}),c(a,"webglcontextlost",a=>{a.preventDefault(),this.lost=!0,cancelAnimationFrame(this.raf),this.raf=0}),c(a,"webglcontextrestored",()=>{this.lost=!1,this.runMeshes.clear(),this.createResources(),this.requestFrame()});let g=new ResizeObserver(([b])=>{let{width:c,height:d}=b.contentRect;this.dpr=Math.min(window.devicePixelRatio||1,2),this.cssWidth=Math.max(1,c),this.cssHeight=Math.max(1,d),this.width=a.width=Math.max(1,Math.round(c*this.dpr)),this.height=a.height=Math.max(1,Math.round(d*this.dpr)),this.requestFrame()});g.observe(a),this.cleanup.push(()=>g.disconnect());let h=new IntersectionObserver(([a])=>{this.visible=a.isIntersecting,this.visible?(this.last=performance.now(),this.requestFrame()):(cancelAnimationFrame(this.raf),this.raf=0)});h.observe(a),this.cleanup.push(()=>h.disconnect());let i=window.matchMedia("(prefers-reduced-motion: reduce)"),j=()=>{this.reducedMotion=i.matches,this.reducedMotion&&(this.reveal=this.revealEnd()),this.last=performance.now(),this.requestFrame()};j(),i.addEventListener("change",j),this.cleanup.push(()=>i.removeEventListener("change",j))}}let x=()=>1+Math.floor(99999*Math.random()),y=null,z=()=>y??=x(),A=()=>null,B=()=>()=>{};function C(a,b,c){return{id:c,start:b,adam:(0,d.r)(a,b),sgd:(0,d.G)(a,b)}}let D=a=>Math.max(0,a).toFixed(2);function E({name:a,color:c,trajectory:d}){return(0,b.jsxs)("div",{className:"contents",children:[(0,b.jsxs)("dt",{className:"flex items-center gap-2 text-foreground",children:[(0,b.jsx)("span",{"aria-hidden":"true",className:"h-[3px] w-4 rounded-full",style:{background:c}}),a]}),(0,b.jsx)("dd",{className:"tabular-nums",children:d?(0,b.jsxs)(b.Fragment,{children:[d.settled?`${d.steps} steps`:`${d.steps}+ steps`,(0,b.jsx)("span",{className:"text-line-strong",children:" · "}),"loss ",D(d.startLoss)," → ",D(d.endLoss)]}):" "})]})}a.s(["LossLandscape",0,function(){let a=(0,c.useSyncExternalStore)(B,z,A),[e,f]=(0,c.useState)(null),g=e??a,h=(0,c.useMemo)(()=>null===g?null:(0,d.P)(g),[g]),[i,j]=(0,c.useState)({seed:null,runs:[]}),k=(0,c.useMemo)(()=>i.seed===g?i.runs:h&&null!==g?[C(h,(0,d.i)(h,(0,d.W)(g)),0)]:[],[i,g,h]),l=k[k.length-1],m=(0,c.useRef)(null),n=(0,c.useRef)(null),o=(0,c.useRef)(null),p=(0,c.useRef)(null),q=(0,c.useRef)(null),[r,u]=(0,c.useState)(!1);function v(a){h&&j({seed:g,runs:[...k.slice(-3),C(h,a,(l?.id??0)+1)]})}let y=(0,c.useEffectEvent)(a=>v(a));return(0,c.useEffect)(()=>{let a=w.create({canvas:m.current,surface:n.current,labels:{x:o.current,z:p.current},onPick:a=>y(a)});return a?(q.current=a,()=>{a.dispose(),q.current=null}):void u(!0)},[]),(0,c.useEffect)(()=>{h&&q.current?.setLandscape(h)},[h]),(0,c.useEffect)(()=>{q.current?.setRuns(k)},[k]),(0,b.jsxs)("figure",{className:"full",children:[(0,b.jsxs)("div",{className:"relative -mx-5 aspect-[4/3] sm:mx-0 sm:aspect-[16/11]",children:[(0,b.jsx)("canvas",{ref:m,"aria-hidden":"true",className:"absolute inset-0 h-full w-full"}),(0,b.jsxs)("span",{ref:o,"aria-hidden":"true",className:"pointer-events-none absolute top-0 left-0 font-serif text-[0.9375rem] text-muted italic",children:["θ",(0,b.jsx)("sub",{className:"text-[0.7em] not-italic",children:"1"})]}),(0,b.jsxs)("span",{ref:p,"aria-hidden":"true",className:"pointer-events-none absolute top-0 left-0 font-serif text-[0.9375rem] text-muted italic",children:["θ",(0,b.jsx)("sub",{className:"text-[0.7em] not-italic",children:"2"})]}),r?(0,b.jsx)("p",{className:"absolute inset-0 grid place-items-center px-6 text-center text-muted italic",children:"This demo needs WebGL 2, which isn’t available in this browser."}):(0,b.jsx)("button",{ref:n,type:"button",onClick:function(a){0===a.detail&&h&&v((0,d.i)(h))},onKeyDown:function(a){let b={ArrowLeft:-.2,ArrowRight:.2}[a.key];void 0!==b&&(a.preventDefault(),q.current?.turn(b))},"aria-label":"Start Adam and SGD from a random point on the loss surface","aria-describedby":"landscape-help",className:"absolute inset-0 cursor-grab touch-pan-y focus-visible:outline-offset-4"})]}),(0,b.jsxs)("figcaption",{className:"mt-3 grid gap-x-10 gap-y-4 sm:grid-cols-[1fr_auto] sm:items-start",children:[(0,b.jsxs)("dl",{"aria-live":"polite",className:"grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 font-mono text-[0.8125rem] leading-6 text-muted",children:[(0,b.jsx)(E,{name:"Adam",color:s,trajectory:l?.adam}),(0,b.jsx)(E,{name:"SGD",color:t,trajectory:l?.sgd})]}),(0,b.jsxs)("div",{className:"flex items-baseline gap-4 font-mono text-[0.8125rem] leading-6 text-muted sm:justify-end",children:[(0,b.jsxs)("span",{className:"tabular-nums",children:["surface ",(0,b.jsx)("span",{className:"text-foreground",children:null===g?"·····":String(g).padStart(5,"0")})]}),(0,b.jsx)("button",{type:"button",onClick:()=>f(x()),className:"text-link underline decoration-link/35 decoration-1 underline-offset-[0.2em] hover:decoration-current",children:"New surface"})]}),(0,b.jsx)("p",{id:"landscape-help",className:"max-w-[36rem] text-[0.9375rem] leading-normal text-pretty text-muted sm:col-span-2",children:"Both optimisers start from the same point and take one step per tick. Click anywhere on the surface to start them from there; drag sideways to turn it."})]})]})}],55764)}]);