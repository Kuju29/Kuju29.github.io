(function () {
  "use strict";

  const canvas = document.getElementById("scene");
  const root = document.documentElement;
  const pack = window.KUJU_MODELS;
  const ART = ((document.currentScript && document.currentScript.src) || "js/scene.js").replace(/scene\.js.*$/, "art/");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function stay(reason) {
    root.classList.add("flat");
    console.warn("[KUJU] 3D off:", reason);
  }
  if (!canvas || !pack || !window.THREE) return stay("files missing");
  if (!window.DecompressionStream) return stay("browser too old");
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return stay("no WebGL2");
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return stay("no float buffers");

  const T = THREE;
  const small = Math.min(screen.width, screen.height) < 620 || matchMedia("(pointer: coarse)").matches;
  const V3 = (a, b, c) => new T.Vector3(a, b, c);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
  const SHARP = Math.min(renderer.capabilities.getMaxAnisotropy(), 12);
  renderer.autoClear = false;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  let day = root.dataset.theme === "light" ? 1 : 0;
  let dayGoal = day;
  const U = {
    uDay: { value: day }, uTime: { value: 0 }, uSun: { value: V3(-0.62, 0.42, 0.36).normalize() },
    uShadow: { value: null }, uShadowM: { value: new T.Matrix4() },
    uLamps: { value: [] }, uOn: { value: [] }, uTouch: { value: new T.Vector4(0, -50, 0, 0) }, uWave: { value: -99 }, uEnergy: { value: 0 },
    uPaintN: { value: null }, uPaintD: { value: null }, uPaint: { value: 0 }, uRef: { value: new T.Matrix4() }, uCircuit: { value: null }, uClip: { value: 0 }, uSignA: { value: new T.Vector4(0, 0, 0, 0) }, uSignB: { value: new T.Vector4(0, 0, 0, 0) }, uGlow: { value: 0 }, uTip: { value: 0.3 }, uPour: { value: 0 }, uKick: { value: new T.Vector2(-9, -9) }
  };

  const LIGHT = `
    uniform float uDay; uniform float uTime; uniform float uGlow; uniform vec3 uSun; uniform vec3 uLamps[LAMPS]; uniform float uOn[LAMPS];
    vec3 sunCol(){ return mix(vec3(.26,.33,.62), vec3(1.62,1.30,.88), uDay); }
    vec3 ambient(vec3 n){
      vec3 top = mix(vec3(.105,.125,.300), vec3(.46,.56,.70), uDay);
      vec3 low = mix(vec3(.105,.065,.150), vec3(.50,.45,.42), uDay);
      return mix(low, top, n.y*.5+.5)+vec3(.050,.075,.150)*uGlow*(1.-uDay)*(.45+.55*max(n.y,0.));
    }
    vec3 horizon(){ return mix(vec3(.135,.105,.290), vec3(.66,.84,.90), uDay); }
    const vec3 MOONAT=vec3(-.1919,.4387,-.8778);
    vec3 mist(vec3 c, vec3 p, float d){ float k=exp(-max(p.y,0.)*.95)*smoothstep(18.,70.,d)*mix(.50,.30,uDay); return mix(c, mix(vec3(.160,.120,.320),vec3(.80,.90,.93),uDay), k); }
    vec3 lampLight(vec3 p, vec3 n){
      vec3 s = vec3(0.);
      for(int i=0;i<LAMPS;i++){ vec3 d = uLamps[i]-p; float q = dot(d,d); s += uOn[i]*(max(dot(n,d*inversesqrt(q)),0.)*.8+.2)/(1.+q*1.1); }
      vec3 calm_=vec3(0.); for(int i=0;i<3;i++){ vec3 k=i==0?vec3(15.9,1.35,13.1):(i==1?vec3(17.9,1.35,8.9):vec3(-15.,1.0,8.9)); k-=p; float r=dot(k,k); calm_+=vec3(1.,.50,.17)*(max(dot(n,k*inversesqrt(r)),0.)*.7+.3)*1.5/(1.+r*.55); } return s * vec3(1.85,.80,.27) * mix(2.5,.16,uDay)+calm_*mix(1.,.10,uDay);
    }
    vec3 haze(vec3 c, float d, float k){ k*=mix(.62,.50,uDay); return mix(c, horizon(), 1.-exp(-pow(d*k,1.35))); }`;

  const PAINT = `
    uniform sampler2D uPaintN; uniform sampler2D uPaintD; uniform float uPaint; uniform mat4 uRef;
    vec3 raw(vec3 p, float s, float e){ p=pow(p,vec3(2.2)); float l=dot(p,vec3(.3,.59,.11)); p=clamp(l+(p-l)/s,0.,.985);
      vec3 a=2.51-2.43*p, b=.03-.59*p; return (-b+sqrt(b*b+.56*a*p))/(2.*a)/e; }
    vec3 painted(vec3 c, vec3 p, vec3 add, vec2 shift){
      if(uPaint<.001) return c;
      vec4 q=uRef*vec4(p,1.); vec2 u=q.xy/q.w*.5+.5; vec2 e=min(u,1.-u);
      float m=q.w>0.?smoothstep(0.,.07,min(e.x,e.y))*uPaint:0.; if(m<.001) return c; u+=shift;
      vec3 a=mix(raw(texture2D(uPaintN,u).rgb,1.06,1.12),raw(texture2D(uPaintD,u).rgb,1.22,.78),uDay);
      return mix(c,a+add,m);
    }
    float dark(vec3 p){ float k=1.; for(int i=0;i<4;i++){ vec3 d=p-uLamps[i]; k-=(1.-uOn[i])*exp(-dot(d,d)*1.6)*mix(.86,.45,uDay); } return max(k,.1); }`;

  const NOISE = `
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`;

  const SHADE = small ? 2048 : 4096;
  const SHADOW = `
    uniform sampler2D uShadow; uniform mat4 uShadowM;
    float shade(vec3 p){
      vec4 q = uShadowM*vec4(p,1.); vec3 s=q.xyz*.5+.5;
      if(s.x<.0||s.x>1.||s.y<0.||s.y>1.) return 1.;
      float a=0.; vec2 t=vec2(1./` + SHADE + `.);
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) a+=step(s.z-.0022, texture2D(uShadow, s.xy+vec2(x,y)*t*1.6).r);
      return a/9.;
    }`;

  function material(vs, fs, extra) {
    const o = extra || {};
    return new T.ShaderMaterial(Object.assign({}, o, {
      vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, o.uniforms),
      defines: Object.assign({ LAMPS: U.uLamps.value.length }, o.defines),
      extensions: { derivatives: true }, toneMapped: false
    }));
  }

  async function unpack() {
    const raw = atob(pack.bin);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const B = new Uint8Array(await new Response(stream).arrayBuffer());
    const undo = (at, rows, cols) => {
      const n = rows * cols, o = at[0], out = new Int32Array(n);
      for (let c = 0; c < cols; c++) {
        let a = 0;
        for (let r = 0; r < rows; r++) {
          const k = o + c * rows + r;
          const z = B[k] | (B[k + n] << 8) | (B[k + 2 * n] << 16);
          a += z & 1 ? -((z + 1) >> 1) : z >> 1;
          out[r * cols + c] = a;
        }
      }
      return out;
    };
    const geo = {};
    for (const name in pack.meta.mesh) {
      const m = pack.meta.mesh[name], v = m.v;
      const g = new T.BufferGeometry();
      const q = undo(m.p, v, 3), p = new Float32Array(v * 3);
      for (let i = 0; i < p.length; i++) p[i] = q[i] * m.sc[i % 3] + m.lo[i % 3];
      const w = undo(m.u, v, 2), uv = new Float32Array(v * 2);
      for (let i = 0; i < uv.length; i++) uv[i] = w[i] * m.us[i % 2] + m.ul[i % 2];
      const n = new Int8Array(v * 3), ns = new Int8Array(B.buffer, m.n[0], v * 3);
      const c = new Float32Array(v * 3), x = new Uint8Array(v * 4);
      for (let i = 0; i < v; i++) {
        for (let k = 0; k < 3; k++) {
          n[i * 3 + k] = ns[k * v + i];
          const s = B[m.c[0] + k * v + i] / 255;
          c[i * 3 + k] = s * s;
          x[i * 4 + k] = B[m.c[0] + (k + 3) * v + i];
        }
      }
      g.setAttribute("position", new T.BufferAttribute(p, 3));
      g.setAttribute("uv", new T.BufferAttribute(uv, 2));
      g.setAttribute("normal", new T.BufferAttribute(n, 3, true));
      g.setAttribute("color", new T.BufferAttribute(c, 3));
      g.setAttribute("aX", new T.BufferAttribute(x, 4, true));
      g.setIndex(new T.BufferAttribute(new Uint32Array(undo(m.i, m.t, 1)), 1));
      geo[name] = g;
    }
    return geo;
  }

  function texture(src, opts, half) {
    return new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => {
        let pic = im;
        if (half) { pic = document.createElement("canvas"); pic.width = im.width >> 1; pic.height = im.height >> 1; pic.getContext("2d").drawImage(im, 0, 0, pic.width, pic.height); }
        const t = new T.Texture(pic);
        Object.assign(t, opts);
        t.anisotropy = SHARP;
        t.needsUpdate = true;
        ok(t);
      };
      im.onerror = () => no(new Error("texture"));
      im.src = src;
    });
  }

  function need(name) {
    return new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = ART + name + ".js";
      s.onload = () => {
        const d = window.KUJU_ART && window.KUJU_ART[name];
        if (!d) return no(new Error("picture " + name + " is empty"));
        delete window.KUJU_ART[name];
        ok(d);
      };
      s.onerror = () => no(new Error("picture " + name + " did not load"));
      document.head.appendChild(s);
    });
  }

  const waiting = new Set(), feeds = new Map();
  function soon(name, opts, half) {
    const dot = document.createElement("canvas");
    dot.width = dot.height = 1;
    const t = new T.Texture(dot);
    Object.assign(t, opts);
    t.anisotropy = SHARP;
    t.needsUpdate = true;
    waiting.add(t);
    need(name).then((src) => new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => no(new Error("picture " + name + " is broken"));
      im.src = src;
    })).then((im) => {
      let pic = im;
      if (half) { pic = document.createElement("canvas"); pic.width = im.width >> 1; pic.height = im.height >> 1; pic.getContext("2d").drawImage(im, 0, 0, pic.width, pic.height); }
      t.dispose();
      t.image = pic;
      t.needsUpdate = true;
      waiting.delete(t);
      dirty = true;
      if (!waiting.size) window.dispatchEvent(new Event("kuju:pictures"));
    }).catch((e) => console.error("[KUJU] part of the scene is missing:", e.message));
    return t;
  }
  function held(m) {
    let list = feeds.get(m);
    if (!list) {
      list = (((m.vertexShader || "") + (m.fragmentShader || "")).match(/uniform sampler2D \w+/g) || []).map((n) => m.uniforms && m.uniforms[n.slice(18)]).filter(Boolean);
      if (m.map) list.push({ value: m.map });
      feeds.set(m, list);
    }
    return list.some((u) => waiting.has(u.value));
  }

  function paint(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = SHARP;
    return t;
  }

  const PAPER = [
    "varying vec3 vN; varying vec3 vC; varying vec3 vQ; attribute vec3 color; void main(){ vN=normalize(normalMatrix*normal); vC=color; vQ=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    `varying vec3 vN; varying vec3 vC; varying vec3 vQ; uniform float uDay; uniform float uGlow;
     void main(){ vec3 n=normalize(vN); float f=clamp(n.z,0.,1.);
       float core=exp(-dot(vec2(vQ.y+.10,0.),vec2(vQ.y+.10,0.))*1.5)*pow(f,.8);
       vec3 deep=vC*vC*vC, warm=mix(vC,vec3(1.,.90,.70),.55);
       float fb=fract(sin(dot(floor(vQ.xy*vec2(26.,190.)),vec2(12.9,78.2)))*43758.5)*.5+fract(sin(dot(floor(vQ.xy*vec2(210.,34.)),vec2(39.3,11.1)))*24634.6)*.5; float paper=.93+.14*fb; vec3 night=paper*mix(deep*.95,warm*1.42,smoothstep(.0,.80,core))*(.84+.16*smoothstep(-.25,.45,n.y+f*.4));
       vec3 dayc=paper*mix(vC*vC,vC,.6)*(.52+.42*f+.16*n.y)+warm*core*.20;
       vec3 c=mix(night*uGlow,dayc*mix(1.,uGlow,.35),uDay);
       gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`
  ];
  const HALO = `varying vec2 vUv; uniform vec3 uTint; uniform float uGlow; uniform float uDay;
    void main(){ float d=length(vUv-.5)*2.; float a=pow(max(1.-d,0.),2.6)*.80*uGlow*mix(1.,.16,uDay); gl_FragColor=vec4(uTint*a,a*.25); }`;

  const GLASS = [
    "varying vec3 vN; varying vec3 vQ; void main(){ vN=normalize(normalMatrix*normal); vQ=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    `varying vec3 vN; varying vec3 vQ; uniform vec3 uTint; uniform float uDay; uniform float uSwing;
     float pane(vec2 p, vec2 c, vec2 h){ vec2 d=abs(p-c)-h; return (1.-smoothstep(-.03,.03,d.x))*(1.-smoothstep(-.03,.03,d.y)); }
     void main(){ vec3 n=normalize(vN); if(n.z<0.) n=-n; float f=1.-n.z; float rim=pow(f,2.6), low=smoothstep(.27,-.21,vQ.y);
       vec2 p=n.xy+vec2(uSwing*.5,0.); vec3 air=mix(mix(vec3(.10,.11,.26),vec3(.98,.62,.72),smoothstep(-.6,.95,n.y)),mix(vec3(.62,.52,.62),vec3(.93,.97,1.05),smoothstep(-.6,.8,n.y)),uDay);
       vec3 deep=uTint*uTint;
       #ifdef INNER
         vec3 c=mix(deep,uTint,.4)*(.55+.4*uDay)+air*rim*.25; float a=.10+.22*low+.40*rim;
       #else
         float bend=exp(-pow((f-.74)*7.,2.)), swirl=.5+.5*sin(vQ.y*46.+sin(vQ.x*13.)*1.6);
         vec3 c=mix(mix(uTint,vec3(1.),.22),deep,smoothstep(.55,1.,f))*(.80+.16*uDay)*mix(1.,.82,low)+air*(.10+.62*rim)+uTint*bend*.20*max(n.x*.5-n.y,0.);
         float w=pane(p,vec2(-.40,.47),vec2(.17,.19)); w*=1.-.75*pane(p,vec2(-.40,.47),vec2(.012,.5))-.75*pane(p,vec2(-.40,.47),vec2(.5,.012)); w=clamp(w,0.,1.);
         float s=smoothstep(.955,.985,dot(n,normalize(vec3(.52,.34,.78)))), arc=smoothstep(.80,.90,f)*(1.-smoothstep(.93,.99,f))*smoothstep(.25,.85,dot(normalize(n.xy+1e-4),normalize(vec2(.75,-.65))));
         float shine=w*.80+s*.55+arc*.55; c+=vec3(1.,.98,.95)*shine;
         float a=clamp(.38+.24*low+.04*swirl*low+.52*rim+shine*.7,0.,.96);
       #endif
       gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),a); }`
  ];

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(44, 1, 0.2, 900);
  const mirrorCam = new T.PerspectiveCamera();
  const solid = [];

  const RELIEF = `
    vec3 relief(vec3 n, vec3 p, vec2 uv, vec2 t){
      vec3 a=dFdx(p), b=dFdy(p); vec2 c=dFdx(uv), e=dFdy(uv);
      vec3 q=cross(b,n), r=cross(n,a); vec3 T0=q*c.x+r*e.x, B0=q*c.y+r*e.y;
      float m=max(dot(T0,T0),dot(B0,B0)); if(m<1e-12) return n;
      float k=inversesqrt(m); return normalize(n+T0*k*t.x+B0*k*t.y);
    }`;

  const FLOW = `
    vec3 hue(float t){
      t=fract(t)*6.; float f=smoothstep(.15,.85,fract(t));
      vec3 gold=vec3(1.,.42,.03), rose=vec3(1.,.06,.30), violet=vec3(.40,.10,1.), sky=vec3(.02,.32,1.), aqua=vec3(.01,.80,.52), lime=vec3(.28,.86,.05);
      if(t<1.) return mix(gold,rose,f); if(t<2.) return mix(rose,violet,f); if(t<3.) return mix(violet,sky,f);
      if(t<4.) return mix(sky,aqua,f); if(t<5.) return mix(aqua,lime,f); return mix(lime,gold,f);
    }
    vec3 flow(float s, float id, float keep){
      float u=uTime*.85+fract(id*.381)*6.-s, v=uTime*.55+fract(id*.618+.3)*9.-s;
      float b=mod(u,6.), c=mod(v,9.);
      vec3 p=hue(floor(u/6.)*.381+id*.29), q=hue(floor(v/9.)*.618+id*.17+.4);
      float at=mod(uTime*1.7,46.)-13., lag=at-s;
      float surge=exp(-max(lag,0.)*.40)*smoothstep(-.9,.1,lag)*(1.-smoothstep(14.,22.,at));
      vec3 rest=hue(id*.23+s*.03-uTime*.01);
      return rest*keep
        + mix(p,vec3(1.),.20)*(exp(-b*5.)+smoothstep(5.8,6.,b))*2.6 + p*exp(-b*1.05)*1.9
        + mix(q,vec3(1.),.12)*(exp(-c*5.)+smoothstep(8.8,9.,c))*1.8 + q*exp(-c*1.4)*1.3
        + hue(id*.23+uTime*.03)*surge*1.9;
    }`;
  function byKind(g) {
    const x = g.attributes.aX.array, from = g.index.array, to = new Uint32Array(from.length), size = new Map(), at = new Map();
    for (let i = 0; i < from.length; i += 3) { const k = x[from[i] * 4 + 2]; size.set(k, (size.get(k) || 0) + 3); }
    const kinds = Array.from(size.keys()).sort((a, b) => a - b);
    let n = 0;
    g.clearGroups();
    kinds.forEach((k, m) => { at.set(k, n); g.addGroup(n, size.get(k), m); n += size.get(k); });
    for (let i = 0; i < from.length; i += 3) { const k = x[from[i] * 4 + 2], o = at.get(k); to[o] = from[i]; to[o + 1] = from[i + 1]; to[o + 2] = from[i + 2]; at.set(k, o + 3); }
    g.setIndex(new T.BufferAttribute(to, 1));
    return kinds;
  }

  function buildWorld(geo) {
    const wv = `
      attribute vec4 aX; attribute vec3 color; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vX; varying vec2 vUv;
      void main(){ vP=position; vN=normal; vC=color; vX=aX; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
    const wf = LIGHT + NOISE + SHADOW + PAINT + RELIEF + FLOW + `
      uniform sampler2D uWood; uniform sampler2D uBark; uniform sampler2D uBarkN; uniform sampler2D uStone; uniform sampler2D uTile; uniform sampler2D uRock;
      vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.012523; }
      varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vX; varying vec2 vUv;
      uniform sampler2D uCircuit; uniform float uWave; uniform float uEnergy; uniform float uClip;
      void main(){
        if(uClip>.5 && vP.y<.01) discard;
        float kind=floor(vX.z*255.+.5), gloss=vX.y, ao=vX.x;
        vec3 n=normalize(vN); vec3 V=normalize(cameraPosition-vP); float d=distance(cameraPosition,vP);
        vec3 base=vC; vec3 glow=vec3(0.); vec3 live=vec3(0.);
        vec2 tp = abs(n.y)>.6 ? vP.xz : (abs(n.x)>.6 ? vP.zy : vP.xy);
#if KIND==1
        {
          vec2 bu=vec2(vUv.x,vUv.y*.92); vec3 bc=texture2D(uBark,bu).rgb, bn=texture2D(uBarkN,bu).rgb;
          float big=fbm(vUv*vec2(1.,.55)+4.);
          float bl=dot(bc,vec3(.33)); base=lin(bc)*mix(vec3(.66,.58,.62),vec3(1.34,1.22,1.10),big); base=mix(base,vec3(.150,.230,.045)*(.35+bl*1.7),smoothstep(.42,.80,n.y*.75+big*.75-.22+smoothstep(2.2,.0,vP.y)*.16)*.80);
          { vec2 e=vec2(.006,0.); float bx=dot(texture2D(uBark,bu+e.xy).rgb,vec3(.33)), by=dot(texture2D(uBark,bu+e.yx).rgb,vec3(.33)); n=relief(n,vP,bu,clamp(vec2(bl-bx,bl-by)*5.,-1.,1.)*.75); } ao=mix(.45,1.05,ao); gloss=.10;
          vec3 k=texture2D(uCircuit, vec2(vUv.x,vUv.y*.42)).rgb;
          vec3 fl=flow(vUv.y,floor(texture2D(uCircuit,vec2(vUv.x,vUv.y*.42),-8.).g*12.75+.5),.30); float line=k.r+k.b*k.b*.42;
          float wave=exp(-pow((vUv.y-uWave)*1.1,2.));
          float grow=smoothstep(0.,1.5,uEnergy*22.-vUv.y);
          vec3 tone=mix(vec3(1.,.42,.22), vec3(1.,.30,.52), smoothstep(1.5,9.,vUv.y));
          glow=grow*(line*fl*mix(.95,.40,uDay)+k.r*tone*wave*4.);
          live=grow*(line*fl*mix(.42,.24,uDay)+k.r*tone*wave*5.);
          base=mix(base,base*.55,k.r);
        }
#elif KIND==0
        {
          if(vC.r>vC.g*1.2 && vC.r<.2){
            vec2 bu=vUv*vec2(2.,2.); vec3 bc=texture2D(uBark,bu).rgb, bn=texture2D(uBarkN,bu).rgb; float big=fbm(vUv*vec2(2.,1.4)+9.);
            vec2 q=vUv*vec2(14.,9.5)+(vec2(vn(vUv*13.),vn(vUv*13.+7.))-.5)*.7, ci=floor(q), cf=fract(q); float m1=9., m2=9., id=0.;
            for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=vec2(float(x),float(y)), c=ci+g; c.x=mod(c.x,14.); vec2 o=g+vec2(h21(c+3.),h21(c+17.))*.8+.1-cf; float k=dot(o,o); if(k<m1){ m2=m1; m1=k; id=h21(c+41.); } else if(k<m2) m2=k; }
            float plate=smoothstep(.02,.30,sqrt(m2)-sqrt(m1)), rough_=.55+bn.b*.75;
            base=mix(vec3(.040,.022,.020),mix(vec3(.300,.150,.080),vec3(.230,.165,.130),id*.7+big*.4)*(.65+.6*id),plate)*rough_*(.75+bc.r); base=mix(base,vec3(.070,.100,.035)*(.5+plate),smoothstep(.5,.95,n.y*.7+big*.8-.2)*.6);
            n=relief(n,vP,bu,(bn.rg*2.-1.)*1.2); n=normalize(n+(vec3(id,fract(id*7.),fract(id*13.))-.5)*.35*plate); ao*=mix(.45,1.1,plate); gloss=.10;
          } else base*=.74+.30*vn(vP.xy*vec2(62.,7.)+vP.z*31.)+.24*vn(vP.xz*14.+vP.y*5.);
        }
#elif KIND==12
        {
          float strand=.5+.5*cos(vUv.x*6.28318), near=1.-smoothstep(.3,1.1,fwidth(vP.x*90.+vP.y*90.));
          float lie=length(vUv)>0.?vUv.x*17.+vUv.y*7.:atan(n.x,n.z)*9.; float along=length(vUv)>0.?vUv.y*3.:vP.y*3.;
          float fib=mix(.5,vn(vec2(lie,along))*.6+vn(vec2(lie*2.7,along*2.3))*.4,near);
          base*=(.42+1.10*fib)*(length(vUv)>0.?mix(1.05,.45,smoothstep(.35,1.,strand)):1.); base=mix(base,vec3(.30,.27,.19),smoothstep(.55,.85,fbm(vP.xy*2.3+vP.z))*.4); n=normalize(n+vec3(fib-.5,(fib-.5)*.4,.0)*.7*near); gloss=.22;
        }
#elif KIND==13
        {
          base*=.84+.13*vn(vP.xy*vec2(70.,24.)+vP.z*50.)+.10*vn(vP.xy*9.); if(dot(n,V)<0.) n=-n; base*=1.+pow(max(dot(-V,uSun),0.),2.)*.5*uDay;
        }
#elif KIND==2
        {
          float cell=h21(floor(vP.xz*.52));
          float fib=vn(tp*vec2(7.,70.))*.5+vn(tp*vec2(60.,9.))*.5; float hot=exp(-pow((vP.y-1.55)*.75,2.)); float room=vn(vP.xz*.9+4.);
          glow=mix(vec3(1.,.50,.17),vec3(1.,.72,.38),hot*.8+.1)*1.35*mix((.62+cell*.45)*(.40+.95*hot)*(.65+.7*room)*(.86+.28*fib),.0,uDay)+vec3(.62,.54,.40)*(.78+.30*hot)*(.90+.18*fib)*uDay; base*=.6;
        }
#elif KIND==3
        {
          float f=.93+.07*sin(uTime*2.3+vP.x*3.+vP.z); float on=1.;
          for(int i=0;i<LAMPS;i++) if(distance(uLamps[i],vP)<.6) on=uOn[i];
          float hung=step(1.75,vP.y), ribs=.62+.38*smoothstep(-.55,.75,sin(vP.y*122.)), round_=.42+.72*pow(abs(dot(n,V)),1.3);
          glow=mix(vec3(1.,.47,.15)*mix(6.4,2.2,uDay),vec3(1.,.60,.27)*mix(2.7,.50,uDay)*ribs*round_,hung)*f*mix(.012,1.,on); base=mix(base,vec3(.62,.52,.40)*ribs,hung*uDay);
        }
#elif KIND==4
        {
          float wall=1.-smoothstep(.12,.34,abs(n.y)); vec3 tt=texture2D(uTile,vUv).rgb; if(dot(vUv,vUv)<1e-7){ ao=mix(.55,1.,ao); vec3 st=texture2D(uStone,tp*1.1).rgb; tt=vec3(st.rg,.30+st.b*.42); base*=.80+.45*fbm(tp*4.); n=relief(n,vP,tp,(st.rg*2.-1.)*.55); } base*=pow(tt.b*2.,1.55)*mix(1.42,1.15,uDay)*(.70+.60*h21(floor(vUv*13.+vec2(0.,.0)))); n=relief(n,vP,vUv,(tt.rg*2.-1.)*vec2(.55,.8)); gloss*=.8+.5*tt.b; { float tl=clamp(dot(base,vec3(.33))*5.2,0.,1.6); base=mix(vec3(.040,.062,.118),vec3(.215,.300,.440),tl*.72)*(.70+.45*tl); base=mix(base,vec3(.120,.200,.120)*(.5+tl*.6),smoothstep(.60,.80,fbm(vP.xz*.9))*.55*(1.-wall)); } { float row=vP.y*11.5, r=fract(row), j=fract((vP.x+vP.z*.4)*2.2+.5*mod(floor(row),2.)); float fade=1.-smoothstep(.25,.8,fwidth(row)); base*=mix(1.,(.46+.80*smoothstep(.0,.30,r)*(1.-.55*smoothstep(.72,1.,r)))*(1.-.45*smoothstep(.965,.99,j)),wall*fade); }
        }
#elif KIND==5
        {
          if(vC.g>.36){
            vec3 pl=texture2D(uStone,tp*.42).rgb; float st=fbm(tp*1.3+3.), drip=vn(vec2(tp.x*5.,tp.y*.55));
            ao=mix(.60,1.,ao); float chip=smoothstep(.66,.74,fbm(tp*2.1+11.)+.10*vn(tp*24.)), hair=smoothstep(.018,.0,abs(fbm(tp*.9+31.)-.5))*smoothstep(.45,.7,vn(tp*.6+3.)), straw=smoothstep(.80,.93,vn(tp*mat2(.8,.6,-.6,.8)*vec2(9.,70.))); base=vec3(.80,.72,.58)*(.80+.28*st)*(.80+pl.b*.36); base=mix(base,vec3(.52,.40,.28)*(.7+pl.b*.6),chip*.35); base*=1.-hair*.22; base+=vec3(.10,.08,.04)*straw*(1.-chip); base*=mix(.62,1.,smoothstep(.2,1.3,vP.y+drip*.7-.2)); n=relief(n,vP,tp,(pl.rg*2.-1.)*.25);
          } else {
            vec2 wu=vUv; if(dot(vUv,vUv)<1e-7) wu=vec2(vP.y*.55,atan(dot(n.xz,vec2(.87,.49)),dot(n.xz,vec2(-.49,.87)))/6.28318); vec3 wd=lin(texture2D(uWood,wu*vec2(.55,.9)).rgb); float g=clamp(wd.g*2.4,0.,1.2); float ga=1.-smoothstep(.25,.9,fwidth(wu.y*70.)), gb=1.-smoothstep(.25,.9,fwidth(wu.y*190.)); float grain=mix(.5,vn(vec2(wu.x*3.,wu.y*70.)),ga), fine=mix(.5,vn(vec2(wu.x*9.,wu.y*190.)),gb);
            float wear=fbm(wu*vec2(1.2,3.)+7.); bool red=vC.r>.36&&vC.g<.12;
            float peel=red?smoothstep(.60,.70,wear+.22*(grain-.5)+.16*smoothstep(.55,.0,vP.y)):0.; float deepW=clamp(dot(vC,vec3(.33))*7.,.0,1.); base=red?mix(vec3(.62,.085,.045)*mix(.78,1.12,smoothstep(.25,.62,wear))*(.72+.40*g),vec3(.30,.17,.09)*(.5+.7*g),peel*.45):wd*mix(vec3(.30,.30,.50),vec3(.66,.72,1.1),deepW)*(.74+.5*wear);
            base*=.88+.16*grain+.08*fine; n=relief(n,vP,wu,vec2(0.,(grain-.5)*.20)); gloss*=(.55+.8*g)*(1.-peel*.7);
          }
        }
#elif KIND==9
        {
          float y=vUv.y/.43, f=fract(y), id=floor(y), tone=h21(floor(vP.xz*1.7)+2.); float a=vUv.x*6.28318;
          float fib=vn(vec2(vUv.x*46.,vUv.y*2.2))*.55+vn(vec2(vUv.x*120.,vUv.y*5.))*.45;
          base=mix(vec3(.17,.33,.055),vec3(.42,.44,.10),tone*.75)*(.74+.42*fib)*(.86+.28*h21(vec2(id,tone*9.)));
          base=mix(base,vec3(.50,.54,.42),smoothstep(.16,.02,1.-f)*.55); float ring=smoothstep(.045,.012,f)+smoothstep(.975,.992,f); base=mix(base,vec3(.10,.085,.035),clamp(ring,0.,1.)*.75);
          base=mix(base,vec3(.30,.22,.09),smoothstep(.62,.85,vn(vec2(vUv.x*5.+id*3.,vUv.y*1.3)))*.35); base*=mix(.45,1.,smoothstep(0.,1.2,vP.y)); gloss=.62;
        }
#elif KIND==10
        {
          float v1=vn(vP.xz*2.1+vP.y), v2=vn(vP.xz*9.+vP.y*7.); base*=mix(.55,1.45,v1)*(.8+.4*v2); base=mix(base,vec3(.46,.42,.10),smoothstep(.70,.88,v2)*.5); if(dot(n,V)<0.) n=-n;
          base*=1.+pow(max(dot(-V,uSun),0.),2.)*1.4*uDay; base+=vec3(.05,.09,.02)*.5*(1.-uDay);
        }
#elif KIND==11
        {
          float fib=vn(vec2(atan(vP.x*31.,vP.z*29.)*8.,vP.y*3.))*.5+vn(vP.xy*vec2(90.,7.))*.5; base*=.70+.55*fib; float r=fract(vP.y/.26); base*=1.-.45*(smoothstep(.06,.015,r)+smoothstep(.96,.99,r));
        }
#elif KIND==6
        {
          float f=fbm(tp*3.1), f2=fbm(tp*7.3+9.); vec3 rk=lin(texture2D(uRock,tp*.62+vec2(vP.z,vP.x)*.17).rgb); float rl=dot(rk,vec3(.3,.59,.11));
          float facet=floor((f*.7+f2*.3)*7.)/7.; base=mix(vec3(.205,.200,.245),vec3(.520,.480,.420),clamp(facet*1.1+n.y*.30,0.,1.))*(.78+rl*1.0);
          n=normalize(n+(vec3(vn(tp*4.),vn(tp*4.+5.),vn(tp*4.+9.))-.5)*.45); gloss=.10;
          float ms=smoothstep(.52,.66,n.y*.40+f*1.05-.20+(f2-.5)*.45); base=mix(base,mix(vec3(.130,.220,.035),vec3(.330,.430,.085),f2*1.2)*(.75+.5*n.y),ms*.88);
          if(vP.z>-1.&&vP.z<11.&&((vP.x>-16.&&vP.x<-4.)||(vP.x>5.&&vP.x<15.5&&vP.z>3.6))){ float wl=smoothstep(.13,.03,vP.y+vn(vP.xz*7.)*.05); base*=1.-wl*.55; gloss=mix(gloss,1.,wl); }
        }
#endif
        float sh=shade(vP+n*.05);
        float nl=max(dot(n,uSun),0.);
        ao=mix(.30,1.,ao); vec3 c=base*(ambient(n)*ao*1.10+sunCol()*smoothstep(.0,.85,nl)*sh+lampLight(vP,n)*(.35+.65*ao));
        vec3 H=normalize(uSun+V);
        c+=sunCol()*sh*pow(max(dot(n,H),0.),mix(8.,60.,gloss))*gloss*.32;
        c+=horizon()*pow(1.-max(dot(n,V),0.),4.)*(.05+gloss*.30)*ao*sh;
        c+=glow;
        c=mist(haze(c,d,.0115),vP,d);
        c=painted(c,vP,live,vec2(0.))*mix(1.,dark(vP),uPaint);
        gl_FragColor=vec4(c,1.);
      }`;
    const near = new T.Mesh(geo.near, byKind(geo.near).map((k) => material(wv, wf, { side: T.DoubleSide, defines: { KIND: k } })));
    near.frustumCulled = false;
    near.renderOrder = 1;
    scene.add(near);
    solid.push(near);

    const sky = new T.Mesh(new T.SphereBufferGeometry(600, 32, 20), material(
      `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      LIGHT + NOISE + PAINT + `
      varying vec3 vD; uniform sampler2D uSkyN; uniform sampler2D uSkyD; uniform sampler2D uHills;
      vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.012523; }
      void main(){
        vec3 d=normalize(vD); float az=atan(d.x,-d.z), up=asin(clamp(d.y,-1.,1.)); float h=max(d.y,0.), night=1.-uDay;
        vec2 u=vec2(az/1.5708+.455+uTime*.00016,up/.62); float v=clamp(u.y>.985?1.97-u.y:u.y,.004,.985), over=smoothstep(.62,1.30,u.y);
        vec3 c=mix(lin(texture2D(uSkyN,vec2(u.x,v)).rgb)*1.12,lin(texture2D(uSkyD,vec2(u.x,v)).rgb)*vec3(1.05,1.06,1.03),uDay);
        c=mix(c,mix(vec3(.018,.018,.075),vec3(.040,.205,.520),uDay),over);
        c=mix(c,mix(vec3(.330,.200,.440),vec3(.72,.90,.93),uDay),smoothstep(.16,.0,up)*mix(.45,.55,uDay));
        float cloud=smoothstep(.16,.42,dot(c,vec3(.5,.4,.1)));
        vec3 m=normalize(vec3(-.192,.439,-.878)); vec3 fw=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); float df=dot(d,fw), mf=dot(m,fw); vec3 off=d/max(df,.05)-m/max(mf,.05); float md=df>.05&&mf>.05?max(1.-.5*dot(off,off),0.):0.;
        float disc=smoothstep(.99905,.99922,md);
        vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), upv=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 mo=vec2(dot(off,rt),dot(off,upv))/.0395;
        float crater=0.;
        if(disc>.0){
          float bulge=sqrt(max(1.-dot(mo,mo),0.)); vec2 ms=mo/(.55+.45*bulge);
          float sea=smoothstep(.46,.66,vn(ms*2.1+3.3)*.62+vn(ms*4.6+8.)*.28+vn(ms*11.)*.12); crater=sea*.40+vn(ms*17.)*.09;
          for(int i=0;i<7;i++){ float q=float(i); vec2 at=vec2(h21(vec2(q,3.7)),h21(vec2(q,9.1)))*1.5-.75; float r=.07+.12*h21(vec2(q,5.5)); float e=length(ms-at)/r; crater+=.20*smoothstep(1.,.75,e)-.16*exp(-pow((e-1.08)*5.,2.)); crater-=.05*smoothstep(3.6,1.2,e)*step(1.1,e); }
          crater=clamp(crater+(1.-bulge)*.30,-.12,.85);
        }
        c+=vec3(1.25,1.08,.92)*(disc*(1.02-crater*.98)+pow(max(md,0.),1400.)*.40+pow(max(md,0.),90.)*.10)*night;
        c+=vec3(1.3,1.12,.80)*(smoothstep(.99935,.99955,md)*.9+pow(max(md,0.),900.)*.50+pow(max(md,0.),60.)*.14)*uDay;
        vec2 g=vec2(az*56.,up*56.); vec2 id=floor(g); float r=h21(id);
        float st=step(.955,r)*smoothstep(mix(.07,.15,fract(r*77.)),.0,length(fract(g)-.5))*(.50+.50*sin(uTime*(1.+r*2.)+r*90.))*(.35+fract(r*131.));
        c+=vec3(.9,.95,1.1)*st*night*smoothstep(.16,.42,up)*(1.-disc)*(1.-cloud);
        vec2 k=vec2(az/1.5708+.30,up/.225+.105); vec4 q=texture2D(uHills,vec2(k.x,min(k.y,.995))); q.a*=smoothstep(.995,.97,k.y);
        if(q.a>.003){
          vec3 p=lin(q.rgb); float l=dot(p,vec3(.3,.59,.11)), rosy=smoothstep(.03,.16,p.r-p.g), high=clamp((k.y-.10)/.80,0.,1.);
          vec3 dayH=mix(p*1.12,horizon(),.10+.20*high); vec3 nightH=mix(vec3(.022,.026,.095),vec3(.235,.205,.480),smoothstep(.02,.50,l))+vec3(.20,.07,.19)*rosy*l; nightH=mix(nightH,vec3(.115,.085,.255),.30+.35*high);
          vec2 w=vec2(k.x*150.,k.y*64.), wi=floor(w); float wr=h21(wi+5.), near=smoothstep(.09,.115,k.y)*smoothstep(.235,.15,k.y); float dot_=step(.74,wr)*exp(-dot((fract(w)-.5)*vec2(3.2,3.6),(fract(w)-.5)*vec2(3.2,3.6))*2.2);
          nightH+=vec3(3.2,1.45,.42)*dot_*near*(.7+.5*fract(wr*57.));
          c=mix(c,mix(nightH,dayH,uDay),q.a);
        }
        c=mix(c,mix(vec3(.185,.140,.340),vec3(.74,.89,.93),uDay),exp(-max(up,0.)*46.)*.80);
        gl_FragColor=vec4(c,1.);
      }`, { side: T.BackSide, depthWrite: false, depthTest: true }));
    sky.frustumCulled = false;
    sky.renderOrder = 4;
    sky.material.userData.first = true;
    scene.add(sky);
  }

  const NEON = `
    float neon(float x, float t){ float k=t-x*.55; if(k<0.) return .10; if(k>.9) return 1.; return mix(.12,1.,step(.42,fract(k*5.3+x*3.))*step(.12,k)); }`;
  const signs = {};
  function buildSigns(geo) {
    ["th", "en"].forEach((lang) => [0, 1].forEach((i) => {
      const s = pack.meta.signs[lang + i];
      const m = new T.Mesh(geo["sign_" + lang + i], material(`
        attribute vec4 aX; attribute vec3 color; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vX;
        void main(){ vP=position; vN=normal; vC=color; vX=aX; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        LIGHT + NEON + SHADOW + `
        varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vX; uniform float uClip; uniform vec2 uKick; uniform vec3 uAt;
        void main(){
          if(uClip>.5 && vP.y<.012) discard;
          vec3 n=normalize(vN), V=normalize(cameraPosition-vP); if(dot(n,V)<0.) n=-n;
          float on=neon((vP.x-uAt.x)/uAt.y*.5+.5, uTime-(uAt.z>.5?uKick.y:uKick.x));
          vec3 c=vC*(ambient(n)*vX.x*1.2+sunCol()*max(dot(n,uSun),0.)*shade(vP+n*.05)+lampLight(vP,n)*(.4+.6*vX.x));
          c+=horizon()*pow(1.-max(dot(n,V),0.),4.)*.4*vX.y;
          if(vX.z*255.>14.5) c=mix(vC*.06+mix(vC,vec3(1.,.90,.80),.20)*2.5*on, pow(vC,vec3(2.1))*vec3(.62,.50,.60)*(.55+.75*max(dot(n,uSun),0.)+.25*on), uDay);
          gl_FragColor=vec4(c,1.+uClip);
        }`, { uniforms: { uAt: { value: V3(s[0], s[2], i) } }, side: T.DoubleSide }));
      m.frustumCulled = false;
      m.visible = false;
      m.userData.at = V3(s[0], 0.24, s[1]);
      m.userData.half = s[2];
      scene.add(m);
      signs[lang + i] = m;
    }));
    showSigns();
  }

  function showSigns() {
    const lang = root.lang === "th" ? "th" : "en", wide = W > 900;
    for (const k in signs) signs[k].visible = wide && k.slice(0, 2) === lang;
    [U.uSignA, U.uSignB].forEach((u, i) => { const s = pack.meta.signs[lang + i]; u.value.set(s[0], s[1], s[2], wide ? 1 : 0); });
  }

  const KOI = 11, DROPS = 14;
  const koi = [], drops = [];
  const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
  function pondAt(x, z) {
    const ell = (cx, cz, rx, rz) => (Math.hypot((x - cx) / rx, (z - cz) / rz) - 1) * Math.min(rx, rz);
    let d = smin(smin(ell(-7.9, 2.35, 2.35, 1.75), ell(-11.3, 6.7, 3.3, 2.5), 0.9), ell(-11.1, 3.7, 1.6, 1.7), 0.9);
    const w = 0.09 * Math.sin(x * 1.9 + z * 1.1) + 0.07 * Math.sin(z * 2.7 - x * 0.8);
    return Math.min(-smin(-d - w, Math.hypot(x + 9.75, z - 4.25) - 0.80, 0.35), smin(ell(8.5, 6.0, 2.35, 1.6), ell(11.9, 7.8, 2.4, 1.9), 0.9) + w);
  }
  const PADS = [[-9.15, 1.75, 0.30], [-9.62, 2.05, 0.21], [-8.78, 1.42, 0.19], [-12.7, 6.5, 0.36], [-12.15, 6.95, 0.25], [-13.2, 6.95, 0.28], [-12.95, 5.95, 0.20], [-10.6, 8.1, 0.32], [-10.05, 7.75, 0.22], [-6.25, 2.75, 0.24], [-6.62, 3.12, 0.17], [-11.0, 3.0, 0.22], [9.3, 5.35, 0.31], [9.85, 5.62, 0.20], [8.75, 5.05, 0.18], [12.9, 7.2, 0.34], [12.4, 6.75, 0.22], [7.0, 6.35, 0.23]];
  function drop(x, z, amp) {
    let i = 0;
    drops.forEach((d, k) => { if (d.w * Math.exp(-d.z) < drops[i].w * Math.exp(-drops[i].z)) i = k; });
    drops[i].set(x, z, 0, amp);
  }
  function swimKoi(dt) {
    koi.forEach((f, i) => {
      f.wait -= dt;
      if (f.wait <= 0) {
        for (let k = 0; k < 12; k++) {
          const a = f.h + (Math.random() - 0.5) * 3.4, r = 1 + Math.random() * 2.6, x = f.at.x + Math.cos(a) * r, z = f.at.y + Math.sin(a) * r;
          if (pondAt(x, z) < -0.42) { f.tx = x; f.tz = z; break; }
        }
        f.wait = 2.5 + Math.random() * 4;
      }
      drops.forEach((d) => { if (d.w > 0.7 && d.z < 0.25 && Math.hypot(d.x - f.at.x, d.y - f.at.y) < 1.5) { f.h += Math.sign(Math.sin(Math.atan2(f.at.y - d.y, f.at.x - d.x) - f.h)) * dt * 9; f.rush = 1; f.wait = Math.min(f.wait, 0.5); } });
      f.rush = Math.max(0, f.rush - dt * 0.7);
      let want = Math.atan2(f.tz - f.at.y, f.tx - f.at.x);
      const ahead = pondAt(f.at.x + Math.cos(f.h) * 0.5, f.at.y + Math.sin(f.h) * 0.5);
      if (ahead > -0.30) {
        const e = 0.05, gx = pondAt(f.at.x + e, f.at.y) - pondAt(f.at.x - e, f.at.y), gz = pondAt(f.at.x, f.at.y + e) - pondAt(f.at.x, f.at.y - e);
        want = Math.atan2(-gz, -gx);
      }
      let turn = Math.atan2(Math.sin(want - f.h), Math.cos(want - f.h));
      f.h += clamp(turn, -1, 1) * dt * (1.1 + f.rush * 3);
      const v = (0.16 + 0.10 * Math.sin(U.uTime.value * 0.5 + i * 2) + f.rush * 0.9) * (1 - Math.min(0.5, Math.abs(turn) * 0.2));
      const nx = f.at.x + Math.cos(f.h) * v * dt, nz = f.at.y + Math.sin(f.h) * v * dt;
      if (pondAt(nx, nz) < -0.22) { f.at.x = nx; f.at.y = nz; }
      f.swim += dt * (3.2 + v * 9);
      f.at.z = f.h; f.at.w = f.swim;
    });
  }
  function stirPond(dt) {
    drops.forEach((d) => { d.z += dt; });
    if (calm) return;
    swimKoi(dt);
    if (Math.random() < dt * 0.35) { const f = koi[Math.floor(Math.random() * KOI)]; drop(f.at.x + Math.cos(f.h) * 0.2, f.at.y + Math.sin(f.h) * 0.2, 0.35); }
    const beat = U.uTime.value % 8.5, tip = beat < 6.9 ? 0 : beat < 7.25 ? (beat - 6.9) / 0.35 : beat < 7.85 ? 1 : Math.max(0, 1 - (beat - 7.85) / 0.28);
    const knock = beat < 0.5 ? Math.sin(beat * 34) * Math.exp(-beat * 9) * 0.05 : 0;
    U.uTip.value = mix(0.30 - Math.min(0.10, beat * 0.012), -0.62, tip * tip * (3 - 2 * tip)) + knock;
    U.uPour.value = clamp(tip * 1.5 - 0.35, 0, 1);
    if (tip > 0.7 && Math.random() < dt * 16) drop(-7.25 + (Math.random() - 0.5) * 0.12, 1.02 + Math.random() * 0.16, 0.7);
  }
  function buildSpout() {
    const g = new T.CylinderBufferGeometry(0.062, 0.062, 0.98, 14, 9, true).rotateX(Math.PI / 2).translate(0, 0, 0.10);
    const m = new T.Mesh(g, material(`
      uniform float uTip; varying vec3 vP; varying vec3 vN; varying vec3 vL;
      void main(){ vL=position; float c=cos(uTip), s=sin(uTip); vec3 q=vec3(position.x,position.y*c+position.z*s,position.z*c-position.y*s), n=vec3(normal.x,normal.y*c+normal.z*s,normal.z*c-normal.y*s); vP=q+vec3(-7.25,.50,.38); vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      LIGHT + NOISE + SHADOW + PAINT + `
      varying vec3 vP; varying vec3 vN; varying vec3 vL; uniform float uClip;
      void main(){ if(uClip>.5&&vP.y<.012) discard; vec3 n=normalize(vN), V=normalize(cameraPosition-vP); float in_=gl_FrontFacing?1.:.35; if(!gl_FrontFacing) n=-n;
        float node=min(abs(vL.z+.16),abs(vL.z-.30)); vec3 base=vec3(.42,.36,.13)*(.75+.5*vn(vec2(atan(vL.y,vL.x)*6.,vL.z*3.)))*mix(.45,1.,smoothstep(.0,.02,node))*mix(1.25,1.,smoothstep(.02,.05,node));
        vec3 c=base*in_*(ambient(n)+sunCol()*max(dot(n,uSun),0.)*shade(vP+n*.05)+lampLight(vP,n)*.8); c+=horizon()*pow(1.-max(dot(n,V),0.),4.)*.3*in_;
        gl_FragColor=vec4(painted(c,vP,vec3(0.),vec2(0.)),1.); }`, { side: T.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 1;
    scene.add(m);
    const w = new T.CylinderBufferGeometry(1, 1, 1, 8, 6, true).translate(0, -0.5, 0);
    const stream = new T.Mesh(w, material(`
      uniform float uPour; varying float vH; varying vec3 vN; attribute float aWhich;
      void main(){ vH=-position.y; vN=normal; vec3 p;
        p=aWhich<.5?vec3(-7.25+position.x*.013,.74+position.y*.17,.62+position.z*.013+vH*.01):vec3(-7.25+position.x*.030*uPour,.33+position.y*.36,.86+position.z*.018*uPour+pow(vH,.6)*.20);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      LIGHT + `varying float vH; varying vec3 vN; uniform float uClip; void main(){ float a=.34+.3*pow(1.-abs(normalize(vN).z),2.)+.2*sin(vH*26.-uTime*24.); gl_FragColor=vec4(mix(vec3(.55,.68,.85),vec3(.95,1.,1.05),uDay)*(.7+.4*a),clamp(a,0.,.8)); }`,
      { transparent: true, depthWrite: false }));
    const two = w.clone(), n = w.attributes.position.count, join = (k, size) => { const a = new Float32Array(n * 2 * size); a.set(w.attributes[k].array, 0); a.set(two.attributes[k].array, n * size); return new T.BufferAttribute(a, size); };
    const both = new T.BufferGeometry(), ix = Array.from(w.index.array);
    both.setAttribute("position", join("position", 3)); both.setAttribute("normal", join("normal", 3));
    both.setAttribute("aWhich", new T.BufferAttribute(new Float32Array(n * 2).map((v, i) => (i < n ? 0 : 1)), 1));
    both.setIndex(ix.concat(ix.map((v) => v + n)));
    stream.geometry = both; stream.frustumCulled = false; stream.renderOrder = 6;
    scene.add(stream);
  }
  const POND = `
    uniform sampler2D uPebble; uniform vec4 uKoi[KOI]; uniform vec4 uDrop[DROPS]; uniform vec3 uPads[18];
    float smin(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
    float ell(vec2 p, vec4 e){ return (length((p-e.xy)/e.zw)-1.)*min(e.z,e.w); }
    float pondAt(vec2 p){
      float d=smin(smin(ell(p,vec4(-7.9,2.35,2.35,1.75)),ell(p,vec4(-11.3,6.7,3.3,2.5)),.9),ell(p,vec4(-11.1,3.7,1.6,1.7)),.9);
      float w=.09*sin(p.x*1.9+p.y*1.1)+.07*sin(p.y*2.7-p.x*.8);
      return min(-smin(-d-w,length(p-vec2(-9.75,4.25))-.80,.35),smin(ell(p,vec4(8.5,6.,2.35,1.6)),ell(p,vec4(11.9,7.8,2.4,1.9)),.9)+w);
    }
    vec2 stir(vec2 p){
      vec2 g=vec2(0.);
      for(int i=0;i<DROPS;i++){ vec4 q=uDrop[i]; if(q.w<.01||q.z>3.2) continue; vec2 d=p-q.xy; float r=length(d)+1e-3, e=r-q.z*.85; g+=d/r*sin(e*19.)*exp(-e*e*16.)*q.w*exp(-q.z*1.35); }
      return g;
    }
    vec4 koiAt(vec2 p, int i, vec4 k){
      vec2 d=p-k.xy; if(dot(d,d)>.42) return vec4(0.);
      float n=float(i), L=.30+.09*fract(n*.618); float c=cos(k.z), s=sin(k.z); vec2 q=vec2(d.x*c+d.y*s,d.y*c-d.x*s)/L;
      float bend=sin(k.w-(1.-q.x)*2.1)*.13*(1.-q.x)*.5; q.y-=bend;
      float t=clamp((q.x+1.)*.5,0.,1.); float w=.27*pow(sin(pow(t,.62)*3.1416),.72)*step(-1.,q.x)*step(q.x,1.);
      float body=smoothstep(.03,-.02,abs(q.y)-w);
      vec2 tq=q-vec2(-.95,0.); float fan=tq.x<.12?smoothstep(.04,-.02,abs(tq.y)-(.05-tq.x*.62))*smoothstep(-.52,-.44,tq.x-.12*abs(tq.y)*0.)*(1.-.75*smoothstep(.06,.0,abs(tq.y))*smoothstep(-.18,-.45,tq.x)):0.;
      vec2 fq=vec2(q.x-.32,abs(q.y)-.20); float fin=smoothstep(.02,-.03,length((fq-vec2(-.10,.12))/vec2(.17,.13))-1.);
      float a=max(body,max(fan*.80,fin*.60));
      vec3 white=vec3(.95,.90,.84), red=vec3(.95,.16,.03), gold=vec3(1.,.55,.06), ink=vec3(.035,.035,.05);
      vec2 u=q*vec2(1.7,2.6)+n*7.3; float pa=vn(u), pb=vn(u*1.7+9.);
      vec3 col=mod(n,3.)<.5?mix(white,red,smoothstep(.48,.56,pa)):mod(n,3.)<1.5?mix(gold,white,smoothstep(.62,.72,pa)*.7):mix(mix(white,red,smoothstep(.46,.54,pa)),ink,smoothstep(.66,.72,pb));
      col*=.62+.50*smoothstep(1.,.1,abs(q.y)/max(w,.02)); col=mix(col,mix(col,white,.5)*.9,max(fan,fin)*(1.-body));
      col=mix(col,ink,body*smoothstep(.045,.02,length(vec2(q.x-.76,abs(q.y)-.10))));
      return vec4(col,a);
    }`;
  let groundMat;
  function buildGround() {
    const reflect = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
    for (let i = 0; i < DROPS; i++) drops.push(new T.Vector4(0, 0, 9, 0));
    [[-8.6, 2.6], [-7.2, 2.2], [-7.6, 3.2], [-11, 5.6], [-12.4, 7.4], [-10.4, 7.2], [-6.9, 1.6], [8.2, 6.2], [9.4, 6.4], [11.6, 7.6], [12.6, 8.4]].forEach((q, i) => koi.push({ at: new T.Vector4(q[0], q[1], i * 1.7, i), h: i * 1.7, tx: q[0], tz: q[1], wait: 0, rush: 0, swim: i }));
    const g = new T.BufferGeometry(), flat = [[-700, -700, 700, 700], [-16, -1, -4, 11], [5, -1, 15.5, 11]];
    g.setAttribute("position", new T.Float32BufferAttribute([].concat.apply([], flat.map((q) => [q[0], 0, q[1], q[2], 0, q[1], q[0], 0, q[3], q[2], 0, q[3]])), 3));
    g.setIndex([].concat.apply([], flat.map((q, i) => [0, 2, 1, 2, 3, 1].map((v) => v + i * 4))));
    g.addGroup(0, 6, 0);
    g.addGroup(6, 12, 1);
    const part = (PART) => material(
      `varying vec3 vP; varying vec4 vS; void main(){ vP=position; vS=projectionMatrix*viewMatrix*vec4(position,1.); gl_Position=vS; }`,
      LIGHT + NOISE + NEON + SHADOW + PAINT + FLOW + POND + `
      uniform vec4 uSignA; uniform vec4 uSignB; uniform vec2 uKick;
      vec3 spill(vec2 p, vec4 s, vec3 tint, float t){ vec2 d=p-s.xy; float x=max(abs(d.x)-s.z,0.); float r=x*x*1.6+d.y*d.y*(d.y>0.?.75:1.5); return tint*exp(-r)*s.w*(.35+.65*neon(clamp(d.x/s.z*.5+.5,0.,1.),t)); }
      float hushAt(vec2 p, vec4 s){ vec2 d=p-s.xy; float x=max(abs(d.x)-s.z,0.); return s.w*exp(-x*x*3.)*smoothstep(-2.6,-.5,d.y)*smoothstep(.55,-.05,d.y); }
      varying vec3 vP; varying vec4 vS; uniform sampler2D uMirror; uniform sampler2D uStone; uniform sampler2D uFlag; uniform sampler2D uTurf; uniform sampler2D uFall;
      vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.012523; }
      float turfAt(vec2 p, float pool){
        vec2 c=p-vec2(4.5,-.1); float t=smoothstep(4.3,2.2,length(c*vec2(.86,1.12)));
        t=max(t,smoothstep(1.25,.25,pool)*.92); t=max(t,smoothstep(-3.6,-5.0,p.y+(p.x-4.)*.12)*smoothstep(-6.8,-5.4,p.x));
        t=max(t,smoothstep(-12.2,-14.0,p.x)); t=max(t,smoothstep(14.4,16.2,p.x)); t=max(t,smoothstep(-8.,-10.,p.x)*smoothstep(-.4,-1.6,p.y));
        t=max(t,smoothstep(.62,.80,vn(p*.33+vec2(3.1,8.4)))*.75*smoothstep(12.,9.,abs(p.x-1.)));
        return t;
      } uniform sampler2D uCircuit; uniform float uWave; uniform float uEnergy;
      void main(){
        vec3 V=cameraPosition-vP; float d=length(V); V/=d;
        vec2 p=vP.xz; vec2 s=vS.xy/vS.w*.5+.5;
        float water=max(1.-smoothstep(-5.64,-5.60,p.y),0.)*(1.-smoothstep(-6.52,-6.48,p.x)); water=max(water,1.-smoothstep(-20.04,-20.,p.y));
        vec2 rough=vec2(0.); vec2 dist; vec3 base; float ref; vec3 glow=vec3(0.); vec3 live=vec3(0.); float over=0.;
        float far=1./(1.+d*.05), pool=9., pad=0.; vec2 ring=vec2(0.);
        if(p.y>-1.&&p.y<11.&&((p.x>-16.&&p.x<-4.)||(p.x>5.&&p.x<15.5))) pool=pondAt(p);
#if PART==1
        if(pool>=0.) discard;
#else
        if(pool<-.01) discard;
#endif
        vec2 px=dFdx(p), py=dFdy(p);
#if PART==1
        {
          ring=stir(p); vec2 w=p*2.1; float t=uTime*.45; vec2 g=(vec2(fbm(w+vec2(t,-t*.6)),fbm(w*1.2+vec2(7.-t*.7,t)))-.47)*.55+ring;
          float deep=.10+.52*smoothstep(0.,-1.2,pool); vec2 look=V.xz/max(V.y,.46); vec2 b=p-look*deep*.72+g*.09;
          vec3 bed=texture2DGradEXT(uPebble,b*.44,dFdx(p)*.44,dFdy(p)*.44).rgb; bed=bed*bed*.60*(.72+.56*fbm(b*1.3)); bed=mix(bed,vec3(.10,.16,.07),smoothstep(.52,.74,fbm(b*2.1+4.))*.45);
          float ca=1.-abs(vn(b*3.2+vec2(t*1.3,t))*2.-1.), cb=1.-abs(vn(b*3.6-vec2(t,t*1.2)+5.)*2.-1.); bed*=.80+pow(ca*cb,3.)*mix(1.3,2.4,uDay);
          for(int i=0;i<KOI;i++){ vec4 k=uKoi[i]; vec2 sd=b-k.xy+look*.05-vec2(-.05,.10); float cs=cos(k.z), sn=sin(k.z); vec2 sq=vec2(sd.x*cs+sd.y*sn,sd.y*cs-sd.x*sn)/vec2(.34,.10); bed*=1.-.55*exp(-dot(sq,sq)*1.6); }
          vec3 thick=exp(-deep*vec3(2.5,1.45,1.75)); thick=mix(thick,vec3(1.),.18); base=bed*thick*mix(vec3(.55,.95,1.05),vec3(.56,1.16,1.02),uDay)+mix(vec3(.030,.170,.230),vec3(.030,.440,.400),uDay)*(1.-thick);
          vec2 fp=p-look*.10+g*.055;
          for(int i=0;i<KOI;i++){ vec4 f=koiAt(fp,i,uKoi[i]); base=mix(base,f.rgb*vec3(.80,.95,.92),f.a*.93); }
          base*=1.15; ref=mix(.10,.05,uDay)+mix(.62,.42,uDay)*pow(1.-max(V.y,0.),2.6); dist=g*vec2(.030,.060)*far*1.6; rough=g*.35;
          float rim=smoothstep(-.16,-.01,pool); base*=1.-rim*.55; ref*=1.-rim*.5;
          for(int i=0;i<18;i++){ vec3 l=uPads[i]; vec2 o=p-l.xy-g*.02; float r=length(o)/l.z; if(r>1.1) continue; float a=atan(o.y,o.x)-float(i)*2.4; a=atan(sin(a),cos(a)); float in_=smoothstep(1.,.94,r+.03*sin(a*9.+float(i)))*(1.-smoothstep(.02,-.02,abs(a)-.24*smoothstep(.05,.9,r)));
            vec3 leaf=mix(vec3(.090,.250,.060),vec3(.210,.420,.090),h21(l.xy))*(.75+.35*r)*(1.+.22*smoothstep(.86,1.,abs(sin(a*7.)))*(1.-r)); leaf=mix(leaf,vec3(.20,.13,.07),smoothstep(.90,.98,r)*.5);
            base=mix(base,leaf*1.35,in_); pad=max(pad,in_); }
          ref*=1.-pad*.88; rough*=1.-pad*.7;
          float pg2=step(.90,h21(floor(p*4.6)+3.)); vec2 pc=fract(p*4.6)-.5; float pt=pg2*smoothstep(.20,.16,length(pc*vec2(1.,1.8)))*(1.-rim); base=mix(base,vec3(.90,.46,.58),pt); ref*=1.-pt*.8;
        }
#else
        if(water>.5){
          vec2 w=p*vec2(.55,1.7); float t=uTime*.32;
          dist=(vec2(fbm(w+t),fbm(w*1.3-t+9.))-.47)*vec2(.05,.13)*far*1.6;
          base=mix(vec3(.040,.070,.170),vec3(.050,.360,.420),uDay); ref=mix(.52,.90,pow(1.-max(V.y,0.),4.));
        } else {
          const mat2 tw=mat2(.940,.342,-.342,.940); vec2 fu=tw*p/6.2; vec3 fl0=texture2DGradEXT(uFlag,fu,tw*px/6.2,tw*py/6.2).rgb; vec3 fs=lin(fl0);
          float joint=smoothstep(.015,.075,fs.g-fs.r*.92)*1.; float n1=fbm(p*.55+3.), n2=fbm(p*2.3); float gap=joint;
          base=fs*mix(vec3(1.02,.98,1.04),vec3(1.16,1.08,.98),n1)*(.86+.30*n2);
          vec3 gr=lin(texture2DGradEXT(uTurf,p/4.4,px/4.4,py/4.4).rgb)*mix(vec3(.84,.92,.80),vec3(1.20,1.12,.90),n1);
          float tf=turfAt(p,pool)+(n2-.48)*.62+(joint-.3)*.16; float gm=smoothstep(.46,.56,tf); base*=1.-.42*smoothstep(.30,.50,tf)*(1.-gm); base=mix(base,gr,gm); gap=max(gap,gm);
          float r=.5; float wet=smoothstep(.62,.82,n1+.10*n2)*(1.-gm); rough=vec2(0.); float bank=smoothstep(.40,.02,pool)*step(.0001,pool); base*=1.-bank*.45;
          ref=(mix(.0,.16,wet)+.05*pow(1.-max(V.y,0.),4.)*wet)*(1.-gap);
          dist=((vec2(vn(p*22.),vn(p*22.+7.))-.5)*mix(.030,.016,wet))*far*2.;
          vec2 c=p-vec2(4.4,0.); float rad=length(c); float an=atan(c.y,c.x);
          vec3 k=texture2D(uCircuit,vec2(an/6.2832*7.,-rad*.30)).rgb;
          vec3 fl=flow(1.5-rad,floor(texture2D(uCircuit,vec2(an/6.2832*7.,-rad*.30),-8.).g*12.75+.5),.16); float lane=(k.r+k.b*k.b*.30)*smoothstep(13.,4.,rad)*smoothstep(1.2,2.4,rad)*(1.-gm*.45); over=clamp(lane*2.2,0.,1.);
          float wave=exp(-pow((rad+uWave)*.9,2.));
          glow=lane*mix(1.15,.50,uDay)*(.3+.7*uEnergy)*(fl*.95+vec3(1.,.36,.30)*wave*4.);
          live=lane*(fl*.40+vec3(1.,.36,.30)*wave*3.);
          vec2 pg=p*5.2; vec2 pi=floor(pg); float pr=h21(pi+31.); vec2 pf=fract(pg)-.5-(vec2(h21(pi+3.),h21(pi+8.))-.5)*.55;
          float a2=pr*40.; pf=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*pf; float dens=smoothstep(11.5,1.,length(p-vec2(2.2,.4)));
          float pet=step(1.-dens*.42,pr)*smoothstep(.17,.13,length(pf*vec2(1.,1.75)));
          base=mix(base,mix(vec3(.90,.46,.56),vec3(1.,.74,.76),pr),pet); ref*=1.-pet*.85;
          vec3 fa=lin(texture2DGradEXT(uFall,p/2.1,px/2.1,py/2.1).rgb); float heap_=fbm(p*vec2(.62,.85)+vec2(5.3,1.7))*1.05+.24*smoothstep(8.5,1.5,length((p-vec2(3.6,1.2))*vec2(.8,1.2)))+(fbm(p*2.7+8.)-.5)*.30-smoothstep(9.,14.,length(p-vec2(1.,0.)))*.3-smoothstep(.5,.0,pool)*step(.0001,pool)*.0;
          float fm=smoothstep(.70,.74,heap_+(fa.g-.55)*.16); base*=1.-.30*smoothstep(.62,.72,heap_)*(1.-fm); base=mix(base,fa*vec3(1.02,.90,.94),fm*.96); ref*=1.-fm; glow*=1.-fm*.35;
        }
#endif
        float sh=shade(vec3(vP.x,.03,vP.z));
        vec3 n=normalize(vec3(rough.x,1.,-rough.y));
        vec3 c=base*(ambient(n)*mix(1.,.6,water)+sunCol()*.52*sh+lampLight(vP,n));
        vec3 spot=(spill(p,uSignA,vec3(1.,.26,.42),uTime-uKick.x)+spill(p,uSignB,vec3(1.,.50,.18),uTime-uKick.y))*mix(.30,.06,uDay)*(1.-water)*(1.-over*.85);
        float bl=pool<0.?0.:(1.-water)*.009;
        vec4 m0=texture2D(uMirror,vec2(1.-s.x,s.y)+vec2(-dist.x,dist.y)), m1=texture2D(uMirror,vec2(1.-s.x,s.y)+dist+vec2(bl,bl*3.)), m2=texture2D(uMirror,vec2(1.-s.x,s.y)+dist-vec2(bl,-bl*5.));
        vec3 m=(m0.rgb+m1.rgb+m2.rgb)/3.;
        vec3 echo=(m0.rgb*clamp(m0.a-1.,0.,1.)+m1.rgb*clamp(m1.a-1.,0.,1.)+m2.rgb*clamp(m2.a-1.,0.,1.))/3.;
        float hush=1.-mix(.62,.0,uDay)*max(hushAt(p,uSignA),hushAt(p,uSignB))*(1.-water);
        live+=echo*clamp(ref*1.1+.10,0.,.75)+spot; glow+=spot;
        c=mix(c,m,clamp(ref,0.,1.)*.94)*(1.-over*.12)+glow;
#if PART==1
        { float hi=max(dot(normalize(vec3(ring.x*.5,1.,ring.y*.5)),normalize(vec3(-.35,.75,-.45)+V*.6)),0.); c+=mix(vec3(.40,.46,.60),vec3(.8,.8,.76),uDay)*(pow(hi,60.)*.0+clamp(length(ring)*1.1-.10,0.,1.)*.30)*(1.-pad); }
#endif
        c=mix(c,mix(vec3(.185,.140,.340),vec3(.74,.89,.93),uDay),smoothstep(35.,260.,d)*.86); if(water>.5) c=mix(c,mist(c,vec3(0.),d),.72*(.55+.9*fbm(p*.10+vec2(uTime*.02,0.))));
        vec2 rip=water>.5?vec2(sin(p.y*2.2+uTime*1.1)*.0011,sin(p.x*1.3+p.y*3.1-uTime*1.5)*.0016)*smoothstep(160.,20.,d):vec2(0.);
        gl_FragColor=vec4(painted(c*hush,vP,live,rip)*mix(1.,hush,uPaint)*mix(1.,dark(vP+vec3(0.,1.,0.)),uPaint*.6),1.);
      }`, { uniforms: { uMirror: { value: reflect.texture }, uPebble: U.uPebble, uFlag: U.uFlag, uTurf: U.uTurf, uFall: U.uFall, uKoi: { value: koi.map((f) => f.at) }, uDrop: { value: drops }, uPads: { value: PADS.map((q) => V3(q[0], q[1], q[2])) } }, defines: { KOI: KOI, DROPS: DROPS, PART: PART }, polygonOffset: PART > 0, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    groundMat = [part(0), part(1)];
    const m = new T.Mesh(g, groundMat);
    m.frustumCulled = false;
    m.userData.ground = true;
    m.renderOrder = 2;
    scene.add(m);
    return { mesh: m, target: reflect };
  }

  const GRADE = `
    vec3 tone(vec3 x){ x=max(x,0.); return mix(x,1.-.42*exp(-(x-.58)/.42),step(.58,x)); }
    vec3 grade(vec3 c, float d){ return pow(tone(c),vec3(1./2.2)); }`;

  function buildCards(points, tex, opt) {
    const n = points.length;
    if (!opt.front) points.sort((a, b) => b.z + b.s - a.z - a.s);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4), nn = new Float32Array(n * 3);
    points.forEach((p, i) => { a.set([p.x, p.y, p.z, p.s], i * 4); b.set([p.r, p.k, p.ao, p.t], i * 4); nn.set(p.n, i * 3); });
    const g = new T.InstancedBufferGeometry();
    const q = new T.PlaneBufferGeometry(2, 2);
    g.index = q.index;
    g.setAttribute("position", q.attributes.position);
    g.setAttribute("uv", q.attributes.uv);
    g.setAttribute("iA", new T.InstancedBufferAttribute(a, 4));
    g.setAttribute("iB", new T.InstancedBufferAttribute(b, 4));
    g.setAttribute("iN", new T.InstancedBufferAttribute(nn, 3));
    g.instanceCount = n;
    const vs = LIGHT + SHADOW + `
      attribute vec4 iA; attribute vec4 iB; attribute vec3 iN; uniform vec4 uTouch;
      varying vec2 vUv; varying vec3 vP; varying vec4 vB; varying vec2 vQ; varying vec3 vR; varying vec3 vL; varying vec3 vT; varying float vH;
      void main(){
        float c=cos(iB.x), s=sin(iB.x); vec2 q=mat2(c,s,-s,c)*position.xy;
        vec3 o=iA.xyz; float w=uTime*.9+iA.x*.55+iA.z*.4;
        o+=vec3(sin(w)*.055,sin(w*1.7+2.)*.030,cos(w*.8)*.045)*SWAY*smoothstep(1.5,7.,iA.y+2.);
        vec3 hit=o-uTouch.xyz; o+=vec3(sin(uTime*17.+iA.y*3.),cos(uTime*14.+iA.x*2.)*.6,cos(uTime*15.+iA.z*3.))*uTouch.w*.075*SWAY*exp(-dot(hit,hit)*1.7);
        float sc=iA.w*(1.+.03*sin(w*2.1));
        #ifdef SILK
          for(int i=LAMPS-4;i<LAMPS;i++){ vec3 k=uLamps[i]+vec3(0.,1.02,-.2)-cameraPosition; float far=length(k); vec3 e=k/far, h=iA.xyz-cameraPosition; float t=dot(h,e); vec3 g=h-e*t; g.x*=.72; if(t<far+.12) sc*=smoothstep(.20,.46,length(g)); }
        #endif
        vec4 v=viewMatrix*vec4(o,1.); v.xy+=q*vec2(1.,FLAT)*sc; v.z+=DEPTH*sc*(1.-dot(position.xy,position.xy)*.5);
        vR=iA.xyz+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*q.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*q.y*FLAT)*sc;
        float cell=floor(iB.y+.01); vec2 fuv=vec2(mix(uv.x,1.-uv.x,step(.25,iB.y-cell)),uv.y); vUv=(fuv+vec2(mod(cell,ATLAS),floor(cell/ATLAS)))/ATLAS; vP=o; vB=iB; vQ=q; gl_Position=projectionMatrix*v;
        vec3 n=normalize(iN+vec3(q.x,q.y,.0)*.42), V=normalize(cameraPosition-o); float ao=iB.z, d=distance(cameraPosition,o);
        float nl=dot(n,uSun)*.5+.5, sh=mix(1.,shade(o+uSun*.9),.72), back=pow(max(dot(-V,uSun),0.),3.);
        vH=1.-exp(-pow(d*.0115*mix(1.,.62,uDay),1.35));
        #ifdef SILK
          float near=0.; vec3 at=vR; vec3 pn=normalize(iN+(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x)*.34);
          for(int i=0;i<LAMPS;i++){ vec3 k=uLamps[i]-at; float r=dot(k,k); near+=uOn[i]*((max(dot(pn,k*inversesqrt(r)),0.)*.75+.25)/(1.+r*.75)+.07/(1.+r*.16)); }
          float fd=dot(pn,normalize(vec3(-.42,.80,.42)))*.5+.5, fn=dot(pn,normalize(vec3(-.34,.88,.18)))*.5+.5;
          float form=mix(smoothstep(.22,.98,fn)*mix(.45,1.,ao),smoothstep(.18,.92,fd)*mix(.50,1.,ao)*mix(.74,1.,sh),uDay);
          vL=vec3(form,near,back*sh); vT=vec3(0.); vH*=.45;
        #else
          vL=ambient(n)*mix(.30,1.12,ao)+sunCol()*(nl*nl*sh*mix(.25,1.,ao)+back*.35*ao)*.92+lampLight(o,n)*vec3(.50,.74,1.05)*.95; vT=vec3(0.);
        #endif
      }`;
    const fs = LIGHT + (opt.front ? GRADE : PAINT) + `
      uniform sampler2D uTex; uniform float uClip; varying vec2 vUv; varying vec3 vP; varying vec4 vB; varying vec2 vQ; varying vec3 vR; varying vec3 vL; varying vec3 vT; varying float vH;
      void main(){
        if(uClip>.5 && vP.y<.02) discard;
        vec4 t=texture2D(uTex,vUv); float a=(t.a-.42)/max(fwidth(t.a),.02)+.5; if(a<.12) discard;
        vec3 base=pow(t.rgb,vec3(2.2)); float ao=vB.z; vec3 c;
        TINT
        c=mix(c,horizon(),vH);
        gl_FragColor=vec4(OUT,clamp(a,0.,1.));
      }`.replace("TINT", opt.tint).replace("OUT", opt.front ? "grade(c*1.03,uDay)" : "painted(c,vR,vec3(0.),vec2(0.))");
    const mat = material(vs, fs, {
      uniforms: { uTex: { value: tex } }, alphaToCoverage: true,
      defines: Object.assign(opt.silk ? { SILK: 1 } : {}, { ATLAS: opt.atlas.toFixed(1), SWAY: opt.sway.toFixed(2), FLAT: opt.flat.toFixed(2), DEPTH: opt.depth.toFixed(2) })
    });
    const m = new T.Mesh(g, mat);
    m.frustumCulled = false;
    if (opt.front) opt.front.add(m);
    else { scene.add(m); solid.push(m); }
    return m;
  }

  let lampGoal = [];

  function rnd(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  const PINK = {
    atlas: 2, sway: 1, flat: 1, depth: 0.25, silk: 1,
    tint: `float lum=dot(t.rgb,vec3(.3,.59,.11)), q=clamp((lum-.60)*2.7,0.,1.), k=clamp(vL.x*1.02+(q-.60)*.50+(vB.w-.5)*.10,0.,1.);
        vec3 dc=k<.38?mix(vec3(.560,.190,.290),vec3(.810,.385,.480),k/.38):k<.70?mix(vec3(.810,.385,.480),vec3(.965,.660,.700),(k-.38)/.32):mix(vec3(.965,.660,.700),vec3(1.06,.945,.885),(k-.70)/.30);
        dc=dc*mix(vec3(1.),base/max(dot(base,vec3(.33)),.05)*vec3(.80,1.06,1.14),.35)+vec3(.20,.07,.06)*vL.z*(1.-k);
        vec3 nc=k<.38?mix(vec3(.075,.022,.110),vec3(.270,.090,.270),k/.38):k<.70?mix(vec3(.270,.090,.270),vec3(.500,.290,.560),(k-.38)/.32):mix(vec3(.500,.290,.560),vec3(.690,.660,1.02),(k-.70)/.30);
        float w=clamp(vL.y*1.75,0.,1.5); nc=mix(nc,mix(vec3(.620,.120,.170),vec3(1.20,.610,.500),clamp(q*.75+k*.25,0.,1.)),clamp(w,0.,.88))+vec3(.32,.11,.05)*w*q;
        nc+=vec3(.085,.105,.200)*uGlow*vL.x; c=mix(nc,dc,uDay);`
  };
  const knotScene = new T.Scene();
  let knots = null, petalTex = null;
  function tieKnots() {
    if (knots) { knotScene.remove(knots); knots.geometry.dispose(); knots.material.dispose(); knots = null; }
    const r = rnd(41), cards = [];
    items.forEach((o) => {
      if (!o.knot || o.kind !== "bell") return;
      const n = 3;
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        cards.push({ x: o.knot.x + side * (0.05 + r() * 0.14), y: o.knot.y + (r() - 0.3) * 0.10, z: o.knot.z + 0.14 + r() * 0.08, s: 0.17 + r() * 0.09, r: (r() - 0.5) * 0.9, k: i ? 2 + (r() < 0.5 ? 1 : 0) : 2, ao: 0.82 + r() * 0.18, t: r(), n: [side * 0.3, 0.5, 0.8] });
      }
    });
    if (cards.length) knots = buildCards(cards, petalTex, Object.assign({ front: knotScene }, PINK));
  }

  function buildFoliage(tex) {
    petalTex = tex.blossom;
    const r = rnd(77), P = pack.meta.pts, tips = P.tips;
    const grid = new Map(), cell = 1.1;
    const key = (x, y, z) => Math.floor(x / cell) + "," + Math.floor(y / cell) + "," + Math.floor(z / cell);
    tips.forEach((t) => { const k = key(t[0], t[1], t[2]); grid.set(k, (grid.get(k) || 0) + 1); });
    const count = (x, y, z) => grid.get(key(x, y, z)) || 0;
    const N = 62, mid = [];
    for (let i = 0; i < N; i++) mid.push(tips[Math.floor((i + 0.5) * tips.length / N)].slice(0, 3));
    const own = new Int16Array(tips.length);
    for (let pass = 0; pass < 9; pass++) {
      const sum = mid.map(() => [0, 0, 0, 0]);
      tips.forEach((t, i) => {
        let best = 0, far = 1e9;
        for (let k = 0; k < N; k++) { const a = t[0] - mid[k][0], b = (t[1] - mid[k][1]) * 1.35, c = t[2] - mid[k][2], q = a * a + b * b + c * c; if (q < far) { far = q; best = k; } }
        own[i] = best;
        const u = sum[best]; u[0] += t[0]; u[1] += t[1]; u[2] += t[2]; u[3]++;
      });
      sum.forEach((u, k) => { if (u[3]) mid[k] = [u[0] / u[3], u[1] / u[3], u[2] / u[3]]; });
    }
    const cards = [], tone = mid.map(() => r());
    tips.forEach((t, j) => {
      const m = mid[own[j]], out = Math.hypot(t[0] - m[0], t[1] - m[1], t[2] - m[2]);
      const per = small ? 1 : r() < 0.62 ? 2 : 1;
      for (let i = 0; i < per; i++) {
        const pull = i ? 0.38 : 0.05, sp = i ? 0.26 : 0.05;
        const x = mix(t[0], m[0], pull) + (r() - 0.5) * 2 * sp, y = mix(t[1], m[1], pull) + (r() - 0.5) * 1.4 * sp + 0.05, z = mix(t[2], m[2], pull) + (r() - 0.5) * 2 * sp;
        const nx = x - m[0], ny = (y - m[1]) * 1.25 + 0.25, nz = z - m[2], l = Math.hypot(nx, ny, nz) || 1, soft = Math.min(1, l / 0.9);
        const above = count(x, y + cell, z) + count(x, y + 2 * cell, z) * 0.8 + count(x - cell, y + cell, z) * 0.6;
        const s = (i ? 0.66 + r() * 0.40 : 0.50 + r() * 0.26) * (small ? 1.25 : 1) * (0.8 + t[3] * 0.25) * (t[2] > 2.2 ? 0.80 : 1) * (out > 1.5 ? 0.86 : 1);
        cards.push({ x, y, z, s, r: (r() - 0.5) * 0.9, k: Math.floor(r() * 4) + (r() < 0.5 ? 0.5 : 0), ao: clamp(1.10 - above * 0.050, 0.10, 1), t: tone[own[j]] * 0.7 + r() * 0.3, n: [nx / l * soft, ny / l * soft + (1 - soft) * 0.3, nz / l * soft] });
      }
    });
    buildCards(cards, tex.blossom, PINK);
    const pines = P.pines.map((p) => ({
      x: p[0], y: p[1], z: p[2], s: p[3] * 1.34, r: (r() - 0.5) * 0.42, k: 0, ao: 0.40 + r() * 0.60, t: r(), n: [0, 0.95, 0.3]
    }));
    buildCards(pines, tex.needles, { atlas: 1, sway: 0.12, flat: 1.0, depth: 0.2, tint: "float hi=smoothstep(-.55,.80,vQ.y); base*=mix(vec3(.62,1.05,1.15),vec3(2.5,2.75,1.05),hi)*1.25; c=base*(vL+vec3(.03,.04,.06)*(vQ.y+.6));" });
    return cards;
  }

  const FOOT = { iris: [2, 0.131, 1], fern: [3, 0.142, 1], moss: [0, 0.30, 1], hydra: [1, 0.182, 1], small: [6, 0.183, 1], wide: [7, 0.173, 1], azalea: [4, 0.183, 1], tuft: [5, 0.208, 1] };
  function buildPlants(plants, trees) {
    const r = rnd(2024), list = [], put = (kind, x, z, s, y) => list.push([kind, x, y || 0, z, s * (0.9 + r() * 0.2), r() < 0.5 ? 1 : 0, r()]);
    const ring = (kind, x, z, n, wide, s) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = wide * Math.sqrt(r()); put(kind, x + Math.cos(a) * q, z + Math.sin(a) * q * 0.7, s * (0.8 + r() * 0.4)); } };
    [[-5.95, 1.55, 1.25], [-10.0, 0.95, 1.2], [-13.1, 3.3, 1.2], [-14.7, 7.6, 1.3], [-8.7, 8.4, 1.15], [-12.4, 9.3, 1.1], [9.7, 4.25, 1.25], [13.7, 5.75, 1.25], [14.5, 9.2, 1.2], [6.35, 4.35, 1.1]].forEach((q) => { put("iris", q[0], q[1], q[2]); put("tuft", q[0] + 0.5, q[1] + 0.16, 0.62); put("tuft", q[0] - 0.55, q[1] + 0.10, 0.58); });
    [[-10.75, 3.0, 0.9], [-6.75, 0.35, 1.0], [-5.45, 2.35, 0.75], [-9.0, 4.35, 0.7], [-13.9, 4.6, 1.1], [7.2, 4.15, 0.85], [11.3, 5.35, 0.95], [15.3, 7.3, 1.0], [2.2, -1.3, 0.8], [6.9, 0.7, 0.8], [2.55, 1.1, 0.62]].forEach((q) => put("fern", q[0], q[1], q[2]));
    [[-12.2, -1.2, 1.5], [-13.6, -2.6, 1.7], [-11.2, -3.2, 1.35], [-14.6, 1.6, 1.4], [-3.9, -5.2, 1.15], [0.2, -6.2, 1.3], [7.6, -5.0, 1.25], [10.9, -4.2, 1.35], [14.2, -3.0, 1.4], [16.4, 2.5, 1.5], [15.6, 4.2, 1.2]].forEach((q) => put("azalea", q[0], q[1], q[2]));
    [[-10.2, -1.9, 1.25], [9.9, 2.1, 1.0], [13.4, -1.2, 1.35], [2.4, -5.4, 1.15], [16.0, 0.4, 1.3], [-15.2, 3.9, 1.2]].forEach((q) => put("hydra", q[0], q[1], q[2]));
    [[4.6, 0.6, 26, 3.0, 0.52], [-7.9, 2.3, 0, 0, 0], [-12.5, -1.6, 12, 2.4, 0.62], [9.0, -4.4, 12, 3.4, 0.6], [1.5, -5.6, 10, 2.6, 0.56], [15.2, 1.6, 10, 1.8, 0.6], [1.15, 3.15, 5, 0.5, 0.34], [-6.4, -1.2, 7, 0.7, 0.44], [8.3, 2.6, 6, 0.6, 0.42], [-9.8, 4.1, 5, 0.6, 0.42]].forEach((q) => { for (let i = 0; i < q[2]; i++) { const a = r() * 6.28, w = q[3] * Math.sqrt(0.15 + 0.85 * r()), x = q[0] + Math.cos(a) * w, z = q[1] + Math.sin(a) * w * 0.8; if (pondAt(x, z) > 0.08) put("tuft", x, z, q[4] * (0.7 + r() * 0.6)); } });
    for (let i = 0; i < 90; i++) { const right = i % 3 === 0, x = right ? 5.5 + r() * 9.8 : -15.5 + r() * 11, z = right ? 3.4 + r() * 7.6 : 0 + r() * 10.6, d = pondAt(x, z); if (d > 0.18 && d < 0.75) put("tuft", x, z, 0.36 + r() * 0.30); }
    [["wide", -13.0, -12.5, 6.8], ["small", -19.5, -13.0, 6.2], ["wide", -26.0, -7.5, 8.2], ["small", -3.4, -21.8, 6.0], ["wide", 6.0, -19.0, 8.6], ["wide", 16.5, -16.5, 9.2], ["small", 25.0, -14.0, 8.0], ["wide", 29.0, -4.0, 8.6], ["small", -23.5, 3.5, 7.2], ["small", 11.5, -21.5, 7.4]].forEach((q) => put(q[0], q[1], q[2], q[3], -0.05));
    list.sort((a, b) => b[3] - a[3]);
    const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), g = new T.InstancedBufferGeometry(), q = new T.PlaneBufferGeometry(2, 1, 1, 3).translate(0, 0.5, 0);
    list.forEach((p, i) => { const f = FOOT[p[0]]; A.set([p[1], p[2], p[3], p[4]], i * 4); B.set([f[0], f[1], p[5], p[6]], i * 4); });
    g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv);
    g.setAttribute("iA", new T.InstancedBufferAttribute(A, 4)); g.setAttribute("iB", new T.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    const m = new T.Mesh(g, material(LIGHT + SHADOW + `
      attribute vec4 iA; attribute vec4 iB; varying vec2 vUv; varying vec3 vP; varying vec3 vL; varying vec2 vS; varying float vH; varying float vB;
      void main(){
        vec3 o=iA.xyz, k=cameraPosition-o; vec2 to=normalize(k.xz); vec3 side=vec3(to.y,0.,-to.x); float big=step(3.,iA.w);
        float t=uTime*(1.1+iB.w*.5)+o.x*.8+o.z*.5, lean=(sin(t)*.035+sin(t*2.3+iB.w*9.)*.014)*uv.y*uv.y*mix(1.,.22,big);
        float span=1.-iB.y; vec3 p=o+side*(position.x*.5+lean)*iA.w+vec3(0.,1.,0.)*(position.y*span-.012)*iA.w; vP=p; vB=big;
        float cell=mod(iB.x,4.); vS=vec2(step(3.5,iB.x),uv.y); vec2 f=vec2(mix(uv.x,1.-uv.x,iB.z),iB.y+uv.y*span); vUv=(f+vec2(mod(cell,2.),floor(cell*.5)))*.5;
        vec3 at=o+vec3(0.,.35*iA.w,0.); float sh=big>.5?1.:shade(at+uSun*.3); float d=length(k);
        vL=ambient(vec3(0.,1.,0.))*mix(.62,1.08,uv.y)+sunCol()*sh*mix(.30,.66,uv.y)+lampLight(o+vec3(0.,.3+uv.y*.3,.15),normalize(vec3(to.x,.6,to.y)))*.85;
        vH=1.-exp(-pow(d*.0115*mix(.8,.55,uDay),1.35)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`, LIGHT + `
      uniform sampler2D uPlants; uniform sampler2D uTrees; uniform float uClip; varying vec2 vUv; varying vec3 vP; varying vec3 vL; varying vec2 vS; varying float vH; varying float vB;
      void main(){ if(uClip>.5&&vP.y<.02) discard; vec4 a=texture2D(uPlants,vUv), b=texture2D(uTrees,vUv), t=vS.x>.5?b:a; float k=(t.a-.45)/max(fwidth(t.a),.02)+.5; if(k<.12) discard;
        vec3 q=pow(t.rgb,vec3(2.2)); vec3 c=q*vL*mix(vec3(1.),mix(vec3(1.05,.84,1.22),vec3(1.02,.96,.98),uDay),vB); c+=q*vec3(.05,.045,.10)*(1.-uDay)*vB; c*=mix(.62,1.,smoothstep(.0,.16,vS.y)); c=mix(c,horizon(),vH*mix(.8,1.,vB));
        gl_FragColor=vec4(c,clamp(k,0.,1.)); }`, { uniforms: { uPlants: { value: plants }, uTrees: { value: trees } }, alphaToCoverage: true, side: T.DoubleSide }));
    m.frustumCulled = false;
    m.renderOrder = 1;
    scene.add(m);
  }

  function buildShafts() {
    const r = rnd(57), n = small ? 7 : 13, g = new T.InstancedBufferGeometry(), q = new T.PlaneBufferGeometry(1, 1), A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { A.set([-5.5 + (i / n) * 15 + r() * 1.2, 0, -1.5 + r() * 5.5, 0.35 + r() * 1.15], i * 4); B.set([r() * 6.28, 0.4 + r() * 0.6, 8.5 + r() * 2.5, r()], i * 4); }
    g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv);
    g.setAttribute("iA", new T.InstancedBufferAttribute(A, 4)); g.setAttribute("iB", new T.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    const m = new T.Mesh(g, material(`
      attribute vec4 iA; attribute vec4 iB; uniform float uTime; uniform vec3 uSun; varying vec2 vUv; varying float vA;
      void main(){ vec3 along=normalize(uSun*vec3(1.,1.45,1.)), o=vec3(iA.x,0.,iA.z); vec3 mid=o+along*iB.z*.5, side=normalize(cross(along,cameraPosition-mid)); vec3 p=o+along*(uv.y*iB.z)+side*position.x*iA.w*mix(1.35,.8,uv.y); vUv=uv; vA=iB.y*(.55+.45*sin(uTime*(.16+iB.w*.13)+iB.x)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec2 vUv; varying float vA; uniform float uDay; void main(){ float e=sin(vUv.x*3.14159); float a=e*e*smoothstep(.0,.30,vUv.y)*smoothstep(1.,.55,vUv.y)*vA; gl_FragColor=vec4(mix(vec3(.16,.17,.34),vec3(1.,.86,.60),uDay)*a*mix(.16,.26,uDay),0.); }`,
      { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
    m.frustumCulled = false; m.renderOrder = 5;
    scene.add(m);
  }

  function buildComet() {
    const SKY = `
      uniform float uTime; uniform float uDay;
      const float UNIT=9.2; const vec2 HEAD=vec2(14.4,16.0);
      float up_(float x){ return .34*x+1.86*(1.-exp(-x/3.))+.20*(1.-exp(-max(x,0.)/.85)); }
      float upS(float x){ return .34+.62*exp(-x/3.)+.235*exp(-max(x,0.)/.85); }
      float lo_(float x){ return .235*x+1.224*(1.-exp(-x/1.8))+.20*(1.-exp(-max(x,0.)/.85)); }
      float loS(float x){ return .235+.68*exp(-x/1.8)+.235*exp(-max(x,0.)/.85); }
      float path(float x){ return .5*(up_(x)+lo_(x)); }
      float pathS(float x){ return .5*(upS(x)+loS(x)); }
      `, PLACE = `
      vec4 far(vec2 q){
        vec2 p=q*radians(UNIT); float r=length(p), k=r<1e-4?1.:sin(r)/r; vec3 v=vec3(p*k,-cos(r));
        vec2 m=radians(HEAD); float c=cos(m.y), s=sin(m.y); v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c); c=cos(m.x); s=sin(m.x); v=vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);
        return projectionMatrix*viewMatrix*vec4(cameraPosition+v*800.,1.); }`;
    const quad = new T.PlaneBufferGeometry(2, 2), n = small ? 60 : 120, r = rnd(4207), K = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) K.set([r(), r(), 0.012 + Math.pow(r(), 2.8) * 0.060, r()], i * 4);
    const dust = new T.InstancedBufferGeometry();
    dust.index = quad.index; dust.setAttribute("position", quad.attributes.position); dust.setAttribute("iD", new T.InstancedBufferAttribute(K, 4)); dust.instanceCount = n;
    const own = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
    const add = (g, vs, fs, order) => { const m = new T.Mesh(g, material(SKY + PLACE + vs, SKY + NOISE + fs, own)); m.frustumCulled = false; m.renderOrder = order; scene.add(m); };
    add(new T.PlaneBufferGeometry(14, 9.5, 84, 48).translate(5.5, 2.45, 0), `
      varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=far(position.xy); }`, `
      varying vec2 vQ;
      vec2 footU(vec2 q){ float x=q.x; for(int i=0;i<4;i++){ float X=max(x,0.), s=upS(X); x=X+((q.x-X)+(q.y-up_(X))*s)/(1.+s*s); } float X=max(x,0.), s=upS(X); float d=((q.y-up_(X))-(q.x-X)*s)/sqrt(1.+s*s); return vec2(x,x<0.?length(q)*(d<0.?-1.:1.):d); }
      vec2 footL(vec2 q){ float x=q.x; for(int i=0;i<4;i++){ float X=max(x,0.), s=loS(X); x=X+((q.x-X)+(q.y-lo_(X))*s)/(1.+s*s); } float X=max(x,0.), s=loS(X); float d=((q.y-lo_(X))-(q.x-X)*s)/sqrt(1.+s*s); return vec2(x,x<0.?length(q)*(d<0.?-1.:1.):d); }
      float g2(float a){ return exp(-a*a); }
      vec3 shard(vec2 p, vec2 at, float slope, float bend, float len, float size, vec3 tint){
        vec2 q=p-at; float x=max(q.x,0.), y=slope*x-bend*x*x, s=max(slope-2.*bend*x,.05), d=(q.y-y-(q.x-x)*slope)/sqrt(1.+s*s), l=x*sqrt(1.+slope*slope)/len, w=size*(.55+l*1.5);
        float on=smoothstep(-size*.2,size*.7,(q.x+q.y*slope)/sqrt(1.+slope*slope))*exp(-l*2.4)*smoothstep(1.15,.35,l), r=dot(q,q)/(size*size);
        return (mix(tint,vec3(.6,1.2,1.7),.30)*g2(d/(w*.45))*.95+tint*exp(-abs(d)/(w*1.2))*.60)*on+(mix(tint,vec3(.8,1.2,1.6),.5)*exp(-r*3.2)*1.2+tint*exp(-sqrt(r)*1.25)*.62)*(.88+.12*sin(uTime*2.+at.x*9.));
      }
      vec4 comet(vec2 q){
        float t=uTime;
        vec2 A=footU(q), B=footL(q); float a=max(A.x,0.), b=max(B.x,0.), da=A.y, db=B.y;
        float ia=smoothstep(-.03,.05,A.x), ib=smoothstep(.10,.9,B.x), tail=smoothstep(11.6,6.5,q.x);
        float wa=.030+.150*(1.-exp(-a/1.5))+.030*a, wb=.036+.135*(1.-exp(-b/1.8))+.034*b;
        float fa=1.10*exp(-a/3.6)+.42, fb=.66*exp(-b/3.0)+.54;
        float flow=.72+.34*vn(vec2(a*1.6,2.+t*.12))+.22*vn(vec2(a*4.2,8.+t*.12)), flob=.70+.36*vn(vec2(b*1.4,14.+t*.12))+.22*vn(vec2(b*3.8,21.+t*.12));
        vec3 white=vec3(.86,1.30,1.60), cyan=vec3(.10,.78,1.70), blue=vec3(.035,.25,1.45), deep=vec3(.035,.085,.95), rose=vec3(.72,.10,1.15), violet=vec3(.17,.055,1.10);
        float ca=smoothstep(1.2,5.5,a), cb=smoothstep(.45,2.2,b);
        float pil=vn(vec2((q.x-q.y*.12)*7.5+t*.0032,4.)), pil2=vn(vec2((q.x-q.y*.15)*19.+t*.0056,31.)), cross_=mix(1.,.62+.52*pil+.34*pil2,smoothstep(.35,1.1,q.x)*.85);
        float silkA=.40+.62*vn(vec2(da/wa*2.4+3.,a*.5+t*.0080))+.42*vn(vec2(da/wa*7.+13.,a*.35+t*.0112)), silkB=.36+.62*vn(vec2(db/wb*2.2+9.,b*.45+t*.0072))+.44*vn(vec2(db/wb*6.5+29.,b*.33+t*.0096));
        float da1=da/wa, db1=db/wb, up=max(db1,0.), dn=max(-db1,0.);
        vec3 c=(mix(white,mix(cyan,white,.25),smoothstep(.3,2.6,a))*g2(da1/mix(.34,.26,smoothstep(.5,2.,a)))*mix(1.05,.80,smoothstep(.6,2.4,a))*flow+mix(cyan,blue,ca)*g2(da1/1.05)*.72*silkA*mix(1.,cross_,.7)+blue*exp(-abs(da1)/1.9)*.34)*fa*ia;
        c+=(mix(mix(cyan,white,.22),rose,cb)*g2(up/.42)*g2(dn/.26)*mix(.62,.60,cb)*flob+mix(cyan,mix(blue,violet,smoothstep(3.,6.5,b)),smoothstep(.8,2.4,b))*g2(up/1.75)*g2(dn/.42)*.62*silkB*cross_+mix(blue,violet,cb*.6)*exp(-up/3.)*exp(-dn/1.7)*.26)*fb*ib;
        float hu=up_(max(q.x,0.)), hl=lo_(max(q.x,0.)), k=clamp((q.y-hl)/max(hu-hl,.02),0.,1.), in_=smoothstep(-.02,.12,k)*smoothstep(1.,.8,k)*step(0.,q.x);
        float fil=.45+.75*vn(vec2(k*7.,q.x*.55+t*.0080))+.35*vn(vec2(k*19.,q.x*.40+t*.0112));
        c+=mix(cyan,mix(blue,violet,smoothstep(3.,8.,q.x)*(1.-k)),smoothstep(.3,2.2,q.x))*in_*fil*(.70*exp(-q.x/1.5)+.13*exp(-q.x/7.))*cross_*smoothstep(.05,.5,q.x);
        float u=q.x; for(int i=0;i<3;i++) u=q.x+.16*max(lo_(max(u,0.))-q.y,0.);
        float h=lo_(max(u,0.))-q.y, r1=vn(vec2(u*2.1+t*.0028,3.)), r2=vn(vec2(u*6.3+t*.0040,7.)), r3=vn(vec2(u*15.+t*.0048,11.));
        float ray=smoothstep(.42,.98,r1*.62+r2*.34+r3*.16), len=.12+.62*pow(vn(vec2(u*1.3+t*.0016,17.)),1.6);
        float hang=ray*exp(-max(h,0.)/len)*smoothstep(-.04,.10,h)*smoothstep(.35,1.2,u)*(.55+.45*exp(-u/3.));
        c+=mix(vec3(.012,.085,.90),vec3(.060,.030,.85),smoothstep(1.5,5.,u))*hang*1.05;
        float near=min(abs(da),abs(db)), veil=exp(-near/.80);
        c+=vec3(.010,.030,.42)*veil*.42;
        float x0=q.x; for(int n=0;n<4;n++){ float X=max(x0,0.), sl=pathS(X); x0=X+((q.x-X)+(q.y-path(X))*sl)/(1.+sl*sl); }
        float y0=max(x0,0.), ps=pathS(y0), G=max(up_(y0)-lo_(y0),0.), dm=((q.y-path(y0))-(q.x-y0)*ps)/sqrt(1.+ps*ps);
        c*=smoothstep(.7,3.4,y0);
        vec2 fw=normalize(vec2(1.,pathS(0.))); float hx=dot(q,fw), hy=dot(q,vec2(-fw.y,fw.x)), near_=smoothstep(.0,.25,x0), X=mix(hx,y0,near_), Y=mix(hy,dm,near_), r=length(vec2(X,Y));
        float bendy=smoothstep(.15,1.2,X)*((vn(vec2(X*.8,51.))-.5)*.055+(vn(vec2(X*2.3,57.))-.5)*.012); Y+=bendy; r=length(vec2(X,Y));
        float p=max(r-X,0.), aw=sqrt(p), w=aw*(Y<0.?-1.:1.), cw=Y*.707/sqrt(r+.0004);
        float f1=vn(vec2(w*15.+3.,X*.42)), f2=vn(vec2(w*39.+f1*2.+9.,X*.30)), f3=vn(vec2(w*88.+f1*3.+21.,X*.46)), hair=f1*.34+f2*.40+f3*.26, spark=.5+.5*sin(t*.9+f2*17.+f1*9.), comb=smoothstep(.32,.74,hair)*(.84+.24*spark);
        float run=smoothstep(9.5,3.,X), v=0., bw=0., open_=smoothstep(.04,.5,X);
          v=exp(-p/.0010)*(.10+.80*exp(-X/1.4))+exp(-p/.0070)*(.21+.27*exp(-X/1.7))*mix(1.,.30+1.15*comb,open_)+exp(-p/.040)*(.20+.16*exp(-X/2.5))*mix(1.,.05+1.60*comb,open_)*(1.-smoothstep(.025,.07,p)*smoothstep(0.,.02,Y)*smoothstep(.8,1.6,X));
          v+=1.05/(1.+pow(r/.024,2.2)); bw=exp(-pow((aw-.262)/.030,2.))*.52*exp(-r/.24)+exp(-p/.06)*.13*exp(-r/.35);
        v=clamp(v*run,0.,1.); v=1.-(1.-v)*(1.-clamp(bw,0.,.9));
        float cool=smoothstep(-.10,.09,cw+.012);
        vec3 k1=mix(vec3(.070,.040,.42),vec3(.012,.075,.62),cool), k2=mix(vec3(.38,.13,1.05),vec3(.025,.28,1.30),cool), k3=mix(vec3(.94,.36,1.16),vec3(.10,.70,1.58),cool), k4=mix(vec3(1.18,.78,1.24),vec3(.55,1.16,1.55),cool), k5=vec3(1.36,1.36,1.42);
        vec3 glow=mix(vec3(0.),k1,smoothstep(.0,.15,v)); glow=mix(glow,k2,smoothstep(.10,.36,v)); glow=mix(glow,k3,smoothstep(.30,.60,v)); glow=mix(glow,k4,smoothstep(.55,.82,v)); glow=mix(glow,k5,smoothstep(.80,.99,v));
        c+=glow; c+=mix(vec3(.26,.14,.95),vec3(.03,.22,1.20),cool)*(exp(-r/.14)*.26+exp(-r/.50)*.15);
        float m=max(c.r,max(c.g,c.b)); return vec4(c,clamp(m*.40+veil*.42*tail,0.,1.));
      }
      void main(){
        vec4 k=comet(vQ); vec3 c=k.rgb; float m=max(c.r,max(c.g,c.b));
        vec2 e=smoothstep(vec2(-1.5,-2.3),vec2(-.7,-1.2),vQ)*smoothstep(vec2(12.4,7.2),vec2(11.4,6.),vQ); float f=e.x*e.y;
        vec3 day=mix(c,vec3(m)*vec3(.70,.98,1.20),.30);
        gl_FragColor=vec4(mix(c,day,uDay),mix(k.a,clamp(m*.86,0.,1.),uDay))*f;
      }`, 5);
    add(dust, `
      attribute vec4 iD; varying vec2 vQ; varying float vK; varying float vC;
      float hh(float x){ return fract(sin(x*91.345+iD.x*47.853)*4375.85); }
      void main(){
        float life=9.+10.*iD.y, ph=uTime/life+iD.w, turn=mod(floor(ph),97.), k=fract(ph), r1=hh(turn+1.), r2=hh(turn+2.), r3=hh(turn+3.), r4=hh(turn+4.);
        float x=(.15+8.*pow(r1,1.7))*(1.-.42*k)+.04, x0=.15+8.*pow(r1,1.7), off=(r2+r3-1.)*(.06+.15*x0)*(1.+.25*k); vec2 p=vec2(x,path(x)+off);
        vC=r4; vK=smoothstep(.3,2.2,x)*smoothstep(0.,.16,k)*smoothstep(1.,.55,k)*(.25+.75*pow(.5+.5*sin(uTime*(1.8+2.6*r3)+r4*30.),2.));
        vQ=position.xy; gl_Position=far(p+position.xy*iD.z*(1.-.4*k));
      }`, `
      varying vec2 vQ; varying float vK; varying float vC;
      void main(){
        if(vK<=.003) discard; float r=length(vQ); vec2 a=abs(vQ);
        float m=(exp(-r*r*38.)*1.7+(exp(-a.y*22.)*exp(-a.x*3.6)+exp(-a.x*22.)*exp(-a.y*3.6))*.75)*smoothstep(1.,.7,r)*vK;
        vec3 c=(mix(vec3(.45,.95,1.6),mix(vec3(1.3,.80,.50),vec3(1.2,.62,1.35),step(.62,vC)),step(.36,vC))+vec3(.40))*m; gl_FragColor=vec4(c,clamp(m*mix(.30,.85,uDay),0.,1.));
      }`, 6);
    const big = small ? 9 : 17, near = small ? 40 : 90, kids = small ? 3 : 4, total = big + near + big * kids, seed = new Float32Array(total * 4), home = new Float32Array(total * 4);
    const lead = []; for (let i = 0; i < big; i++) lead.push([r(), r(), 0.45 + 0.55 * r(), (i + 0.6 * r()) / big]);
    for (let i = 0; i < total; i++) {
      const kid = i >= big + near, me = i < big ? lead[i] : [r(), r(), 0.05 + 0.33 * Math.pow(r(), 2.4), r()];
      seed.set(me, i * 4); home.set(kid ? [...lead[Math.floor((i - big - near) / kids)].slice(0, 2), lead[Math.floor((i - big - near) / kids)][3], 2] : [0, 0, 0, i < big ? 0 : 1], i * 4);
    }
    const parts = new T.InstancedBufferGeometry();
    parts.index = quad.index; parts.setAttribute("position", quad.attributes.position); parts.setAttribute("iD", new T.InstancedBufferAttribute(seed, 4)); parts.setAttribute("iH", new T.InstancedBufferAttribute(home, 4)); parts.instanceCount = total;
    add(parts, `
      attribute vec4 iD; attribute vec4 iH; varying vec2 vQ; varying vec4 vS; varying vec2 vC;
      float hh(vec2 s, float x){ return fract(sin(x*91.345+s.x*47.853+s.y*13.7)*4375.85); }
      vec2 lane(float x, float x0, float side){ return vec2(x,path(x)+side*(.075+.225*pow(x0,.92))); }
      float far0(float r){ return 1.1+8.2*pow(r,1.1); }
      float run0(float r){ return .70+1.9*r; }
      vec4 chunk(vec2 s, float w){ float ph=uTime/(24.+12.*s.y)+w, u=mod(floor(ph),89.), k=fract(ph); return vec4(k,u,(hh(s,u+1.)<.5?-1.:1.)*(.16+.52*hh(s,u+2.)),hh(s,u+3.)); }
      void main(){
        float kind=iH.w, k, fade, size, len, born=9., dim=1.; vec2 at, back;
        if(kind<.5){
          vec4 c=chunk(iD.xy,iD.w); k=c.x; float x0=far0(c.w); born=x0; float x=x0-run0(c.w)*k, sd=c.z*(1.+.22*k); at=lane(x,x0,sd); back=lane(x+.12,x0,sd)-at; size=.078*iD.z; len=.80+1.70*iD.z; fade=smoothstep(0.,.18,k)*smoothstep(1.,.62,k)*1.15; k=clamp(x/9.,0.,1.);
        } else {
          float ph=uTime/(kind<1.5?7.+7.*iD.y:4.+4.*iD.y)+iD.w, u=mod(floor(ph),89.); k=fract(ph); float side=(hh(iD.xy,u+1.)<.5?-1.:1.)*(.18+.66*pow(hh(iD.xy,u+2.),1.2)), run=hh(iD.xy,u+3.);
          if(kind<1.5){ float x0=.22+6.8*run*run, x=x0-(.26+.24*x0)*k, sd=side*(1.+.30*k); born=x0; at=lane(x,x0,sd); back=lane(x+.10,x0,sd)-at; len=.09+.42*iD.z+.16*run; size=.062*iD.z+.0075; }
          else { vec4 c=chunk(iH.xy,iH.z); float x0=far0(c.w); born=x0; float x=x0-run0(c.w)*c.x, sd=c.z*(1.+.22*c.x), b=(.14+.95*run)*(1.-.30*k); vec2 o=lane(x,x0,sd), dir=normalize(lane(x+.12,x0,sd)-o), nrm=vec2(-dir.y,dir.x); at=o+dir*b+nrm*side*b*.26-vec2(0.,.04*b*b); back=dir+nrm*side*.26; len=.07+.34*iD.z; size=.054*iD.z+.007; dim=smoothstep(0.,.18,c.x)*smoothstep(1.,.62,c.x); }
          fade=smoothstep(0.,.18,k)*smoothstep(1.,.55,k)*dim; k=clamp(at.x/7.,0.,1.);
        }
        float burn=mix(.46,1.,smoothstep(.35,2.8,born)); size*=burn; len*=mix(.55,1.,burn);
        vec2 dir=normalize(back); vS=vec4(max(len,size*2.),size,fade*smoothstep(10.6,8.,at.x)*smoothstep(.22,.80,at.x)*mix(.78,1.,smoothstep(.6,2.4,at.x))*step(hh(iD.xy,9.),mix(.55,1.,smoothstep(.4,2.4,born))),k); vC=vec2(hh(iD.xy,7.),hh(iD.xy,8.));
        vec2 e=vec2(mix(-size*5.,vS.x,position.x*.5+.5),position.y*size*6.); vQ=e; gl_Position=far(at+dir*e.x+vec2(-dir.y,dir.x)*e.y);
      }`, `
      varying vec2 vQ; varying vec4 vS; varying vec2 vC;
      void main(){
        if(vS.z<.004) discard; float len=vS.x, z=vS.y, k=vS.w, l=max(vQ.x,0.)/len, w=z*(.62+.9*l), r=dot(vQ,vQ)/(z*z), edge=smoothstep(6.,4.,abs(vQ.y)/z)*smoothstep(-5.,-3.5,vQ.x/z);
        vec3 cold=vC.x<.42?vec3(.14,.62,1.62):(vC.x<.74?vec3(.46,.24,1.50):vec3(1.02,.30,1.05)), warm=vC.y<.5?vec3(1.50,.78,.34):vec3(1.40,.50,.50), hue=mix(mix(warm,cold,.35),cold,smoothstep(.12,.62,k)); if(vC.x<.42) hue=mix(vec3(.30,.95,1.65),hue,smoothstep(.0,.5,k));
        vec3 lit=mix(hue,vec3(1.35,1.30,1.35),.55*(1.-.5*k)); float on=smoothstep(-z*.2,z*.8,vQ.x)*pow(max(1.-l,0.),1.6)*exp(-l*1.1), br=.72+.45*vn(vec2(vQ.x*7.+uTime*.35,vC.y*90.)), beat=.86+.22*sin(uTime*(2.+3.*vC.y)+vC.x*40.);
        vec3 c=((lit*exp(-vQ.y*vQ.y/(w*w*.24))*.98+hue*exp(-abs(vQ.y)/(w*1.05))*.52)*on*br+mix(vec3(1.45,1.22,1.02),vec3(1.20,1.30,1.45),step(vC.x,.42))*exp(-r*2.4)*1.20+hue*exp(-sqrt(r)*1.15)*.62)*edge*vS.z*beat;
        float m=max(c.r,max(c.g,c.b)); c=mix(c,mix(c,vec3(m)*vec3(.80,.98,1.16),.25),uDay); gl_FragColor=vec4(c,clamp(m*mix(.42,.88,uDay),0.,1.));
      }`, 6);
    U.uGlow.value = 0.30;
  }

  let petals, burst, burstAt = 0, canopy = [];
  const BURST = 60;
  function buildFireflies() {
    const n = small ? 34 : 70, r = rnd(913), a = new Float32Array(n * 3), b = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a.set([-15 + r() * 32, 0.35 + Math.pow(r(), 1.6) * 4.6, -9 + r() * 16], i * 3);
      b.set([r() * 6.28, 0.5 + r(), 0.5 + r() * 0.9], i * 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(a, 3));
    g.setAttribute("aK", new T.BufferAttribute(b, 3));
    const m = new T.Points(g, material(`
      attribute vec3 aK; uniform float uTime; uniform float uDay; uniform float uDot; varying float vA; varying float vS;
      void main(){ vec3 p=position; float t=uTime*.22*aK.y+aK.x; p+=vec3(sin(t*1.3)*1.1,sin(t*2.1+aK.x)*.45,cos(t)*1.0);
        vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float soft=smoothstep(7.,2.5,-v.z);
        vA=(.35+.65*pow(.5+.5*sin(uTime*aK.y*1.4+aK.x*7.),2.))*(1.-uDay)*mix(1.,.28,soft); vS=soft; gl_PointSize=uDot*aK.z*mix(.17,.42,soft)/-v.z; }`,
      `varying float vA; varying float vS;
      void main(){ float d=length(gl_PointCoord-.5)*2.; float a=mix(pow(max(1.-d,0.),3.)*1.0+smoothstep(.22,.05,d)*2.4,smoothstep(1.,.86,d)*.34,vS)*vA; gl_FragColor=vec4(vec3(1.9,1.12,.38)*a,a*.2); }`,
      { uniforms: { uDot: { value: 900 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false;
    m.renderOrder = 5;
    m.onBeforeRender = () => { m.material.uniforms.uDot.value = H * ratio * look.z * 1.1; };
    scene.add(m);
  }

  function petalShape() {
    const nu = 8, nv = 9, P = [], I = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, wide = Math.pow(Math.sin(Math.pow(v, 0.72) * 2.62 + 0.05), 0.82) * 0.44 + 0.018;
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1, notch = Math.pow(v, 9) * (1 - Math.min(1, Math.abs(u) * 2.4)) * 0.20;
        P.push(u * wide, v - notch - 0.5 + Math.pow(v, 5) * (1 - u * u) * 0.06, u);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3));
    g.setIndex(I);
    return g;
  }

  function buildPetals(cards) {
    const leaf = petalShape();
    const make = (n, bursty) => {
      const g = new T.InstancedBufferGeometry();
      g.index = leaf.index;
      g.setAttribute("position", leaf.attributes.position);
      const o = new Float32Array(n * 4), s = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        if (bursty) o.set([0, -50, 0, -99], i * 4);
        else { const c = cards[Math.floor(Math.random() * cards.length)]; o.set([c.x, c.y, c.z, Math.random()], i * 4); }
        s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      }
      g.setAttribute("iO", new T.InstancedBufferAttribute(o, 4));
      g.setAttribute("iS", new T.InstancedBufferAttribute(s, 4));
      g.instanceCount = n;
      const m = new T.Mesh(g, material(`
        attribute vec4 iO; attribute vec4 iS; uniform float uTime; varying vec3 vN; varying vec3 vP; varying float vK; varying float vA; varying vec2 vU;
        mat3 rot(vec3 a){ vec3 c=cos(a),s=sin(a); return mat3(c.y*c.z,c.y*s.z,-s.y, s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y, c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y); }
        void main(){
          vec3 o; float sc=.026+iS.x*iS.x*.020; float t; float floorY=.016+iS.x*.008;
          float ph=iS.z*6.2832, w=1.5+iS.y*1.3, sw=.13+iS.x*.15, tumble=step(.70,iS.w), v0=mix(.36,.56,iS.y)+tumble*.16;
          #ifdef BURST
            t=max(uTime-iO.w,0.); float tl=(iO.y-floorY)/v0, life=tl+4.; vA=step(t,life)*smoothstep(0.,.25,uTime-iO.w)*(1.-smoothstep(life-1.2,life,t));
            float k=1.-exp(-t*1.4), f=min(t,tl);
            o=iO.xyz+vec3(cos(ph)*.20*k-.14*f,.06*k-v0*(f-k*.5),sin(ph)*.20*k+.04*f);
          #else
            float tl=(iO.y-floorY)/v0, life=tl+3.+iS.x*9.; t=mod(uTime+iO.w*life,life); vA=smoothstep(0.,.8,t)*(1.-smoothstep(life-1.5,life,t));
            float f=min(t,tl), born=uTime-t;
            o=iO.xyz+vec3(-(.26+.20*sin(born*.19+iS.x))*f-.016*f*f*iS.z,-v0*f,(.10*(iS.x-.4)+.07*sin(born*.13))*f);
          #endif
          float g=w*f+ph, air=1.-smoothstep(tl-.45,tl,t), a1=cos(g), a2=cos(g*.77+iS.x*5.);
          o+=vec3(sin(g)*sw,.030*cos(2.*g)*air,sin(g*.77+iS.x*5.)*sw*.8); o.y=max(o.y,floorY);
          vec3 ang=mix(vec3(1.45+a2*.75,a1*.95,ph+f*(.35+iS.y*.7)),vec3(f*(2.6+iS.y*2.4)+ph,a1*.6,ph+f*.5),tumble); ang=mix(vec3(1.50+(iS.y-.5)*.24,(iS.x-.5)*.30,ang.z),ang,air);
          sc*=smoothstep(1.4,3.6,distance(cameraPosition,o));
          mat3 R=rot(ang); float u=position.z, v=position.y+.5; float cup=mix(.22,.62,iS.y), bend=mix(-.05,.42,iS.x), curl=mix(-.30,.40,iS.z); cup*=mix(.7,1.,air);
          float x=position.x*.92, y=position.y; vec3 q=vec3(x,y,cup*x*x*2.2+bend*(v*v-.3)+curl*x*y);
          vec3 tx=vec3(1.,0.,cup*x*4.4+curl*y), ty=vec3(0.,1.,bend*2.*v+curl*x);
          vec3 p=o+R*(q*sc*vA*2.4); vN=R*normalize(cross(tx,ty)); vU=vec2(u,v); vP=p; vK=fract(iS.w*7.3); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`, LIGHT + `
        varying vec3 vN; varying vec3 vP; varying float vK; varying float vA; varying vec2 vU;
        void main(){ if(vA<.01) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
          vec3 V=normalize(cameraPosition-vP); float v=vU.y, u=abs(vU.x);
          vec3 tip=mix(vec3(.955,.775,.835),vec3(.985,.915,.930),vK), heart=mix(vec3(.88,.40,.54),vec3(.93,.60,.69),vK);
          vec3 b=mix(heart,tip,smoothstep(-.05,.34,v)); b=mix(b,mix(heart,tip,.62),smoothstep(.70,1.,u)*.22+smoothstep(.93,1.,v)*.18);
          float near=smoothstep(.05,.008,fwidth(v)); float ribs=abs(fract(vU.x*(3.4-1.2*v)+.5)-.5)*2.; b*=1.-(.09*smoothstep(.34,.0,ribs)*smoothstep(.95,.25,v)+.06*smoothstep(.10,.0,u))*near;
          float through=pow(max(dot(-V,uSun),0.),2.)*.5+.5*max(dot(-n,uSun),0.); float nv=1.-abs(dot(n,V));
          vec3 lamp=lampLight(vP,n)*1.0+lampLight(vP,-n)*vec3(.70,.42,.44);
          vec3 c=b*(ambient(n)*1.05+sunCol()*(max(dot(n,uSun),0.)*.80+.10)+lamp)+b*b*sunCol()*through*vec3(1.,.74,.78)*.70;
          c+=(ambient(vec3(0.,1.,0.))*.22+sunCol()*.08)*pow(nv,3.)+b*mix(vec3(.04,.02,.03),vec3(.05),uDay);
          gl_FragColor=vec4(haze(c,distance(cameraPosition,vP),.0115),1.); }`,
        { side: T.DoubleSide, defines: bursty ? { BURST: 1 } : {} }));
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    petals = make(small ? 420 : 1100, false);
    burst = make(BURST, true);
  }

  function shedPetals(from, n) {
    const a = burst.geometry.attributes.iO;
    for (let i = 0; i < n; i++) {
      const c = from[Math.floor(Math.random() * from.length)];
      a.array.set([c.x + (Math.random() - 0.5) * c.s, c.y - Math.random() * c.s * 0.6, c.z + c.s * 0.5, U.uTime.value + Math.random() * 1.1], burstAt * 4);
      burstAt = (burstAt + 1) % BURST;
    }
    a.needsUpdate = true;
  }

  function brush(x, y) {
    let hit = null, depth = 1;
    canopy.forEach((c) => {
      const s = project(probe.set(c.x, c.y, c.z));
      if (s.z < depth && Math.hypot(s.x - x, s.y - y) < c.s * lens.unit * 0.9) { hit = c; depth = s.z; }
    });
    if (!hit) return false;
    U.uTouch.value.set(hit.x, hit.y, hit.z, 1);
    shedPetals(canopy.filter((c) => Math.hypot(c.x - hit.x, c.y - hit.y, c.z - hit.z) < 0.65), 4 + Math.floor(Math.random() * 4));
    return true;
  }

  function bakeShadow() {
    const S = SHADE, t = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    t.depthTexture = new T.DepthTexture(S, S, T.UnsignedIntType);
    const c = new T.OrthographicCamera(-27, 27, 18, -18, 1, 90), at = V3(0.5, 2.5, -1);
    c.position.copy(at).addScaledVector(U.uSun.value, 44);
    c.lookAt(at);
    c.updateMatrixWorld();
    U.uShadowM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const hidden = scene.children.filter((o) => o.visible && !solid.includes(o));
    hidden.forEach((o) => (o.visible = false));
    renderer.setRenderTarget(t);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    hidden.forEach((o) => (o.visible = true));
    U.uShadow.value = t.depthTexture;
    return t;
  }

  const items = [];
  const itemScene = new T.Scene();
  const itemCam = new T.PerspectiveCamera(13, 1, 10, 12000);
  const key = new T.DirectionalLight(0xffffff, 1);
  const fill = new T.DirectionalLight(0xffffff, 1);
  const hemi = new T.HemisphereLight(0xffffff, 0x222222, 1);
  key.position.set(-0.6, 0.9, 0.9);
  fill.position.set(0.9, -0.25, 0.6);
  itemScene.add(key, fill, hemi);
  const itemMats = [];
  let envs;

  function buildEnv() {
    const gen = new T.PMREMGenerator(renderer);
    const one = (sky, low, warm, w) => {
      const s = new T.Scene();
      const add = (c, k, p, q) => {
        const m = new T.Mesh(new T.PlaneBufferGeometry(q[0], q[1]), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide, toneMapped: false }));
        m.position.set(p[0], p[1], p[2]);
        m.lookAt(0, 0, 0);
        s.add(m);
      };
      s.background = new T.Color(low);
      add(sky, 1.6 * w, [0, 8, 0], [16, 16]);
      add(sky, 2.6 * w, [-7, 4, 5], [5, 7]);
      add(warm, 4.5, [7, 0.5, 5], [1.4, 5]);
      add(warm, 2.2, [-3, -5, 6], [6, 1.2]);
      add("#ffb3c8", 0.9 * w + 0.2, [2, 5, -7], [10, 4]);
      return gen.fromScene(s, 0.03).texture;
    };
    envs = [one("#3f5f8f", "#0a0f18", "#ffa552", 0.8), one("#cfe0ff", "#8d8494", "#ffd0a4", 1.5)];
    gen.dispose();
  }

  function lit(opts, env) {
    const own = Object.assign({ vertexColors: true, roughness: 0.62, metalness: 0 }, opts);
    delete own.weave;
    const m = new T.MeshStandardMaterial(own);
    m.userData.env = env || 1;
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aX; varying vec2 vX; varying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvX=aX.xy; vL=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vX; varying vec3 vL;")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(1.05-vX.y*.95,.08,1.);")
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + (opts.weave || ""))
        .replace("#include <aomap_fragment>", "float ao=mix(.18,1.,vX.x); reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(.55,1.,vX.x); reflectedLight.indirectSpecular*=ao;");
    };
    itemMats.push(m);
    return m;
  }

  function split(g, test) {
    const x = g.attributes.aX.array, idx = g.index.array, a = [], b = [];
    for (let i = 0; i < idx.length; i += 3) (test(x[idx[i] * 4 + 2]) ? a : b).push(idx[i], idx[i + 1], idx[i + 2]);
    return [a, b].map((l) => {
      const n = new T.BufferGeometry();
      for (const k in g.attributes) n.setAttribute(k, g.attributes[k]);
      n.setIndex(l);
      return n;
    });
  }

  const WASHI = `{
      vec2 q=vUv*vec2(40.,100.); float f=0., amp=.5; vec2 r=q;
      for(int i=0;i<3;i++){ vec2 c=floor(r), e=fract(r); e=e*e*(3.-2.*e); vec4 h=fract(sin(vec4(dot(c,vec2(12.9,78.2)),dot(c+vec2(1.,0.),vec2(12.9,78.2)),dot(c+vec2(0.,1.),vec2(12.9,78.2)),dot(c+1.,vec2(12.9,78.2))))*43758.5); f+=amp*mix(mix(h.x,h.y,e.x),mix(h.z,h.w,e.x),e.y); r=mat2(.8,.6,-.6,.8)*r*vec2(.45,2.6)+7.; amp*=.6; }
      float laid=.5+.5*sin(vUv.y*620.); diffuseColor.rgb*=.80+.26*f+.05*laid;
    }`;

  function iconFace(icon, ink, paper) {
    return paint(320, 800, (c, w, h) => {
      c.fillStyle = paper;
      c.fillRect(0, 0, w, h);
      c.lineCap = "round";
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.3, l = 8 + Math.random() * 34;
        c.strokeStyle = i % 3 ? "rgba(255,255,255," + (0.10 + Math.random() * 0.25) + ")" : "rgba(120,84,58," + (0.04 + Math.random() * 0.10) + ")";
        c.lineWidth = 0.6 + Math.random() * 1.1;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 6, y + Math.sin(a) * l * 0.5 - 6, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
      }
      const wash = c.createLinearGradient(0, h, 0, h * 0.45);
      wash.addColorStop(0, ink); wash.addColorStop(1, "rgba(255,255,255,0)");
      c.globalAlpha = 0.34; c.fillStyle = wash; c.fillRect(0, h * 0.45, w, h * 0.55);
      const bloom = (x, y, r, a, o) => { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = o; c.fillStyle = ink; for (let i = 0; i < 5; i++) { c.rotate(1.25664); c.beginPath(); c.moveTo(0, -r * 0.14); c.bezierCurveTo(-r * 0.62, -r * 0.42, -r * 0.42, -r, -r * 0.10, -r * 0.94); c.lineTo(0, -r * 0.80); c.lineTo(r * 0.10, -r * 0.94); c.bezierCurveTo(r * 0.42, -r, r * 0.62, -r * 0.42, 0, -r * 0.14); c.fill(); } c.restore(); };
      bloom(66, 118, 40, 0.3, 0.30); bloom(150, 70, 22, 0.9, 0.22); bloom(250, 690, 58, 0.5, 0.42); bloom(140, 742, 34, 0.1, 0.32); bloom(278, 580, 22, 0.7, 0.24);
      c.globalAlpha = 1; c.fillStyle = ink; c.fillRect(0, 0, w, 22);
      c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(0, 22, w, 3);
      c.save();
      c.fillStyle = ink; c.translate(w / 2 - 102, h * 0.47 - 102);
      c.scale(8.5, 8.5);
      (ICONS[icon].match(/ d="([^"]+)"/g) || []).forEach((d) => c.fill(new Path2D(d.slice(4, -1)), "evenodd"));
      c.restore();
    });
  }

  let G, TX, plain, ropeMat;
  function buildItems(geo, tex) {
    G = geo; TX = tex;
    plain = lit({ weave: `
      if(vL.y<-.955&&vL.y>-1.30){
        float a=atan(vL.x,vL.z), k=vL.y*6.; float th=.5+.5*sin(a*46.+sin(k+a*3.)*1.2), lock=.5+.5*sin(a*13.+k*.7);
        diffuseColor.rgb*=vL.y<-.985?(.50+.62*th)*(.78+.30*lock)*mix(.80,1.06,smoothstep(-1.27,-1.05,vL.y)):.80+.30*sin(vL.y*900.);
      }` });
    ropeMat = new T.MeshBasicMaterial({ color: 0x74322f, toneMapped: false });
    const wood = lit({ map: tex.wood });
    const rope = new T.CylinderBufferGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
    rope.setAttribute("aX", new T.BufferAttribute(new Uint8Array(rope.attributes.position.count * 4).fill(255).map((v, i) => (i % 4 === 1 ? 20 : v)), 4, true));

    const shell = (el, kind) => {
      const o = { el, kind, link: el.closest("a"), hold: new T.Group(), body: new T.Group(), x: 0, y: 0, a: 0, va: 0, f: 0, vf: 0, w: 0, vw: 0, hot: 0, rope: null, seed: Math.random() * 9 };
      o.hold.add(o.body);
      itemScene.add(o.hold);
      items.push(o);
      return o;
    };
    const iron = lit({ vertexColors: false, color: 0x575053, metalness: 0.78 }, 1.15);
    const wear = (g, gloss) => {
      g.setAttribute("aX", new T.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).fill(255).map((v, i) => (i % 4 === 1 ? gloss : v)), 4, true));
      return g;
    };
    const forged = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.sin(x * 190 + y * 70) * Math.cos(y * 150 - z * 90) * k; p.setXYZ(i, x + d, y + d * 0.6, z + d); } g.computeVertexNormals(); return g; };
    const lift = 0.40, nailLen = 0.150;
    const shank = wear(forged(new T.CylinderBufferGeometry(0.0132, 0.0112, nailLen, 14, 6).rotateX(Math.PI / 2), 0.0005), 96);
    const cap = wear(forged(new T.LatheBufferGeometry([[0, 0.0085], [0.012, 0.0080], [0.024, 0.0058], [0.0315, 0.0022], [0.0330, -0.0018], [0.0305, -0.0052], [0.013, -0.0068]].map((p) => new T.Vector2(p[0], p[1])).reverse(), 22).rotateX(Math.PI / 2), 0.0009), 120);
    const dent = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: paint(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 5, 32, 32, 31);
      g.addColorStop(0, "rgba(22,8,12,.95)"); g.addColorStop(0.45, "rgba(28,11,15,.62)"); g.addColorStop(1, "rgba(30,12,16,0)");
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }) });
    const pin = (o) => {
      const n = new T.Group(), put = (g, m, x, y, z) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); n.add(q); return q; };
      const spike = new T.Group();
      spike.rotation.set(-lift, 0.42, 0, "YXZ");
      spike.position.set(0, -0.0132, 0);
      const body = new T.Mesh(shank, iron), top = new T.Mesh(cap, iron);
      body.position.z = 0.056 - nailLen / 2;
      top.position.z = 0.060;
      spike.add(body, top);
      n.add(spike);
      const end = V3(0, 0, 0.056 - nailLen).applyEuler(spike.rotation).add(spike.position);
      put(new T.PlaneBufferGeometry(0.105, 0.085), dent, end.x, end.y, end.z).renderOrder = -2;
      const lip = put(new T.PlaneBufferGeometry(0.044, 0.036), dent, end.x + 0.004, end.y + 0.003, end.z + 0.012);
      lip.renderOrder = 2;
      itemScene.add(n);
      o.nail = n;
    };
    const hang = (o) => {
      o.rope = new T.Mesh(rope, ropeMat);
      o.hold.add(o.rope);
    };
    const mesh = (g, m) => new T.Mesh(g, m);
    if (!crest.scene) {
      crest.scene = new T.Scene();
      crest.scene.add(...itemScene.children.filter((o) => o.isLight).map((o) => o.clone()));
      crest.scene.environment = itemScene.environment;
      crest.mat = new T.ShaderMaterial({
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: "varying vec2 vUv; uniform sampler2D uA; uniform float uPx; void main(){ vec4 c=vec4(0.); for(int y=0;y<4;y++) for(int x=0;x<4;x++) c+=texture2D(uA,vUv+(vec2(float(x),float(y))-1.5)*uPx); gl_FragColor=c/16.; }",
        uniforms: { uA: { value: null }, uPx: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
        blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor
      });
      crest.quad = mesh(new T.PlaneBufferGeometry(1, 1), crest.mat);
      crest.quad.renderOrder = 9;
      itemScene.add(crest.quad);
    }

    document.querySelectorAll("[data-hang]").forEach((el) => {
      const kind = el.dataset.hang;
      if (/^lamp/.test(kind)) {
        const o = shell(el, "lamp"), p = split(geo[kind], (k) => k === 14), own = { uDay: U.uDay, uGlow: { value: 1 } };
        const tint = new T.Color().fromArray(p[0].attributes.color.array, p[0].index.array[0] * 3);
        const skin = new T.ShaderMaterial({ vertexShader: PAPER[0], fragmentShader: PAPER[1], uniforms: own, toneMapped: false });
        const halo = mesh(new T.PlaneBufferGeometry(4.4, 4.4), new T.ShaderMaterial({
          vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader: HALO, uniforms: Object.assign({ uTint: { value: tint.clone().lerp(new T.Color(1, 0.62, 0.3), 0.55) } }, own),
          transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false
        }));
        halo.position.z = -0.9;
        halo.renderOrder = -1;
        const g = new T.Group();
        g.add(halo, mesh(p[0], skin), mesh(p[1], plain));
        g.position.y = -0.9865;
        o.body.add(g);
        o.unit = 1.44;
        o.glow = own.uGlow;
        hang(o);
        pin(o);
      } else if (kind === "bell") {
        const o = shell(el, "bell"), tint = new T.Color(el.dataset.tint), ink = el.dataset.tint;
        const lens = tint.clone().convertSRGBToLinear(), blow = (inner) => new T.ShaderMaterial({ vertexShader: GLASS[0], fragmentShader: GLASS[1], uniforms: { uTint: { value: new T.Vector3(lens.r, lens.g, lens.b).lerp(new T.Vector3(1, 1, 1), 0.28) }, uDay: U.uDay, uSwing: swing }, defines: inner ? { INNER: 1 } : {}, side: inner ? T.FrontSide : T.BackSide, transparent: true, depthWrite: false, toneMapped: false });
        const swing = o.sheen = { value: 0 };
        const painted = lit({ vertexColors: false, color: el.dataset.mark || "#ffffff" });
        const cap = new T.Group();
        cap.add(mesh(geo.bell, blow(true)), mesh(geo.bellcord, plain), mesh(geo.bellpaint, painted), mesh(geo.bell, blow(false)));
        cap.children.forEach((m, i) => { m.position.y = -0.56; m.renderOrder = i; });
        o.strip = new T.Group();
        o.strip.position.y = -0.74;
        const cloth = new T.PlaneBufferGeometry(0.40, 1.0, 6, 18).translate(0, -0.5, 0), at = cloth.attributes.position;
        for (let i = 0; i < at.count; i++) { const y = at.getY(i), x = at.getX(i); at.setZ(i, Math.sin(y * 5.2 + 0.6) * 0.045 * -y + x * x * 0.55 + Math.sin(x * 9 + y * 3) * 0.006); }
        cloth.computeVertexNormals();
        cloth.setAttribute("aX", new T.BufferAttribute(new Uint8Array(at.count * 4).fill(255).map((v, i) => (i % 4 === 1 ? 30 : v)), 4, true));
        const face = mesh(cloth, lit({ weave: WASHI, map: iconFace(el.dataset.icon, ink, "#f6eadb"), side: T.DoubleSide, vertexColors: false }));
        const thread = mesh(new T.CylinderBufferGeometry(0.007, 0.007, 0.13, 6), ropeMat);
        face.position.y = -0.06; thread.position.y = 0.0;
        o.strip.add(face, thread);
        o.body.add(cap, o.strip);
        o.unit = 0.74; o.va = 0;
        hang(o);
      } else if (kind === "logo") {
        const o = shell(el, "logo");
        crest.scene.add(o.hold);
        crest.item = o;
        o.body.add(mesh(geo.slab, plain), mesh(geo.slabface, lit({ map: tex.logo })));
        const back = mesh(geo.slabface, lit({ map: tex.logo }));
        back.rotation.y = Math.PI;
        o.body.add(back);
        o.unit = 1;
      }
    });
  }

  function dropItems() {
    items.splice(0).forEach((o) => {
      o.hold.parent.remove(o.hold);
      if (o.nail) itemScene.remove(o.nail);
      o.hold.traverse((m) => {
        if (!m.isMesh || !m.material.map) return;
        if (m.material.map === TX.wood || m.material.map === TX.logo) return;
        m.material.map.dispose();
        m.material.dispose();
        itemMats.splice(itemMats.indexOf(m.material), 1);
      });
    });
  }

  const post = {};
  function buildPost() {
    const tri = new T.BufferGeometry();
    tri.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    post.scene = new T.Scene();
    post.cam = new T.Camera();
    post.quad = new T.Mesh(tri);
    post.quad.frustumCulled = false;
    post.scene.add(post.quad);
    const vs = "varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }";
    const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: "varying vec2 vUv; uniform sampler2D uA; uniform vec2 uPx;" + fs, uniforms: Object.assign({ uA: { value: null }, uPx: { value: new T.Vector2() } }, u), depthTest: false, depthWrite: false, toneMapped: false });
    post.down = pass("void main(){ vec4 s=texture2D(uA,vUv)*4.; s+=texture2D(uA,vUv+uPx)+texture2D(uA,vUv-uPx)+texture2D(uA,vUv+vec2(uPx.x,-uPx.y))+texture2D(uA,vUv+vec2(-uPx.x,uPx.y)); gl_FragColor=min(s/8.,vec4(24.)); }");
    post.up = pass("void main(){ vec2 h=uPx; vec4 s=texture2D(uA,vUv+vec2(-h.x*2.,0.))+texture2D(uA,vUv+vec2(h.x*2.,0.))+texture2D(uA,vUv+vec2(0.,h.y*2.))+texture2D(uA,vUv+vec2(0.,-h.y*2.)); s+=(texture2D(uA,vUv+vec2(-h.x,h.y))+texture2D(uA,vUv+h)+texture2D(uA,vUv+vec2(h.x,-h.y))+texture2D(uA,vUv-h))*2.; gl_FragColor=s/12.; }");
    post.final = pass(`
      uniform sampler2D uWide; uniform float uPaint; uniform float uTime; uniform float uDay; uniform vec4 uScrim;
      vec3 tone(vec3 x){ x=max(x,0.); return mix(x,1.-.42*exp(-(x-.58)/.42),step(.58,x)); }
      float n(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec3 c=texture2D(uA,vUv).rgb, w=texture2D(uWide,vUv).rgb; { vec3 a=texture2D(uA,vUv+vec2(uPx.x,0.)).rgb,b=texture2D(uA,vUv-vec2(uPx.x,0.)).rgb,d=texture2D(uA,vUv+vec2(0.,uPx.y)).rgb,e=texture2D(uA,vUv-vec2(0.,uPx.y)).rgb; vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e))); c=clamp(c+(c*4.-a-b-d-e)*.30,lo*.86,hi*1.12); } c=c*mix(mix(.90,.95,uDay),.965,uPaint)+w*mix(mix(.30,.075,uDay),.035,uPaint);
        vec2 q=(vUv-uScrim.xy)/uScrim.zw; float sc=exp(-dot(q,q));
        vec3 veil=mix(vec3(.030,.026,.090),vec3(.80,.93,1.),uDay);
        c=mix(c,veil,clamp(sc*mix(.52,.32,uDay),0.,1.));
        c*=1.-dot(vUv-.5,vUv-.5)*mix(.38,.16,uDay)*(1.-uPaint*.85);
        c=pow(max(c,0.),vec3(mix(1.60,1.28,uDay)))*1.05; c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(l),c,mix(1.02,.97,uDay)),0.); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),mix(.30,.20,uDay)); c+=(n(vUv+fract(uTime))-.5)*.006;
        gl_FragColor=vec4(c,1.);
      }`, { uWide: { value: null }, uTime: U.uTime, uDay: U.uDay, uPaint: U.uPaint, uScrim: { value: new T.Vector4(0.2, 0.3, 0.5, 0.5) } });
  }

  const dense = () => small ? Math.min(devicePixelRatio || 1, 1.25) : Math.min(2, Math.max(1.5, (devicePixelRatio || 1) * 1.5));
  let W = 1, H = 1, ratio = 1, quality = dense(), mirror;
  function resize() {
    W = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    ratio = quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    const w = Math.round(W * ratio), h = Math.round(H * ratio);
    [post.main].concat(post.d || [], post.u || []).forEach((t) => t && t.dispose());
    post.main = new T.WebGLMultisampleRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat });
    post.main.samples = small || ratio > 1.3 ? 2 : 4;
    const base = Math.min(1, ratio) * (small ? Math.max(1, ratio) : 1), rt = (k) => new T.WebGLRenderTarget(Math.max(2, Math.round(W * base) >> k), Math.max(2, Math.round(H * base) >> k), { type: T.HalfFloatType, depthBuffer: false });
    post.d = [1, 2, 3, 4, 5].map(rt);
    post.u = [null, null, rt(3), rt(4)];
    mirror.target.setSize(Math.max(2, Math.round(w / Math.max(2, ratio))), Math.max(2, Math.round(h / Math.max(2, ratio))));
    itemCam.aspect = W / H;
    itemCam.position.z = H / 2 / Math.tan((itemCam.fov * Math.PI) / 360);
    itemCam.far = itemCam.position.z + 2000;
    itemCam.updateProjectionMatrix();
    measure();
  }

  let docY = 0;
  const view = { p: [-3.4, 3.1, 14.6], t: [-1.9, 3.35, 0], w: 1440, h: 810, f: 405 / Math.tan((22 * Math.PI) / 180) };
  const lens = { k: 1, x: 0, y: 0, unit: 90 };
  const WIDE = {
    bell: [[512, 176, 54, 14], [612, 196, 54, 42], [704, 150, 54, 12]],
    ema: [[850, 448, 108], [1070, 246, 108], [1206, 470, 108], [1352, 236, 108]],
    title: [[606, 652], [1012, 684]]
  };
  const TALL = {
    bell: [[737, 130, 60, 6], [809, 130, 60, 84], [881, 130, 60, 0]],
    ema: [[836, 446, 142], [1078, 246, 142], [1200, 470, 142], [1342, 236, 140]],
    title: null
  };
  let arms = [], trunk = [];
  const knotOf = new Map();
  const play = document.querySelector(".play");

  function arrange() {
    const narrow = W <= 900, plan = narrow ? TALL : WIDE;
    const hello = document.querySelector(".hello").getBoundingClientRect();
    root.classList.add("staged");
    if (narrow) {
      lens.k = Math.min(W / 390, H / 700) * 0.52;
      lens.x = W / 2 - 1052 * lens.k;
      lens.y = hello.bottom + scrollY + 6 + Math.max(0, H - 700) * 0.18 - 118 * lens.k;
    } else {
      const left = document.getElementById("donate").getBoundingClientRect().right + clamp(W * 0.035, 20, 60), room = W - left - clamp(W * 0.026, 16, 44);
      lens.k = Math.min(room / 960, H / 1190);
      const spare = H - 960 * lens.k;
      lens.x = left + (room - 918 * lens.k) * 0.5 - 485 * lens.k;
      lens.y = H * 0.955 - 745 * lens.k;
    }
    lens.unit = (view.f * lens.k) / 11;
    const put = (el, s) => {
      el.style.left = lens.x + s[0] * lens.k + "px";
      el.style.top = lens.y + s[1] * lens.k + "px";
      if (s[2]) el.style.setProperty("--w", s[2] * lens.k + "px");
    };
    play.style.setProperty("--k", lens.k);
    aimRest();
    const limb = (x, y) => {
      let best = null;
      arms.forEach((arm) => {
        for (let i = 1; i < arm.length; i++) {
          const a = project(arm[i - 1].p), b = project(arm[i].p);
          if ((a.x - x) * (b.x - x) > 0) continue;
          const t = clamp((x - a.x) / (b.x - a.x || 1), 0, 1), py = mix(a.y, b.y, t), gap = Math.abs(py - y);
          if (!best || gap < best.gap) best = { gap, y: py, r: mix(arm[i - 1].r, arm[i].r, t) * lens.unit, p: arm[i - 1].p.clone().lerp(arm[i].p, t) };
        }
      });
      return best;
    };
    const seat = (sel, list, fit) => document.querySelectorAll(sel).forEach((el, i) => {
      const s = list[i];
      if (!s) return;
      const x = lens.x + s[0] * lens.k, y = lens.y + s[1] * lens.k, on = limb(x, y);
      if (on) knotOf.set(el, on.p);
      put(el, [s[0], (fit(s, on ? on.y : y, on ? on.r : 0) - lens.y) / lens.k, s[2]]);
    });
    seat("#list-social .item", plan.bell, (s, y, r) => y + r * 0.5 + s[3] * lens.k);
    seat("#list-works .item", plan.ema, (s, y, r) => y + r * 0.35);
    if (plan.title) play.querySelectorAll("h2").forEach((el, i) => put(el, plan.title[i]));
  }

  const TREE = V3(1.6, 2.6, 1.0), ORBIT = { yaw: 0.62, down: -0.42, up: 0.34, near: 3.6, far: 0.80 };
  const base = { k: 1, x: 0, y: 0 };
  const look = { z: 1, x: 0, y: 0, yaw: 0, tip: 0 }, want = { z: 1, x: 0, y: 0, yaw: 0, tip: 0 };
  const away = () => Math.abs(want.z - 1) > 0.01 || Math.abs(want.yaw) > 0.01 || Math.abs(want.tip) > 0.01;

  function fence() {
    const span = (v, size) => (want.z >= 1 ? clamp(v, size * (1 - want.z), 0) : (1 - want.z) * size * 0.5);
    want.x = span(want.x, W);
    want.y = span(want.y, H);
    dirty = true;
    root.classList.toggle("moved", away());
  }

  function zoomAt(x, y, by) {
    const z = clamp(want.z * by, ORBIT.far, ORBIT.near), r = z / want.z;
    want.x = x - (x - want.x) * r;
    want.y = y - (y - want.y) * r;
    want.z = z;
    fence();
  }

  function resetView() { Object.assign(want, { z: 1, x: 0, y: 0, yaw: 0, tip: 0 }); fence(); }

  function groundAt(x, y, inv, from) {
    const a = V3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).applyMatrix4(inv).sub(from).normalize();
    if (a.y > -0.012) return null;
    return a.multiplyScalar(-from.y / a.y).add(from);
  }

  let corners = null;
  function measure() {
    aimRest();
    measureRest();
    Object.assign(base, { k: lens.k, x: lens.x, y: lens.y });
    const inv = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
    corners = [[12, H * 0.92], [W - 12, H * 0.92], [W / 2, H - 12]].map((q) => groundAt(q[0], q[1], inv, camera.position));
    fence();
    aimCamera();
  }

  function measureRest() {
    arrange();
    const y = scrollY;
    showSigns();
    items.forEach((o) => {
      if (o.link) o.link.style.transform = "";
      const r = o.el.getBoundingClientRect();
      o.box = { x: r.left + r.width / 2, t: r.top + y, w: r.width, h: r.height };
      if (!o.rope && o.kind !== "lamp") return;
      o.knot = knotOf.get(o.link) || V3((o.box.x / W) * 2 - 1, 1 - ((o.box.t - 20) / H) * 2, 0.9).unproject(camera);
      const s = project(o.knot);
      o.rest = { x: s.x, y: s.y };
      o.len = o.kind === "lamp" ? 0 : Math.max(0, o.box.t - s.y);
      o.far = camera.position.distanceTo(o.knot);
    });
    items.filter((o) => o.kind === "lamp").forEach((o, i) => U.uLamps.value[6 + i].set(o.knot.x, o.knot.y - 1.05, o.knot.z + 0.2));
    if (petalTex) tieKnots();
    dirty = true;
  }

  const eye = V3(0, 0, 0), aim = V3(0, 0, 0), probe = V3(0, 0, 0);
  const mouse = { px: -999, py: -999, vx: 0, vy: 0 };
  let dirty = true;

  function aimRest() {
    eye.fromArray(view.p);
    aim.fromArray(view.t);
    lay();
  }

  const turn = new T.Matrix4(), tilt = new T.Matrix4(), axis = V3(1, 0, 0);
  function aimCamera() {
    eye.fromArray(view.p).sub(TREE);
    aim.fromArray(view.t).sub(TREE);
    turn.makeRotationY(look.yaw);
    axis.set(Math.cos(look.yaw), 0, -Math.sin(look.yaw));
    const low = Math.max(look.tip, -0.09);
    tilt.makeRotationAxis(axis, -low).multiply(turn);
    eye.applyMatrix4(tilt).add(TREE);
    aim.applyMatrix4(tilt).add(TREE);
    if (look.tip < low) aim.sub(eye).applyAxisAngle(axis, low - look.tip).add(eye);
    lens.k = base.k * look.z;
    lens.x = base.x * look.z + look.x;
    lens.y = base.y * look.z + look.y;
    lens.unit = (view.f * lens.k) / 11;
    lay();
  }

  function lay() {
    camera.position.copy(eye);
    const f = 2 * view.f * lens.k, n = camera.near, r = camera.far;
    camera.projectionMatrix.set(
      f / W, 0, 1 - (2 * (lens.x + (view.w / 2) * lens.k)) / W, 0,
      0, f / H, (2 * (lens.y + (view.h / 2) * lens.k)) / H - 1, 0,
      0, 0, -(r + n) / (r - n), (-2 * r * n) / (r - n),
      0, 0, -1, 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  }

  function placeCamera(dt) {
    const go = calm ? 1 : 1 - Math.exp(-dt * 11);
    for (const k in look) {
      look[k] += (want[k] - look[k]) * go;
      if (Math.abs(want[k] - look[k]) < 0.0004) look[k] = want[k];
    }
    aimCamera();
    U.uEnergy.value = calm ? 1 : Math.min(1, U.uEnergy.value + dt * 0.28);
  }

  function drawMirror() {
    mirrorCam.copy(camera);
    mirrorCam.position.set(eye.x, -eye.y, eye.z);
    mirrorCam.up.set(0, -1, 0);
    mirrorCam.lookAt(aim.x, -aim.y, aim.z);
    mirrorCam.updateMatrixWorld();
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCam.projectionMatrix.elements[8] *= -1;
    mirror.mesh.visible = burst.visible = false;
    U.uClip.value = 1;
    renderer.setRenderTarget(mirror.target);
    renderer.clear();
    renderer.render(scene, mirrorCam);
    U.uClip.value = 0;
    mirror.mesh.visible = burst.visible = true;
  }

  function blit(mat, src, dst) {
    post.quad.material = mat;
    mat.uniforms.uA.value = src.texture;
    if (dst && src.width > dst.width * 2.5) mat.uniforms.uPx.value.set(0.375 / dst.width, 0.375 / dst.height);
    else mat.uniforms.uPx.value.set(0.75 / src.width, 0.75 / src.height);
    renderer.setRenderTarget(dst);
    renderer.render(post.scene, post.cam);
  }

  let lastScroll = 0, scrollV = 0;
  function moveItems(dt) {
    const t = U.uTime.value;
    scrollV = mix(scrollV, clamp((docY - lastScroll) / Math.max(dt, 0.001), -4000, 4000), 0.25);
    lastScroll = docY;
    items.forEach((o) => {
      const b = o.box, top = b.t - docY;
      const seen = b.w > 0 && top < H + 260 && top + b.h > -260;
      o.hold.visible = seen;
      if (!seen) return;
      let cx = b.x, tip = null, zf = 1, head = top;
      if (o.knot) {
        zf = look.z * (o.far / camera.position.distanceTo(o.knot));
        tip = project(o.knot);
        cx = tip.x + (b.x - o.rest.x) * zf;
        head = tip.y + o.len * zf;
        o.cx = cx;
      }
      const dxm = mouse.px - cx, dym = mouse.py - (head + b.h * zf / 2);
      if (o.grab) {
        const reachY = Math.max(40, mouse.py - (H / 2 - o.hold.position.y));
        const goal = clamp(Math.atan2(mouse.px - cx - o.grab, reachY), -1.1, 1.1);
        o.va += (goal - o.a) * 260 * dt - o.va * Math.min(1, 14 * dt);
      }
      const near = o.grab ? 0 : Math.exp(-(dxm * dxm + dym * dym) / (b.w * b.w * zf * zf * 0.6 + 4000));
      const on = o.link && (o.link.matches(":hover") || o.link.matches(":focus-visible")) ? 1 : 0;
      o.hot += (on - o.hot) * Math.min(1, dt * 7);
      const scale = b.w * zf / o.unit;
      if (o.kind === "logo") {
        o.hold.position.set(cx - W / 2, H / 2 - top - b.h / 2 + (calm ? 0 : Math.sin(t * 0.9) * 3), 0);
        o.hold.scale.setScalar(scale);
        const beat = (t + 4) % 9, spin = clamp((beat - 7.4) / 1.5, 0, 1), roll = spin * spin * spin * (spin * (spin * 6 - 15) + 10);
        o.body.rotation.set(calm ? 0 : Math.sin(t * 0.8) * 0.10, calm ? 0 : Math.sin(t * 0.55) * 0.20 + roll * 6.28318, calm ? 0 : Math.sin(t * 0.43) * 0.03);
        o.hold.scale.setScalar(scale * (1 + Math.sin(roll * 3.14159) * 0.10));
        return;
      }
      const pivot = tip.y, len = o.len * zf;
      o.heavy = (o.heavy || 0) + ((o.rider > 0 ? 1 : 0) - (o.heavy || 0)) * Math.min(1, dt * 3);
      const L = o.len + b.h * 0.6, g = 5200 * (1 - 0.45 * o.heavy);
      o.link.style.transform = "translate(" + (cx - b.x).toFixed(1) + "px," + (head - top).toFixed(1) + "px) scale(" + zf.toFixed(3) + ")";
      if (on) label(o, cx, head + b.h * zf, zf);
      if (!calm) {
        const push = near * clamp(mouse.vx, -2200, 2200) * 0.0075;
        const pull = near * clamp(mouse.vy, -2200, 2200) * 0.004;
        const wind = Math.sin(t * 0.8 + o.seed) * 0.10 + Math.sin(t * 1.9 + o.seed * 3) * 0.05;
        o.va += (-(g / L) * Math.sin(o.a) + push + wind + (o.load || 0) - o.va * 1.15) * dt;
        o.load = 0;
        if (o.rider > 0) o.rider -= dt;
        o.vf += (-(g / L) * Math.sin(o.f) + pull - scrollV * 0.0011 - o.vf * 1.3) * dt;
        const face = on ? clamp(dxm / b.w, -0.5, 0.5) * 0.7 : Math.sin(t * 0.45 + o.seed) * 0.10 + clamp(mouse.vx, -2000, 2000) * near * 0.0006;
        o.vw += ((face - o.w) * 26 - o.vw * 4.2) * dt;
        const was = o.a;
        o.a = clamp(o.a + o.va * dt, -1.1, 1.1);
        if (o.kind === "bell" && was * o.a < 0 && Math.abs(o.va) > 1.5) ring(o);
        o.f = clamp(o.f + o.vf * dt, -0.6, 0.6);
        o.w += o.vw * dt;
      }
      o.hold.position.set(tip.x - W / 2, H / 2 - pivot, W <= 900 && o.kind === "bell" ? -60 : 0);
      o.hold.rotation.set(o.f, 0, o.a);
      if (o.nail) { o.nail.position.set(o.hold.position.x, o.hold.position.y, 0); o.nail.scale.setScalar(scale); }
      o.body.position.y = -len;
      if (o.glow) o.glow.value = mix(0.86 + 0.05 * Math.sin(t * 2.1 + o.seed * 4) + 0.03 * Math.sin(t * 7.3 + o.seed), 1.35 + (calm ? 0 : 0.10 * Math.sin(t * 9)), o.hot);
      o.body.rotation.y = o.w;
      o.body.scale.setScalar(scale * (1 + o.hot * 0.05));
      o.body.position.z = o.hot * 26;
      if (o.kind === "bell") {
        o.rope.scale.set(Math.max(0.8, scale * 0.015), len + 2, Math.max(0.8, scale * 0.015)); o.sheen.value = o.a + o.w * 0.6;
        o.rope.position.y = -len - 1;
      }
      if (o.strip) {
        o.sv = (o.sv || 0) + (-(o.sa || 0) * 34 - o.va * 6 + Math.sin(t * 2.4 + o.seed) * 0.8 - (o.sv || 0) * 1.6) * dt * (calm ? 0 : 1);
        o.sa = clamp((o.sa || 0) + o.sv * dt, -0.8, 0.8);
        if (o.rider > 0) { o.sv = 0; o.sa *= Math.exp(-dt * 16); }
        o.strip.rotation.z = o.sa;
        o.strip.rotation.y = o.w * 0.6;
      }
    });
  }

  function label(o, x, foot, zf) {
    if (!o.tip) o.tip = o.link.querySelector(".text");
    const half = o.tip.offsetWidth / 2 + 14;
    o.link.classList.toggle("above", foot + o.tip.offsetHeight + 16 > H);
    o.link.style.setProperty("--iz", (1 / zf).toFixed(3));
    o.link.style.setProperty("--nudge", clamp(0, half - x, W - half - x).toFixed(0) + "px");
  }

  function moodItems() {
    const d = day;
    key.color.setRGB(mix(0.52, 1, d), mix(0.66, 0.90, d), mix(1, 0.80, d));
    key.intensity = mix(1.0, 2.1, d);
    fill.color.setRGB(1, 0.62, 0.34);
    fill.intensity = mix(1.7, 0.5, d);
    hemi.color.setRGB(mix(0.30, 0.86, d), mix(0.40, 0.92, d), mix(0.62, 1, d));
    hemi.groundColor.setRGB(mix(0.30, 0.62, d), mix(0.18, 0.46, d), mix(0.14, 0.46, d));
    hemi.intensity = mix(0.55, 0.72, d);
    const e = envs[d > 0.5 ? 1 : 0];
    itemMats.forEach((m) => {
      if (m.envMap !== e) { m.envMap = e; m.needsUpdate = true; }
      m.envMapIntensity = m.userData.env * mix(1.0, 0.62, d);
    });
  }

  function frame(dt) {
    U.uTime.value += dt;
    day += (dayGoal - day) * (calm ? 1 : 1 - Math.exp(-dt * 2.6));
    if (Math.abs(dayGoal - day) < 0.002) day = dayGoal;
    U.uDay.value = day;
    U.uPaint.value += (paintGoal - U.uPaint.value) * (calm ? 1 : Math.min(1, dt * 2.2));
    if (Math.abs(paintGoal - U.uPaint.value) < 0.002) U.uPaint.value = paintGoal;
    U.uTouch.value.w *= Math.exp(-dt * 2.2);
    for (let i = 0; i < 6; i++) U.uOn.value[i] += (lampGoal[i] - U.uOn.value[i]) * Math.min(1, dt * 9);
    items.filter((o) => o.glow).forEach((o, i) => (U.uOn.value[6 + i] = o.glow.value * 0.62));
    if (U.uWave.value > -9) U.uWave.value += dt * 9;
    if (U.uWave.value > 40) U.uWave.value = -99;
    stirPond(dt);
    docY = scrollY;
    placeCamera(dt);
    moodItems();
    moveItems(dt);
    mouse.vx *= Math.exp(-dt * 9);
    mouse.vy *= Math.exp(-dt * 9);

    const sc = post.final.uniforms.uScrim.value;
    if (W <= 900) sc.set(0.4, 0.90, 0.80, 0.14);
    else sc.set(0.08, 0.72, 0.30, 0.26);
    drawAll();
  }

  const crest = { scene: null, item: null, target: null, cam: new T.OrthographicCamera(-1, 1, 1, -1, -900, 900) };
  function drawCrest() {
    const o = crest.item;
    crest.quad.visible = o.hold.visible;
    if (!o.hold.visible) return;
    const n = Math.ceil(o.box.w * 1.5 * ratio), size = n * 4, c = crest.cam;
    if (!crest.target || crest.target.width !== size) {
      if (crest.target) crest.target.dispose();
      crest.target = new T.WebGLMultisampleRenderTarget(size, size, { format: T.RGBAFormat, encoding: T.sRGBEncoding, minFilter: T.LinearFilter });
      crest.target.samples = 4;
      crest.mat.uniforms.uA.value = crest.target.texture;
      crest.mat.uniforms.uPx.value = 1 / size;
    }
    const half = n / ratio / 2, snap = (v, full) => (Math.round((v + full / 2 - half) * ratio) / ratio + half) - full / 2;
    const x = snap(o.hold.position.x, W), y = -snap(-o.hold.position.y, H);
    crest.quad.position.set(x, y, 0);
    crest.quad.scale.set(half * 2, half * 2, 1);
    c.left = x - half; c.right = x + half; c.top = y + half; c.bottom = y - half;
    c.updateProjectionMatrix();
    renderer.setRenderTarget(crest.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(crest.scene, c);
    renderer.setRenderTarget(null);
  }

  function drawAll() {
    drawCrest();
    drawMirror();
    renderer.setRenderTarget(post.main);
    renderer.clear();
    renderer.render(scene, camera);
    const d = post.d, u = post.u;
    blit(post.down, post.main, d[0]);
    for (let i = 1; i < d.length; i++) blit(post.down, d[i - 1], d[i]);
    blit(post.up, d[4], u[3]);
    blit(post.up, u[3], u[2]);
    const f = post.final.uniforms;
    f.uWide.value = u[2].texture;
    blit(post.final, post.main, null);
    renderer.clearDepth();
    renderer.render(itemScene, itemCam);
    if (knots) { renderer.clearDepth(); renderer.render(knotScene, camera); }
  }

  const tick = { n: 0, ms: 0, told: false };
  let last = 0, slow = 0, seen = 0, running = false, trial = null, hold = 0, lifts = 0, misses = 0;
  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    const ms = now - last;
    if (ms > 0 && ms < 5.6) return;
    last = now;
    if (ms <= 0 || ms > 400) return;
    if (calm && !dirty && day === dayGoal && docY === scrollY) return;
    dirty = false;
    frame(Math.min(0.05, ms / 1000));
    tick.n++;
    tick.ms += ms;
    if (tick.ms > 6000 && !tick.told) {
      tick.told = true;
      console.info("[KUJU] 3D running " + Math.round((tick.n * 1000) / tick.ms) + " fps, " + W + "x" + H + " at " + ratio.toFixed(2) + "x");
    }
    if (++seen > 40) {
      slow = slow ? mix(slow, ms, 0.05) : ms;
      const shift = (q) => { quality = q; slow = ms; seen = 0; resizeSoon(); };
      if (trial && seen > 100) {
        const was = trial;
        trial = null;
        if (was.up ? slow > Math.max(9.5, was.ms * 1.12) : slow > was.ms * 0.85) { hold = now + 60000 * Math.pow(6, misses++); shift(was.q); }
      } else if (!trial && seen > 100 && slow > 26 && quality > 0.7 && now > hold) {
        trial = { ms: slow, q: quality };
        shift(Math.max(0.7, quality - 0.25));
      } else if (!trial && !small && seen > 200 && slow < 17.5 && quality < 2 && lifts < 3 && now > hold) {
        lifts++;
        trial = { ms: slow, q: quality, up: true };
        shift(Math.min(2, quality + 0.5));
      }
    }
  }

  let timer = 0;
  function resizeSoon() {
    clearTimeout(timer);
    timer = setTimeout(() => { resize(); }, 60);
  }

  function project(p) {
    probe.copy(p).project(camera);
    return { x: (probe.x * 0.5 + 0.5) * W, y: (0.5 - probe.y * 0.5) * H, z: probe.z };
  }
  const MOON = V3(-0.192, 0.439, -0.878).normalize(), DAWN = V3(-0.192, 0.439, -0.878).normalize();
  function moonAt(x, y) {
    const s = project(probe.copy(day > 0.5 ? DAWN : MOON).multiplyScalar(500).add(camera.position));
    return s.z < 1 && Math.hypot(s.x - x, s.y - y) < H * 0.075;
  }
  const past = { inv: null, eye: V3(0, 0, 0), z: 1, key: "" };
  let sight = { n: -1 };
  function under(x, y) {
    if (sight.n !== U.uTime.value) sight = { n: U.uTime.value, inv: camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse) };
    return groundAt(x, y, sight.inv, camera.position);
  }
  const hangTip = (o) => {
    const b = o.box, zf = look.z * (o.far / camera.position.distanceTo(o.knot)), t = project(o.knot), n = (o.len + b.h * (o.kind === "bell" ? 0.93 : 0.97)) * zf;
    return { x: t.x + Math.sin(o.a) * n, y: t.y + Math.cos(o.a) * n, a: o.a, va: o.va, reach: n };
  };
  const sizeAt = (y) => {
    const a = V3(0, 1 - (y / H) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const d = camera.position.y / Math.max(0.05, -a.y);
    return clamp(9.2 / d, 0.62, 1.35) * look.z * (W < 700 ? 0.86 : clamp(H / 780, 1, 1.6));
  };
  window.KUJU_STAGE = {
    pond: {
      depth: (x, y) => { const g = under(x, y); return g ? -pondAt(g.x, g.z) : -9; },
      find: (x, y) => { const g = under(x, y); return g ? [g.x, g.z] : null; },
      px: (x, z) => { const q = project(V3(x, 0, z)); return [q.x, q.y]; },
      well: (x, z) => -pondAt(x, z),
      sea: (x, y) => { const g = under(x, y); return !g || g.z < -19.5 || (g.z < -5.2 && g.x < -6.1); },
      drop: drop,
      some: () => { for (let i = 0; i < 24; i++) { const right = Math.random() < 0.45, x = right ? 6.2 + Math.random() * 8 : -14.8 + Math.random() * 9.6, z = right ? 4.4 + Math.random() * 5.4 : 0.5 + Math.random() * 9; if (pondAt(x, z) < -0.62) return [x, z]; } return null; }
    },
    swings: () => items.map((o, i) => ({ o: o, i: i })).filter((q) => q.o.knot && q.o.hold.visible && q.o.box && !q.o.grab).map((q) => Object.assign(hangTip(q.o), { id: q.i, kind: q.o.kind })),
    swing: (id) => { const o = items[id]; return o && o.knot && o.hold.visible && !o.grab ? hangTip(o) : null; },
    push: (id, load) => { const o = items[id]; if (o) { o.load = (o.load || 0) + load; o.rider = 0.2; } },
    carry: () => {
      const key = [look.z, look.x, look.y, look.yaw, look.tip, base.k, base.x, base.y].map((v) => v.toFixed(4)).join();
      if (key === past.key) return null;
      const inv = past.inv, from = past.eye.clone(), k = look.z / past.z, first = !past.inv;
      past.inv = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
      past.eye.copy(camera.position);
      past.key = key; past.z = look.z;
      if (first) return null;
      const to = (x, y) => { const g = groundAt(x, y, inv, from); if (!g || g.distanceTo(from) > 90) return [x, y]; const s = project(g); return s.z < 1 ? [s.x, s.y] : [x, y]; };
      to.k = k;
      return to;
    },
    roam: () => {
      const s = (corners || []).map((g) => g && project(g));
      if (s.length < 3 || s.some((q) => !q || q.z > 1)) return { l: 12, r: W - 12, b: H - 12 };
      return { l: Math.min(12, s[0].x), r: Math.max(W - 12, s[1].x), b: Math.max(H - 12, s[2].y) };
    },
    floor: () => project(V3(0, 0, 3.2)).y,
    size: sizeAt,
    perches: () => {
      const out = [], line = (l) => l.map((q) => { const s = project(q.p); return [s.x, s.y, q.r * lens.unit]; });
      const edge = project(V3(0, 0, 3.2)).y, under = (q) => sizeAt(clamp(project(V3(q.x, 0, q.z)).y, edge, H));
      if (trunk.length) {
        const up = line(trunk);
        arms.forEach((arm, i) => {
          const way = line(arm).slice(3), a = way[0];
          let join = 0;
          up.forEach((q, n) => { if (Math.hypot(q[0] - a[0], q[1] - a[1]) < Math.hypot(up[join][0] - a[0], up[join][1] - a[1])) join = n; });
          out.push({ id: "tree" + i, kind: "tree", from: join + 1, size: under(trunk[0].p), pts: up.slice(0, join + 1).concat(way) });
        });
      }
      U.uLamps.value.slice(0, 4).forEach((l, i) => {
        const s = project(V3(l.x, l.y + 0.30, l.z));
        const near = 1002 * lens.k / Math.max(4, camera.position.distanceTo(l));
        if (s.x > 30 && s.x < W - 30) out.push({ id: "stone" + i, kind: "top", size: under(l), pts: [[s.x - near * 0.34, s.y + near * 0.12, 0], [s.x, s.y, 0], [s.x + near * 0.34, s.y + near * 0.12, 0]] });
      });
      const box = document.getElementById("donate").getBoundingClientRect();
      if (W > 900) out.push({ id: "panel", kind: "panel", size: sizeAt(edge), pts: [[box.left + 14, box.top, 0], [box.right - 14, box.top, 0]] });
      return out;
    },
    press: (perch, side, kick, x, y) => {
      if (perch.kind !== "tree") return;
      items.forEach((o) => {
        if (!o.rope || !o.rest || Math.abs(o.rest.x - x) > 46 || Math.abs(o.rest.y - y) > 60) return;
        o.va += (kick ? 0.7 : 0.012) * (o.rest.x < x ? -1 : 1);
      });
    }
  };

  let audio = null;
  function ring(o) {
    const now = performance.now();
    if (now - (o.rung || 0) < 260 || !navigator.userActivation || !navigator.userActivation.hasBeenActive) return;
    o.rung = now;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    audio = audio || new A();
    const t = audio.currentTime, i = items.filter((q) => q.kind === "bell").indexOf(o), f = [1864, 2217, 2489][i] || 2093;
    const v = clamp(Math.abs(o.va) * 0.012, 0.012, 0.05);
    [[1, 1, 1.7], [2.41, 0.42, 0.9], [4.1, 0.16, 0.4]].forEach((p) => {
      const s = audio.createOscillator(), g = audio.createGain();
      s.frequency.value = f * p[0];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * p[1], t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      s.connect(g).connect(audio.destination);
      s.start(t);
      s.stop(t + p[2] + 0.05);
    });
  }

  function listen() {
    addEventListener("resize", resizeSoon);
    addEventListener("scroll", () => (dirty = true), { passive: true });
    let mt = 0;
    addEventListener("pointermove", (e) => {
      const n = performance.now(), dt = Math.max(8, n - mt) / 1000;
      mt = n;
      if (e.pointerType === "mouse" && mouse.px > -900) {
        mouse.vx = mix(mouse.vx, (e.clientX - mouse.px) / dt, 0.4);
        mouse.vy = mix(mouse.vy, (e.clientY - mouse.py) / dt, 0.4);
      }
      mouse.px = e.clientX;
      mouse.py = e.clientY;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.px = mouse.py = -999; });
    let held = null, sx = 0, swung = false;
    const owner = (e) => { const a = e.target.closest && e.target.closest("a.item"); return a && items.find((o) => o.link === a && o.rope); };
    document.addEventListener("pointerdown", (e) => {
      swung = false;
      const o = !calm && e.button === 0 && owner(e);
      if (!o) return;
      held = o; sx = e.clientX;
      mouse.px = e.clientX; mouse.py = e.clientY;
      o.grab = e.clientX - o.cx || 0.01;
    });
    addEventListener("pointermove", (e) => {
      if (!held || Math.abs(e.clientX - sx) < 7) return;
      if (!swung) document.documentElement.classList.add("grabbing");
      swung = true;
    }, { passive: true });
    const drop = () => { if (held) held.grab = 0; held = null; document.documentElement.classList.remove("grabbing"); };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
    document.addEventListener("dragstart", (e) => { if (owner(e)) e.preventDefault(); });
    document.addEventListener("click", (e) => {
      if (swung && e.target.closest("a.item")) { e.preventDefault(); e.stopPropagation(); swung = false; }
    }, true);

    const lampAt = (x, y) => {
      let best = -1, far = 46;
      U.uLamps.value.slice(0, 6).forEach((l, i) => {
        const s = project(l), d = Math.hypot(s.x - x, s.y - y);
        if (s.z < 1 && d < far) { far = d; best = i; }
      });
      return best;
    };
    const signAt = (x, y) => [0, 1].findIndex((i) => {
      const m = Object.values(signs).filter((q) => q.visible)[i];
      if (!m) return false;
      const s = project(m.userData.at);
      return Math.abs(s.x - x) < m.userData.half * 86 * lens.k * (i ? 1.2 : 1) && Math.abs(s.y - y) < 30 * lens.k;
    });
    const fingers = new Map();
    let turnFrom = null, turned = false, span = 0;
    addEventListener("pointerdown", (e) => {
      if (e.isPrimary) { fingers.clear(); turned = false; }
      if (e.button !== 0 || !free(e) || held) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      turnFrom = { x: e.clientX, y: e.clientY, yaw: want.yaw, tip: want.tip };
      span = 0;
    });
    addEventListener("pointermove", (e) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const f = Array.from(fingers.values());
      if (f.length > 1) {
        const far = Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]);
        if (span) zoomAt((f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2, far / span);
        span = far; turned = true; turnFrom = null;
        return;
      }
      if (!turnFrom) return;
      const dx = e.clientX - turnFrom.x, dy = e.clientY - turnFrom.y;
      if (!turned && Math.hypot(dx, dy) < 7) return;
      if (!turned) root.classList.add("turning");
      turned = true;
      want.yaw = clamp(turnFrom.yaw - dx * 0.0030, -ORBIT.yaw, ORBIT.yaw);
      want.tip = clamp(turnFrom.tip + dy * 0.0022, ORBIT.down, ORBIT.up);
      fence();
    }, { passive: true });
    const letGo = (e) => { fingers.delete(e.pointerId); if (!fingers.size) { turnFrom = null; root.classList.remove("turning"); } };
    addEventListener("pointerup", letGo);
    addEventListener("pointercancel", letGo);
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.target.closest(".critter-dock, .panel.open") || document.documentElement.scrollHeight > innerHeight + 4) return;
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 30 : 1), -240, 240) * 0.0014));
    }, { passive: false });
    document.addEventListener("dblclick", (e) => { if (free(e) && away()) resetView(); });

    const bar = document.createElement("div");
    bar.className = "view";
    bar.setAttribute("role", "group");
    const icon = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
    const knob = [["M12 5v14M5 12h14", () => zoomAt(W * 0.6, H * 0.5, 1.3)], ["M5 12h14", () => zoomAt(W * 0.6, H * 0.5, 1 / 1.3)], ["M4 5v5h5M4.6 10A8 8 0 1 1 4 14", resetView]].map((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = icon(k[0]);
      b.addEventListener("click", k[1]);
      bar.appendChild(b);
      return b;
    });
    knob[2].className = "back";
    const names = () => (root.lang === "th" ? ["ซูมเข้า", "ซูมออก", "กลับมุมเดิม"] : ["Zoom in", "Zoom out", "Reset view"]).forEach((n, i) => { knob[i].title = n; knob[i].setAttribute("aria-label", n); });
    names();
    addEventListener("kuju:lang", names);
    document.body.appendChild(bar);
    const free = (e) => !e.target.closest("a, button, .view, .panel, .toast, #critter-dock, #critter-canvas");
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || held) return;
      const hot = e.target.closest && free(e) && (lampAt(e.clientX, e.clientY) >= 0 || moonAt(e.clientX, e.clientY) || signAt(e.clientX, e.clientY) >= 0);
      document.body.style.cursor = hot ? "pointer" : e.target.closest && free(e) ? "grab" : "";
    }, { passive: true });
    document.addEventListener("click", (e) => {
      if (turned) { turned = false; return; }
      if (!free(e)) return;
      const x = e.clientX, y = e.clientY, n = signAt(x, y);
      dirty = true;
      if (n >= 0) { U.uKick.value.setComponent(n, U.uTime.value); return; }
      const l = lampAt(x, y);
      if (l >= 0) { lampGoal[l] = lampGoal[l] ? 0 : 1; return; }
      if (moonAt(x, y)) { document.getElementById("themeBtn").click(); return; }
      if (calm) return;
      if (brush(x, y)) return;
      if (trunk.some((q) => { const s = project(q.p); return Math.hypot(s.x - x, s.y - y) < q.r * lens.unit + 8; })) U.uWave.value = 0;
    });
    addEventListener("kuju:theme", (e) => { dayGoal = e.detail.theme === "light" ? 1 : 0; dirty = true; });
    addEventListener("kuju:lang", () => { dropItems(); buildItems(G, TX); measure(); showSigns(); U.uKick.value.set(U.uTime.value, U.uTime.value + 0.25); });
    new ResizeObserver(() => measure()).observe(document.body);
    if (document.fonts) document.fonts.ready.then(measure);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); running = false; root.classList.remove("live"); stay("context lost"); });
  }

  let paintGoal = 0;
  async function addPaint() {
    const art = window.KUJU_PAINT;
    if (!art) return;
    const keep = lens.k, kx = lens.x, ky = lens.y, w = W, h = H;
    W = 1920; H = 1080; lens.k = 1; lens.x = 160; lens.y = 180;
    aimRest();
    U.uRef.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    W = w; H = h; lens.k = keep; lens.x = kx; lens.y = ky;
    const both = await Promise.all([texture(art.night, {}), texture(art.day, {})]);
    both.forEach((t) => renderer.initTexture(t));
    U.uPaintN.value = both[0];
    U.uPaintD.value = both[1];
    paintGoal = 1;
    dirty = true;
  }

  async function start() {
    const t0 = performance.now(), rest = () => new Promise((go) => setTimeout(go));
    const wrap = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
    const srgb = { encoding: T.sRGBEncoding };
    const first = day > 0.5, skyUp = need(first ? "day" : "night");
    const blossom = soon("blossom", {}, small), bark = soon("bark", wrap);
    const [geo, needles, circuit, wood, logo, barkn, stone, tile, pebble] = await Promise.all([
      unpack(), texture(pack.tex.needles, {}), texture(pack.tex.circuit, wrap),
      texture(pack.tex.wood, Object.assign({}, wrap, srgb)), texture(pack.tex.logo, srgb),
      texture(pack.tex.barkn, wrap), texture(pack.tex.stone, wrap), texture(pack.tex.tile, wrap), texture(pack.tex.pebble, wrap)
    ]);
    const flat = { wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping, generateMipmaps: false, minFilter: T.LinearFilter }, mirrored = Object.assign({}, flat, { wrapS: T.MirroredRepeatWrapping });
    const flag = soon("ground", wrap, small), turf = soon("grass", wrap), fall = soon("petals", wrap), rock = soon("rock", wrap), wd = soon("wood", wrap);
    const plants = soon("plants", {}, small), trees = soon("trees", {}, small), hills = soon("hills", mirrored, small), sky0 = new T.Texture(document.createElement("canvas"));
    const skyIn = skyUp.then((src) => texture(src, flat, small)).then((t) => { renderer.initTexture(t); U.uSkyN.value = U.uSkyD.value = t; });
    U.uFlag = { value: flag }; U.uTurf = { value: turf }; U.uFall = { value: fall }; U.uRock = { value: rock }; U.uHills = { value: hills }; U.uSkyN = { value: sky0 }; U.uSkyD = { value: sky0 };
    await rest();
    const P = pack.meta.pts;
    U.uLamps.value = P.lamps.concat(P.eaves.slice(0, 2), [[0, -90, 0], [0, -90, 0], [0, -90, 0], [0, -90, 0]]).map((p) => V3(p[0], p[1], p[2]));
    const path = (l) => l.map((q) => ({ p: V3(q[0], q[1], q[2]), r: q[3] }));
    arms = P.arms.map(path);
    trunk = path(P.trunk);
    U.uOn.value = U.uLamps.value.map(() => 1);
    lampGoal = U.uOn.value.slice();
    U.uCircuit.value = circuit;
    [bark, barkn, stone, tile, pebble].forEach((t) => { t.anisotropy = SHARP; }); U.uPebble = { value: pebble };
    wood.wrapS = wood.wrapT = T.RepeatWrapping; U.uWood = { value: wd }; U.uBark = { value: bark }; U.uBarkN = { value: barkn }; U.uStone = { value: stone }; U.uTile = { value: tile };
    buildWorld(geo);
    const cards = buildFoliage({ blossom, needles });
    buildPlants(plants, trees);
    buildSigns(geo);
    mirror = buildGround();
    await rest();
    canopy = cards;
    buildPetals(cards);
    buildFireflies();
    buildShafts();
    buildComet();
    buildSpout();
    await rest();
    buildEnv();
    buildItems(geo, { wood, logo });
    buildPost();
    resize();
    listen();
    pack.bin = pack.tex = null;
    const built = performance.now();
    await rest();
    const parts = await window.KUJU_WARM(renderer, () => { bakeShadow().dispose(); frame(0.001); }, (s, m) => s === scene && !m.userData.first, held);
    await skyIn;
    const warm = performance.now();
    if (window.KUJU_BOOT) window.KUJU_BOOT(0.97);
    let cast = false;
    const arrive = () => {
      if (!cast && solid.every((o) => [].concat(o.material).every((m) => m.visible))) { cast = true; bakeShadow(); }
      dirty = true;
    };
    if (parts) {
      const lit = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      lit.needsUpdate = true;
      U.uShadow.value = lit;
      parts.each = arrive;
      parts.all.then((n) => console.info("[KUJU] 3D complete in " + Math.round(performance.now() - t0) + " ms (" + n + " parts)"));
    }
    arrive();
    for (let i = 0; i < 2; i++) { frame(0.001); await rest(); }
    root.classList.add("live");
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
    console.info("[KUJU] 3D ready in " + Math.round(performance.now() - t0) + " ms (build " + Math.round(built - t0) + ", shaders " + Math.round(warm - built) + ", first frames " + Math.round(performance.now() - warm) + ")");
    need(first ? "night" : "day").then((src) => texture(src, flat, small)).then((t) => { renderer.initTexture(t); U[first ? "uSkyN" : "uSkyD"].value = t; dirty = true; });
    window.KUJU_SCENE = { plate: () => { lens.k = 1; lens.x = 160; lens.y = 180; lens.unit = view.f / 11; items.forEach((o) => (o.hold.visible = false)); items.length = 0; if (knots) knots.visible = false; for (const k in signs) signs[k].visible = false; U.uSignA.value.w = U.uSignB.value.w = 0; petals.visible = burst.visible = false; U.uEnergy.value = 0; scene.children.forEach((o) => { if (o.isPoints) o.visible = false; }); post.final.uniforms.uScrim.value.set(-9, -9, 0.1, 0.1); aimRest(); drawAll(); }, items, mouse, frame, want, look, resetView, stop: () => (running = false), size: resize, set: (k, v) => { if (k === "day") { day = dayGoal = v; } else U[k].value = v; if (k === "uPaint") paintGoal = v; } };
  }

  start().catch((e) => { console.error("[KUJU] 3D failed:", e); stay(e.message); });
})();
