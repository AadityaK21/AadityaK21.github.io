/* aadityakumawat.me: the liquid.

   One pool of black liquid metal behind the whole page. It is a small physics
   simulation, not a video:

   1. A fingerprint is grown from noise on the graphics card, by the same kind of
      ridge-following filter I use in my research. The seed is new on every visit,
      so nobody ever sees the same print twice.
   2. FORM: every point of the surface is pulled towards the height of the current
      shape by a damped spring, so it overshoots and settles like something heavy.
   3. WAVES: whatever the form displaces runs out over the pool as real waves. The
      pointer, clicks and fast scrolling push the same water.
   4. The surface is lit like a product photograph: a few softboxes in a dark room,
      reflections that hide behind the ridges, bloom and a shallow depth of field.

   Sections of the page say which shape they want with data-stage. Everything here
   is plain WebGL2, no libraries. */
(function () {
  "use strict";
  var root = document.documentElement;
  var canvas = document.querySelector("canvas.liquid");
  if (!canvas) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var query = new URLSearchParams(location.search);
  var LX = 1.9, LY = 1.425, PI = Math.PI;
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // No graphics card to draw with (Chrome with acceleration off, remote desktops):
  // play short films of the pool instead, made by tools/build/pictures.py.
  var filming = false;
  var films = function () {
    if (filming) return;
    filming = true;
    root.classList.add("no-liquid");
    var note = document.querySelector(".hero-note");
    if (note) note.textContent = "Press and hold the print to switch the lights.";
    var timer = 0, lift = function () { clearTimeout(timer); };
    document.querySelectorAll("[data-hold]").forEach(function (el) {
      el.addEventListener("pointerdown", function (e) { if (!e.button) timer = setTimeout(function () { window.dispatchEvent(new Event("lights")); }, 800); });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { el.addEventListener(n, lift); });
      el.addEventListener("contextmenu", function (e) { if (e.pointerType === "touch") e.preventDefault(); });
    });
    var home = document.body.classList.contains("home"), first = home && !root.classList.contains("seen") && !root.classList.contains("go");
    if (home) try { sessionStorage.setItem("seen", "1"); } catch (e) {}
    if (calm.matches || !window.IntersectionObserver || (navigator.connection && navigator.connection.saveData)) { if (first) window.OPEN(850); return; }
    var clip = function (cls) {
      var v = document.createElement("video");
      v.className = cls; v.muted = v.playsInline = v.disablePictureInPicture = true; v.preload = "none";
      v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
      return v;
    };
    // first visit: the opening was filmed too, wide and tall
    var opening = null, wait = [];
    if (first && !document.hidden && window.scrollY < window.innerHeight * 0.3) {
      var hero = document.querySelector(".hero"), done = function () {
        if (!opening) return;
        var o = opening; opening = null;
        clearTimeout(late); wait.forEach(function (go) { go(); });
        setTimeout(function () { o.remove(); root.classList.remove("burning"); }, 1300);
      };
      opening = clip("film opening"); opening.preload = "auto";
      opening.src = "/assets/film/open" + (window.innerWidth < 860 || window.innerWidth < window.innerHeight ? "-tall" : "") + (root.getAttribute("data-theme") === "light" ? "-light" : "") + ".mp4";
      var late = setTimeout(function () { if (!root.classList.contains("burning")) done(); }, 2300); // too slow to arrive: do without
      opening.addEventListener("playing", function () { if (opening && !root.classList.contains("go")) { root.classList.add("burning"); opening.classList.add("on"); window.OPEN(1050); } });
      ["ended", "error"].forEach(function (n) { opening.addEventListener(n, done); });
      hero.appendChild(opening);
      opening.play().catch(done);
      ["wheel", "touchmove", "keydown"].forEach(function (n) { window.addEventListener(n, function () { window.OPEN(0); }, { passive: true, once: true }); });
      window.addEventListener("themechange", done, { once: true });
    }
    var list = [], load = function (f) {
      if (opening && f.host.contains(opening)) { if (!f.held) { f.held = true; wait.push(function () { if (f.near) load(f); }); } return; }
      f.v.classList.remove("on");
      f.v.src = "/assets/film/" + f.name + (root.getAttribute("data-theme") === "light" ? "-light" : "") + ".mp4";
      f.v.play().catch(function () {});
    };
    var watch = new IntersectionObserver(function (seen) {
      seen.forEach(function (e) {
        var f = list.filter(function (f) { return f.host === e.target; })[0];
        f.near = e.isIntersecting;
        if (!f.near) f.v.pause(); else if (f.v.getAttribute("src")) f.v.play().catch(function () {}); else load(f);
      });
    }, { rootMargin: "50% 0px" });
    document.querySelectorAll("[data-stage]").forEach(function (el) {
      var name = el.getAttribute("data-stage"), hosts = ".hero, .chapter-in, .now-top, .contact, .lost, .cs-top .wrap", host = el.matches(hosts) ? el : el.querySelector(hosts);
      if (name === "calm" || name === "macro" || !host) return;
      var v = clip("film"); v.loop = true;
      v.addEventListener("playing", function () { v.classList.add("on"); });
      host.appendChild(v); list.push({ v: v, host: host, name: name, near: false }); watch.observe(host);
    });
    window.addEventListener("themechange", function () { list.forEach(function (f) { if (f.near) load(f); else { f.v.classList.remove("on"); f.v.removeAttribute("src"); } }); });
  };

  var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !query.has("softgl") });
  var full = gl && gl.getExtension("EXT_color_buffer_float");
  var half = gl && (full || gl.getExtension("EXT_color_buffer_half_float"));
  if (!gl || !half) { films(); return; }

  /* ------------------------------------------------------------------ shaders */
  var VS = "#version 300 es\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}";
  var HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n#define PI 3.14159265\nconst vec2 L=vec2(" + LX + "," + LY + ");\n" +
    "float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n" +
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}\n" +
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n" +
    // smooth (cubic) lookup in four taps, so a small map never shows its pixels
    "vec4 cubic(sampler2D t,vec2 uv){vec2 r=vec2(textureSize(t,0));vec2 p=uv*r-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f;" +
    "vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3,h0=p-.5+w1/g0,h1=p+1.5+w3/g1;" +
    "return g0.y*(g0.x*textureLod(t,(vec2(h0.x,h0.y)+0.)/r,0.)+g1.x*textureLod(t,(vec2(h1.x,h0.y)+0.)/r,0.))+g1.y*(g0.x*textureLod(t,(vec2(h0.x,h1.y)+0.)/r,0.)+g1.x*textureLod(t,(vec2(h1.x,h1.y)+0.)/r,0.));}\n";

  // 1. growing the print: blur along the ridge, then sharpen across it, and repeat
  var GROW = HEAD + "in vec2 uv;uniform sampler2D src;uniform vec4 core,delta;uniform float seed,pass,gain;uniform vec2 size;out vec4 o;const float LAM=17.;" +
    "float ang(vec2 z){return atan(z.y,z.x);}" +
    "void main(){vec2 px=uv*size;if(pass<0.){o=vec4((hash(px+seed*37.)-.5)*1.4,0,0,1);return;}" +
    "vec2 z=vec2(px.x-size.x*.5,px.y-size.y*.53)/size.x;float th=.5*(ang(z-core.xy)+ang(z-core.zw)-ang(z-delta.xy)-ang(z-delta.zw));" +
    "vec2 t=vec2(cos(th),sin(th)),n=vec2(-t.y,t.x);float s=0.;" +
    "if(pass<.5){float w=0.;for(int k=-6;k<=6;k++){float x=float(k)*2.7,g=exp(-x*x/(2.*110.));s+=g*texture(src,(px+t*x)/size).r;w+=g;}o=vec4(s/w,0,0,1);}" +
    "else{float w=0.,m=0.;float g[17];for(int k=0;k<17;k++){float x=float(k-8)*2.2,e=exp(-x*x/(2.*51.));g[k]=e*cos(2.*PI*x/LAM);m+=g[k];}" +
    "for(int k=0;k<17;k++){float c=g[k]-m/17.;w+=abs(c);s+=c*texture(src,(px+n*float(k-8)*2.2)/size).r;}o=vec4(tanh(s/w*gain),0,0,1);}}";

  // 2. the height every point is aiming for
  var SHAPE = "uniform sampler2D print,A,B;uniform int ida,idb;uniform float T,grown;uniform vec4 spot;uniform vec3 burn;" +
    "float pill(float a,float b,float R){float dx=max(0.,R-a),dy=max(0.,R-b);float q=min(1.,length(vec2(dx,dy))/R);return sqrt(1.-q*q);}" +
    "vec2 thumb(vec2 p,float ridge){vec2 q=p/1.2;vec2 u=q/vec2(.86,1.147)*.5+.5;u.y-=.0;float r=pow(pow(abs(q.x)/.76,2.35)+pow(abs(q.y)/1.02,2.35),1./2.35)+.05*(noise(p*3.1+7.)-.5)+.02*(noise(p*11.)-.5);" +
    "float m=smoothstep(1.,.93,r)*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);float v=cubic(print,clamp(u,0.,1.)).r;" +
    "float e=smoothstep(-.8,.95,v*1.35);float dome=.13*sqrt(max(0.,1.-r*r*.96))*smoothstep(1.06,.8,r);return vec2(dome*ridge,m*e*(.05+.012*sin(r*7.-T*1.3)));}" +
    // returns height, glow
    "vec2 shape(int id,sampler2D tex,vec2 p){vec2 uv=p/L*.5+.5;" +
    // burn: how far the molten front has got, how hot it is, how fast glow follows
    "if(id==0){vec2 h=thumb(p,1.);float b=burn.x-length(p/vec2(.912,1.224));return vec2((h.x+h.y*(1.+.7*burn.y*exp(-abs(b-.1)*7.)))*grown*smoothstep(0.,.2,b),burn.y*min(1.,h.y*22.)*smoothstep(0.,.06,b)*exp(-max(b,0.)*2.3));}" +
    "if(id==1){float hh=.074,pit=.182,y=p.y+(p.y>0.?-.12:.12);float row=floor((y+6.*pit)/pit);if(row<0.||row>11.)return vec2(0.);float yc=(row+.5)*pit-6.*pit;" +
    "vec4 s=texture(tex,vec2((p.x*4.6+T*1.1)/60.,(row+.5)/12.));float x=min(s.r/4.6,1.6-abs(p.x)),k=x>0.?pill(x*.8,hh-abs(y-yc),hh*.9):0.;float ends=1.;" +
    "float low=smoothstep(.0,.5,s.b);return vec2(k*mix(.125,.03,low)*ends,low*smoothstep(0.,.3,k)*ends);}" +
    "if(id==2){vec4 s=cubic(tex,uv);float c=fract(T*.16),d=s.g-(1.35-c*1.9);float pulse=exp(-d*d*90.);float beat=.012*sin(s.g*34.-T*2.6);" +
    "return vec2(s.r+(s.r>.001?beat*smoothstep(0.,.05,s.r):0.)+s.b*pulse*.07*smoothstep(0.,.05,s.r),s.b*smoothstep(.02,.1,s.r)*(.35+1.6*pulse));}" +
    "if(id==3){vec4 s=cubic(tex,uv);float head=fract(T*.055)*1.25;float d=texture(tex,uv).g-head;float near=exp(-d*d*9000.);float id4=floor(texture(tex,uv).b*4.+.5);float up=id4>0.?smoothstep(0.,.03,head-(id4==1.?3.5:id4==2.?6.5:id4==3.?7.5:11.5)/14.)*smoothstep(1.25,1.16,head):0.;" +
    "return vec2(s.r*(.062+.05*near+.15*up),up*smoothstep(.2,.9,s.r)*.95+.25*near*s.r);}" +
    "if(id==4){vec2 q=rot(T*.05)*p;vec2 u=q/L*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return vec2(0.);vec4 s=cubic(tex,u);return vec2(s.r*(1.+.05*sin(T*1.7+s.g*60.)),s.b*.9*smoothstep(.02,.09,s.r));}" +
    "if(id==5){vec2 h=vec2(0.);float g=0.;vec2 a=(p-vec2(-1.12,0.))*1.72,b=(p-vec2(.02,0.))*1.9,c=(p-vec2(1.12,0.))*1.9;vec2 f=thumb(a,0.);float hi=f.y*1.25;" +
    "float rb=length(b*vec2(1.28,1.));float mb=smoothstep(1.16,1.04,rb);hi+=mb*(.045+.05*cos(rb*17.-T*1.1));" +
    "float rc=length(c*vec2(1.28,1.));hi+=.3*pow(max(0.,1.-rc*rc/1.3),1.4)*(1.+.12*sin(T*.9+c.x*1.6));" +
    "vec2 e=rot(-spot.z)*(p-spot.xy);float el=abs(length(e*vec2(1.,3.2))-.21);g=smoothstep(.06,.02,el);return vec2(hi+.05*g,g);}" +
    "if(id==6){float pit=.1,sl=p.x/pit+T*1.6,col=floor(sl),x=(fract(sl)-.5)*pit;float rp=.62,y=p.y+1.24;float row=floor(y/rp);if(row<0.||row>3.)return vec2(0.);float yy=y-(row+.5)*rp;" +
    "float t=col*.12;float on=0.,n=0.;for(float k=0.;k<4.;k++){float s=smoothstep(.3,.45,sin(t*1.25+k*1.57)+.35*sin(t*2.9+k*4.1));if(k==row)on=s;n+=s;}float lev=on*(.25+.75*noise(vec2(col*.45,row*9.)))*(.72+.28*sin(T*7.+col*1.9+row));" +
    "float len=.026+.25*lev;float k=pill(pit*.5-abs(x)-.008,len-abs(yy),.042);float ends=smoothstep(1.66,1.4,abs(p.x));return vec2(k*(.014+.166*lev)*ends,(n>1.5&&on>.5?1.:0.)*smoothstep(.2,.8,k)*ends);}" +
    "return vec2(.006*sin(p.x*2.1+T*.5)*sin(p.y*1.7-T*.4),0.);}";

  var FORM = HEAD + "in vec2 uv;uniform sampler2D S,W;" + SHAPE + "uniform float dt,m,snap;uniform vec4 ptr,hold;out vec4 o;" +
    "void main(){vec4 s=texelFetch(S,ivec2(gl_FragCoord.xy),0);vec2 p=(uv*2.-1.)*L;float r=length(p/vec2(1.,.92))+.1*(noise(p*2.6+3.)-.5);" +
    // the old shape drains from its edge inward, then the new one rises from the middle
    "float ra=mix(2.35,-.3,clamp(m/.56,0.,1.)),rb=mix(-.35,2.35,clamp((m-.4)/.6,0.,1.));float wa=1.-smoothstep(ra-.3,ra,r),wb=1.-smoothstep(rb-.3,rb,r);" +
    "vec2 a=vec2(0.),b=vec2(0.);if(wa>0.)a=shape(ida,A,p)*wa;if(wb>0.)b=shape(idb,B,p)*wb;vec2 t=a+b;" +
    "vec2 rim=smoothstep(vec2(0.),vec2(.14,.18),min(uv,1.-uv));t*=rim.x*rim.y;" +
    // the pointer is a magnet: spikes on a honeycomb that travels with it
    "vec2 q=(p-ptr.xy);float g=ptr.z*exp(-dot(q,q)/(.062+.1*hold.x));if(g>.004){vec2 c=rot(.35+T*.06)*q/.152,s1=vec2(1.,1.7320508);vec2 h1=mod(c,s1)-s1*.5,h2=mod(c-s1*.5,s1)-s1*.5;float d=min(length(h1),length(h2));" +
    "t.x=mix(t.x,t.x*.3,min(1.,g*1.3))+g*(.04+(.29+.25*hold.x)*pow(max(0.,1.-d/.57),1.8));}" +
    "t.y=max(t.y,hold.x*exp(-dot(q,q)/(.02+.5*hold.x*hold.x))*.9);" +
    "if(snap>.5){o=vec4(t.x,0.,t.y,1.);return;}" +
    "bool slides=(m>.98?idb:ida)==1||(m>.98?idb:ida)==6;float k=slides?420.:95.,z=slides?44.:13.;float v=(s.g+dt*k*(t.x-s.r))/(1.+dt*z+dt*dt*k);float h=s.r+dt*v;o=vec4(h,v,mix(s.b,t.y,1.-exp(-dt*burn.z)),1.);}";

  // 3. waves on a coarse grid: the plain wave equation, pushed by the form
  var WAVE = HEAD + "in vec2 uv;uniform sampler2D W,S;uniform vec2 size;uniform float dt,first,T,shake,couple;uniform vec4 drop,ptr;uniform vec2 pv;out vec4 o;" +
    "void main(){ivec2 i=ivec2(gl_FragCoord.xy),e=ivec2(size)-1;vec4 s=texelFetch(W,i,0);vec2 a=texelFetch(W,clamp(i+ivec2(1,0),ivec2(0),e),0).rg,b=texelFetch(W,clamp(i-ivec2(1,0),ivec2(0),e),0).rg,c=texelFetch(W,clamp(i+ivec2(0,1),ivec2(0),e),0).rg,d=texelFetch(W,clamp(i-ivec2(0,1),ivec2(0),e),0).rg;" +
    "float dx=2.*L.x/size.x;vec2 l2=a+b+c+d-4.*s.rg;float lap=l2.r/(dx*dx);vec2 p=(uv*2.-1.)*L;" +
    "float push=0.;if(first>.5){float fv=0.;for(int k=0;k<4;k++){vec2 o2=(vec2(k&1,k>>1)-.5)*1.2/size;fv+=texture(S,uv+o2).g;}push-=clamp(fv*.25,-1.5,1.5)*couple;" +
    "vec2 q=p-drop.xy;push-=drop.z*exp(-dot(q,q)/drop.w);q=p-ptr.xy;push-=ptr.w*exp(-dot(q,q)/.012);push+=shake*sin(p.y*3.1+p.x*.7+T*9.);}" +
    "vec2 rim=min(uv,1.-uv);float edge=1.-smoothstep(0.,.1,min(rim.x,rim.y));float v=(s.g+.035*l2.g+dt*1.35*lap+push)*(1.-dt*(1.1+18.*edge));float h=(s.r+dt*v)*(1.-dt*(.55+6.*edge));o=vec4(clamp(h,-.3,.3),clamp(v,-6.,6.),0.,1.);}";

  // form and waves together: slope, height and glow, for lighting
  var SURF = HEAD + "in vec2 uv;uniform sampler2D S,W;uniform vec2 size;out vec4 o;float H(ivec2 i){return texelFetch(S,clamp(i,ivec2(0),ivec2(size)-1),0).r;}" +
    "void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec2 e=1./size;vec2 dx=2.*L/size;float l=H(i-ivec2(1,0)),r=H(i+ivec2(1,0)),d=H(i-ivec2(0,1)),u=H(i+ivec2(0,1));" +
    "float a=H(i+ivec2(-1,-1)),b=H(i+ivec2(1,-1)),c=H(i+ivec2(-1,1)),g=H(i+ivec2(1,1));vec2 s=vec2((2.*(r-l)+(b-a)+(g-c)),(2.*(u-d)+(c-a)+(g-b)))/(8.*dx);" +
    "vec2 k=2./vec2(textureSize(W,0));s+=vec2(cubic(W,uv+vec2(k.x,0)).r-cubic(W,uv-vec2(k.x,0)).r,cubic(W,uv+vec2(0,k.y)).r-cubic(W,uv-vec2(0,k.y)).r)/(4.*L*k);" +
    "vec4 m=texelFetch(S,i,0);o=vec4(s,m.r+cubic(W,uv).r,m.b);}";

  // 4. the picture
  var MESH = HEAD + "uniform sampler2D F;uniform mat4 vp;uniform ivec2 grid;uniform float tight;uniform vec2 mid;out vec3 wp;" +
    "void main(){int c=gl_VertexID;int col=c%(grid.x+1),row=c/(grid.x+1);vec2 g=vec2(float(col)/float(grid.x),float(row)/float(grid.y))*2.-1.;vec2 a=abs(g);vec2 p=(mid*(1.-g*g)+g*(1.-tight+tight*g*g))*L*1.12;" +
    "p+=sign(g)*pow(max(vec2(0.),a-.9)/.1,vec2(3.))*vec2(26.,40.);vec2 uv=p/L*.5+.5;float h=all(lessThan(abs(uv-.5),vec2(.5)))?textureLod(F,uv,.7*smoothstep(.12,.7,tight)).b:0.;wp=vec3(p.x,h,-p.y);gl_Position=vp*vec4(wp,1.);}";
  var LOOK = HEAD + "in vec3 wp;uniform sampler2D F;uniform vec3 eye;uniform float day,T,glow,focus,dim,power;uniform vec4 lights;uniform vec3 paper;uniform int marchN;out vec4 o;" +
    "vec4 surf(vec2 p,float lod){vec2 uv=p/L*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.04),min(uv,1.-uv));return textureLod(F,clamp(uv,0.,1.),lod)*e.x*e.y;}" +
    // a rectangular light with a soft edge, seen in the reflection
    "float panel(vec3 ro,vec3 rd,vec3 c,vec3 n,vec3 u,vec2 half_,float soft){float d=dot(rd,n);if(d>-.001)return 0.;float t=dot(c-ro,n)/d;if(t<0.)return 0.;vec3 q=ro+rd*t-c;vec3 v=cross(n,u);vec2 a=vec2(dot(q,u),dot(q,v));vec2 s=clamp((min(a+soft,half_)-max(a-soft,-half_))/(2.*soft),0.,1.);s=s*(1.5-.5*s*s);return s.x*s.y;}" +
    "vec3 room(vec3 ro,vec3 rd,float rough,float live){rough*=3.;vec3 night=vec3(.0066,.0065,.0062)+vec3(.02)*pow(max(0.,1.-abs(rd.y)),6.);" +
    // back softbox, brighter towards its lower edge
    "vec3 c0=vec3(-.4+lights.x,mix(2.5,3.4,lights.y),mix(-4.6,-7.,lights.y));vec3 n0=normalize(vec3(.05,-.42,.9));float a=panel(ro,rd,c0,n0,vec3(1,0,0),mix(vec2(mix(1.6,2.2,live),mix(.35,.6,live)),vec2(7.,.12),lights.y),mix(mix(2.1,.85,live),.7,lights.y)+rough);night+=vec3(1.,.985,.96)*a*4.2*lights.z;" +
    "a=panel(ro,rd,vec3(-3.6+lights.x*.5,1.5,-.6),normalize(vec3(.93,-.3,.1)),vec3(0,0,1),vec2(1.9,.09),.14+rough);night+=vec3(1.,.985,.96)*a*9.*lights.z*live;" +
    "a=panel(ro,rd,vec3(3.4,1.7,-1.4),normalize(vec3(-.9,-.42,.25)),vec3(0,0,1),vec2(1.6,.2),.3+rough);night+=vec3(1.,.27,.05)*a*6.*lights.w*live;"+
    "a=panel(ro,rd,vec3(-.8,1.9,4.2),normalize(vec3(.12,-.3,-.95)),vec3(1,0,0),vec2(2.4,.09),.18+rough);night+=vec3(1.,.985,.96)*a*4.2*lights.z*live;night+=vec3(.053,.052,.05)*smoothstep(.35,1.,rd.y)*lights.z;" +
    "a=panel(ro,rd,vec3(.6,3.6,1.8),normalize(vec3(0.,-.9,-.35)),vec3(1,0,0),vec2(1.3,.35),.4+rough);night+=vec3(1.,.985,.96)*a*.6*lights.z*live;" +
    "vec3 light=mix(vec3(.62),vec3(1.02),smoothstep(-.1,.8,rd.y));light+=vec3(1.)*panel(ro,rd,c0,n0,vec3(1,0,0),vec2(2.5,.7),.3)*1.6;light*=1.-.5*panel(ro,rd,vec3(-3.4,1.4,-.4),normalize(vec3(.93,-.3,.1)),vec3(0,0,1),vec2(2.2,.5),.25);return mix(night,light,day);}" +
    "void main(){vec3 v=normalize(eye-wp),W=wp;vec2 lim=L*.98;if(all(lessThan(abs(wp.xz),lim)))for(int i=0;i<3;i++){vec4 g=surf(vec2(W.x,-W.z),0.);float den=v.y-g.x*v.x+g.y*v.z;W+=v*clamp((g.z-W.y)/max(den,.35),-.02,.02);}vec2 tx=fwidth(wp.xz/L*.5)*vec2(textureSize(F,0));" +
    "vec2 p=vec2(W.x,-W.z);vec2 uv=p/L*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.04),min(uv,1.-uv));float in_=e.x*e.y;vec4 s=in_>0.?(max(tx.x,tx.y)<1.1?cubic(F,uv):textureLod(F,uv,log2(max(tx.x,tx.y))*.7))*in_:vec4(0.);" +
    "float far=length(p)*.5;vec2 swell=mix(.004,.02,lights.y)*vec2(sin(p.x*3.1+T*.7+p.y*1.3),cos(p.y*2.7-T*.6+p.x))*(1.-in_*.5);vec3 n=normalize(vec3(-s.x-swell.x,1.,s.y+swell.y));" +
    "vec3 rd=reflect(-v,n);rd.y=abs(rd.y)*.98+.02;vec3 fw=fwidth(n);float rough=min(.3,length(fw)*.55);" +
    // does the reflection run into a neighbouring ridge?
    "float vis=1.,t=.018;vec3 q0=vec3(wp.x,in_>0.?s.z:0.,wp.z)+n*.006;if(in_>0.)for(int i=0;i<marchN;i++){vec3 q=q0+rd*t;float h=surf(vec2(q.x,-q.z),1.).z;vis=min(vis,1.+(q.y-h)*26./(t+.03)*.12);if(vis<0.)break;t*=1.55;}vis=smoothstep(-.1,1.,vis);" +
    "float hb=in_>0.?surf(p,5.).z:0.;float ao=clamp(1.-(hb-s.z)*mix(5.,9.,day),.25,1.);" +
    "float f=pow(1.-max(0.,dot(n,v)),5.);float F0=mix(.34,.045,day);float fr=F0+(1.-F0)*f;float live=smoothstep(.06,.45,length(s.xy));vec3 spec=room(wp,rd,rough,live)*fr*mix(.1,1.,vis)*mix(mix(.24,.13,lights.y),1.,mix(live,1.,day));" +
    "vec3 sun=normalize(vec3(-.55,.75,-.5));float sh=1.;if(day>.01&&in_>0.){float t2=.02;for(int i=0;i<marchN;i++){vec3 q=q0+sun*t2;float h=surf(vec2(q.x,-q.z),1.5).z;sh=min(sh,1.+(q.y-h)*7./t2*.6);t2*=1.5;}sh=clamp(sh,0.,1.);}" +
    "float nl=max(0.,dot(n,sun));vec3 milk=paper*(.50*ao*(.72+.28*n.y)+.66*nl/.75*mix(.42,1.,sh)*.76);milk=mix(milk,paper,lights.y*.6*(1.-live));milk*=mix(vec3(1.),vec3(1.12,.33,.06),min(1.,s.w*2.6));vec3 col=mix(spec*power,milk+spec*.55*(1.-.6*min(1.,s.w)),day);" +
    // whatever is marked is hot, and lights the liquid around it
    "float g=s.w;float hal=in_>0.?surf(p,4.).w*.8+surf(p,6.).w*1.4:0.;vec3 ember=vec3(1.,.105,.008)*g*(1.15+.5*max(0.,dot(n,v)))+vec3(1.,.3,.06)*pow(g,4.)*.32*max(0.,dot(n,v));col=mix(col,col*.25,min(1.,g)*.8*(1.-day))+ember*glow*mix(1.,.12,day)+vec3(1.,.16,.02)*hal*(.05+.55*fr)*.8*glow*mix(1.,.12,day);" +
    "col*=mix(1.,dim,1.-day*.8);float fog=smoothstep(2.6,8.5,length(wp.xz-vec2(0.,-.2)));col=mix(col,mix(vec3(0.),paper,day),fog*mix(.93,1.,day));" +
    "float d=length(eye-wp);float coc=clamp(abs(d-focus)/focus*1.5-.12,0.,1.);o=vec4(min(col,vec3(24.)),coc);}";

  var DOWN = HEAD + "in vec2 uv;uniform sampler2D t;uniform vec2 px;uniform float cut;out vec4 o;vec4 g(vec2 d){vec4 c=texture(t,uv+d*px);if(cut>0.){float l=max(c.r,max(c.g,c.b));c.rgb*=1./(1.+l*.12);}return c;}" +
    "void main(){o=g(vec2(0.))*.25+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;}";
  var UP = HEAD + "in vec2 uv;uniform sampler2D t,b;uniform vec2 px;uniform float k;out vec4 o;void main(){vec4 s=texture(t,uv)*4.;s+=(texture(t,uv+vec2(px.x,0.))+texture(t,uv-vec2(px.x,0.))+texture(t,uv+vec2(0.,px.y))+texture(t,uv-vec2(0.,px.y)))*2.;" +
    "s+=texture(t,uv+px)+texture(t,uv-px)+texture(t,uv+vec2(px.x,-px.y))+texture(t,uv-vec2(px.x,-px.y));o=s/16.*k+texture(b,uv);}";
  var FINAL = HEAD + "in vec2 uv;uniform sampler2D c,d1,d2,d3,bl;uniform vec2 size;uniform float T,day,bloom,expo;uniform vec3 paper;out vec4 o;" +
    "vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}" +
    "void main(){vec2 q=uv-.5;vec4 s=texture(c,uv);float k=max(s.a,texture(d2,uv).a*.9)*2.4;" +
    "vec3 x=mix(s.rgb,cubic(d1,uv).rgb,clamp(k,0.,1.));x=mix(x,cubic(d2,uv).rgb,clamp(k-.7,0.,1.));x=mix(x,cubic(d3,uv).rgb,clamp(k-1.5,0.,1.));" +
    "x+=cubic(bl,uv).rgb*bloom;x*=expo;vec3 n=aces(x*.92);n*=1.-dot(q,q)*.55;n=pow(n,vec3(1./2.2));vec3 d=pow(clamp(x,0.,1.),vec3(1./2.2));d=min(d,vec3(1.));x=mix(n,d,day);" +
    "float gr=hash(gl_FragCoord.xy+fract(T*7.)*91.)-.5;x+=gr*mix(.032,.016,day);o=vec4(x,1.);}";

  /* ----------------------------------------------------------------- plumbing */
  var fail = [];
  var program = function (vs, fs) {
    var p = gl.createProgram(), add = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; };
    p.s = [add(gl.VERTEX_SHADER, vs), add(gl.FRAGMENT_SHADER, fs)];
    gl.linkProgram(p);
    return { p: p, u: {}, ok: function () {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { fail.push(gl.getProgramInfoLog(p) + p.s.map(function (s) { return gl.getShaderInfoLog(s) || ""; }).join("")); return false; }
      return true;
    } };
  };
  var P, blank, baked = {}, raw = {};
  var F2, W2, SF, GR, index, scene, chain, ups, steps = 0;
  var cur = null;
  var use = function (q) { gl.useProgram(q.p); cur = q; unit = 0; };
  var loc = function (n) { var u = cur.u; return n in u ? u[n] : (u[n] = gl.getUniformLocation(cur.p, n)); };
  var unit = 0;
  var set = function (o) {
    for (var n in o) {
      var v = o[n], l = loc(n);
      if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); }
      else if (typeof v === "number") gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
      else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    }
  };
  var seti = function (o) { for (var n in o) gl.uniform1i(loc(n), o[n]); };
  var texture = function (w, h, fmt, o) {
    o = o || {};
    var t = { tex: gl.createTexture(), w: w, h: h }, f = { r16: [gl.R16F, gl.RED], rgba16: [gl.RGBA16F, gl.RGBA], rgba32: [gl.RGBA32F, gl.RGBA], rgba8: [gl.RGBA8, gl.RGBA] }[fmt];
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], fmt === "rgba8" ? gl.UNSIGNED_BYTE : o.data || fmt === "rgba32" ? gl.FLOAT : gl.HALF_FLOAT, o.data || null);
    var filter = o.near ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!o.data) { t.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    return t;
  };
  var drop_ = function (t) { if (t) { gl.deleteTexture(t.tex); if (t.fb) gl.deleteFramebuffer(t.fb); } };
  var into = function (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
  var tri = function () { gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // Everything that lives on the graphics card. Phones take it away when the
  // page has been in the background for a while, so it can all be made again.
  var setup = function () {
    ["EXT_color_buffer_float", "EXT_color_buffer_half_float", "OES_texture_float_linear", "KHR_parallel_shader_compile"].forEach(function (n) { gl.getExtension(n); });
    P = { grow: program(VS, GROW), form: program(VS, FORM), wave: program(VS, WAVE), surf: program(VS, SURF), look: program(MESH, LOOK), down: program(VS, DOWN), up: program(VS, UP), fin: program(VS, FINAL) };
    gl.bindVertexArray(gl.createVertexArray());
    F2 = W2 = SF = GR = scene = null; chain = []; ups = []; index = { n: 0 }; steps = 0;
    blank = texture(1, 1, "rgba16", { data: new Float32Array(4) });
    baked = {};
    for (var n in raw) bake(raw[n]);
  };
  var bake = function (s) { baked[s.name] = texture(s.w, s.h, "rgba16", { data: s.data, repeat: s.repeat }); };

  /* ----------------------------------------------------------------- quality */
  var small = Math.min(window.innerWidth, window.innerHeight) < 620;
  var LEVELS = [
    { form: [1280, 960], wave: [320, 240], grid: [640, 480], px: 3.6e6, dpr: 2, min: 1.5, march: 9, msaa: 4 },
    { form: [1024, 768], wave: [256, 192], grid: [420, 315], px: 1.9e6, dpr: 1.5, march: 7, msaa: 4 },
    { form: [768, 576], wave: [192, 144], grid: [320, 240], px: 1.05e6, dpr: 1.5, march: 5, msaa: 2 },
    { form: [640, 480], wave: [160, 120], grid: [260, 195], px: 7.8e5, dpr: 1.5, march: 4, msaa: 2 },
    { form: [512, 384], wave: [128, 96], grid: [200, 150], px: 4.6e5, dpr: 1.25, march: 3, msaa: 0 }
  ], LAST = LEVELS.length - 1;
  var info = gl.getExtension("WEBGL_debug_renderer_info"), chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  var strong = /nvidia|geforce|rtx|radeon (rx|pro)|apple (m\d|gpu)|arc/i.test(chip) && !/swiftshader|llvmpipe|software/i.test(chip);
  var level = query.has("q") ? clamp(+query.get("q"), 0, LAST) : small ? 2 : strong ? 0 : /intel.*u?hd/i.test(chip) ? 3 : 2, Q;
  var G = [424, 565];
  var float = full ? "rgba32" : "rgba16";

  var buildSim = function () {
    Q = LEVELS[level];
    [F2 && F2[0], F2 && F2[1], W2 && W2[0], W2 && W2[1], SF].forEach(drop_);
    F2 = [texture(Q.form[0], Q.form[1], float, { near: true }), texture(Q.form[0], Q.form[1], float, { near: true })];
    W2 = [texture(Q.wave[0], Q.wave[1], "rgba16"), texture(Q.wave[0], Q.wave[1], "rgba16")];
    // the wave pass reads the form's speed through a linear filter
    SF = texture(Q.form[0], Q.form[1], "rgba16", { mips: true });
    var gx = Q.grid[0], gy = Q.grid[1], ix = new Uint32Array(gx * gy * 6), k = 0;
    for (var j = 0; j < gy; j++) for (var i = 0; i < gx; i++) { var a = j * (gx + 1) + i, b = a + 1, c = a + gx + 1, d = c + 1; ix[k++] = a; ix[k++] = b; ix[k++] = c; ix[k++] = b; ix[k++] = d; ix[k++] = c; }
    if (!index.b) index.b = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index.b);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    index.n = ix.length;
    settle = true;
  };
  var vw = 1, vh = 1;
  var buildView = function () {
    vw = canvas.clientWidth || window.innerWidth; vh = canvas.clientHeight || window.innerHeight;
    var dpr = Math.min(Math.max(window.devicePixelRatio || 1, Q.min || 0), Q.dpr), s = Math.min(1, Math.sqrt(Q.px / (vw * vh * dpr * dpr)));
    var w = Math.max(2, Math.round(vw * dpr * s)), h = Math.max(2, Math.round(vh * dpr * s));
    if (scene && canvas.width === w && canvas.height === h && scene.ms === Q.msaa) return;
    canvas.width = w; canvas.height = h;
    if (scene) { drop_(scene.color); gl.deleteRenderbuffer(scene.rb); gl.deleteRenderbuffer(scene.db); gl.deleteFramebuffer(scene.fb); }
    chain.concat(ups).forEach(drop_);
    scene = { color: texture(w, h, "rgba16"), rb: gl.createRenderbuffer(), db: gl.createRenderbuffer(), fb: gl.createFramebuffer(), ms: Q.msaa };
    var n = Q.msaa ? Math.min(Q.msaa, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0) : 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, scene.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.rb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, scene.db); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, scene.db);
    chain = []; ups = [];
    for (var i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); chain.push(texture(w, h, "rgba16")); if (i < 5) ups.push(texture(w, h, "rgba16")); }
  };

  /* ------------------------------------------------------------------ shapes */
  var ID = { print: 0, nanoserve: 1, sextant: 2, legal: 3, hub: 4, stbemd: 5, speech: 6, calm: 7, sign: 0, macro: 0, menu: 0 };
  var NEEDS = { nanoserve: "lanes", sextant: "strands", legal: "rows", hub: "spikes" };
  var worker = null;
  try {
    var me = document.currentScript || document.querySelector('script[src*="liquid.js"]');
    worker = new Worker(me.src.replace("liquid.js", "shapes.js"));
    worker.onmessage = function (e) { raw[e.data.name] = e.data; if (!gl.isContextLost()) bake(e.data); settle = settle || calm.matches; kick(); };
    worker.postMessage({ want: ["lanes", "strands", "rows", "spikes"], companies: (window.FIELD_DATA || {}).companies || [] });
  } catch (e) {}

  /* ------------------------------------------------------- the print, grown */
  var seed = query.has("seed") ? +query.get("seed") : Math.random() * 1000, grown = 0, STEPS = 30;
  var rnd = function (k) { var x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };
  var core = [0.012 + rnd(1) * 0.08, 0.05 + rnd(2) * 0.07, -0.01 + rnd(3) * 0.08, -0.085 + rnd(4) * 0.09];
  var delta = [-0.4 + rnd(5) * 0.1, -0.47 + rnd(6) * 0.12, 0.43 + rnd(7) * 0.1, -0.43 + rnd(8) * 0.12];
  var grow = function (n) {
    use(P.grow);
    if (!GR) {
      GR = [texture(G[0], G[1], "rgba16"), texture(G[0], G[1], "rgba16")];
      into(GR[0]); set({ src: GR[1], core: core, delta: delta, seed: seed, pass: -1, size: G }); tri();
    }
    while (n-- > 0 && steps < STEPS) {
      for (var k = 0; k < 2; k++) { into(GR[1 - k]); unit = 0; set({ src: GR[k], core: core, delta: delta, seed: seed, pass: k, size: G, gain: steps > STEPS - 3 ? 1.9 : 5.5 }); tri(); }
      steps++;
    }
  };

  /* ------------------------------------------------------------------ camera */
  // yaw and pitch in degrees; x, y shift the picture on the screen (-1 to 1)
  var CAMS = {
    print: { yaw: -18, pitch: 50, dist: 4.15, at: [0, 0.02, 0], x: 0, y: 0.21, dim: 1, warm: 0.55 },
    macro: { yaw: -52, pitch: 17, dist: 1.5, at: [0.1, 0.05, 0.16], x: 0.12, y: 0.1, dim: 0.36, warm: 1, tight: 0.72, mid: [-0.16, -0.3] },
    nanoserve: { yaw: 30, pitch: 44, dist: 5.4, at: [0, 0.03, 0], x: 0.44, y: 0.02, dim: 1, warm: 0.2 },
    sextant: { yaw: -32, pitch: 44, dist: 5.6, at: [0, 0.03, 0], x: -0.5, y: 0.04, dim: 1, warm: 0.2 },
    legal: { yaw: 24, pitch: 47, dist: 5.1, at: [0, 0.03, 0], x: 0.44, y: 0.04, dim: 1, warm: 0.15 },
    hub: { yaw: -10, pitch: 19, dist: 4.6, at: [0, 0.26, 0], x: -0.46, y: 0, dim: 1, warm: 0.25 },
    stbemd: { yaw: 40, pitch: 40, dist: 5, at: [0, 0.02, 0], x: 0.49, y: 0.04, dim: 1, warm: 0.3 },
    speech: { yaw: 28, pitch: 40, dist: 5.3, at: [0, 0.04, 0], x: 0.45, y: 0.05, dim: 1, warm: 0.2 },
    calm: { yaw: 0, pitch: 18, dist: 5, at: [0, 0, 0], x: 0, y: 0.35, dim: 0.3, warm: 0.3, wide: 1 },
    sign: { yaw: 10, pitch: 74, dist: 4.4, at: [0, 0, 0], x: 0.42, y: 0, dim: 1, warm: 0.8 },
    menu: { yaw: 38, pitch: 30, dist: 1.75, at: [-0.05, 0.05, 0.1], x: 0.2, y: -0.2, dim: 0.42, warm: 1, tight: 0.72, mid: [0.1, -0.1] }
  };
  var pose = null;
  var cam = function (name, side) {
    var c = CAMS[name], narrow = vw < 860 || vw < vh, tall = vh / vw;
    var turn = side && c.x && (side === "r") !== c.x > 0 ? -1 : 1; // the same shape, on the other side of the words
    // on a narrow screen the shape sits in the upper half, above the words
    return { yaw: c.yaw * turn * (narrow ? 0.8 : 1), pitch: narrow ? Math.max(c.pitch, 34) : c.pitch, dist: c.dist * (narrow ? clamp(1.05 + (tall - 1) * 0.62, 1, 1.75) : clamp(1.62 / (vw / vh), 0.92, 1.35)),
      ax: c.at[0], ay: c.at[1], az: c.at[2], x: narrow ? 0 : c.x * turn, y: narrow ? (name === "calm" || name === "macro" || name === "menu" ? c.y : 0.46) : c.y, dim: c.dim * (narrow && name === "macro" ? 0.66 : 1), warm: c.warm, wide: c.wide || 0, tight: c.tight || 0.12, mx: c.mid ? c.mid[0] : 0, my: c.mid ? c.mid[1] : 0 };
  };
  var blendPose = function (a, b, t) { var o = {}; for (var k in a) o[k] = mix(a[k], b[k], t); return o; };
  var eye = [0, 0, 0], VP = new Float32Array(16);
  var matrix = function (c, swayX, swayY) {
    var yaw = (c.yaw + swayX * 7) * PI / 180, pit = clamp(c.pitch + swayY * 4, 8, 86) * PI / 180;
    var f = [-Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)];
    eye = [c.ax - f[0] * c.dist, c.ay - f[1] * c.dist, c.az - f[2] * c.dist];
    var r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var d = function (a) { return -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); };
    var g = 1 / Math.tan(17 * PI / 180), as = vw / vh, n = 0.2, fa = 90, A = -(fa + n) / (fa - n), B = -2 * fa * n / (fa - n);
    var X = [r[0], r[1], r[2], d(r)], Y = [u[0], u[1], u[2], d(u)], Z = [-f[0], -f[1], -f[2], -d(f)];
    for (var k = 0; k < 4; k++) { VP[k * 4] = X[k] * g / as - Z[k] * c.x; VP[k * 4 + 1] = Y[k] * g - Z[k] * c.y; VP[k * 4 + 2] = A * Z[k] + (k === 3 ? B : 0); VP[k * 4 + 3] = -Z[k]; }
    return { f: f, r: r, u: u, g: g, as: as };
  };
  // where a point on the screen lands on the pool
  var ray = null;
  var toPool = function (sx, sy) {
    if (!ray || !pose) return null;
    var nx = (sx / vw * 2 - 1 - pose.x) * ray.as / ray.g, ny = (1 - sy / vh * 2 - pose.y) / ray.g, d = [0, 1, 2].map(function (i) { return ray.f[i] + ray.r[i] * nx + ray.u[i] * ny; });
    if (d[1] > -0.02) return null;
    var t = (0.05 - eye[1]) / d[1];
    return [eye[0] + d[0] * t, -(eye[2] + d[2] * t)];
  };
  var toScreen = function (x, y, z) { var c = [0, 1, 2, 3].map(function (r) { return VP[r] * x + VP[4 + r] * y + VP[8 + r] * z + VP[12 + r]; }); return [(c[0] / c[3] + 1) / 2 * vw, (1 - c[1] / c[3]) / 2 * vh, vh * 0.5 * (1 / Math.tan(17 * PI / 180)) / c[3]]; };

  /* ------------------------------------------------------------------ stages */
  var stages = Array.prototype.slice.call(document.querySelectorAll("[data-stage]")).map(function (el) { return { el: el, name: el.getAttribute("data-stage"), side: el.getAttribute("data-side") }; });
  if (!stages.length) stages = [{ el: document.body, name: "calm" }];
  var tops = [], ends = [], slack = [], scroll = 0, speed = 0;
  var measure = function () { tops = stages.map(function (s) { return s.el.getBoundingClientRect().top + window.scrollY; }); ends = stages.map(function (s, i) { return i + 1 < stages.length ? tops[i + 1] : document.documentElement.scrollHeight; }); slack = stages.map(function (s) { var pin = s.el.querySelector(".chapter-in"); return pin ? Math.max(0, pin.offsetHeight - window.innerHeight) : 1e4; }); };
  var place = function () { // which two shapes, and how far between them
    // the pool goes flat before any reading text arrives, so that starts earlier,
    // but never before the shape above it has had its moment
    var from = function (i) { return stages[i].name === "calm" ? Math.max(tops[i] - vh * 1.3, tops[i - 1] + vh * 0.06) : tops[i] - vh * 0.94; };
    for (var i = stages.length - 1; i > 0 && from(i) > scroll; i--);
    var m = i === 0 ? 1 : clamp((scroll - from(i)) / (vh * (stages[i].name === "calm" ? 0.62 : 0.82)), 0, 1);
    var A = stages[Math.max(0, i - 1)], B = stages[i];
    return { a: A.name, b: B.name, as: A.side, bs: B.side, m: m, i: i, held: clamp((scroll - tops[i]) / Math.max(1, ends[i] - tops[i] - vh), 0, 1), long: ends[i] - tops[i] < vh * 4 };
  };
  var over = null, overMix = 0, overName = null; // a shape shown while a name in the list is hovered

  /* ------------------------------------------------------------------- frame */
  var ptr = { x: 0, y: 0, sx: 0, sy: 0, on: 0, want: 0, v: 0, seen: false }, sway = { x: 0, y: 0, tx: 0, ty: 0 }, drops = [], hold = { on: false, v: 0, done: false };
  var day = root.getAttribute("data-theme") === "light" ? 1 : 0, dayWant = day, power = 0, settle = true, T = 0, last = 0, raf = 0, born = 0, grand = 0, pin = null, ready = false, still = calm.matches, shown = false;
  var spots = [[-1.17, 0.42, 0.1], [-0.92, 0.2, 1.1], [-0.9, -0.12, 1.75], [-1.12, -0.4, 0.2], [-1.42, -0.2, 2.1], [-1.42, 0.16, 1.0]];
  var PAPER = [0.9, 0.9, 0.885];

  var draw = function (dt) {
    var s = place(), pa = cam(s.a, s.as), pb = cam(s.b, s.bs), e = smooth(0.08, 0.96, s.m), want = blendPose(pa, pb, e), a = s.a, b = s.b, m = s.m;
    if (s.m > 0 && s.m < 1) { want.dist += 0.5 * Math.sin(PI * e); want.pitch -= 5 * Math.sin(PI * e); } // pull back a little on the way
    if (s.long && !still && b !== "calm") { want.yaw += (s.held - 0.5) * (want.yaw < 0 ? 16 : -16) * e; want.dist -= 0.45 * s.held; }
    // on a phone the words slide up over the shape, so the shape makes way for them
    if (vw < 860 || vw < vh) { var gone = clamp((scroll - tops[s.i]) / vh, 0, slack[s.i] / vh) * e; if (b !== "calm" && b !== "macro") { want.y += gone * 0.8; want.dim *= 1 - 0.35 * clamp(gone * 1.6, 0, 1); } }
    if (overName) {
      a = stages[s.i].name; b = overName; m = overMix;
      var po = cam(overName, "r");
      if (overName !== "menu") { if (vw >= 860) { po.x = 0.6; po.y = -0.2; po.dist *= 1.1; } else { po.x = 0.62; po.y = -0.02; po.dim = 0.7; } }
      want = blendPose(want, po, smooth(0, 1, overMix));
      if (vw >= 860 && overName !== "menu") want.dim = mix(want.dim, 1, overMix);
    }
    if (pin) for (var p in pin) want[p] = pin[p];
    if (!pose || still) pose = want; else { var ease = 1 - Math.exp(-dt * 7); for (var k in want) pose[k] += (want[k] - pose[k]) * ease; }
    var age = T - born, c = blendPose(pose, pose, 0);
    if (grand === 2 && age < 3.3) {
      // First visit: from straight above, the print fills the whole screen like a
      // thumb on the glass, burns in from the core, and then the camera backs away.
      var full = Math.min(3.76, 2.78 * vh / vw), back = smooth(0, 1, smooth(0.85, 3.2, age) * 0.55 + clamp((age - 0.85) / 2.35, 0, 1) * 0.45);
      c = blendPose(pose, pose, 0); c.yaw -= 34 - 10 * age; c.pitch = 85; c.x = c.y = 0; c.ax = c.ay = c.az = 0; c.dist = full * mix(0.42, 1, 1 - Math.pow(1 - clamp(age / 1.7, 0, 1), 2.2));
      c = blendPose(c, pose, back);
    } else if (!grand) {
      var intro = still ? 1 : 1 - Math.pow(1 - clamp(age / 3.4, 0, 1), 3);
      c.yaw += (1 - intro) * 46; c.pitch -= (1 - intro) * 24; c.dist -= (1 - intro) * 1.7;
    }
    if (!still) c.yaw += 2.2 * Math.sin(T * 0.21);
    ray = matrix(c, sway.x, sway.y);

    // print
    if (steps < STEPS) grow(still || settle ? STEPS : grand ? 4 : 1);
    grown = still || grand ? 1 : smooth(0.35, 2.4, age);
    var burn = grand && age < 4 ? [0.06 + 0.42 * age + 0.44 * age * age, 1 - smooth(2.2, 3.4, age), 13] : [99, 0, 5];

    var A = baked[NEEDS[a]] || blank, B = baked[NEEDS[b]] || blank, ida = NEEDS[a] && !baked[NEEDS[a]] ? 7 : ID[a], idb = NEEDS[b] && !baked[NEEDS[b]] ? 7 : ID[b];
    if (ida === idb) m = 1; // same shape, only the camera moves
    var q = (T * 0.15) % spots.length, s0 = spots[Math.floor(q)], s1 = spots[(Math.floor(q) + 1) % spots.length], qf = smooth(0.35, 1, q % 1), turn = s1[2] - s0[2]; turn -= PI * Math.round(turn / PI);
    use(P.form); into(F2[1]);
    set({ S: F2[0], print: GR[0], A: A, B: B, T: T, grown: grown, spot: [mix(s0[0], s1[0], qf), mix(s0[1], s1[1], qf), s0[2] + turn * qf, 0], dt: dt, m: m, burn: burn, snap: settle || still ? 1 : 0, ptr: [ptr.x, ptr.y, ptr.on, 0], hold: [hold.v, 0, 0, 0] });
    seti({ ida: ida, idb: idb }); tri(); F2.reverse();

    // waves
    if (!still) {
      var n = Math.max(1, Math.ceil(dt / (0.0042 * 320 / Q.wave[0]))), h = dt / n, dr = drops.shift() || { x: 0, y: 0, p: 0, r: 0.02 };
      var slides = function (id) { return id === 1 || id === 6; }, couple = m > 0.98 ? (slides(idb) ? 0.012 : 0.42) : 0.3;
      use(P.wave);
      for (var i = 0; i < n; i++) {
        into(W2[1]); unit = 0;
        set({ W: W2[0], S: F2[0], size: Q.wave, dt: h, first: i ? 0 : 1, T: T, couple: couple, shake: clamp(speed * 0.00001, -0.02, 0.02), drop: [dr.x, dr.y, dr.p, dr.r], ptr: [ptr.x, ptr.y, 0, ptr.on * ptr.v * 0.05], pv: [0, 0] });
        tri(); W2.reverse();
      }
    }
    use(P.surf); into(SF); set({ S: F2[0], W: W2[0], size: Q.form }); tri();
    gl.bindTexture(gl.TEXTURE_2D, SF.tex); gl.generateMipmap(gl.TEXTURE_2D);
    settle = false;

    // picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); gl.viewport(0, 0, canvas.width, canvas.height);
    var bg = [PAPER[0] * day, PAPER[1] * day, PAPER[2] * day];
    gl.clearColor(bg[0], bg[1], bg[2], 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    use(P.look);
    gl.uniformMatrix4fv(loc("vp"), false, VP);
    gl.uniform2i(loc("grid"), Q.grid[0], Q.grid[1]);
    seti({ marchN: Q.march });
    var fl = still ? 1 : flicker(grand ? age - 0.8 : age);
    set({ F: SF, eye: eye, day: day, T: T, glow: 1, focus: c.dist * 0.985, dim: c.dim, power: 1, tight: c.tight, mid: [c.mx, c.my], lights: [Math.sin(T * 0.17) * 0.9 + sway.x * 1.1, c.wide, fl, fl * c.warm], paper: PAPER });
    gl.drawElements(gl.TRIANGLES, index.n, gl.UNSIGNED_INT, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.color.fb);
    gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    // bloom and depth of field share one chain of smaller and smaller copies
    use(P.down);
    var src = scene.color;
    for (i = 0; i < chain.length; i++) { into(chain[i]); unit = 0; set({ t: src, px: [1 / src.w, 1 / src.h], cut: i ? 0 : 1 }); tri(); src = chain[i]; }
    use(P.up);
    for (i = ups.length - 1; i >= 0; i--) { into(ups[i]); unit = 0; set({ t: src, b: chain[i], px: [1 / src.w, 1 / src.h], k: 0.95 }); tri(); src = ups[i]; }
    use(P.fin); into(null);
    set({ c: scene.color, d1: chain[0], d2: chain[1], d3: chain[2], bl: ups[0], size: [canvas.width, canvas.height], T: still || window.LIQUID.hand ? 1 : T, day: day, bloom: mix(0.045, 0.012, day), expo: 1, paper: PAPER });
    tri();
  };
  // the studio lights catch, stutter and come on
  var flicker = function (t) { return t < 0.12 ? 0 : t < 0.2 ? 0.7 : t < 0.32 ? 0.05 : t < 0.38 ? 0.5 : t < 0.5 ? 0.12 : 0.12 + 0.88 * smooth(0.5, 1.7, t); };

  var slow = 0, frames = 0, pace = 0, before = null;
  var frame = function (now) {
    raf = 0;
    if (!ready || window.LIQUID.hand) return;
    var dt = clamp((now - last) / 1000, 0.001, 0.05), real = (now - last) / 1000; last = now;
    var y = window.scrollY; speed += ((y - scroll) / dt - speed) * 0.2; scroll = y;
    if (!still) { T += dt; if (grand && T - born < 5) born -= clamp(real, 0, 0.2) - Math.min(dt, clamp(real, 0, 0.2)); } // the opening keeps to the clock, even on a slow phone
    ptr.on += (ptr.want - ptr.on) * (1 - Math.exp(-dt * (ptr.want ? 5 : 2.4)));
    var at = ptr.seen && toPool(ptr.sx, ptr.sy);
    if (at) { var dx = at[0] - ptr.x, dy = at[1] - ptr.y, g = 1 - Math.exp(-dt * 9); if (ptr.on < 0.02) { ptr.x = at[0]; ptr.y = at[1]; } else { ptr.x += dx * g; ptr.y += dy * g; } ptr.v += (Math.min(3, Math.hypot(dx, dy) * 4) - ptr.v) * 0.2; }
    sway.x += (sway.tx - sway.x) * (1 - Math.exp(-dt * 2.5)); sway.y += (sway.ty - sway.y) * (1 - Math.exp(-dt * 2.5));
    day += (dayWant - day) * (still ? 1 : 1 - Math.exp(-dt * 9)); if (Math.abs(day - dayWant) < 0.003) day = dayWant;
    hold.v = clamp(hold.v + (hold.on ? dt / 0.8 : -dt / 0.35), 0, 1);
    if (hold.on && hold.v >= 1) { hold.on = false; if (navigator.vibrate) navigator.vibrate(16); window.dispatchEvent(new Event("lights")); }
    if (over) { overName = over; overMix = clamp(overMix + dt / 0.7, 0, 1); } else if (overName) { overMix = clamp(overMix - dt / 0.6, 0, 1); if (!overMix) overName = null; }
    draw(dt);
    if (!shown) { shown = true; root.classList.add("has-liquid"); }
    // machines that cannot keep up get a smaller simulation, then a smaller picture
    if (++frames > 40 && !document.hidden && real < 0.5) {
      pace += (real - pace) * (pace ? 0.08 : 1);
      slow = Math.max(0, slow + (real > 0.024 ? 1 : -0.6));
      if (slow > 30 && !query.has("q") && before !== "capped") {
        // two steps down and exactly as fast: the browser is saving power, so put the detail back
        var capped = before && level >= before.level + 2 && pace > 0.03 && pace < 0.037 && Math.abs(pace - before.pace) < 0.002;
        if (capped) { level = before.level; before = "capped"; } else { before = before || { level: level, pace: pace }; level = Math.min(LAST, level + 1); }
        if (Q !== LEVELS[level]) { buildSim(); buildView(); }
        slow = frames = pace = 0;
      }
    }
    if (!still && !document.hidden) raf = requestAnimationFrame(frame);
  };
  var kick = function () { if (!raf && ready) raf = requestAnimationFrame(frame); };

  /* ------------------------------------------------------------------ people */
  var inUI = function (e) { return e.target.closest && e.target.closest("a, button, input, .slip, .site-header, [popover]"); };
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") { if (start) { ptr.sx = e.clientX; ptr.sy = e.clientY; } return; } // a finger drags the spikes along
    ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.seen = true; ptr.want = inUI(e) ? 0.35 : 1;
    sway.tx = e.clientX / vw * 2 - 1; sway.ty = e.clientY / vh * 2 - 1;
  }, { passive: true });
  root.addEventListener("pointerleave", function () { ptr.want = 0; });
  // tilting the phone turns the pool under its lights (iPhones ask first, so there it stays put)
  var level0 = null;
  window.addEventListener("deviceorientation", function (e) {
    if (e.gamma === null || e.beta === null || still) return;
    var on = (screen.orientation && screen.orientation.angle) || 0, x = on === 90 ? e.beta : on === 270 ? -e.beta : e.gamma, y = on === 90 ? -e.gamma : on === 270 ? e.gamma : e.beta;
    if (!level0) level0 = [x, y];
    level0[0] += (x - level0[0]) * 0.012; level0[1] += (y - level0[1]) * 0.012; // however it is being held is level
    sway.tx = clamp((x - level0[0]) / 16, -1.4, 1.4); sway.ty = clamp((y - level0[1]) / 20, -1.2, 1.2);
  }, { passive: true });
  var timer = 0, start = null;
  window.addEventListener("pointerdown", function (e) {
    if (e.button || inUI(e) || !ready) return;
    ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.seen = true; start = [e.clientX, e.clientY];
    var p = toPool(e.clientX, e.clientY);
    if (p && Math.abs(p[0]) < LX && Math.abs(p[1]) < LY) { drops.push({ x: p[0], y: p[1], p: 1.5, r: 0.008 }); if (e.pointerType === "touch") { ptr.x = p[0]; ptr.y = p[1]; ptr.want = 1; } }
    if (e.target.closest && e.target.closest("[data-hold]")) { if (still) timer = setTimeout(function () { window.dispatchEvent(new Event("lights")); }, 800); else hold.on = true; }
  });
  var end = function (e) { clearTimeout(timer); hold.on = false; start = null; if (e.pointerType === "touch") ptr.want = 0; };
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, end); });
  window.addEventListener("pointermove", function (e) { if (start && hold.on && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 60) hold.on = false; }, { passive: true });
  document.querySelectorAll("[data-hold]").forEach(function (el) { el.addEventListener("contextmenu", function (e) { if (hold.on || e.pointerType === "touch") e.preventDefault(); }); });
  document.querySelectorAll("[data-show]").forEach(function (el) {
    var on = function () { over = el.getAttribute("data-show"); kick(); }, off = function () { over = null; kick(); };
    el.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") on(); }); el.addEventListener("pointerleave", off); el.addEventListener("focus", on); el.addEventListener("blur", off);
  });

  window.addEventListener("scroll", function () { if (still) { scroll = window.scrollY; settle = true; kick(); } }, { passive: true });
  window.addEventListener("themechange", function () { dayWant = root.getAttribute("data-theme") === "light" ? 1 : 0; if (window.LIQUID.cut) day = dayWant; if (!still) drops.push({ x: 0, y: 0, p: 1.2, r: 0.03 }); kick(); });
  document.addEventListener("visibilitychange", function () { last = performance.now(); kick(); });
  calm.addEventListener("change", function () { still = calm.matches; settle = true; kick(); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (ready) { buildView(); measure(); settle = settle || still; kick(); } }).observe(document.body);
  window.addEventListener("resize", function () { if (ready) { buildView(); measure(); kick(); } });
  var giveUp = function () { if (ready || filming) return; if (document.hidden) document.addEventListener("visibilitychange", function () { setTimeout(giveUp, 4000); }, { once: true }); else films(); };
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = shown = false; root.classList.remove("has-liquid"); setTimeout(giveUp, 4000); });
  canvas.addEventListener("webglcontextrestored", function () { if (!filming) { setup(); begin(true); } });

  window.LIQUID = {
    cut: false, seed: seed, level: function () { return level; }, chip: chip, errors: fail,
    // for the picture scripts: hold a moment, or turn the film by hand
    freeze: function (t) { T = t; }, hand: false, lose: function () { return gl.getExtension("WEBGL_lose_context"); },
    open: function (t, pose_) { born = t; grand = 2; pin = pose_; },
    // the shape behind a name in the list, or behind the open menu
    show: function (name) { over = name || null; kick(); },
    step: function (t, dt) { T = t; day = dayWant; if (ready) draw(dt); return ready; },
    drop: function (p, x, y) { drops.push({ x: x === undefined ? (Math.random() - 0.5) * 2 : x, y: y === undefined ? (Math.random() - 0.5) * 1.6 : y, p: p || 1, r: 0.01 }); },
    print: function () { if (!ready || !pose) return null; var c = toScreen(0, 0.05, 0); return { x: c[0], y: c[1], S: c[2] * 1.05, rot: [0, 0, 0] }; },
    // the theme has changed: show it at once, without waiting for the next frame
    now: function () { if (ready) { day = dayWant; draw(0.004); } }
  };

  // give the browser time to compile without freezing the page
  var begin = function (again) {
    var par = gl.getExtension("KHR_parallel_shader_compile"), next = function () { begin(again); };
    if (gl.isContextLost()) return;
    if (par) for (var k in P) if (!gl.getProgramParameter(P[k].p, par.COMPLETION_STATUS_KHR)) { setTimeout(next, 16); return; }
    for (k in P) if (!P[k].ok()) { console.error(fail.join("\n")); films(); return; }
    buildSim(); buildView(); measure(); scroll = window.scrollY;
    // 2: the full opening; 1: the page is already showing, so the print only burns in behind it
    var home = document.body.classList.contains("home"), first = home && !root.classList.contains("seen") && !again;
    grand = still || !first ? 0 : root.classList.contains("go") || scroll > vh * 0.3 ? 1 : 2;
    if (home) try { sessionStorage.setItem("seen", "1"); } catch (e) {}
    if (grand === 2) {
      window.OPEN(1050);
      ["wheel", "touchmove", "keydown"].forEach(function (n) { window.addEventListener(n, function () { window.OPEN(0); }, { passive: true, once: true }); }); // nobody has to wait for it
    }
    ready = true; last = performance.now(); T = still ? 6 : 0; born = still || again ? -10 : first ? 0 : -1.1;
    if (!again) drops.push({ x: 0, y: 0, p: grand ? 1.6 : 2.4, r: 0.02 });
    window.dispatchEvent(new Event("liquid"));
    kick();
  };
  setup();
  begin();
})();
