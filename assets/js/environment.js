// A living environment behind the whole site: one fixed canvas, one fragment shader per concept. In the default
// "journey" the concepts follow one another, each flowing into the next.
// The words come first. The shader makes room behind text (reading rectangles) and dims as the page is read.
(function () {
  'use strict';
  var root = document.documentElement;
  var holder = document.querySelector('.env');
  if (!holder) return;
  var canvas = holder.querySelector('canvas');
  var NAMES = JSON.parse(holder.getAttribute('data-concepts'));
  var comparing = holder.getAttribute('data-compare') === '1';
  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private window */ } }
  var query = new URLSearchParams(location.search);
  var asked = comparing && query.get('env');
  var name = asked || (comparing && stored('env')) || holder.getAttribute('data-default');
  if (name !== 'none' && name !== 'journey' && !NAMES[name]) name = holder.getAttribute('data-default');
  if (comparing) store('env', name);
  root.setAttribute('data-env', name);
  var ORDER = ['ink', 'swarm', 'textile', 'void'].filter(function (key) { return NAMES[key]; });
  // Seconds: how long each environment holds, then how long it takes to become the next. Review may shorten them.
  var HOLD = Math.max(4, +query.get('hold') || 38), MORPH = Math.max(3, +query.get('morph') || 14);
  // The journey keeps its place from page to page within a visit.
  function session(key, fallback) { try { var v = sessionStorage.getItem(key); if (v === null) { sessionStorage.setItem(key, fallback); return fallback; } return +v; } catch (e) { return fallback; } }
  var travelled = session('env-travelled', 0);

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var paused = stored('env-paused') === '1';

  var HEAD = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime, uScroll, uCalm, uDark;',
    'uniform vec3 uBg, uA, uB, uC; uniform vec4 uQuiet[4]; uniform vec2 uPointer; uniform float uBlend, uWarp, uLayer;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}',
    // A procedural photographic studio: long soft boxes in the dark, seen in a mirror.
    'vec3 studio(vec3 r){float y=r.y, x=r.x;',
    ' float box=smoothstep(.28,.42,y)*smoothstep(.95,.55,y);',
    ' float strip=smoothstep(.03,0.,abs(x-.55)-.07)*smoothstep(-.6,.2,y);',
    ' float low=smoothstep(-.35,-.55,y)*smoothstep(-.95,-.7,y);',
    ' float left=smoothstep(.12,0.,abs(x+.72)-.05);',
    ' vec3 c=mix(uBg*.35,uC*.30,smoothstep(-1.,1.,y));',
    ' c+=vec3(1.05,1.07,1.1)*box*.95+vec3(1.)*strip*.75+uA*low*1.1+uB*left*.9; return c;}'
  ].join('\n');

  // Each concept defines vec3 scene(vec2 p, vec2 uv): p centred, y up, height 1; returns colour over uBg.
  // Palette here: uA is the rare accent (venom), uB platinum, uC the material itself.
  var SCENES = {
    // Living ink: one brush current that coils through the page. It is mostly felt; a rare pulse finds its structure.
    ink: [
      'vec2 spine(float s,float t){ float r=uRes.x/uRes.y, a=max(r,.62), tall=1.-smoothstep(.62,1.15,r);',
      ' vec2 wide=vec2(a*(.31-.10*(s-.5)+.17*sin(s*8.2+t*.11)+.05*sin(s*17.-t*.17)), .60-1.20*s+.07*sin(s*11.4+t*.13)-.08*sin(uScroll*1.1+s*2.));',
      ' vec2 high=vec2(r*(.62-1.24*s)+.05*sin(s*15.-t*.17), .10*sin(s*6.6+t*.11+.6)+.04*sin(s*12.5-t*.13)-.06*sin(uScroll));',
      ' return mix(wide,high,tall);}',
      'vec3 scene(vec2 p,vec2 uv){float t=uTime;',
      ' vec2 w=p+.045*vec2(fbm(p*3.1+t*.04)-.5,fbm(p*3.1+7.-t*.035)-.5);',
      ' float best=9.,at=0.,side=0.; vec2 a=spine(0.,t);',
      ' for(int i=1;i<=30;i++){float s=float(i)/30.; vec2 b=spine(s,t); vec2 pa=w-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);',
      '  vec2 d=pa-ba*h; float width=(.012+.105*pow(sin(3.14159*clamp(s*1.04,0.,1.)),.7))*(.55+.65*noise(vec2(s*6.-t*.05,3.)))*mix(.62,1.,smoothstep(.62,1.15,uRes.x/uRes.y));',
      '  float r=length(d)/width; if(r<best){best=r; at=(float(i)-1.+h)/30.; side=(ba.x*pa.y-ba.y*pa.x)>0.?r:-r;} a=b;}',
      // Dry-brush bristles run along the stroke; edges bleed into the paper.
      ' float bristle=noise(vec2(at*34.-t*.22,side*19.))*.65+noise(vec2(at*90.,side*47.))*.35;',
      ' float body=1.-smoothstep(.62,1.04+.30*fbm(vec2(at*40.,side*4.)),best+.55*smoothstep(.42,.95,bristle)*smoothstep(.35,1.,best));',
      ' float splash=step(.86,noise(w*46.+vec2(0.,t*.015)))*smoothstep(2.3,1.15,best)*smoothstep(.55,.8,noise(w*9.));',
      ' float wash=exp(-best*best*.34)*(.35+.65*fbm(w*2.4-t*.02));',
      ' float pulse=0.; for(int k=0;k<2;k++){float head=fract(t*(.034+.011*float(k))+float(k)*.47)*1.5-.25; float d=(at-head)*9.; pulse+=exp(-d*d);}',
      ' vec3 col=uBg;',
      ' col=mix(col,uC,wash*mix(.08,.30,uDark));',
      ' vec3 ink=mix(uC*.12, mix(uBg,uB,.16+.42*pow(bristle,2.2)), uDark);',
      ' col=mix(col,ink,clamp(body*(.80+.20*bristle)+splash*.8,0.,1.));',
      ' float sheen=pow(max(0.,1.-abs(side-.55)*2.6),3.)*body; col+=uB*sheen*.20*uDark;',
      ' col=mix(col,uA,clamp(pulse*body*smoothstep(.38,.78,bristle)*1.35,0.,1.));',
      ' col+=uA*pulse*exp(-best*best*1.4)*.09*uDark; return col;}'
    ],
    // Sculptural textile: pleats and heavy folds that only the grazing light finds.
    textile: [
      'float cloth(vec2 p,float t){ vec2 q=p; q+=.20*vec2(fbm(p*1.1+t*.025)-.5, fbm(p*1.1+4.-t*.02)-.5);',
      ' float lie=q.x*.82+q.y*.57+.16*sin(q.y*2.1-t*.07+uScroll)+.07*sin(q.x*3.7+t*.09);',
      ' float heavy=pow(abs(sin(lie*4.3-t*.055)),.45)*.85+pow(abs(sin((q.x*.25-q.y*.95)*2.3+lie+t*.04)),.7)*.42*fbm(q*.7);',
      ' float region=smoothstep(.36,.68,fbm(q*1.3+vec2(9.,t*.012)));',
      ' float pleat=abs(fract((q.x*.35-q.y*.94+.10*sin(lie*3.))*15.)-.5)*.075*region;',
      ' return (heavy*(.5+.8*fbm(q*.9+2.))+pleat*1.3)*.34;}',
      'vec3 scene(vec2 p,vec2 uv){float t=uTime; float e=.0035; float h=cloth(p,t);',
      ' vec3 n=normalize(vec3(h-cloth(p+vec2(e,0.),t), h-cloth(p+vec2(0.,e),t), e*1.15));',
      ' vec3 key=normalize(vec3(.78,.34+.18*sin(t*.045),.42)); vec3 rim=normalize(vec3(-.7,-.25,.5));',
      ' float d=max(dot(n,key),0.), g=max(dot(n,rim),0.);',
      ' float weave=.92+.08*noise(p*vec2(420.,60.));',
      ' vec3 along=normalize(vec3(.57,-.82,0.)); float th=dot(along,normalize(key+vec3(0.,0.,1.))-n*.35); float satin=pow(max(1.-th*th,0.),22.)*d;',
      ' float r=uRes.x/uRes.y, tall=1.-smoothstep(.62,1.15,r);',
      ' float sway=.17*sin(p.y*2.6+t*.047)+.06*sin(p.y*7.1-t*.081)+.22*(fbm(vec2(p.y*1.4,t*.014))-.5);',
      ' float over=mix(p.x-r*.16+sway-.10*p.y, p.y+.05+.10*sin(p.x*7.+t*.05)+.16*(fbm(vec2(p.x*3.,t*.014))-.5), tall);',
      ' float mask=smoothstep(-.003,.003,over);',
      ' float turn=exp(-max(over,0.)*16.);', // the hem turns away from the light
      ' vec3 dim=uC*pow(d,2.0)*.82+uB*satin*.95+uB*pow(g,4.)*.15+uBg*.6; dim*=weave*(1.-.35*turn);',
      ' dim+=uB*exp(-pow((over-.006)*190.,2.))*.30*(.4+.6*noise(vec2(p.y*5.-t*.06,2.)));',
      ' vec3 black=vec3(.032,.035,.035)+vec3(.30,.31,.30)*satin*.85+vec3(.17,.18,.17)*pow(d,4.)+vec3(.07)*pow(g,3.); black*=weave*(1.-.30*turn);',
      ' float shade=exp(-pow(min(over,0.)*13.,2.))*(1.-mask);',
      ' vec3 ground=uBg*(1.-shade*mix(.17,.0,uDark));',
      ' vec3 col=mix(ground,mix(black,dim,uDark),mask);',
      ' float edge=pow(max(0.,1.-n.z),2.)*smoothstep(.55,.9,noise(p*1.7+t*.03));',
      ' col=mix(col,uA,edge*mask*mix(.07,.16,uDark)); return col;}'
    ],
    // Radical restraint: one dark ribbon turning in an empty room, and one blade of light.
    void: [
      'vec3 scene(vec2 p,vec2 uv){float t=uTime; float a=max(uRes.x/uRes.y,.62); vec3 col=uBg;',
      ' float wall=fbm(p*vec2(2.2,9.))*.6+fbm(p*23.)*.4;',
      ' float tall=1.-smoothstep(.62,1.15,uRes.x/uRes.y); float lx=a*mix(.37,.31,tall)+.012*sin(t*.043); float lean=(p.x-lx-.07*(p.y)*sin(t*.027));',
      ' float reach=smoothstep(.52,.02,abs(p.y-.07)); float blade=exp(-abs(lean)*620.*(1.15-reach*.75))*reach;',
      ' float spill=exp(-abs(lean)*5.5)*smoothstep(.75,0.,abs(p.y-.07));',
      ' col+=mix(vec3(-.10),uB*.17,uDark)*spill*(.55+.75*wall);',
      ' col=mix(col,mix(uC*.15,mix(uB,vec3(1.),.7),uDark),clamp(blade*1.2,0.,1.));',
      ' vec2 c=vec2(a*mix(.29,.20,tall),mix(-.13,-.10,tall)+.035*sin(t*.071)-.10*sin(uScroll*.9)); vec2 q=p-c;',
      ' float span=mix(.36,.50,tall)*min(a,1.25); float u=q.x/span; if(abs(u)<1.){',
      '  float env=pow(1.-u*u,1.2);',
      '  float mid=.105*sin(u*3.3+t*.12)*env+.045*sin(u*8.1-t*.19)*env;',
      '  float twist=sin(u*4.4-t*.14+1.1*sin(u*2.+t*.05)); float half_=(.012+.105*abs(twist))*env;',
      '  float d=(q.y-mid)/max(half_,.002);',
      '  if(abs(d)<1.){ float fold=sin(d*5.5+u*9.+t*.21)*.5+sin(d*11.-u*5.-t*.13)*.22;',
      '   vec3 n=normalize(vec3(.55*cos(u*6.+t*.16+d*2.)+fold*.6, d*twist*1.4+fold, sqrt(max(1.-d*d,0.))+.18));',
      '   vec3 r=reflect(vec3(0.,0.,-1.),n);',
      '   float strip=pow(max(0.,1.-abs(r.x-.46)*5.),3.)+.7*pow(max(0.,1.-abs(r.y-.62)*4.),3.)+.35*pow(max(0.,1.-abs(r.x+.74)*7.),2.);',
      '   vec3 body=uC*.05+uB*strip*.95+uC*.16*pow(1.-n.z,2.);',
      '   float vein=exp(-pow((u-(fract(t*.027)*2.8-1.4))*5.,2.))*exp(-pow((d-.35*twist)*5.,2.)); body=mix(body,uA,clamp(vein*1.3,0.,1.));',
      '   col=mix(col,body,smoothstep(1.,.93,abs(d)));}}',
      ' float floorShadow=exp(-pow((p.x-c.x)/(span*.75),2.))*exp(-pow((p.y-c.y+.31)*17.,2.));',
      ' col*=1.-floorShadow*mix(.14,.45,uDark); col+=(wall-.5)*.012; return col;}'
    ],
    // The ground for the swarm: an empty wall with a slow breath of density.
    swarm: [
      'vec3 scene(vec2 p,vec2 uv){float f=fbm(p*1.6+uTime*.012); return mix(uBg,mix(uBg,uC,.10),smoothstep(.45,.85,f)*(1.-.4*uDark));}'
    ]
  };

  var TAIL = [
    'void main(){vec2 uv=gl_FragCoord.xy/uRes; vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
    ' float tall=1.-smoothstep(.62,1.15,uRes.x/uRes.y);',
    // While one environment becomes another, both are stirred by the same slow current.
    ' vec2 stir=uWarp*.13*vec2(noise(p*2.1+vec2(uTime*.07,3.))-.5, noise(p*2.1+vec2(9.,-uTime*.05))-.5);',
    ' vec3 col=scene(p+stir-vec2(0.,.21*tall),uv);', // on upright screens the picture sits above the words
    // Make room behind the words: inside each reading rectangle the picture falls back to the page colour.
    ' float quiet=0.; vec2 s=vec2(uv.x,1.-uv.y);',
    ' for(int i=0;i<4;i++){vec4 r=uQuiet[i]; if(r.z<=r.x) continue;',
    '  vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 d=max(max(r.xy-s,s-r.zw),0.)*asp; quiet=max(quiet,1.-smoothstep(-.02,mix(.30,.13,tall),length(d)));}',
    ' float keep=(1.-uCalm)*(1.-.95*quiet);',
    // However bright the scene, behind words it stays within a narrow band around the page colour.
    ' float floorKeep=mix(.09,.12,uDark)*(1.-quiet*.75); keep=max(keep,floorKeep);',
    ' col=mix(uBg,col,keep);',
    ' col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/255.;',
    ' float alpha=1.; if(uLayer>.5){float n=.65*noise(p*1.35+vec2(uTime*.045,0.))+.35*noise(p*3.1-vec2(0.,uTime*.03));',
    '  alpha=smoothstep(0.,.55,uBlend*1.9-.45-(n-.5)*.9);}',
    ' gl_FragColor=vec4(clamp(col,0.,1.),alpha);}'
  ].join('\n');

  // Light and dark colourways of each environment: accent, second light and highlight.
  var COLOURS = {
    ink: [['#5f8a00', '#8d908a', '#161817'], ['#b4f000', '#c1c3be', '#252927']],
    swarm: [['#5f8a00', '#8d908a', '#141615'], ['#b4f000', '#c1c3be', '#3a403d']],
    textile: [['#6c9200', '#f6f3ea', '#bdb7a8'], ['#b4f000', '#c1c3be', '#4a514e']],
    void: [['#5f8a00', '#7e817b', '#121413'], ['#b4f000', '#c1c3be', '#252927']]
  };
  var gl, programs = {}, raf = 0, clock = 21 + travelled, last = 0, quality = 0, cost = 0, settled = 0, fastest = 33, pointer = [0.35, 0], aim = [0.35, 0];
  var background = [0, 0, 0], dark = 0, rects = null, shown = '', quad = null, lastStep = 0;

  function hex(value) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(value).trim());
    if (!m) return [0.5, 0.5, 0.5];
    var n = parseInt(m[1], 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function readColours() {
    background = hex(getComputedStyle(root).getPropertyValue('--bg'));
    dark = (background[0] * .2126 + background[1] * .7152 + background[2] * .0722) < .4 ? 1 : 0;
  }
  function compile(type, source) {
    var sh = gl.createShader(type); gl.shaderSource(sh, source); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function programFor(key) {
    if (programs[key]) return programs[key];
    var program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, HEAD + '\n' + SCENES[key].join('\n') + '\n' + TAIL));
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    var at = {};
    ['uRes', 'uTime', 'uScroll', 'uCalm', 'uDark', 'uBg', 'uA', 'uB', 'uC', 'uQuiet[0]', 'uPointer', 'uBlend', 'uWarp', 'uLayer'].forEach(function (u) { at[u] = gl.getUniformLocation(program, u); });
    return (programs[key] = { program: program, at: at });
  }
  function build() {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'default' });
    if (!gl) throw new Error('no WebGL');
    var buffer = quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  // Which environment is showing, which is arriving, and how far it has arrived.
  function stage() {
    if (name !== 'journey') return { now: name, next: null, blend: 0 };
    var span = HOLD + MORPH, since = clock - 21, index = Math.floor(since / span) % ORDER.length, into = since % span;
    var raw = Math.max(0, (into - HOLD) / MORPH);
    return { now: ORDER[index], next: ORDER[(index + 1) % ORDER.length], blend: raw * raw * (3 - 2 * raw) };
  }

  var small = window.matchMedia('(max-width: 760px)');
  var longRead = !!document.querySelector('main article.article');
  // Frame rate comes first: resolution starts moderate and moves to whatever keeps the screen's own refresh rate.
  var LOWEST = 0.6;
  function ceiling() { return Math.min(window.devicePixelRatio || 1, 2); }
  function size() {
    if (!quality) quality = Math.min(ceiling(), small.matches ? 1.1 : 1.25);
    // Never more than about six million pixels, however large the screen.
    var scale = Math.min(quality, Math.sqrt(6.2e6 / Math.max(1, holder.clientWidth * holder.clientHeight)));
    var w = Math.max(2, Math.round(holder.clientWidth * scale)), h = Math.max(2, Math.round(holder.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }
  // Text that must stay easy to read; the four largest on screen are protected.
  var TEXT = '.opening-text > *, main h1, main h2, main h3, main .kicker, main .mono, main .lede, main .dek, main .note, main p, main li, main dl, main figcaption, main blockquote';
  var blocks = [];
  var range = document.createRange();
  function quietRects() {
    var W = holder.clientWidth, H = holder.clientHeight, found = [];
    for (var i = 0; i < blocks.length; i++) {
      range.selectNodeContents(blocks[i]);
      var r = range.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= H || !r.width) continue;
      found.push([r.left, Math.max(r.top, 0), r.right, Math.min(r.bottom, H)]);
    }
    // Merge neighbours until four remain, so no block is left unprotected.
    while (found.length > 4) {
      var best = null;
      for (var a = 0; a < found.length; a++) for (var b = a + 1; b < found.length; b++) {
        var u = [Math.min(found[a][0], found[b][0]), Math.min(found[a][1], found[b][1]), Math.max(found[a][2], found[b][2]), Math.max(found[a][3], found[b][3])];
        var area = function (q) { return (q[2] - q[0]) * (q[3] - q[1]); };
        var waste = area(u) - area(found[a]) - area(found[b]);
        if (!best || waste < best.waste) best = { a: a, b: b, u: u, waste: waste };
      }
      found.splice(best.b, 1); found.splice(best.a, 1, best.u);
    }
    var out = new Float32Array(16);
    found.forEach(function (q, n) { out.set([q[0] / W, q[1] / H, q[2] / W, q[3] / H], n * 4); });
    return out;
  }
  // A flock that keeps apart and aligns with its neighbours while each bird follows its place in a slowly moving form.
  var flock = null;
  var BIRD_VS = 'attribute vec3 v; uniform vec2 uRes; uniform vec4 uQuiet[4]; uniform float uCalm; varying float k; varying float lit; varying float far;' +
    'void main(){ vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 s=vec2(v.x/asp.x+.5, .5-v.y); float tall=1.-smoothstep(.62,1.15,asp.x); float quiet=0.;' +
    ' for(int i=0;i<4;i++){vec4 r=uQuiet[i]; if(r.z<=r.x) continue; vec2 d=max(max(r.xy-s,s-r.zw),0.)*asp; quiet=max(quiet,1.-smoothstep(0.,mix(.15,.08,tall),length(d)));}' +
    ' k=(1.-uCalm)*(1.-.93*quiet); k=max(k,.10*(1.-quiet*.7)); float flash=step(1.5,v.z); lit=flash*(v.z-2.); far=mix(v.z,1.,flash); gl_Position=vec4(v.x/asp.x*2.,v.y*2.,0.,1.);}';
  var BIRD_FS = 'precision mediump float; uniform vec3 uInk,uAccent; uniform float uAlpha; varying float k; varying float lit; varying float far;' +
    'void main(){ gl_FragColor=vec4(mix(uInk,uAccent,lit), uAlpha*k*far*.94);}';
  // The form: a twisting band of places that now and then opens into a wing.
  function place(i, a) {
    var u = ((i * .6180339887) % 1) * 2 - 1, w = ((i * .7548776662) % 1) * 2 - 1, wide = a > 1;
    w *= .35 + 1.15 * w * w; // a dense core and a few strays
    var half = wide ? .28 : a * .40, thick = (wide ? .105 : .055) * (1.1 - u * u) * (.35 + .65 * Math.abs(Math.cos(u * 2.6 + clock * .17)));
    var x = (wide ? a * .30 + .05 * Math.sin(clock * .071) : .02 * Math.sin(clock * .071)) + u * half + w * thick * .5 * Math.sin(u * 3.1 - clock * .13);
    var y = (wide ? .03 + .09 * Math.sin(clock * .097) : .25 + .025 * Math.sin(clock * .097)) + (wide ? .13 : .06) * Math.sin(u * 2.5 + clock * .23) + w * thick;
    var wing = Math.max(0, Math.sin(clock * .11 - .9)); wing = wing * wing;
    if (wing > .001) {
      var beat = Math.sin(clock * .85), span = Math.pow(Math.abs(u), .75);
      // A raised arm, a drooping hand, and a scalloped trailing edge like flight feathers.
      var wx = (wide ? a * .30 : 0) + u * half * 1.08;
      var wy = (wide ? -.03 : .22) + (wide ? 1 : .46) * (.17 * Math.sin(span * 2.25) * (.8 + .4 * beat) - .06 * span * span * (1 - beat)) + w * (wide ? .085 : .045) * (1 - span * .88);
      if (w < 0) wy -= (wide ? .07 : .03) * Math.abs(Math.sin(u * 17)) * Math.min(1, -w) * (.3 + span * .7);
      x += (wx - x) * wing; y += (wy - y) * wing;
    }
    return [x, y];
  }
  function makeFlock() {
    var count = small.matches ? 480 : 1150, a = Math.max(holder.clientWidth / Math.max(1, holder.clientHeight), .46);
    var f = { n: count, x: new Float32Array(count), y: new Float32Array(count), vx: new Float32Array(count), vy: new Float32Array(count), data: new Float32Array(count * 18), head: new Int32Array(1024), next: new Int32Array(count) };
    for (var i = 0; i < count; i++) { var o = place(i, a); f.x[i] = o[0] + .02 * Math.sin(i * 91.7); f.y[i] = o[1] + .02 * Math.cos(i * 47.3); f.vx[i] = -.05; f.vy[i] = .02 * Math.sin(i * 12.9); }
    var program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, BIRD_VS)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, BIRD_FS));
    gl.bindAttribLocation(program, 0, 'v'); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    f.program = program; f.buffer = gl.createBuffer(); f.at = {};
    ['uRes', 'uQuiet[0]', 'uCalm', 'uInk', 'uAccent', 'uAlpha'].forEach(function (u) { f.at[u] = gl.getUniformLocation(program, u); });
    return f;
  }
  function stepFlock(f, dt) {
    var a = holder.clientWidth / Math.max(1, holder.clientHeight), cell = .032, H = f.head, N = f.next, n = f.n, i, j;
    H.fill(-1);
    var key = function (cx, cy) { return ((cx * 73856093) ^ (cy * 19349663)) & 1023; };
    for (i = 0; i < n; i++) { var k = key(Math.floor(f.x[i] / cell), Math.floor(f.y[i] / cell)); N[i] = H[k]; H[k] = i; }
    var pulse = (clock * .045) % 1.6 - .3;
    for (i = 0; i < n; i++) {
      var x = f.x[i], y = f.y[i], vx = f.vx[i], vy = f.vy[i], sx = 0, sy = 0, ax = 0, ay = 0, seen = 0;
      var bx = Math.floor(x / cell), by = Math.floor(y / cell);
      for (var dx = -1; dx <= 1 && seen < 7; dx++) for (var dy = -1; dy <= 1 && seen < 7; dy++) {
        for (j = H[key(bx + dx, by + dy)]; j >= 0 && seen < 7; j = N[j]) {
          if (j === i) continue; var ex = f.x[j] - x, ey = f.y[j] - y, d2 = ex * ex + ey * ey;
          if (d2 > cell * cell) continue;
          seen++; ax += f.vx[j]; ay += f.vy[j];
          if (d2 < .0004) { var d = Math.sqrt(d2) + 1e-5, push = 1 - d / .02; sx -= ex / d * push; sy -= ey / d * push; }
        }
      }
      // Wish to be moving toward its place, with a little eddying air; then adjust to the neighbours.
      var own = place(i, a);
      var wantX = (own[0] - x) * 1.1 + .030 * Math.sin(y * 17 + clock * .7 + i * .013), wantY = (own[1] - y) * 1.1 + .030 * Math.sin(x * 15 - clock * .6 + i * .017);
      var fx = (wantX - vx) * 1.7 + sx * .10, fy = (wantY - vy) * 1.7 + sy * .10;
      if (seen) { fx += (ax / seen - vx) * 1.3; fy += (ay / seen - vy) * 1.3; }
      vx += fx * dt; vy += fy * dt;
      var speed = Math.sqrt(vx * vx + vy * vy) || 1e-4, keep = Math.min(.30, Math.max(.025, speed)) / speed;
      f.vx[i] = vx *= keep; f.vy[i] = vy *= keep; f.x[i] = x += vx * dt; f.y[i] = y += vy * dt;
      // Draw: two thin triangles, a swept wing pair that beats.
      var sp = Math.sqrt(vx * vx + vy * vy), ux = vx / sp, uy = vy / sp, depth = (i * .5698402909) % 1, size = (small.matches ? .85 : 1) * (.0028 + .0066 * depth * depth);
      if (i % 89 === 0) size *= 1.9;
      var beat = .35 + .65 * Math.abs(Math.sin(clock * 5.2 + i * 1.7)), o = i * 18, D = f.data;
      var d3 = (x / a + .5) - pulse, lit = Math.abs(d3) < .07 && (i % 5 === 0) ? 1 - Math.abs(d3) / .07 : 0;
      var tone = lit > 0 ? 2 + lit : .25 + .75 * depth; // the far birds are fainter
      for (var side = -1, t = 0; side <= 1; side += 2, t += 9) {
        D[o + t] = x + ux * size; D[o + t + 1] = y + uy * size; D[o + t + 2] = tone;
        D[o + t + 3] = x - ux * size * .55; D[o + t + 4] = y - uy * size * .55; D[o + t + 5] = tone;
        D[o + t + 6] = x - ux * size * 1.15 - uy * side * size * 1.7 * beat; D[o + t + 7] = y - uy * size * 1.15 + ux * side * size * 1.7 * beat; D[o + t + 8] = tone;
      }
    }
  }
  function drawFlock(alpha, calm, step) {
    if (!flock) flock = makeFlock();
    if (step > 0) stepFlock(flock, Math.min(step, 40) / 1000);
    else if (!flock.settled) { for (var i = 0; i < 120; i++) { clock += .033; stepFlock(flock, .033); } flock.settled = true; }
    gl.useProgram(flock.program);
    gl.uniform2f(flock.at.uRes, canvas.width, canvas.height); gl.uniform4fv(flock.at['uQuiet[0]'], rects); gl.uniform1f(flock.at.uCalm, calm);
    var tones = COLOURS.swarm[dark];
    gl.uniform3fv(flock.at.uInk, dark ? hex('#d4d6d0') : hex(tones[2])); gl.uniform3fv(flock.at.uAccent, hex(tones[0])); gl.uniform1f(flock.at.uAlpha, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, flock.buffer); gl.bufferData(gl.ARRAY_BUFFER, flock.data, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, flock.n * 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function paint(key, layer, blend, warp, calm, y, H) {
    var item = programFor(key), at = item.at, tones = COLOURS[key][dark];
    gl.useProgram(item.program);
    gl.uniform2f(at.uRes, canvas.width, canvas.height);
    gl.uniform1f(at.uTime, clock);
    gl.uniform1f(at.uScroll, reduce.matches ? 0 : y / H * 0.55);
    gl.uniform1f(at.uCalm, calm);
    gl.uniform1f(at.uDark, dark);
    gl.uniform3fv(at.uBg, background); gl.uniform3fv(at.uA, hex(tones[0])); gl.uniform3fv(at.uB, hex(tones[1])); gl.uniform3fv(at.uC, hex(tones[2]));
    gl.uniform4fv(at['uQuiet[0]'], rects);
    gl.uniform2f(at.uPointer, pointer[0], pointer[1]);
    gl.uniform1f(at.uLayer, layer); gl.uniform1f(at.uBlend, blend); gl.uniform1f(at.uWarp, warp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw() {
    size();
    var H = window.innerHeight || 1, y = window.scrollY || 0;
    var depth = Math.min(1, y / (H * 0.85));
    var home = document.body.classList.contains('has-env-hero');
    // Full presence in the home hero; a quiet companion everywhere the page is being read.
    var calm = home ? 0.05 + 0.66 * depth : (small.matches ? 0.68 : 0.54) + 0.18 * depth;
    if (!home && longRead) calm = 0.82 + 0.1 * depth; // an essay is for reading; the picture barely stirs behind it
    if (!rects) rects = quietRects();
    var s = stage(), stirring = Math.sin(Math.PI * s.blend);
    var leading = s.blend > 0.5 ? s.next : s.now;
    if (leading !== shown) { shown = leading; root.setAttribute('data-scene', leading); }
    gl.disable(gl.BLEND);
    if (s.blend >= 0.999) { paint(s.next, 0, 1, 0, calm, y, H); if (s.next === 'swarm') drawFlock(1, calm, lastStep); return; }
    paint(s.now, 0, 0, stirring * s.blend * 1.4, calm, y, H);
    if (s.blend > 0.001) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      paint(s.next, 1, s.blend, stirring * (1 - s.blend) * 1.4, calm, y, H);
    }
    // The flock gathers while the page is still the previous picture, and thins as the next one arrives.
    var presence = (s.now === 'swarm' ? 1 - s.blend : 0) + (s.next === 'swarm' ? s.blend : 0);
    if (presence > 0.002) drawFlock(Math.min(1, presence), calm, lastStep); else if (name === 'journey') flock = null;
  }
  var moving = function () { return !paused && !reduce.matches && !document.hidden; };
  var saved = 0, slow = 0, slowFor = 0, stoodDown = false;
  // A machine that cannot draw this (no graphics acceleration, or far too slow) gets the still page, for good.
  function standDown() {
    stoodDown = true; if (raf) cancelAnimationFrame(raf); raf = 0;
    holder.classList.remove('live'); holder.setAttribute('data-governor', 'still');
    var bar = document.querySelector('.env-pause'); if (bar) bar.remove();
    if (!comparing) { var empty = document.querySelector('.env-controls'); if (empty) empty.remove(); }
  }
  function frame(now) {
    raf = 0;
    if (stoodDown) return;
    if (!moving()) { last = 0; lastStep = 0; draw(); return; }
    // Phones are held to 60 frames a second to spare the battery; larger screens run at their own refresh rate.
    if (small.matches && last && now - last < 14) { raf = requestAnimationFrame(frame); return; }
    // One long gap is a hidden tab or a busy moment; several in a row, adding up to seconds, are the machine.
    if (last && now - last > 90) { slow++; slowFor += now - last; if (slow >= 3) quality = LOWEST; if (slow >= 3 && slowFor > 3500) { standDown(); return; } } else { slow = 0; slowFor = 0; }
    var step = last ? Math.min(now - last, 100) : 16.7; last = now; clock += step / 1000;
    var ease = 1 - Math.pow(0.965, step / 33);
    lastStep = step;
    pointer[0] += (aim[0] - pointer[0]) * ease; pointer[1] += (aim[1] - pointer[1]) * ease;
    draw();
    if (now - saved > 1000) { saved = now; try { sessionStorage.setItem('env-travelled', (clock - 21).toFixed(1)); } catch (e) { /* private window */ } }
    if (step > 5) fastest = Math.min(step, fastest * 1.0015);
    var target = small.matches ? Math.max(fastest, 16.6) : fastest;
    cost = cost ? cost + (step - cost) * 0.06 : step; settled++;
    if (settled > 40 && cost > target * 1.22 && quality > LOWEST) { quality = Math.max(LOWEST, quality * 0.85); settled = 0; cost = 0; }
    else if (settled > 240 && cost < target * 1.07 && quality < ceiling()) { quality = Math.min(ceiling(), quality * 1.1); settled = 0; }
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !stoodDown) { last = 0; raf = requestAnimationFrame(frame); } }
  function moved() { rects = null; wake(); }

  function controls() {
    var bar = document.createElement('aside'); bar.className = 'env-controls mono' + (comparing ? ' wide' : ''); bar.setAttribute('aria-label', 'Background controls');
    if (comparing) {
      var label = document.createElement('span'); label.textContent = 'Preview'; bar.appendChild(label);
      ['journey'].concat(Object.keys(NAMES), 'none').forEach(function (key) {
        var link = document.createElement('a'); link.href = location.pathname + '?env=' + key;
        link.textContent = key === 'journey' ? 'All, flowing' : key === 'none' ? 'Still page' : NAMES[key];
        if (key === name) link.setAttribute('aria-current', 'true'); bar.appendChild(link);
      });
    }
    if (name !== 'none' && !reduce.matches) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'env-pause';
      var show = function () { button.textContent = comparing ? (paused ? 'Play' : 'Pause') : (paused ? 'Play motion' : 'Pause motion'); button.setAttribute('aria-pressed', String(paused)); button.setAttribute('aria-label', paused ? 'Play the background motion' : 'Pause the background motion'); };
      button.addEventListener('click', function () { paused = !paused; store('env-paused', paused ? '1' : '0'); show(); wake(); });
      show();
      // Motion can always be stopped. Outside private comparison the control sits quietly in the footer, over nothing.
      var foot = !comparing && document.querySelector('footer.site .wrap');
      if (foot) { button.className += ' mono'; foot.appendChild(button); } else bar.appendChild(button);
    }
    if (bar.childNodes.length) document.body.appendChild(bar);
  }

  controls();
  if (name === 'none') return;
  readColours();
  try {
    build(); programFor(stage().now);
  } catch (error) { holder.setAttribute('data-failed', String(error.message || error).slice(0, 300)); return; }
  // Prepare the others while the page is idle, so no transition has to wait for a compiler.
  if (name === 'journey') ORDER.forEach(function (key, i) { setTimeout(function () { try { programFor(key); } catch (e) { holder.setAttribute('data-failed', String(e.message).slice(0, 300)); } }, 600 + i * 450); });
  blocks = Array.prototype.slice.call(document.querySelectorAll(TEXT)).filter(function (n) { return !n.querySelector('canvas, picture, img'); });
  holder.classList.add('live'); wake();
  addEventListener('scroll', moved, { passive: true });
  addEventListener('resize', moved);
  document.fonts && document.fonts.ready.then(moved);
  addEventListener('load', moved);
  document.addEventListener('visibilitychange', wake);
  reduce.addEventListener && reduce.addEventListener('change', wake);
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') aim = [(e.clientX - innerWidth / 2) / innerHeight, (innerHeight / 2 - e.clientY) / innerHeight]; }, { passive: true });
  new MutationObserver(function () { readColours(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); holder.classList.remove('live'); });
})();
