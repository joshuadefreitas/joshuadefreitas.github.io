/* The background of every page: brushed metal under a slow light, with the contour lines of a
   changing surface. The pointer raises the surface. Still under reduced motion; absent without WebGL. */
(function () {
  var canvas = document.createElement('canvas');
  canvas.id = 'field'; canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
  // Drawn by the processor, this would stall the page: those machines keep the still gradient in the stylesheet.
  var info = gl.getExtension('WEBGL_debug_renderer_info');
  if (/swiftshader|llvmpipe|software/i.test(String(info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) {
    if (!/[?&]field=force/.test(location.search)) return;
  }
  var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fs = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision highp float;',
    'uniform vec2 res,ptr;uniform float t,scroll,dark,dpr,calm;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}',
    'float band(float x,float c,float w){float d=(x-c)/w;return exp(-d*d);}',
    'void main(){',
    ' vec2 px=gl_FragCoord.xy/dpr,size=res/dpr;vec2 uv=px/size;float asp=size.x/size.y;',
    ' vec2 q=vec2(uv.x*asp,uv.y-scroll*.00018);vec2 m=vec2(ptr.x*asp,ptr.y-scroll*.00018);',
    ' float warp=fbm(q*1.1+vec2(t*.012,-t*.008));',
    ' float z=fbm(q*1.35+warp*1.4+vec2(-t*.01,t*.006))+.22*exp(-dot(q-m,q-m)*14.);',
    ' float f=z*17.;float line=1.-smoothstep(0.,1.3,abs(fract(f-.5)-.5)/max(fwidth(f),1e-4));',
    ' float major=1.-smoothstep(0.,1.6,abs(fract(f/5.-.5)-.5)*5./max(fwidth(f),1e-4));',
    ' float brush=n(vec2(uv.x*2.5+n(vec2(uv.y*3.,1.))*.6,px.y*.9))-.5;brush+=.6*(n(vec2(uv.x*9.,px.y*.45))-.5);',
    ' float d=dot(uv-.5,normalize(vec2(.62,.78)));',
    ' float l1=band(d,.34*sin(t*.045),.16),l2=band(d,-.42+.2*sin(t*.031+2.),.07),l3=band(d,.46+.15*cos(t*.038),.035);',
    ' vec2 g=abs(fract(px/112.+.5)-.5)*112.;float cross=step(min(g.x,g.y),.6)*step(max(g.x,g.y),6.);',
    ' float quiet=mix(.42,1.,smoothstep(.12,.5,abs(uv.x-.5)))*calm;',
    ' vec3 c;',
    ' if(dark<.5){',
    '  c=vec3(.902,.894,.875);',
    '  c=mix(c,vec3(.995,.975,.925),l1*.85+l3*.6);c=mix(c,vec3(.80,.795,.785),l2*.55);',
    '  c+=brush*(.020+.030*l1);',
    '  c=mix(c,vec3(.40,.34,.22),line*.23*quiet);c=mix(c,vec3(.24,.22,.19),major*.33*quiet);c=mix(c,vec3(.2),cross*.28);',
    ' }else{',
    '  c=mix(vec3(.052,.056,.066),vec3(.085,.090,.102),uv.y);',
    '  c+=vec3(.105,.098,.085)*l1+vec3(.05,.07,.10)*l2+vec3(.20,.16,.09)*l3*.55;',
    '  c+=brush*(.016+.075*l1+.05*l3);',
    '  c=mix(c,vec3(.80,.69,.45),line*.16*quiet);c=mix(c,vec3(.93,.84,.62),major*.34*quiet);c=mix(c,vec3(.85),cross*.20);',
    ' }',
    ' c+=(h(gl_FragCoord.xy)-.5)/255.;',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');
  function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  var u = {}; ['res', 'ptr', 't', 'scroll', 'dark', 'dpr', 'calm'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });

  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var target = [0.78, 0.7], ptr = [0.78, 0.7], last = 0, clock = 40, running = false, dpr = 1, slow = 0;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height); draw();
  }
  function draw() {
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.ptr, ptr[0], ptr[1]); gl.uniform1f(u.t, clock);
    gl.uniform1f(u.scroll, still.matches ? 0 : window.scrollY); gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.dark, document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0);
    // Full strength on the home page; behind running text the lines step back.
    gl.uniform1f(u.calm, location.pathname === '/' ? 1 : 0.38);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    // A machine that cannot keep up keeps the picture and loses only the movement.
    slow = last && running && now - last > 120 ? slow + 1 : Math.max(0, slow - 1);
    if (still.matches || document.hidden || slow > 6) { running = false; return; }
    if (now - last > 32) {
      clock += Math.min(now - last, 100) / 1000; last = now;
      ptr[0] += (target[0] - ptr[0]) * 0.06; ptr[1] += (target[1] - ptr[1]) * 0.06; draw();
    }
    requestAnimationFrame(frame);
  }
  function start() { if (!running && !still.matches && slow <= 6) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  addEventListener('pointermove', function (e) { target = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; }, { passive: true });
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', start);
  still.addEventListener('change', function () { draw(); start(); });
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', function () { canvas.remove(); });
  document.body.prepend(canvas);
  size(); setTimeout(start, 600);
})();
