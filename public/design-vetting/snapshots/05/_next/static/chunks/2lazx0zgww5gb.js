(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,55764,a=>{"use strict";let b,c;var d=a.i(43476),e=a.i(71645);function f(a){let b=a>>>0;return()=>{let a=b=b+0x6d2b79f5>>>0;return a=Math.imul(a^a>>>15,1|a),(((a^=a+Math.imul(a^a>>>7,61|a))^a>>>14)>>>0)/0x100000000}}function g(a){return Math.sqrt(-2*Math.log(1-a()))*Math.cos(2*Math.PI*a())}function h(a){let b=f(a),c=(a,c)=>a+b()*(c-a),d={xx:c(.1,.22),yy:c(.1,.22),xy:c(-.12,.12),x:c(-.12,.12),y:c(-.12,.12)},e={a:c(.012,.03),fx:c(3.5,6),fy:c(3.5,6),px:c(0,2*Math.PI),py:c(0,2*Math.PI)},g=[],h=(a,b,d)=>{for(let e=0;e<40;e++){let f=c(-d,d),h=c(-d,d);if(g.every(b=>Math.hypot(b.x-f,b.y-h)>b.s+a+.08)||39===e)return void g.push({x:f,y:h,s:a,depth:b})}};h(c(.2,.28),c(.7,.9),.55);let j=2+Math.floor(3*b());for(let a=0;a<j;a++)h(c(.12,.22),c(.3,.6),.72);let k=1+Math.floor(2*b());for(let a=0;a<k;a++)h(c(.18,.3),-c(.3,.5),.7);function l(a,b){let c=d.xx*a*a+d.yy*b*b+d.xy*a*b+d.x*a+d.y*b;for(let d of(c+=e.a*Math.sin(e.fx*a+e.px)*Math.sin(e.fy*b+e.py),g)){let e=a-d.x,f=b-d.y;c-=d.depth*Math.exp(-(e*e+f*f)/(2*d.s*d.s))}return c}function m(a,b){let c=2*d.xx*a+d.xy*b+d.x,f=2*d.yy*b+d.xy*a+d.y;for(let d of(c+=e.a*e.fx*Math.cos(e.fx*a+e.px)*Math.sin(e.fy*b+e.py),f+=e.a*e.fy*Math.sin(e.fx*a+e.px)*Math.cos(e.fy*b+e.py),g)){let e=a-d.x,g=b-d.y,h=d.s*d.s,i=d.depth*Math.exp(-(e*e+g*g)/(2*h));c+=i*e/h,f+=i*g/h}return[c,f]}let n=1/0,o=-1/0,p=[0,0];for(let a=0;a<=96;a++)for(let b=0;b<=96;b++){let c=-1+2*a/96,d=-1+2*b/96,e=l(c,d);e<n&&(n=e,p=[c,d]),o=Math.max(o,e)}for(let a=0;a<200;a++){let[a,b]=m(...p);p=[i(p[0]-.002*a),i(p[1]-.002*b)]}let q=o-(n=Math.min(n,l(...p)));return{seed:a,loss:(a,b)=>(l(a,b)-n)/q,gradient:(a,b)=>{let[c,d]=m(a,b);return[c/q,d/q]}}}let i=a=>Math.min(1,Math.max(-1,a)),j=[{name:"adam",label:"Adam"},{name:"sgd",label:"SGD"}],k={lr:.02,beta1:.9,beta2:.999,eps:1e-8},l=.022;function m(a,b,c,d){let e=f(d),h=new Float32Array(402),j=new Float32Array(201),[m,n]=c,o=0,p=0,q=0,r=0;h[0]=m,h[1]=n,j[0]=a.loss(m,n);for(let c=1;c<=200;c++){let[d,f]=a.gradient(m,n);if(d+=.03*g(e),f+=.03*g(e),"adam"===b){let{lr:a,beta1:b,beta2:e,eps:g}=k;o=b*o+(1-b)*d,p=b*p+(1-b)*f,q=e*q+(1-e)*d*d,r=e*r+(1-e)*f*f;let h=o/(1-b**c),i=p/(1-b**c),j=q/(1-e**c),l=r/(1-e**c);m-=a*h/(Math.sqrt(j)+g),n-=a*i/(Math.sqrt(l)+g)}else m-=l*d,n-=l*f;m=i(m),n=i(n),h[2*c]=m,h[2*c+1]=n,j[c]=a.loss(m,n)}return{name:b,points:h,losses:j}}let n={azimuth:-2.2,elevation:.68},o=a=>[parseInt(a.slice(1,3),16)/255,parseInt(a.slice(3,5),16)/255,parseInt(a.slice(5,7),16)/255],p={paper:o("#fdfdfb"),ink:o("#1c1c1a"),lit:o("#fbfaf5"),shade:o("#cdc8ba"),low:o("#dfe7ec"),wallLit:o("#efebe1"),wallShade:o("#d2ccbd"),adam:o("#1f77b4"),sgd:o("#e8710a")},q=[-.55/(c=Math.hypot(-.55,.35,.76)),.35/c,.76/c],r=28*Math.PI/180,s=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],t=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],u=a=>{let b=Math.hypot(a[0],a[1],a[2]);return[a[0]/b,a[1]/b,a[2]/b]},v=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];function w(a,b){let c=[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)],d=[-c[0],-c[1],-c[2]],e=u(v(d,[0,0,1])),f=v(e,d);return{back:c,forward:d,right:e,up:f}}let x=[];for(let a of[-1,1])for(let b of[-1,1])for(let c of[-.1,.62])x.push([a,b,c]);let y=Array.from({length:48},(a,b)=>b/48*Math.PI*2),z=`#version 300 es
in vec3 a_pos;
in vec3 a_normal;
uniform mat4 u_vp;
out vec3 v_pos;
out vec3 v_normal;
void main() {
  v_pos = a_pos;
  v_normal = a_normal;
  gl_Position = u_vp * vec4(a_pos, 1.0);
}`,A=`
float cover(float x, float widthPx) {
  float fw = max(fwidth(x), 1e-5);
  float d = abs(fract(x + 0.5) - 0.5) / fw;
  return 1.0 - smoothstep(widthPx * 0.5 - 0.5, widthPx * 0.5 + 0.5, d);
}
float crowd(float x) {
  return 1.0 - smoothstep(0.16, 0.45, fwidth(x));
}`,B=`#version 300 es
precision highp float;
in vec3 v_pos;
in vec3 v_normal;
uniform vec3 u_light;
uniform vec3 u_lit;
uniform vec3 u_shade;
uniform vec3 u_low;
uniform vec3 u_ink;
uniform float u_height;
out vec4 color;
${A}
void main() {
  vec3 n = normalize(v_normal);
  float diffuse = max(dot(n, u_light), 0.0);
  float loss = max(v_pos.z, 0.0) / u_height;
  vec3 c = mix(u_shade, u_lit, 0.22 + 0.78 * diffuse);
  c = mix(c, c * u_low / u_lit, (1.0 - smoothstep(0.0, 0.3, loss)) * 0.8);

  // Contours, spaced on a square-root scale so the basins get more of them;
  // every fifth is an index contour, as on a survey map.
  float t = sqrt(loss) * 15.0;
  bool index = mod(floor(t + 0.5), 5.0) == 0.0;
  float contour = cover(t, index ? 1.5 : 1.0) * (index ? 0.62 : 0.34) * crowd(t);

  // The parameter grid, faint, so the shape reads like a wireframe.
  vec2 g = v_pos.xy * 10.0;
  float grid = max(cover(g.x, 0.9) * crowd(g.x), cover(g.y, 0.9) * crowd(g.y)) * 0.13;

  // The rim of the surface.
  float edge = max(abs(v_pos.x), abs(v_pos.y));
  float rim = 1.0 - smoothstep(0.6, 1.6, (1.0 - edge) / max(fwidth(edge), 1e-5));

  c = mix(c, u_ink, max(max(contour, grid), rim * 0.8));
  color = vec4(c, 1.0);
}`,C=`#version 300 es
in vec3 a_pos;
in vec3 a_normal;
in vec2 a_uv;
uniform mat4 u_vp;
out vec3 v_pos;
out vec3 v_normal;
out vec2 v_uv;
void main() {
  v_pos = a_pos;
  v_normal = a_normal;
  v_uv = a_uv;
  gl_Position = u_vp * vec4(a_pos, 1.0);
}`,D=`#version 300 es
precision highp float;
in vec3 v_pos;
in vec3 v_normal;
in vec2 v_uv;
uniform vec3 u_light;
uniform vec3 u_lit;
uniform vec3 u_shade;
uniform vec3 u_ink;
uniform float u_base;
out vec4 color;
${A}
void main() {
  float diffuse = max(dot(normalize(v_normal), u_light), 0.0);
  vec3 c = mix(u_shade, u_lit, 0.3 + 0.7 * diffuse);
  // Strata: fine horizontal hatching down the sides of the block.
  float z = (v_pos.z - u_base) / 0.045;
  float hatch = cover(z, 0.9) * 0.2 * crowd(z);
  // Outlines along the floor and up the corners.
  float bottom = 1.0 - smoothstep(0.6, 1.6, v_uv.y / max(fwidth(v_uv.y), 1e-5));
  float side = min(v_uv.x, 1.0 - v_uv.x) / max(fwidth(v_uv.x), 1e-5);
  float corner = 1.0 - smoothstep(0.6, 1.6, side);
  c = mix(c, u_ink, max(hatch, max(bottom, corner) * 0.8));
  color = vec4(c, 1.0);
}`,E=`#version 300 es
in vec3 a_pos;
in vec3 a_prev;
in vec3 a_next;
in float a_side;
in float a_step;
uniform mat4 u_vp;
uniform vec2 u_viewport;
uniform float u_width;
out float v_side;
out float v_step;
void main() {
  vec4 c = u_vp * vec4(a_pos, 1.0);
  vec4 p = u_vp * vec4(a_prev, 1.0);
  vec4 n = u_vp * vec4(a_next, 1.0);
  vec2 dir = (n.xy / n.w - p.xy / p.w) * u_viewport;
  dir = length(dir) < 1e-5 ? vec2(1.0, 0.0) : normalize(dir);
  vec2 normal = vec2(-dir.y, dir.x);
  c.xy += normal * a_side * u_width / u_viewport * c.w;
  v_side = a_side;
  v_step = a_step;
  gl_Position = c;
}`,F=`#version 300 es
precision highp float;
in float v_side;
in float v_step;
uniform float u_progress;
uniform vec3 u_color;
uniform float u_alpha;
out vec4 color;
void main() {
  if (v_step > u_progress) discard;
  float alpha = clamp((1.0 - abs(v_side)) / max(fwidth(v_side), 1e-5), 0.0, 1.0) * u_alpha;
  color = vec4(u_color * alpha, alpha);
}`,G=`#version 300 es
in vec3 a_pos;
in vec3 a_fill;
in vec3 a_stroke;
in float a_size;
in float a_alpha;
uniform mat4 u_vp;
uniform float u_dpr;
out vec3 v_fill;
out vec3 v_stroke;
out float v_size;
out float v_alpha;
void main() {
  v_fill = a_fill;
  v_stroke = a_stroke;
  v_size = a_size * u_dpr;
  v_alpha = a_alpha;
  gl_PointSize = v_size;
  gl_Position = u_vp * vec4(a_pos, 1.0);
}`,H=`#version 300 es
precision highp float;
in vec3 v_fill;
in vec3 v_stroke;
in float v_size;
in float v_alpha;
uniform vec3 u_paper;
uniform float u_alpha;
out vec4 color;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float aa = 2.0 / v_size;
  // Fill, then a ring, then a thin paper halo that lifts it off the lines.
  vec3 c = mix(v_fill, v_stroke, smoothstep(0.5 - aa, 0.5 + aa, r));
  c = mix(c, u_paper, smoothstep(0.76 - aa, 0.76 + aa, r));
  float alpha = (1.0 - smoothstep(1.0 - 2.0 * aa, 1.0, r)) * v_alpha * u_alpha;
  color = vec4(c * alpha, alpha);
}`;function I(a,b,c){let d=a.createProgram();for(let[e,f]of[[a.VERTEX_SHADER,b],[a.FRAGMENT_SHADER,c]]){let b=a.createShader(e);if(a.shaderSource(b,f),a.compileShader(b),!a.getShaderParameter(b,a.COMPILE_STATUS)&&!a.isContextLost())throw Error(a.getShaderInfoLog(b)??"Shader failed to compile");a.attachShader(d,b),a.deleteShader(b)}if(a.linkProgram(d),!a.getProgramParameter(d,a.LINK_STATUS)&&!a.isContextLost())throw Error(a.getProgramInfoLog(d)??"Program failed to link");return d}function J(a,b,c,d,e){let f=a.createVertexArray();a.bindVertexArray(f);let g=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,g),a.bufferData(a.ARRAY_BUFFER,d,a.STATIC_DRAW);let h=c.reduce((a,[,b])=>a+b,0),i=0;for(let[d,e]of c){let c=a.getAttribLocation(b,d);c>=0&&(a.enableVertexAttribArray(c),a.vertexAttribPointer(c,e,a.FLOAT,!1,4*h,4*i)),i+=e}let j=[g],k=d.length/h;if(e){let b=a.createBuffer();a.bindBuffer(a.ELEMENT_ARRAY_BUFFER,b),a.bufferData(a.ELEMENT_ARRAY_BUFFER,e,a.STATIC_DRAW),j.push(b),k=e.length}return a.bindVertexArray(null),{vao:f,buffers:j,count:k}}function K(a,b){for(let c of(a.deleteVertexArray(b.vao),b.buffers))a.deleteBuffer(c)}let L=(a,b,c)=>.62*a.loss(b,c),M=(a,b,c)=>[a[0]+(b[0]-a[0])*c,a[1]+(b[1]-a[1])*c,a[2]+(b[2]-a[2])*c],N=a=>"adam"===a.name?p.adam:p.sgd;class O{gl;landscape;programs;surface=null;walls=null;ribbons=new Map;markers=null;camera;azimuth=0;elevation=.5;width=1;height=1;dpr=1;constructor(a,b){let c=a.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0,powerPreference:"low-power"});if(!c)throw Error("WebGL2 is not available");this.gl=c,this.landscape=b,this.init()}init(){let a=this.gl;this.programs={surface:I(a,z,B),wall:I(a,C,D),ribbon:I(a,E,F),marker:I(a,G,H)},this.ribbons.clear(),this.markers=null,this.buildSurface()}buildSurface(){let a=this.gl;this.surface&&K(a,this.surface),this.walls&&K(a,this.walls);let{data:b,indices:c}=function(a){let b=new Float32Array(99846);for(let c=0;c<129;c++)for(let d=0;d<129;d++){let e=-1+2*d/128,f=-1+2*c/128,[g,h]=a.gradient(e,f),i=-(.62*g),j=-(.62*h),k=Math.hypot(i,j,1);b.set([e,f,L(a,e,f),i/k,j/k,1/k],(129*c+d)*6)}let c=new Uint16Array(98304),d=0;for(let a=0;a<128;a++)for(let b=0;b<128;b++){let e=129*a+b,f=e+1,g=e+129,h=g+1;c.set([e,f,h,e,h,g],d),d+=6}return{data:b,indices:c}}(this.landscape);this.surface=J(a,this.programs.surface,[["a_pos",3],["a_normal",3]],b,c),this.walls=J(a,this.programs.wall,[["a_pos",3],["a_normal",3],["a_uv",2]],function(a){let b=[];for(let{from:c,to:d,normal:e}of[{from:[-1,-1],to:[1,-1],normal:[0,-1]},{from:[1,-1],to:[1,1],normal:[1,0]},{from:[1,1],to:[-1,1],normal:[0,1]},{from:[-1,1],to:[-1,-1],normal:[-1,0]}])for(let f=0;f<128;f++){let g=[f/128,(f+1)/128].map(b=>{let e=c[0]+(d[0]-c[0])*b,f=c[1]+(d[1]-c[1])*b,g=L(a,e,f);return{x:e,y:f,u:b,top:g}}),h=(a,b)=>[a.x,a.y,b?a.top:-.1,e[0],e[1],0,a.u,+!!b],[i,j]=g;b.push(...h(i,!1),...h(j,!1),...h(j,!0),...h(i,!1),...h(j,!0),...h(i,!0))}return new Float32Array(b)}(this.landscape))}setLandscape(a){for(let b of(this.landscape=a,this.ribbons.values()))K(this.gl,b);this.ribbons.clear(),this.buildSurface()}setView(a,b){this.azimuth=a,this.elevation=b,this.updateCamera()}resize(a,b,c){let d=this.gl.canvas;this.width=a,this.height=b,this.dpr=c,d.width=Math.round(a*c),d.height=Math.round(b*c),this.updateCamera()}updateCamera(){this.camera=function(a,b,c,d=.94){let{back:e,forward:f,right:g,up:h}=w(a,b),{target:i,distance:j}=function(a,b,c){let d=1/0,e=-1/0;for(let b of y){let{up:c}=w(b,a);for(let a of x){let b=s(t(a,[0,0,.26]),c);d=Math.min(d,b),e=Math.max(e,b)}}let f=[0,0,.26+(e+d)/2/Math.cos(a)],g=Math.tan(r/2)*c,h=g*b,i=0;for(let b of y){let{back:c,right:d,up:e}=w(b,a);for(let a of x){let b=t(a,f),j=s(b,c);i=Math.max(i,j+Math.abs(s(b,d))/h,j+Math.abs(s(b,e))/g)}}return{target:f,distance:i}}(b,c,d),k=[i[0]+e[0]*j,i[1]+e[1]*j,i[2]+e[2]*j],l=Math.max(.05,j-2.5),m=j+2.5,n=1/Math.tan(r/2),o=[g[0],h[0],e[0],0,g[1],h[1],e[1],0,g[2],h[2],e[2],0,-s(g,k),-s(h,k),-s(e,k),1],p=[n/c,0,0,0,0,n,0,0,0,0,(m+l)/(l-m),-1,0,0,2*m*l/(l-m),0],q=new Float32Array(16);for(let a=0;a<4;a++)for(let b=0;b<4;b++){let c=0;for(let d=0;d<4;d++)c+=p[4*d+b]*o[4*a+d];q[4*a+b]=c}return{eye:k,right:g,up:h,forward:f,tanY:Math.tan(r/2),aspect:c,viewProjection:q}}(this.azimuth,this.elevation,this.width/this.height)}pick(a,b){let c=a/this.width*2-1,d=1-b/this.height*2,e=function(a,b,c){let{forward:d,right:e,up:f,tanY:g,aspect:h}=a;return u([d[0]+e[0]*b*g*h+f[0]*c*g,d[1]+e[1]*b*g*h+f[1]*c*g,d[2]+e[2]*b*g*h+f[2]*c*g])}(this.camera,c,d),f=this.camera.eye,g=a=>[f[0]+e[0]*a,f[1]+e[1]*a,f[2]+e[2]*a],h=a=>1>=Math.abs(a[0])&&1>=Math.abs(a[1]),i=a=>h(a)&&a[2]<=L(this.landscape,a[0],a[1]),j=Math.hypot(...f)+3,k=0;for(let a=.004;a<j;a+=.004){if(!i(g(a))){k=a;continue}if(!h(g(k)))break;let b=k,c=a;for(let a=0;a<20;a++){let a=(b+c)/2;i(g(a))?c=a:b=a}let d=g(c);return[Math.max(-1,Math.min(1,d[0])),Math.max(-1,Math.min(1,d[1]))]}return null}render(a,b){let c=this.gl;if(c.isContextLost()||!this.surface||!this.walls)return;let{programs:d,camera:e}=this;c.viewport(0,0,c.drawingBufferWidth,c.drawingBufferHeight),c.clearColor(0,0,0,0),c.clear(c.COLOR_BUFFER_BIT|c.DEPTH_BUFFER_BIT),c.enable(c.DEPTH_TEST),c.depthFunc(c.LEQUAL),c.depthMask(!0),c.disable(c.BLEND),c.useProgram(d.surface),this.uniforms(d.surface,{u_vp:e.viewProjection,u_light:q,u_lit:p.lit,u_shade:p.shade,u_low:p.low,u_ink:p.ink,u_height:.62}),c.bindVertexArray(this.surface.vao),c.drawElements(c.TRIANGLES,this.surface.count,c.UNSIGNED_SHORT,0),c.useProgram(d.wall),this.uniforms(d.wall,{u_vp:e.viewProjection,u_light:q,u_lit:p.wallLit,u_shade:p.wallShade,u_ink:p.ink,u_base:-.1}),c.bindVertexArray(this.walls.vao),c.drawArrays(c.TRIANGLES,0,this.walls.count),c.enable(c.BLEND),c.blendFunc(c.ONE,c.ONE_MINUS_SRC_ALPHA),c.enable(c.POLYGON_OFFSET_FILL),c.polygonOffset(-2,-2),c.depthMask(!1),c.useProgram(d.ribbon);let f=new Set;for(let[b,g]of[[c.GREATER,!0],[c.LEQUAL,!1]])for(let h of(c.depthFunc(b),a))if(!g||!(h.emphasis<1))for(let a of h.trajectories){f.add(a);let b=this.ribbons.get(a);b||(b=J(c,d.ribbon,[["a_pos",3],["a_prev",3],["a_next",3],["a_side",1],["a_step",1]],function(a,b){let c=[],{points:d}=b;c.push({x:d[0],y:d[1],step:0});for(let a=0;a<200;a++){let b=d[2*a],e=d[2*a+1],f=d[2*a+2],g=d[2*a+3],h=Math.max(1,Math.ceil(Math.hypot(f-b,g-e)/.01));for(let d=1;d<=h;d++){let i=d/h;c.push({x:b+(f-b)*i,y:e+(g-e)*i,step:a+i})}}let e=c.map(({x:b,y:c})=>[b,c,L(a,b,c)+.004]),f=new Float32Array(2*c.length*11);return c.forEach((a,b)=>{let d=e[b],g=e[Math.max(0,b-1)],h=e[Math.min(c.length-1,b+1)];for(let c of[-1,1])f.set([...d,...g,...h,c,a.step],(2*b+(c+1)/2)*11)}),f}(this.landscape,a)),this.ribbons.set(a,b)),this.uniforms(d.ribbon,{u_vp:e.viewProjection,u_viewport:[c.drawingBufferWidth,c.drawingBufferHeight],u_width:(1===h.emphasis?2.4:1.6)*this.dpr,u_progress:h.progress,u_color:M(p.lit,N(a),.35+.65*h.emphasis),u_alpha:g?.28:1}),c.bindVertexArray(b.vao),c.drawArrays(c.TRIANGLE_STRIP,0,b.count)}for(let[a,b]of this.ribbons)f.has(a)||(K(c,b),this.ribbons.delete(a));c.disable(c.POLYGON_OFFSET_FILL);let g=[],h=(a,b,c,d,e)=>{let f=L(this.landscape,a[0],a[1])+.03;g.push(a[0],a[1],f,...b,...c,d,e)};for(let b of a){let a=b.emphasis<1,c=b.trajectories[0];for(let d of(h([c.points[0],c.points[1]],p.paper,p.ink,a?9:12,a?.5:1),b.trajectories)){let c=M(p.lit,N(d),.35+.65*b.emphasis);h(function(a,b){let c=Math.max(0,Math.min(200,b)),d=Math.min(199,Math.floor(c)),e=c-d,{points:f}=a;return[f[2*d]+(f[2*d+2]-f[2*d])*e,f[2*d+1]+(f[2*d+3]-f[2*d+1])*e]}(d,b.progress),c,c,a?9:13,1)}}if(b&&h(b,p.paper,p.ink,12,.55),g.length)for(let[a,b]of(c.useProgram(d.marker),this.uniforms(d.marker,{u_vp:e.viewProjection,u_dpr:this.dpr,u_paper:p.paper}),this.markers??=J(c,d.marker,[["a_pos",3],["a_fill",3],["a_stroke",3],["a_size",1],["a_alpha",1]],new Float32Array(0)),c.bindBuffer(c.ARRAY_BUFFER,this.markers.buffers[0]),c.bufferData(c.ARRAY_BUFFER,new Float32Array(g),c.DYNAMIC_DRAW),c.bindVertexArray(this.markers.vao),[[c.GREATER,.35],[c.LEQUAL,1]]))c.depthFunc(a),this.uniforms(d.marker,{u_alpha:b}),c.drawArrays(c.POINTS,0,g.length/11);c.bindVertexArray(null)}uniforms(a,b){let c=this.gl;for(let[d,e]of Object.entries(b)){let b=c.getUniformLocation(a,d);b&&("number"==typeof e?c.uniform1f(b,e):16===e.length?c.uniformMatrix4fv(b,!1,e):3===e.length?c.uniform3fv(b,e):2===e.length&&c.uniform2fv(b,e))}}dispose(){let a=this.gl;for(let b of this.ribbons.values())K(a,b);for(let b of(this.ribbons.clear(),[this.surface,this.walls,this.markers]))b&&K(a,b);for(let b of Object.values(this.programs))a.deleteProgram(b)}}let P=a=>Math.max(0,a).toFixed(2),Q=()=>crypto.getRandomValues(new Uint32Array(1))[0];function R(){if(void 0===b){let a=document.createElement("canvas").getContext("webgl2");b=null!==a,a?.getExtension("WEBGL_lose_context")?.loseContext()}return b}let S=()=>()=>{};a.s(["LossLandscape",0,function(){let a=(0,e.useRef)(null),b=(0,e.useRef)(null),c=(0,e.useSyncExternalStore)(S,R,()=>null),[g,i]=(0,e.useState)(!1),k=null===c?"loading":c&&!g?"ready":"unsupported",[l,o]=(0,e.useState)(null),[p,q]=(0,e.useState)(""),r=(0,e.useRef)({renderer:null,landscape:null,random:Math.random,runs:[],hover:null,view:{...n},frame:0,last:0,reducedMotion:!1,pointer:null}),s=(0,e.useRef)({startRun:()=>{},randomRun:()=>{},newSurface:()=>{},requestFrame:()=>{}});(0,e.useEffect)(()=>{let d=b.current,e=a.current;if(!d||!e||!c)return;let g=r.current,k=Q();g.random=f(0x9e3779b9^k),g.landscape=h(k);try{g.renderer=new O(d,g.landscape)}catch{let a=requestAnimationFrame(()=>i(!0));return()=>cancelAnimationFrame(a)}let l=g.renderer;l.setView(g.view.azimuth,g.view.elevation);let n=window.matchMedia("(prefers-reduced-motion: reduce)");g.reducedMotion=n.matches;let p=()=>g.reducedMotion=n.matches;n.addEventListener("change",p);let t=()=>g.runs.map((a,b)=>({trajectories:a.trajectories,progress:a.progress,emphasis:b===g.runs.length-1?1:.3*(b===g.runs.length-2)})),u=a=>{let b=Math.floor(a.progress);if(o({step:b,losses:a.trajectories.map(a=>a.losses[b])}),200===b){let[b,c]=a.trajectories.map(a=>P(a.losses[200]));q(`After 200 steps, Adam reached a loss of ${b} and SGD ${c}.`)}},v=a=>{g.frame=0;let b=Math.min(.1,(a-g.last)/1e3);g.last=a;let c=g.runs[g.runs.length-1],d=!1;if(c&&c.progress<200){let a=Math.floor(c.progress);c.progress=Math.min(200,c.progress+55*b),Math.floor(c.progress)!==a&&u(c),d=c.progress<200}l.render(t(),g.hover),d&&w()},w=()=>{g.frame||(g.last=performance.now(),g.frame=requestAnimationFrame(v))},x=(a,b=Math.floor(0x100000000*g.random()))=>{if(!g.landscape)return;let c={trajectories:j.map(({name:c})=>m(g.landscape,c,a,b)),progress:200*!!g.reducedMotion};g.runs=[...g.runs.slice(-2),c],q(""),u(c),w()};s.current={startRun:x,requestFrame:w,randomRun:()=>{if(!g.landscape)return;let{start:a,noiseSeed:b}=function(a,b){let c={start:[.6,.6],noiseSeed:1},d=-1/0;for(let e=0;e<12;e++){let e=[(2*b()-1)*.75,(2*b()-1)*.75],f=Math.floor(0x100000000*b()),[g,h]=j.map(({name:b})=>m(a,b,e,f)),i=g.losses[0]+1.5*Math.abs(g.losses[200]-h.losses[200])-g.losses[200];i>d&&(c={start:e,noiseSeed:f},d=i)}return c}(g.landscape,g.random);x(a,b)},newSurface:()=>{let a=Q();g.landscape=h(a),g.random=f(0x9e3779b9^a),g.runs=[],g.hover=null,l.setLandscape(g.landscape),s.current.randomRun()}};let y=()=>{let{width:a,height:b}=e.getBoundingClientRect();a&&b&&(l.resize(a,b,Math.min(window.devicePixelRatio||1,2)),l.render(t(),g.hover))},z=new ResizeObserver(y);z.observe(e),y();let A=new IntersectionObserver(a=>{a.some(a=>a.isIntersecting)&&!g.runs.length&&(A.disconnect(),s.current.randomRun())},{threshold:.4});A.observe(e);let B=a=>{a.preventDefault(),cancelAnimationFrame(g.frame),g.frame=0},C=()=>{l.init(),y()};return d.addEventListener("webglcontextlost",B),d.addEventListener("webglcontextrestored",C),()=>{cancelAnimationFrame(g.frame),g.frame=0,z.disconnect(),A.disconnect(),n.removeEventListener("change",p),d.removeEventListener("webglcontextlost",B),d.removeEventListener("webglcontextrestored",C),l.dispose(),g.renderer=null,g.runs=[]}},[c]);let t=(a,b)=>{let{view:c,renderer:d}=r.current;c.azimuth+=a,c.elevation=Math.min(1.2,Math.max(.22,c.elevation+b)),d?.setView(c.azimuth,c.elevation),s.current.requestFrame()},u=a=>{let b=a.currentTarget.getBoundingClientRect();return[a.clientX-b.left,a.clientY-b.top]};return(0,d.jsxs)("figure",{className:"full",children:[(0,d.jsxs)("div",{ref:a,role:"application","aria-roledescription":"interactive plot","aria-label":"Adam and SGD on a 3D loss surface","aria-describedby":"landscape-keys",tabIndex:"ready"===k?0:-1,onKeyDown:function(a){let b=Math.PI/18,c={Enter:()=>s.current.randomRun()," ":()=>s.current.randomRun(),ArrowLeft:()=>t(b,0),ArrowRight:()=>t(-b,0),ArrowUp:()=>t(0,b/2),ArrowDown:()=>t(0,-b/2)}[a.key];c&&(a.preventDefault(),c())},className:"plate relative aspect-[5/4] w-full sm:aspect-[16/10]",children:[(0,d.jsx)("canvas",{ref:b,onPointerDown:function(a){0===a.button&&(r.current.pointer={id:a.pointerId,x:a.clientX,y:a.clientY,dragging:!1})},onPointerMove:function(a){let b=r.current,c=a.currentTarget,d=b.pointer;if(d&&d.id===a.pointerId){let e=a.clientX-d.x,f=a.clientY-d.y;if(!d.dragging&&Math.hypot(e,f)>5&&(d.dragging=!0,c.setPointerCapture(a.pointerId),b.hover=null),d.dragging){d.x=a.clientX,d.y=a.clientY,c.style.cursor="grabbing",t(-(.008*e),.006*f);return}}"mouse"===a.pointerType&&b.renderer&&(b.hover=b.renderer.pick(...u(a)),c.style.cursor=b.hover?"crosshair":"grab",s.current.requestFrame())},onPointerUp:function(a){let b=r.current,c=b.pointer;if(b.pointer=null,!c||c.id!==a.pointerId)return;if(c.dragging){a.currentTarget.style.cursor="grab";return}let d=b.renderer?.pick(...u(a));d&&s.current.startRun(d)},onPointerCancel:()=>r.current.pointer=null,onPointerLeave:function(){let a=r.current;a.hover&&(a.hover=null,s.current.requestFrame())},className:"absolute inset-0 block size-full touch-pan-y select-none"}),"unsupported"===k?(0,d.jsx)("p",{className:"absolute inset-0 flex items-center justify-center p-6 text-center text-muted italic",children:"This demo needs WebGL 2, which isn’t available in this browser."}):null,(0,d.jsx)("p",{id:"landscape-keys",className:"sr-only",children:"Press Enter to start both optimisers from a random point, and use the arrow keys to turn the surface."})]}),(0,d.jsxs)("div",{className:"mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3",children:[(0,d.jsxs)("p",{className:"readout flex flex-wrap items-baseline gap-x-6 gap-y-1",children:[(0,d.jsxs)("span",{className:"text-muted",children:["step ",(0,d.jsxs)("span",{className:"inline-block min-w-[7ch]",children:[l?l.step:0,"/",200]})]}),(0,d.jsxs)("span",{className:"flex items-baseline gap-x-4 whitespace-nowrap",children:[(0,d.jsx)("span",{className:"text-muted",children:"loss"}),j.map(({name:a,label:b},c)=>(0,d.jsxs)("span",{className:"flex items-baseline gap-1.5",children:[(0,d.jsx)("span",{"aria-hidden":"true",className:`swatch swatch-${a}`}),b,(0,d.jsx)("span",{className:"inline-block min-w-[4ch] text-muted",children:l?P(l.losses[c]):"–"})]},a))]})]}),(0,d.jsxs)("div",{className:"flex gap-x-5",children:[(0,d.jsx)("button",{type:"button",className:"text-button",disabled:"ready"!==k,onClick:()=>s.current.randomRun(),children:"Random start"}),(0,d.jsx)("button",{type:"button",className:"text-button",disabled:"ready"!==k,onClick:()=>s.current.newSurface(),children:"New surface"})]})]}),(0,d.jsxs)("figcaption",{className:"mt-3 max-w-[36rem] text-[0.9375rem] leading-normal text-pretty text-muted",children:["Adam and SGD descending a randomly generated loss surface from the same start, with the same gradient noise and the same number of steps. Click anywhere on the surface to start both from there, or drag to turn it.",(0,d.jsx)("span",{className:"sr-only","aria-live":"polite",children:p})]})]})}],55764)}]);