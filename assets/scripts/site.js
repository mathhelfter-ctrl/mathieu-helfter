(()=>{
const site=document.getElementById("mh-mathematics");
const by=id=>site.querySelector("#mh-"+id),all=selector=>Array.from(site.querySelectorAll(selector));
const current=site.querySelector("[data-sheet]").dataset.sheet;
const localFile=location.protocol==="file:";
if(localFile){
  for(const link of all("a[data-go]"))link.href+="index.html";
}
// Use the directory itself as the public address, including for bookmarks
// saved when the entire site was mounted on a single element.
function normalizeAddress(){
  const url=new URL(location.href);
  if(!localFile)url.pathname=url.pathname.replace(/\/index\.html$/,"/");
  if(url.hash==="#mh-mathematics"||url.hash==="#home")url.hash="";
  if(url.href!==location.href)window.history.replaceState(null,"",url.href);
}
function redirectBookmark(){
  normalizeAddress();
  if(current!=="home")return false;
  const hash=location.hash.slice(1);
  if(!hash)return false;
  const tab=hash==="jet"?"beta":hash;
  const toMap=["standard-map","beta","challenge"].includes(tab);
  const target=all("a[data-go]").find(link=>link.dataset.go===(toMap?"standard":tab));
  if(!target)return false;
  const url=new URL(target.href);
  url.search=location.search;
  if(tab==="beta"||tab==="challenge")url.hash=tab;
  location.replace(url.href);
  return true;
}
if(redirectBookmark())return;
window.addEventListener("hashchange",redirectBookmark);

// Keep the visitor's choices and the experiment in this tab across page loads.
// The static pages also work when storage is disabled.
const storagePrefix=new URL("../../",document.currentScript.src).href;
function readSession(key){
  try{return JSON.parse(sessionStorage.getItem(storagePrefix+key))}catch{return null}
}
function writeSession(key,value){
  try{sessionStorage.setItem(storagePrefix+key,JSON.stringify(value))}catch{}
}
let standard=null,storedMap=null;
if(current==="home"||current==="standard")storedMap=readSession("map");
const inFrench=()=>site.lang==="fr";
const tr=(en,fr)=>inFrench()?fr:en;
const angularPositionLabel=()=>tr("Angular position","Position angulaire");
const localNumber=value=>inFrench()?value.replace(".",","):value;
function browserLanguage(){
  const preferred=navigator.languages?.length?navigator.languages:[navigator.language];
  for(const locale of preferred){
    const lang=locale?.split(/[-_]/,1)[0].toLowerCase();
    if(lang==="fr"||lang==="en")return lang;
  }
  return "en";
}
let languageChoice=null;
// Capture the original text nodes before the interactive views start updating.
// The same links, controls, formulas and canvas objects stay alive.
const translations=[];
for(const el of [document.querySelector("title"),site,...all("[data-fr],[data-fr-aria-label],[data-fr-title],[data-fr-alt],[data-fr-aria-valuetext]")]){
  el.dataset.fr?.split("|").forEach((fr,i)=>{
    if(!fr)return;
    let node=i?el.children[i-1].nextSibling:el.firstChild;
    if(node?.nodeType!==Node.TEXT_NODE)node=el.insertBefore(document.createTextNode(""),node);
    const en=node.data;
    translations.push(()=>{node.data=tr(en,fr)});
  });
  for(const name of ["aria-label","alt","title","aria-valuetext"]){
    const fr=el.getAttribute("data-fr-"+name);
    if(fr!==null){
      const en=el.getAttribute(name);
      translations.push(()=>el.setAttribute(name,tr(en,fr)));
    }
  }
}
const languages=all("#mh-language button");
function applyLanguage(value){
  languageChoice=["fr","en"].includes(value)?value:null;
  const next=languageChoice||browserLanguage();
  if(site.lang===next)return;
  site.lang=document.documentElement.lang=next;
  for(const update of translations)update();
  for(const button of languages)button.setAttribute("aria-pressed",String(button.lang===next));
  if(current==="home")by("announce").textContent="";
  applyAppearance(preference);
  standard?.translate();
  drawSite();
}
for(const button of languages)button.onclick=()=>{
  applyLanguage(button.lang);
  writeSession("language",languageChoice);
};
window.addEventListener("languagechange",()=>{if(!languageChoice)applyLanguage(null)});
const systemTheme=matchMedia("(prefers-color-scheme: dark)");
const appearance=by("appearance");
let preference="auto";
const deviceMode=()=>systemTheme.matches?"dark":"light";
function applyAppearance(choice){
  preference=choice==="light"||choice==="dark"?choice:"auto";
  const mode=preference==="auto"?deviceMode():preference;
  const target=mode==="dark"?"light":"dark";
  const label=tr("Switch to "+target+" mode","Passer en mode "+(target==="dark"?"sombre":"clair"))+(target===deviceMode()?tr(" (system default)"," (réglage du système)"):"");
  appearance.setAttribute("aria-label",label);
  appearance.title=label;
  if(site.dataset.mode===mode)return;
  site.dataset.mode=mode;
  site.style.colorScheme=mode;
  drawSite();
  if(current==="standard")standard?.render();
}
appearance.onclick=()=>{
  const next=site.dataset.mode==="dark"?"light":"dark";
  applyAppearance(next===deviceMode()?"auto":next);
  writeSession("theme",preference);
};
systemTheme.addEventListener("change",()=>applyAppearance(preference));
const fern=by("fern");
const tau=2*Math.PI,N=720,U=.003,amp=.002;
const mod=x=>x-Math.floor(x),clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const wave=n=>Array.from({length:N},(_,i)=>-amp*Math.cos(tau*n*i/N));
const zeroPotential=()=>Array(N).fill(0);
// Higher spatial frequencies amplify the kick.
// Rescale the whole experiment together, including the tolerance, so a
// given gesture always moves a square by the same fraction of the plot.
const gameScale=n=>[1,1,.5,.16,.0625,.01][n];
// x = 0 at the top. With a +V' kick the potential in the action
// is the negative of the gravitational potential energy.
const gravityPotential=()=>wave(1);
// Fierobe & Tsodikovich, arXiv:2601.15058, (1.4)-(1.5). For z=exp(2πikx)
// and P=(A+iB)z+(C+iD)z², the kick is -arg(1-P)/(πk).
function makeSuris(id,k,A,B,C,D,normalizeAtZero=false){
  const first=Math.hypot(A,B),second=Math.hypot(C,D);
  if(first+second>=1)throw Error("Suris denominator must stay positive");
  const omega=tau*k;
  function F(x){
    const t=omega*x,s=Math.sin(t),c=Math.cos(t),s2=2*c*s,c2=c*c-s*s;
    return 2/omega*Math.atan2(A*s+B*c+C*s2+D*c2,1-A*c+B*s-C*c2+D*s2);
  }
  function curvature(x){
    const t=omega*x,s=Math.sin(t),c=Math.cos(t),s2=2*c*s,c2=c*c-s*s;
    const u=C*c2-D*s2,v=C*s2+D*c2,re=A*c-B*s+u,im=A*s+B*c+v;
    return 2*((re+u)*(1-re)-(im+v)*im)/((1-re)**2+im*im);
  }
  // Integrate over one period only. Simpson quadrature and cubic Hermite
  // interpolation make repeated action evaluations cheap. The trajectories
  // use the analytic kick above, independently of the drawing grid.
  const n=normalizeAtZero?2048:8192,dx=1/(k*n),v=new Float64Array(n+1),d=new Float64Array(n+1);
  let mean=0,peak=0;
  d[0]=F(0);
  for(let i=1;i<=n;i++){
    d[i]=F(i*dx);
    v[i]=v[i-1]+dx/6*(d[i-1]+4*F((i-.5)*dx)+d[i]);
    mean+=v[i]/n;
    peak=Math.max(peak,Math.abs(d[i]));
  }
  if(normalizeAtZero)mean=0;
  function V(x){
    const r=mod(k*x)*n,i=Math.min(n-1,Math.floor(r)),t=r-i;
    const step=v[i+1]-v[i];
    return v[i]-mean+t*((1-t)**2*dx*d[i]+t*((3-2*t)*step-(1-t)*dx*d[i+1]));
  }
  // These examples are phased so x=0 is an extremum. Locate the others
  // from the kick, including unequal wells away from the editor grid.
  const roots=[0];
  for(let i=1;i<n;i++){
    if(!d[i])roots.push(i*dx);
    else if(d[i]*d[i-1]<0){
      let l=(i-1)*dx,r=i*dx;
      for(let j=0;j<44;j++){
        const m=(l+r)/2;
        if(F(m)*d[i-1]>0)l=m;else r=m;
      }
      roots.push((l+r)/2);
    }
  }
  const xmin=roots.reduce((a,b)=>V(a)<V(b)?a:b),xmax=roots.reduce((a,b)=>V(a)>V(b)?a:b);
  const points=Array.from({length:k},(_,i)=>roots.map(x=>i/k+x)).flat().concat(1);
  const h=Array.from({length:N},(_,i)=>V(i/N));
  const L=2*(first+2*second)/(1-first-second);
  return {id,k,A,B,C,D,h,V,F,curvature,L,xmin,xmax,points,peak};
}
const potentialPresets=[
  {id:"zero",h:zeroPotential()},{id:"gravity",h:gravityPotential()},
  makeSuris("two-wells",1,-.018,-.020,-.060,.020),
  makeSuris("asymmetry",1,-.031,.027,-.012,-.027),
  makeSuris("plateaus",2,-.17,0,.085,0),
  makeSuris("six-wells",3,-.29,-.06,-.59,.06)
];
// Keep the analytic kick for both the random target and a reconstructed
// solution. Mirror the samples exactly so saved drawings stay even.
const customSuris=new WeakMap();
function evenSuris(k,A,C){
  const p=makeSuris(null,k,A,0,C,0,true);
  for(let j=1;j<N/2;j++)p.h[N-j]=p.h[j];
  customSuris.set(p.h,p);
  return p.h;
}
function randomSurisTarget(){
  const k=3,sign=Math.random()<.5?-1:1;
  // r = 2A/C. The two ranges keep six wells, avoid cancellation at
  // the five handles and leave both harmonics visible.
  const r=Math.random()<.5 ? .5+1.35*Math.random() : -(.58+.44*Math.random());
  const peak=(.0022+.00055*Math.random())*gameScale(5);
  // To first order V is proportional to r(1−cos t) + 1−cos(2t).
  // Its absolute maximum is attained at cos t = −1 or −r/4.
  // Leave headroom for the nonlinear terms in the actual Suris map.
  const span=Math.max(2*Math.abs(r),2+r+r*r/8);
  const b=sign*2*(Math.PI*k)**2*peak/span;
  return evenSuris(k,b*r,2*b);
}
// Even Suris potentials. For 1-Az-Cz²=(1-rz)(1-sz), the power sums
// D_n=r^n+s^n obey D_n=A D_(n-1)+C D_(n-2). Integrating the logarithm
// gives V=Σ D_n(1-cos(2πknx))/(2π² k² n²). Invert two heights by iterating
// the inverse of the linear part, keeping the analytic kick.
function surisDrawing(side,half,x=.25,k=1){
  // For odd k the half-turn sample still selects the odd terms.
  const t=tau*k*x,a=1-Math.cos(t),c=(1-Math.cos(2*t))/2;
  const scale=(Math.PI*k)**2;
  let A=0,C=0;
  for(let pass=0;pass<14;pass++){
    let odd=0,value=0,previous=2,d=A;
    for(let n=1;n<=32;n++){
      if(n%2)odd+=d/(n*n);
      value+=d*(1-Math.cos(n*t))/(n*n);
      const next=A*d+C*previous;
      previous=d;d=next;
    }
    const da=scale*half-odd,dc=(2*scale*side-value-a*da)/c;
    A+=da;C+=dc;
    if(Math.max(Math.abs(da),Math.abs(dc))<1e-16)break;
  }
  return evenSuris(k,A,C);
}
// Stored drawings may have been rounded to ten decimal places. Recognize
// restored presets and undo snapshots without tagging mutable drawings.
function matchPreset(h){
  return h.length===N&&potentialPresets.find(p=>Math.abs(h[0]-p.h[0])<5.1e-11&&h.every((v,i)=>Math.abs(v-p.h[i])<5.1e-11));
}
const opening={x:.35,y:0};
// Older saved sessions used the same slider for a second control.
// Open those drawings at the selected endpoint of the interpolation.
const savedAmount=m=>m.noise?(m.editRef?0:100):m.amount;
function validPotential(h){
  if(!Array.isArray(h)||h.length<N||(h.length-N)%4)return false;
  // In an even game curve an extremum can lie between the handles.
  const even=h.length===N&&h[0]===0&&Math.abs(h[N/2])<=U+1e-10&&
    h.every((v,i)=>!i||i>=N/2||v===h[N-i]);
  const bound=even ? .0035 : U;
  for(let i=0;i<N;i++)if(!Number.isFinite(h[i])||Math.abs(h[i])>bound+1e-10)return false;
  for(let i=N;i<h.length;i+=4){
    const [l,x,r,v]=h.slice(i,i+4);
    if(![l,x,r,v].every(Number.isFinite)||x<0||x>=1||!(l<x&&x<r)||x-l>.5||r-x>.5||Math.abs(v)>4*U)return false;
  }
  return true;
}
function displayedPotential(ref,goal,t){
  if(t===0||t===100)return spline(t?goal:ref);
  const a=t/100,h=ref.slice(0,N).map((v,i)=>v+(goal[i]-v)*a);
  // Linearly combine both sets of local basis functions as well.
  for(const [src,k] of [[ref,1-a],[goal,a]])for(let i=N;i<src.length;i+=4)
    h.push(src[i],src[i+1],src[i+2],k*src[i+3]);
  const f=spline(h);
  // Preserve the exact kick throughout a deformation involving Suris.
  if(matchPreset(ref)?.k||matchPreset(goal)?.k){
    const u=spline(ref),v=spline(goal);
    f.V=x=>(1-a)*u.V(x)+a*v.V(x);
    f.F=x=>(1-a)*u.F(x)+a*v.F(x);
    f.curvature=x=>(1-a)*curvature(u,x)+a*curvature(v,x);
  }
  return f;
}
const num=(n,d=3)=>Math.abs(n)<.5*10**(-d)?'0':localNumber(n.toFixed(d)).replace('-','−');
function spline(h,offset=0){
  if(h.length>N)return refinedSpline(h,offset);
  const f=uniformSpline(h,offset),p=customSuris.get(h)||matchPreset(h);
  if(p?.id)f.preset=p.id;
  if(p?.k){
    // Keep h and the ordinary spline coefficients available to the editor.
    // Iterating the interpolated derivative would perturb the invariant.
    f.V=x=>p.V(x-offset);
    f.F=x=>p.F(x-offset);
    f.curvature=x=>p.curvature(x-offset);
    f.xmin=mod(offset+p.xmin);f.xmax=mod(offset+p.xmax);
    f.suris=p;
    f.min=f.V(f.xmin);f.max=f.V(f.xmax);f.L=p.L;
  }
  return f;
}
function curvature(f,x){
  if(f.curvature)return f.curvature(x);
  const N=f.h.length;
  const r=N*mod(x-f.offset),i=Math.floor(r)%N;
  return N*N*(2*f.c[i]+6*f.d[i]*(r-Math.floor(r)));
}
function uniformSpline(h,offset=0){
  const N=h.length;
  let b=h.map(()=>0);
  for(let n=0;n<45;n++) b=b.map((_,i)=>{
    const l=(i+N-1)%N,r=(i+1)%N;
    return (3*(h[r]-h[l])-b[l]-b[r])/4;
  });
  const c=[],d=[];
  let min=Infinity,max=-Infinity,xmin=0,xmax=0,L=0;
  const V=x=>{x=N*mod(x-offset);const i=Math.floor(x)%N,s=x-Math.floor(x);return h[i]+s*(b[i]+s*(c[i]+s*d[i]))};
  const F=x=>{x=N*mod(x-offset);const i=Math.floor(x)%N,s=x-Math.floor(x);return N*(b[i]+s*(2*c[i]+3*s*d[i]))};
  for(let i=0;i<N;i++){
    const r=(i+1)%N,v=h[r]-h[i];
    c[i]=3*v-2*b[i]-b[r];d[i]=-2*v+b[i]+b[r];
    L=Math.max(L,N*N*Math.abs(2*c[i]),N*N*Math.abs(2*c[i]+6*d[i]));
    const pts=[0],D=c[i]*c[i]-3*b[i]*d[i];
    if(Math.abs(d[i])<1e-14){if(Math.abs(c[i])>1e-14)pts.push(-b[i]/(2*c[i]))}
    else if(D>=0)pts.push((-c[i]+Math.sqrt(D))/(3*d[i]),(-c[i]-Math.sqrt(D))/(3*d[i]));
    for(const z of pts)if(z>=0&&z<=1){
      const y=h[i]+z*(b[i]+z*(c[i]+z*d[i]));
      if(y<min){min=y;xmin=mod(offset+(i+z)/N)}
      if(y>max){max=y;xmax=mod(offset+(i+z)/N)}
    }
  }
  return {h,b,c,d,offset,V,F,min,max,xmin,xmax,L};
}
function knotRamp(t){
  if(t<=0)return 0;
  if(t>=1)return 1;
  const s=Math.min(t,1-t)*3,z=Math.max(0,s-1),q=(s*s*s-3*z*z*z)/6;
  return t<.5?q:1-q;
}
// The first N values describe the regular periodic spline. Each further
// group of four adds one local correction with zero first and second
// derivatives at both ends and at its peak. Each side is the integral
// of a quadratic B-spline, so the resulting potential is still C².
// Compile once into cubic pieces, shared by the graph and the dynamics.
function refinedSpline(h,offset){
  const base=uniformSpline(h.slice(0,N)),cuts=new Set(Array.from({length:N+1},(_,i)=>i/N));
  const parts=[];
  for(let i=N;i<h.length;i+=4){
    const [left,x,right,v]=h.slice(i,i+4);
    for(const [a,b] of [[left,x],[right,x]]){
      const size=b-a;
      parts.push({a,b,size,v});
      cuts.add(mod(a));cuts.add(b);
      cuts.add(mod(a+size/3));cuts.add(mod(b-size/3));
    }
  }
  const knots=[...cuts].sort((a,b)=>a-b);
  function sample(u){
    let value=base.V(u),slope=base.F(u);
    for(const {a,b,size,v} of parts){
      const pos=u-b>.5?u-1:u-b<-.5?u+1:u;
      // Use the increasing side only at a shared peak.
      if(pos===b){if(size>0)value+=v;continue}
      const t=(pos-a)/size;
      if(t<=0||t>=1)continue;
      const s=Math.min(t,1-t)*3;
      const z=Math.max(0,s-1);
      value+=v*knotRamp(t);
      slope+=v*1.5*(s*s-3*z*z)/size;
    }
    return {value,slope};
  }
  const pieces=[],first=new Int32Array(N);
  let min=Infinity,max=-Infinity,xmin=0,xmax=0,L=0,prev=sample(0);
  for(let i=1;i<knots.length;i++){
    const l=knots[i-1],r=knots[i],span=r-l,next=sample(r);
    const a=prev.value,b=prev.slope*span,d=b+next.slope*span-2*(next.value-a),c=next.value-a-b-d;
    pieces.push({l,r,span,a,b,c,d});prev=next;
    L=Math.max(L,Math.max(Math.abs(2*c),Math.abs(2*c+6*d))/(span*span));
    const roots=[0],D=c*c-3*b*d;
    if(Math.abs(d)<1e-15){if(c!==0)roots.push(-b/(2*c))}
    else if(D>=0)roots.push((-c+Math.sqrt(D))/(3*d),(-c-Math.sqrt(D))/(3*d));
    for(const s of roots)if(s>=0&&s<=1){
      const y=a+s*(b+s*(c+s*d));
      if(y<min){min=y;xmin=mod(offset+l+span*s)}
      if(y>max){max=y;xmax=mod(offset+l+span*s)}
    }
  }
  for(let i=0,j=0;i<N;i++){
    while(pieces[j].r<=i/N)j++;
    first[i]=j;
  }
  function evaluate(x,order){
    const u=mod(x-offset);
    let i=first[Math.min(N-1,Math.floor(u*N))];
    while(i&&pieces[i].l>u)i--;
    while(i<pieces.length-1&&pieces[i].r<=u)i++;
    const {l,span,a,b,c,d}=pieces[i],s=(u-l)/span;
    return order===0?a+s*(b+s*(c+s*d)):order===1?(b+s*(2*c+s*3*d))/span:(2*c+s*6*d)/(span*span);
  }
  return {h,offset,knots,V:x=>evaluate(x,0),F:x=>evaluate(x,1),curvature:x=>evaluate(x,2),min,max,xmin,xmax,L};
}
function orbit(f,x,y,len){
  const res=[];
  for(let i=0;i<=len;i++){
    let dv=f.F(x);if(Math.abs(dv)<(f.suris?1e-15:1e-12))dv=0;
    res.push({x,y,dv});
    y+=dv;x=mod(x+y);
  }
  return res;
}

let ink,plum,jade,paper,muted;
function pigment(){
  [ink,plum,jade,paper,muted]=all(".mh-inks i").map(i=>getComputedStyle(i).color);
}
function drawing(id,painter,key=""){
  const el=by(id),w=el.clientWidth,h=el.clientHeight;
  if(!w||!h)return;
  const k=[w,h,ink,paper,jade,plum,muted,key].join();
  if(el.dataset.cache===k)return;
  el.dataset.cache=k;
  const dpr=Math.max(2,Math.min(3,devicePixelRatio||1));
  el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
  const c=el.getContext("2d");c.scale(dpr,dpr);
  painter({c,w,h});
}
function seal({c,w,h}){
  // The home page fern is a faint, wide watermark. Fit its fronds to the
  // masthead and increase their opacity at small sizes.
  const scale=Math.min((w-2)/1461,(h-2)/1200);
  c.save();
  c.translate(w/2,h/2);
  c.scale(scale,scale);
  c.translate(-1105,393);
  c.rotate(-.94);
  c.scale(1,1.67);
  c.imageSmoothingQuality="high";
  c.globalCompositeOperation="lighter";
  for(let i=0;i<14;i++)c.drawImage(fern,0,0);
  c.restore();
  c.globalCompositeOperation="source-in";
  c.fillStyle=jade;c.fillRect(0,0,w,h);
  c.globalCompositeOperation="source-over";
}

// The thumbnail and the experiment use the same spline and orbit functions.
const demo=(()=>{
  const original=spline(gravityPotential());
  function fromState(state){
    if(state?.modelContent?.challenge)state=state.privateContent?.puzzle?.before;
    const m=state?.modelContent,p=state?.privateContent;
    if(!m||m.version!==15||!Number.isFinite(m.amount)||m.amount<0||m.amount>100||
      ![p?.ref,p?.goal].every(validPotential))return original;
    return displayedPotential(p.ref,p.goal,savedAmount(m));
  }
  return {orbit,fromState};
})();
const trace=by("trace"),overlay=by("trajectory"),span=.146;
const initialLabel=by("action")?.textContent;
let profile=demo.fromState(null),hover=null,selected=null,keyboard=false,traceFrame=0;
function islands({c,w,h}){
  c.fillStyle=plum;c.globalAlpha=.63;
  for(let i=0;i<82;i++){
    const x=[.25,.75,.038,.465][i%4];
    for(const pt of demo.orbit(profile,x,((i+.38)/82-.5)*span*2.15,1050)){
      if(Math.abs(pt.y)<span)c.fillRect(pt.x*w-.38,(.5-pt.y/(2*span))*h-.38,.76,.76);
    }
  }
  c.globalAlpha=1;
}
function drawTrace(){
  traceFrame=0;
  if(current!=="home")return;
  const layer=by("islands"),w=layer.clientWidth,h=layer.clientHeight;
  if(!w||!h)return;
  if(overlay.width!==layer.width||overlay.height!==layer.height){
    overlay.width=layer.width;overlay.height=layer.height;
  }
  const c=overlay.getContext("2d");
  c.setTransform(overlay.width/w,0,0,overlay.height/h,0,0);
  c.clearRect(0,0,w,h);
  const start=hover||selected;
  trace.toggleAttribute("data-active",!!start);
  trace.setAttribute("aria-pressed",String(!!selected));
  by("action").textContent=selected?tr("Follow this orbit","Suivre cette orbite"):tr(initialLabel,"Explorer");
  const touch=matchMedia("(hover:none)").matches;
  by("hint").textContent=selected?"":hover
    ?keyboard?tr("Enter to select","Entrée pour choisir"):touch?tr("Release to select","Relâcher pour choisir"):tr("Click to select","Cliquer pour choisir")
    :touch?tr("Tap to trace an orbit","Toucher pour tracer une orbite"):tr("Hover to see an orbit","Survoler pour voir une orbite");
  if(!start)return;
  const Y=y=>(.5-y/(2*span))*h;
  const path=demo.orbit(profile,start.x,start.y,800);
  for(const [color,r] of [[paper,1.42],[jade,.94]]){
    c.beginPath();c.fillStyle=color;
    for(const {x,y} of path)if(Math.abs(y)<span){
      c.moveTo(x*w+r,Y(y));c.arc(x*w,Y(y),r,0,tau);
    }
    c.fill();
  }
  const cx=start.x*w,cy=Y(start.y);
  c.beginPath();c.arc(cx,cy,4.2,0,tau);c.fillStyle=jade;c.fill();
  c.lineWidth=1.6;c.strokeStyle=paper;c.stroke();
}
function requestTrace(){if(!traceFrame)traceFrame=requestAnimationFrame(drawTrace)}
const seed=(x,y)=>({x:Math.min(.9999999999,Math.max(0,Math.round(x*1e10)/1e10)),y:Math.min(span,Math.max(-span,Math.round(y*1e10)/1e10))});
function pointerSeed(e){
  const box=trace.getBoundingClientRect();
  return seed((e.clientX-box.left)/box.width,(.5-(e.clientY-box.top)/box.height)*2*span);
}
function clearHover(){hover=null;keyboard=false;requestTrace()}
function announcePoint(){
  const p=hover||selected;
  by("announce").textContent=p?angularPositionLabel()+" "+localNumber(p.x.toFixed(3))+tr(", velocity ",", vitesse ")+localNumber(p.y.toFixed(3)):tr("Selection cleared.","Sélection effacée.");
}
const holdMs=480;
// Only the interactive surfaces own a long press. Leave text, links and
// the rest of the page to the native browser menu.
function captureHold(surface){
  surface.style.webkitTouchCallout="none";
  surface.style.webkitUserSelect=surface.style.userSelect="none";
  surface.addEventListener("contextmenu",e=>{
    if(e.pointerType!=="mouse")e.preventDefault();
  });
}
if(trace){
  const feature=site.querySelector(".mh-feature");
  // Carry a selected orbit to the pendulum even in a new tab or a local preview.
  function linkOrbit(){
    feature.hash=selected?"orbit="+selected.x+","+selected.y:"";
  }
  captureHold(trace);
  let probe=null,ignoreTouchClick=false;
  function endProbe(){
    clearTimeout(probe?.timer);
    probe=null;clearHover();
  }
  trace.addEventListener("pointerdown",e=>{
    ignoreTouchClick=false;
    if(e.pointerType!=="touch")return;
    if(probe||e.isPrimary===false){endProbe();ignoreTouchClick=true;return}
    trace.setPointerCapture(e.pointerId);
    const finger=probe={id:e.pointerId,point:pointerSeed(e),active:false};
    finger.timer=setTimeout(()=>{
      if(probe!==finger)return;
      finger.active=true;keyboard=false;
      hover=finger.point;requestTrace();
    },holdMs);
  });
  // Keep normal page scrolling until the user deliberately holds the portrait.
  trace.addEventListener("touchmove",e=>{
    if(probe?.active&&e.touches.length===1&&e.cancelable)e.preventDefault();
  },{passive:false});
  for(const name of ["pointerup","pointercancel","lostpointercapture"])trace.addEventListener(name,e=>{
    if(probe?.id!==e.pointerId)return;
    if(name==="pointerup"&&probe.active){
      selected=pointerSeed(e);linkOrbit();ignoreTouchClick=true;
    }
    endProbe();
  });
  trace.addEventListener("pointermove",e=>{
    if(e.pointerType==="touch"){
      if(probe?.id===e.pointerId){
        probe.point=pointerSeed(e);
        if(probe.active){hover=probe.point;requestTrace()}
      }
      return;
    }
    if(selected)return;
    keyboard=false;hover=pointerSeed(e);requestTrace();
  });
  trace.addEventListener("pointerleave",()=>{if(!keyboard)clearHover()});
  trace.addEventListener("blur",endProbe);
  trace.addEventListener("focus",()=>{
    if(!selected&&!hover&&trace.matches(":focus-visible")){
      keyboard=true;hover=seed(.36,.03);requestTrace();
    }
  });
  trace.addEventListener("click",e=>{
    if(ignoreTouchClick&&(e.detail||e.pointerType==="touch")){ignoreTouchClick=false;return}
    const pt=e.detail===0?hover||selected||seed(.36,.03):pointerSeed(e);
    const same=selected&&Math.hypot((selected.x-pt.x)*trace.clientWidth,(selected.y-pt.y)*trace.clientHeight/(span*2))<5;
    selected=same?null:pt;linkOrbit();clearHover();by("announce").textContent="";
  });
  trace.addEventListener("keydown",e=>{
    if(e.key==="Escape"){selected=null;linkOrbit();clearHover();announcePoint();return}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(!delta)return;
    e.preventDefault();keyboard=true;
    const pt=hover||selected||seed(.36,.03),factor=e.shiftKey?.2:1;
    const next=seed((pt.x+1+.02*factor*delta[0])%1,pt.y+.005*factor*delta[1]);
    if(selected){selected=next;linkOrbit()}else hover=next;
    requestTrace();announcePoint();
  });
}
function drawSite(){
  pigment();
  if(fern.naturalWidth){
    drawing("seal",seal);
  }
  if(current==="home"){
    profile=demo.fromState(storedMap);
    drawing("islands",islands,profile.h.join(",")+"/"+profile.offset);
    drawTrace();
  }
}
function mountStandard(saved,initialView){

// Nine samples per cycle for twenty oscillations on a quarter of a turn.
function gcd(a,b){return b?gcd(b,a%b):a}
function minimum(f,p,q,M=80,iterations=240){
  const g=gcd(p,q);p/=g;q/=g;
  const w=p/q;
  if(!p||f.max-f.min<1e-13)return {v:f.min,stops:Array.from({length:q},(_,i)=>mod(f.xmin+i*w))};
  return minimizeSteps(f,w,q,M,iterations);
}
// Write x_i = i*w + u_i with u_q = u_0. The total displacement is
// exactly q*w even for the finite, nonperiodic rotation estimates in II.
function minimizeSteps(f,w,q,M,iterations){
  return solveSteps(f,w,q,M,iterations,false).next().value;
}
// Only long computations for a zoomed graph need to yield to input.
// Both paths use exactly the same numerical steps.
function* solveSteps(f,w,q,M,iterations,sliced){
  // An ordered minimizer has displacement from uniform rotation spanning
  // at most one turn. Start at its smallest displacement by cyclic shift.
  const H=Math.min(M,Math.ceil(M*q*Math.sqrt((f.max-f.min)/2)))+1,C=1/(2*M*M);
  const old=new Float64Array(H),now=old.slice(),sites=new Int32Array(H),cut=new Float64Array(H+1);
  const samples=new Float64Array(q*M);
  for(let i=0;i<q;i++)for(let j=0;j<M;j++)samples[i*M+j]=f.V(i*w+j/M);
  const parents=new Int32Array(H*q);
  let cost=Infinity,u=new Float64Array(q);
  for(let m=0;m<M;m++){
    if(sliced&&!(m%2))yield;
    for(let i=0;i<H;i++)old[i]=samples[m]+i*i*C+samples[M+(m+i)%M];
    for(let t=2;t<q;t++){
      let k=0;sites[0]=0;cut[0]=-Infinity;cut[1]=Infinity;
      for(let j=1;j<H;j++){
        let at;
        while(true){
          const a=sites[k];at=.5*(j+a)+(old[j]-old[a])/(2*C*(j-a));
          if(at>cut[k]||k===0)break;
          k--;
        }
        k++;sites[k]=j;cut[k]=at;cut[k+1]=Infinity;
      }
      k=0;
      for(let j=0;j<H;j++){
        while(cut[k+1]<j)k++;
        const a=sites[k];
        parents[t*H+j]=a;
        now[j]=old[a]+(j-a)*(j-a)*C+samples[t*M+(m+j)%M];
      }
      old.set(now);
    }
    let jj=0,local=Infinity;
    for(let j=0;j<H;j++){const v=old[j]+j*j*C;if(v<local){local=v;jj=j}}
    if(local<cost){
      cost=local;u[0]=m/M;
      for(let t=q-1;t>0;t--){u[t]=(m+jj)/M;jj=parents[t*H+jj]}
    }
  }
  let best=u.slice(),last=u.slice(),s=u.slice(),eta=.975/(4+f.L);
  // A local steep slope should not freeze descent on all other orbits.
  // Try a larger step and backtrack against the actual action.
  const adapt=f.knots&&f.L>8,gradient=adapt?new Float64Array(q):null;
  if(adapt)eta=.08;
  for(let iter=0;iter<iterations;iter++){
    if(sliced&&!(iter%8))yield;
    const a=iter%55/(iter%55+3);
    for(let i=0;i<q;i++)s[i]=u[i]+a*(u[i]-last[i]);
    last.set(u);
    let v=0,err=0;
    for(let i=0;i<q;i++){
      const delta=s[i]-s[(i+1)%q];
      const grad=delta+s[i]-s[(i+q-1)%q]+f.F(s[i]+i*w);
      if(adapt)gradient[i]=grad;
      u[i]=s[i]-eta*grad;
      v+=.5*delta*delta+f.V(s[i]+i*w);
      err=Math.max(err,Math.abs(grad));
    }
    if(v<cost){best.set(s);cost=v}
    if(err<1e-11)break;
    if(adapt){
      for(let retry=0;retry<26;retry++){
        let action=0;
        for(let i=0;i<q;i++)action+=.5*(u[i]-u[(i+1)%q])**2+f.V(u[i]+i*w);
        if(action<=v+1e-15){
          if(action<cost){best.set(u);cost=action}
          eta=Math.min(.2,eta*1.25);
          break;
        }
        eta*=.25;
        for(let i=0;i<q;i++)u[i]=s[i]-eta*gradient[i];
      }
    }
  }
  return {v:cost/q,stops:Array.from(best,(a,i)=>mod(a+i*w)),displacement:best};
}
const grid=[[0, 1], [1, 40], [1, 30], [1, 24], [1, 18], [1, 16], [1, 15], [1, 14], [1, 13], [1, 12], [1, 11], [1, 10], [1, 9], [1, 8], [2, 15], [1, 7], [2, 13], [1, 6], [2, 11], [3, 16], [1, 5], [3, 14], [2, 9], [3, 13], [1, 4], [4, 15], [3, 11], [2, 7], [3, 10], [4, 13], [5, 16], [1, 3], [5, 14], [4, 11], [3, 8], [5, 13], [2, 5], [5, 12], [3, 7], [7, 16], [4, 9], [5, 11], [6, 13], [7, 15], [9, 19], [13, 27], [19, 39], [23, 47], [1, 2]];
function profile(f,full=false){
  const pts=grid.map(([p,q])=>({w:p/q,...minimum(f,p,q,q===2?128:full?80:24)}));
  return {pts,half:pts[pts.length-1],full};
}

function setup(el){
  const w=el.clientWidth,h=el.clientHeight;
  const scale=Math.max(2,Math.min(3,window.devicePixelRatio||1));
  if(el.width!==Math.round(w*scale))el.width=Math.round(w*scale);
  if(el.height!==Math.round(h*scale))el.height=Math.round(h*scale);
  const c=el.getContext("2d");c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
  c.textBaseline="middle";c.lineCap="round";c.lineJoin="round";
  function line(x,y,a,b,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function dot(x,y,r,fill,border=paper,width=0){
    c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=fill;c.fill();
    if(width){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
  }
  function txt(s,x,y,size=12,color=muted,align="center",weight=400){
    c.fillStyle=color;c.textAlign=align;c.font=weight+" "+size+"px MH Sans, Avenir Next, sans-serif";c.fillText(s,x,y);
  }
  function curve(n,X,Y,V,color,width){
    c.beginPath();
    for(let i=0;i<=n;i++){const u=i/n;if(i)c.lineTo(X(u),Y(V(u)));else c.moveTo(X(u),Y(V(u)))}
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  return {w,h,c,line,dot,txt,curve};
}

const root=document.getElementById("kicked-view");
const find=id=>root.querySelector("#kp-"+id);
const tabs=Array.from(root.querySelectorAll("nav button"));
const bob=find("bob"),plot=find("plot"),editor=find("wave"),play=find("play"),cycle=find("cycle");
captureHold(bob);
captureHold(editor);
const sweep=find("sweep");
const T=tau,look={guide:true,ghost:true,serif:true};
const reduce=matchMedia("(prefers-reduced-motion: reduce)"),system=matchMedia("(prefers-color-scheme: dark)");
let ink,paper,muted,thin,focusColor,comparisonColor,trace,metal,bright;
let orbitInk,pendulumSpeed=0;
let ref=zeroPotential(),goal=gravityPotential(),editRef=false,t=100,page=1,x0=opening.x,y0=opening.y,slopeMode=false;
const selectedDrawing=()=>editRef?ref:goal;
const potentialName=reference=>reference?tr("Reference","Référence"):tr("Active","Actif");
const selectedName=()=>potentialName(editRef);
const otherName=()=>potentialName(!editRef);
const endpoint=()=>editRef?0:100;
const comparisonDash=()=>puzzle?[6,5]:[.4,5.1];
let comparisonPotential,focusPotential,comparisonProfile,focusProfile,path=[],count=0,elapsed=0,frame=0,series=false,baseTime=0;
const playbackHolds=new Set();
let cycleFrame=0,animating=false,cyclePaused=false,refine=0,history=[],drawing=null,drag=null;
let pivot,wBox,scale=.30;
let puzzle=null;
function concealing(){return puzzle&&!puzzle.cleared}
const stepsRow=Array.from(find("steps").children),lastLevel=stepsRow.length;
// Each independent height is sampled exactly on the drawing grid.
function gameProfile(values,level){
  const stride=N/(2*level);
  return {heights:Array.from({length:level},(_,i)=>values[(i+1)*stride])};
}
const insideBand=gap=>Number.isFinite(gap)&&gap<=1+1e-10;
function targetGap(attempt=focusProfile,reference=comparisonProfile,level=puzzle.level){
  // Same tolerance at every level, about six pixels on a 170 px plot.
  const tolerance=.00035*gameScale(level);
  let peak=0,index=0;
  for(let i=0;i<level;i++){
    const d=Math.abs(attempt.heights[i]-reference.heights[i])/tolerance;
    if(!Number.isFinite(d))return {gap:Infinity,index:i+1};
    if(d>peak){peak=d;index=i}
  }
  return {gap:peak,index:index+1};
}

// The comparison plots have no selectable orbit. Store a crop of each plot in
// unit coordinates so zooming or panning cannot change a guess or its score.
function comparisonZoom(id,redraw,max){
  const el=find(id),points=new Map(),home={z:1,x:0,y:0};
  let view=home,box,origin,previousTap,owner,pad;
  // A single finger can scroll past an unzoomed comparison. Once two
  // fingers touch the graph, reserve both axes for the pinch.
  el.addEventListener("touchmove",e=>{
    if(e.touches.length>1&&e.cancelable)e.preventDefault();
  },{passive:false});
  function show(next){
    if(!puzzle||!box)return;
    view=next;
    el.style.touchAction=view.z===1?"pan-y":"none";
    el.dataset.zoom=String(view.z);
    redraw();
  }
  function position(){
    const [a,b]=points.values();
    if(!a)return null;
    const [x,y]=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
    const d=b?Math.max(5,Math.hypot(a[0]-b[0],a[1]-b[1])):1;
    return {x,y,d};
  }
  function begin(){
    origin=points.size?{...position(),view,tap:points.size===1}:null;
  }
  function move({x,y,view:v},to,scale){
    const z=clamp(v.z*scale,1,max),limit=1-1/z;
    const dx=(x-box.l)/v.z-(to.x-box.l)/z,dy=(y-box.top)/v.z-(to.y-box.top)/z;
    show(z===1?home:{z,x:clamp(v.x+dx/box.w,0,limit),y:clamp(v.y+dy/box.h,0,limit)});
  }
  el.addEventListener("pointerdown",e=>{
    if(!puzzle||!box||e.button!==0||points.size>=2)return;
    el.setPointerCapture(e.pointerId);
    points.set(e.pointerId,local(e,el));begin();
    if(points.size===2)previousTap=pad=null;
  });
  el.addEventListener("pointermove",e=>{
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,local(e,el));
    const at=position();
    if(origin.tap&&Math.hypot(at.x-origin.x,at.y-origin.y)<4)return;
    origin.tap=false;
    if(points.size===2||view.z>1)move(origin,at,at.d/origin.d);
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(name,e=>{
    if(!points.delete(e.pointerId))return;
    if(name==="pointerup"&&origin.tap&&view.z>1){
      const last=previousTap;
      previousTap={x:e.clientX,y:e.clientY,time:e.timeStamp};
      if(last&&e.timeStamp-last.time<380&&Math.hypot(last.x-e.clientX,last.y-e.clientY)<22){
        previousTap=null;show(home);
      }
    }else previousTap=null;
    begin();
    if(origin)origin.tap=false;
  });
  el.addEventListener("dblclick",e=>{e.preventDefault();if(view.z>1)show(home)});
  el.addEventListener("gesturestart",e=>{
    if(!box)return;
    e.preventDefault();
    if(points.size>1)return;
    const [x,y]=gesturePoint(e,el);
    pad={x,y,view};
  },{passive:false});
  el.addEventListener("gesturechange",e=>{
    e.preventDefault();
    if(pad&&Number.isFinite(e.scale))move(pad,pad,e.scale);
  },{passive:false});
  el.addEventListener("gestureend",e=>{e.preventDefault();pad=null},{passive:false});
  el.addEventListener("wheel",e=>{
    if(!box||!(e.ctrlKey||e.metaKey||e.altKey))return;
    e.preventDefault();
    const [x,y]=local(e,el);
    move({x,y,view},{x,y},Math.exp(-clamp(e.deltaY*.009,-.8,.8)));
  },{passive:false});
  return (l,top,w,h)=>{
    box={l,top,w,h};
    if(owner!==ref){
      owner=ref;view=home;points.clear();origin=previousTap=pad=null;
      el.style.touchAction="pan-y";el.dataset.zoom="1";
    }
    return view;
  };
}
const gamePhaseView=comparisonZoom("game-phase",drawGamePhase,8);
const gameBetaView=comparisonZoom("game-beta",drawGameBeta,64);

// Same section and initial conditions for both maps, including while editing.
const gameSeeds=[],gameLayers=[];
const gameWindow=()=>.1*Math.sqrt(gameScale(puzzle.level));
for(let i=0;i<9;i++)gameSeeds.push([(i+.45)/18,0]);
for(let i=0;i<6;i++){
  const y=(i+1.6)/7;
  gameSeeds.push([.37,y],[.63,-y]);
}
function gameLayer(f,color,width,height,back,view){
  const slot=back?0:1,W=2*width,H=2*height,gameSpan=gameWindow();
  let layer=gameLayers[slot];
  if(!layer){
    const canvas=document.createElement("canvas");
    layer=gameLayers[slot]={canvas,ctx:canvas.getContext("2d")};
  }
  const {canvas,ctx}=layer;
  if(canvas.width!==W||canvas.height!==H||!layer.mask){
    canvas.width=W;canvas.height=H;
    layer.mask=ctx.createImageData(W,H);
    layer.source=null;
  }
  if(layer.view!==view){layer.view=view;layer.source=null}
  if(layer.source===f&&layer.color===color)return canvas;
  if(layer.source!==f){
    const a=layer.mask.data;
    a.fill(0);
    // Accumulate subpixel coverage. Leave a fine green rim at overlap.
    const weight=back ? .94 : .62;
    function paint(p,alpha){
      a[p]+=(255-a[p])*alpha;
    }
    for(let [x,y] of gameSeeds){
      y*=gameSpan;
      for(let j=0;j<1480;j++){
        const px=(x-view.x)*view.z,py=(.5-y/(2*gameSpan)-view.y)*view.z;
        if(px>=0&&px<=1&&py>=0&&py<=1){
          const u=px*(W-2),v=py*(H-2);
          const ix=Math.floor(u),iy=Math.floor(v);
          const dx=weight+(1-weight)*(u-ix),dy=weight+(1-weight)*(v-iy);
          const ax=1+weight-dx,ay=1+weight-dy;
          const p=4*(iy*W+ix)+3;
          paint(p,ax*ay);paint(p+4,dx*ay);
          paint(p+4*W,ax*dy);paint(p+4*W+4,dx*dy);
        }
        // Off-screen iterates can return to the frame.
        y+=f.F(x);x=mod(x+y);
      }
    }
    layer.source=f;
  }
  ctx.putImageData(layer.mask,0,0);
  ctx.globalCompositeOperation="source-in";
  ctx.fillStyle=color;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation="source-over";
  layer.color=color;
  return canvas;
}
function drawGamePhase(){
  const el=find("game-phase");
  if(!el||!el.clientWidth||!el.clientHeight)return;
  el.setAttribute("aria-label",tr(
    "Angular position and velocity for the same starting points. Target in green behind the drawing in pink.",
    "Position angulaire et vitesse pour les mêmes points de départ. Référence en vert à l’arrière-plan, tracé en rose."
  ));
  const {w,h,c,line,txt}=setup(el);
  const gameSpan=gameWindow();
  const l=53,r=w-12,top=10,b=h-36,width=r-l,height=b-top;
  if(width<1||height<1)return;
  const view=gamePhaseView(l,top,width,height),{z,x:left}=view;
  const high=gameSpan*(1-2*view.y),dy=2*gameSpan/z;
  const xs=z===1?angleLabels.map((s,i)=>[i/4,s]):
    axes(left,left+1/z,Math.max(3,Math.floor(width/60))).map(([v,d])=>[v,fmt(v,d)]);
  for(const [v,label] of xs){
    const x=l+width*(v-left)*z;
    line(x,top,x,b,thin,.65);txt(label,x,b+13,13);
  }
  const ys=z===1?[-gameSpan,0,gameSpan].map(v=>[v,3]):axes(high-dy,high,4);
  for(const [v,d] of ys){
    const y=top+height*(high-v)/dy;
    line(l,y,r,y,v?thin:trace,.8);
    txt(fmt(v,d),l-6,y,12,muted,"right");
  }
  txt(angularPositionLabel(),(r+l)/2,h-7,14,ink);
  c.save();c.translate(8,(b+top)/2);c.rotate(-Math.PI/2);
  txt(tr("Velocity","Vitesse"),0,0,14,ink);c.restore();
  c.save();
  // Use the saturated centre of each palette so the fine dots keep their hue.
  c.globalAlpha=.6;
  c.drawImage(gameLayer(comparisonPotential,comparisonScale.stops[4],width,height,true,view),l,top,width,height);
  c.globalAlpha=.95;
  c.drawImage(gameLayer(focusPotential,focusScale.stops[4],width,height,false,view),l,top,width,height);
  c.restore();
}

function drawGameBeta(){
  if(!puzzle)return;
  const canvas=find("game-beta"),{w,h,c,txt,line}=setup(canvas);
  if(!w||!h)return;
  // Use the same rotations and action solver as II. Only shorten the
  // minimization while a handle moves. The preview never enters the cache.
  const target=getProfile(comparisonPotential,true).pts;
  let frame=drawGameBeta.frame,active;
  if(eq(focusPotential.h,comparisonPotential.h))active=target;
  else if(!drawing)active=getProfile(focusPotential,true).pts;
  else if(frame?.settled&&eq(focusPotential.h,frame.settled.h))active=frame.settled.pts;
  else active=grid.map(([p,q])=>({w:p/q,v:minimum(focusPotential,p,q,24,80).v}));

  // Keep the frame of the initial comparison throughout a round. Leave
  // room at the edges and expand in steps only if an edit would disappear.
  const values=target.concat(active).map(p=>p.v);
  const min=Math.min(...values),max=Math.max(...values);
  if(frame?.target!==comparisonPotential.h){
    const span=Math.max(.0001*gameScale(puzzle.level),max-min);
    frame=drawGameBeta.frame={target:comparisonPotential.h,lo:min-.12*span,hi:max+.12*span,step:.4*span};
  }
  if(!drawing)frame.settled={h:focusPotential.h,pts:active};
  const step=frame.step;
  if(min<frame.lo)frame.lo-=Math.ceil((frame.lo-min)/step)*step;
  if(max>frame.hi)frame.hi+=Math.ceil((max-frame.hi)/step)*step;
  const l=48,r=w-16,top=14,b=h-39;
  if(r<=l||b<=top)return;
  const view=gameBetaView(l,top,r-l,b-top),{z}=view;
  const left=view.x-.5,right=left+1/z,range=frame.hi-frame.lo;
  const hi=frame.hi-view.y*range,lo=hi-range/z;
  const X=x=>l+(x-left)*z*(r-l),Y=y=>b-(y-lo)*(b-top)/(hi-lo);
  const unit=puzzle.level===5?1e5:puzzle.level>=3?1e4:1e3;
  txt(unit===1e5?"×10⁻⁵":unit===1e4?"×10⁻⁴":"×10⁻³",l-6,9,11,ink,"right");
  for(const [v,d] of axes(lo*unit,hi*unit,Math.max(3,Math.floor((b-top)/28)))){
    const y=Y(v/unit);
    line(l,y,r,y,v?thin:trace,.75);
    if(y>=22)txt(fmt(v,d),l-6,y,12,muted,"right");
  }
  const ticks=z===1?["−½","−¼","0","¼","½"].map((s,i)=>[i/4-.5,s]):
    axes(left,right,Math.max(3,Math.floor((r-l)/59))).map(([v,d])=>[v,fmt(v,d)]);
  for(const [v,label] of ticks){
    const x=X(v);
    line(x,top,x,b,v===0?trace:thin,.75);
    txt(label,x,b+11,13);
  }
  line(l,b,r,b,trace,1.2);
  txt(tr("Rotation number","Nombre de rotation"),(l+r)/2,h-8,13,ink);
  // Keep the original curves while pinching, then sample the visible range
  // with the same solver as II. A new gesture or edit invalidates the job.
  if(frame.view!==view||frame.active!==active){
    clearTimeout(frame.timer);
    frame.view=view;frame.active=active;frame.detail=null;
    if(z>1&&!drawing){
      const current=()=>puzzle&&drawGameBeta.frame===frame&&frame.view===view&&frame.active===active;
      const pairs=[focusPotential,comparisonPotential].map(f=>[f,samplesFor(f)]);
      frame.timer=setTimeout(()=>{
        if(!current())return;
        const extra=zoomGrid(left,right,true);
        const solver=fillMesh(extra,pairs);
        function batch(){
          if(!current())return;
          const until=performance.now()+6;
          while(!solver.next().done){
            if(performance.now()>=until){frame.timer=setTimeout(batch,0);return}
          }
          frame.detail={extra,pairs};drawGameBeta();
        }
        batch();
      },110);
    }
  }
  function draw(points,color,width,dash,index){
    const samples=new Map(points.flatMap(({w,v})=>[[w,v],[-w,v]]));
    if(frame.detail){
      const {pairs,extra}=frame.detail;
      for(const {w} of extra)samples.set(w,pairs[index][1].get(Math.abs(w)));
    }
    c.beginPath();
    for(const [w,v] of [...samples].sort((a,b)=>a[0]-b[0]))c.lineTo(X(w),Y(v));
    c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();
  }
  c.save();c.beginPath();c.rect(l,top,r-l,b-top);c.clip();
  draw(active,focusColor,3,[],0);
  draw(target,comparisonColor,2.4,[6,5],1);
  c.restore();
  canvas.setAttribute("aria-label",tr(
    "β − β₀ versus rotation number. Solid pink for the drawing, dashed green for the target.",
    "β − β₀ en fonction du nombre de rotation. Tracé en rose continu, cible en pointillés verts."
  ));
}

const angleLabels=["0","¼","½","¾","1"];
function configureLevel(){
  find("level").hidden=!puzzle;
  if(puzzle)writeText("level-label",tr("Level ","Niveau ")+puzzle.level+tr(" of "," sur ")+lastLevel);
  else root.removeAttribute("data-cleared");
}
function attempt(){return {values:goal,points:anchors()}}
function applyAttempt(a){goal=a.values;setAnchors(a.points)}
const cache=new Map();
const eq=(a,b)=>a.length===b.length&&a.every((h,i)=>Math.abs(h-b[i])<1e-10);
// The precomputed beta table is only for the zero-to-example interpolation.
const initial=()=>ref.every(h=>h===0)&&eq(goal,wave(2));
// A double tap on a magnified view must not select a different orbit on
// the first tap. Only postpone stationary picks, never drag or pinch input.
let pendingPick=null,secondTap=null;
function cancelPick(){
  clearTimeout(pendingPick?.timer);pendingPick=secondTap=null;
}
root.addEventListener("pointerdown",e=>{
  const prev=pendingPick;
  cancelPick();
  if(prev&&prev.surface.contains(e.target)&&prev.kind===e.pointerType&&
     Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<(prev.kind==="touch"?22:8)){
    secondTap=e.pointerId;
  }
},true);
for(const name of ["wheel","keydown","gesturestart"])root.addEventListener(name,cancelPick,true);
function plotTap(e,z,select){
  if(z===1){select?.();return}
  const surface=e.currentTarget;
  if(secondTap===e.pointerId){
    cancelPick();find(surface===plot?"beta-fit":"fit").click();return;
  }
  const tap=pendingPick={surface,kind:e.pointerType,x:e.clientX,y:e.clientY};
  tap.timer=setTimeout(()=>{
    if(tap!==pendingPick)return;
    cancelPick();
    if(select&&surface.clientWidth){select();save()}
  },e.pointerType==="touch"?355:380);
}
const phasePanel=find("live"),traceButton=find("trace");
const stage=find("stage"),handle=find("handle"),locate=find("locate");
captureHold(stage);
const blendTable=(()=>{
  const data=atob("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"),row=Array(49).fill(0);
  let k=0;
  return Array.from({length:101},()=>row.map((v,j)=>{
    let b,n=0,shift=0;
    do{b=data.charCodeAt(k++);n|=(b&127)<<shift;shift+=7}while(b&128);
    return row[j]=v+((n>>>1)^-(n&1));
  }));
})();
let phaseBox=null,markOrbit=true;
let resumeDirection=1;
const panelSurface=document.createElement("canvas"),surfaceCtx=panelSurface.getContext("2d");
let raster=null,rasterScale=null,lastPlot=null,peakCoverage=null;
const extent=.30,steps=1536,maxZoom=1024;
function coordDigits(){return cam.z>=64?7:cam.z>=8?6:5}
const seeds=[];
for(let j=0;j<44;j++)seeds.push([.5,((j+.36)/44-.5)*.608]);
for(let j=0;j<12;j++)for(const x of [.25,.75])seeds.push([x,(j+.36)*.012]);
for(let j=0;j<6;j++)for(const x of [.25,.75])seeds.push([x+(x<.5?1:-1)*(.034+j*.033),.0042+j*.0011]);

const home=()=>({z:1,x:.5,y:0,span:extent});
let cam=home(),refineZoom=0,frozenBox=null;
function camera(z,x,y,span){
  z=clamp(z,1,maxZoom);
  if(z<1.001)return home();
  const limit=span*(1-1/z);
  return {z,x:mod(x),y:clamp(y,-limit,limit),span};
}
function bounds(){
  let span=cam.span;
  if(cam.z===1){
    span=scale;
    if(page===1)span=Math.max(span,Math.abs(y0)*1.02,Math.abs(path[count].y+path[count].dv)*1.02);
    if(page===2&&family)for(const orbit of family.options)for(const p of orbit.points)span=Math.max(span,Math.abs(p.y)+.015);
    if(page===2&&selection?.tracked&&tracking){
      for(const p of selection.points)span=Math.max(span,Math.abs(p.y)+.01);
      span=tracking.span=Math.max(span,tracking.span||0);
    }
    if(page===1)for(let i=1;i<=count;i++)span=Math.max(span,Math.abs(path[i].y)*1.06);
    span=Math.max(extent,Math.ceil(span*10-1e-8)/10);
  }
  const dx=1/cam.z,dy=2*span/cam.z;
  return {span,dx,dy,left:cam.x-dx/2,high:cam.y+dy/2,low:cam.y-dy/2};
}
function mapX(x,box){
  if(x===1&&box.dx===1)return 1;
  const u=mod(x-box.left);
  if(box.dx<1&&u>1-1e-10)return 0;
  if(Math.abs(u-box.dx)<1e-10)return 1;
  return u/box.dx;
}
function inside(x,y,box){
  return mapX(x,box)<=1&&y>=box.low-1e-10&&y<=box.high+1e-10;
}
function precise(v){return num(v,cam.z>4?5:cam.z>1?4:3)}
function axes(low,high,limit){
  const ideal=(high-low)/limit,unit=10**Math.floor(Math.log10(ideal));
  const inc=unit*[1,2,2.5,5,10].find(n=>n*unit>=ideal-1e-12);
  const decimals=Math.max(0,Math.ceil(-Math.log10(inc)+1e-8)+(inc/unit===2.5?1:0));
  const marks=[];
  for(let j=Math.ceil(low/inc-1e-7);j*inc<=high+1e-10;j++)marks.push([j*inc,decimals]);
  return marks;
}
function fmt(v,d){return num(v,d).replace(/([.,]\d*?[1-9])0+$/,"$1").replace(/[.,]0+$/,"")}

// The camera clips only the drawing. Off-screen iterates continue to evolve.
let samples=new Float64Array(2*seeds.length*steps),nSamples=0,lastSamples=null,deepJob=0;
const orbitRuns=[];
function cancelRefinement(){
  if(!deepJob)return;
  clearTimeout(deepJob);deepJob=0;
  // An interrupted cloud must be finished if we return to the same view.
  lastSamples=null;
}
function computeCloud(f,box){
  const {high,low,dy,dx,left,span}=box,z=1/dx;
  const deep=z>8;
  const fine=z>1&&!drawing&&!animating&&!frozenBox;
  const origin=left;
  const localCount=z===1?0:Math.min(36,Math.ceil(12*(z-1)));
  const detailSteps=deep?(fine?4096:1152):Math.round(steps*Math.min(fine?8:2.2,Math.max(1,z*.6)));
  const previewSteps=drawing?640:animating||frozenBox||z>1?steps:2560;
  const sig=[...f.h,z,high,low,origin,localCount,detailSteps,previewSteps].join(",");
  if(lastSamples===sig)return;
  cancelRefinement();
  lastSamples=sig;lastPlot=null;scaleCam=null;nSamples=0;orbitRuns.length=0;
  const {b,c,d}=f,N=f.h.length,useForce=!!f.curvature,zeroKick=f.suris?1e-15:1e-12;
  const midX=origin+dx*.5,midY=low+dy*.5;
  let visible=0;
  function collect(x,y,len,backwards=false,part){
    // Continue the same orbit across time slices. Its mean displacement
    // uses a single window over the full run, not a series of short ones.
    let {i=0,start=nSamples,hits=0,advance=0,weight=0,minY=y,maxY=y}=part||{};
    if(i){x=part.x;y=part.y}
    const end=part?Math.min(len,i+8192):len;
    for(;i<end;i++){
      const before=y;
      if(backwards){x-=y;x-=Math.floor(x)}
      const u=x*N,cell=Math.floor(u),j=cell%N,s=u-cell;
      const dv=useForce?f.F(x):N*(b[j]+s*(2*c[j]+s*3*d[j]));
      y+=Math.abs(dv)<zeroKick?0:backwards?-dv:dv;
      if(!backwards){x+=y;x-=Math.floor(x)}
      // Include the entire lift even when the visible window is tiny.
      // In reverse time it is the incoming velocity that gives the
      // displacement of the corresponding forward step.
      const t=(i+.5)/len,a=t*(1-t),wt=a*a;
      advance+=wt*(backwards?before:y);weight+=wt;
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      // Cap the stored points, never the averaging window. Truncating the
      // weights would make librations acquire spurious rotation numbers.
      if(Math.abs(y)>span||hits>=2400)continue;
      if(deep){
        const ry=Math.abs(y-midY)/dy;
        if(ry>1.3)continue;
        const rx=Math.abs(mod(x-midX+.5)-.5)/dx;
        if(rx>1.3)continue;
        if(ry<.5&&rx<.5)visible++;
        hits++;
      }
      if(nSamples>=samples.length){
        const big=new Float64Array(2*samples.length);
        big.set(samples);samples=big;
      }
      samples[nSamples++]=x;samples[nSamples++]=y;
    }
    if(i<len){
      Object.assign(part,{x,y,i,start,hits,advance,weight,minY,maxY});
      return false;
    }
    if(nSamples>start)orbitRuns.push({end:nSamples,w:signed(advance/weight),spread:maxY-minY});
    return true;
  }
  for(const [x,y] of seeds)collect(x,y,deep?512:previewSteps);
  // Sample both sides of each island, even when it misses the usual seeds.
  if(f.suris&&!deep){
    const p=f.suris.points;
    for(let i=1;i<p.length;i++)for(const a of [.18,.43,.72])
      collect(p[i-1]+a*(p[i]-p[i-1]),0,previewSteps);
  }
  if(!deep&&span>.31)for(const sign of [-1,1]){
    for(let i=0;i<Math.min(56,Math.ceil(72*(span-.30)));i++){
      collect(mod(.33+i*.618),sign*(.30+(i+.5)*(span-.3)/Math.min(56,Math.ceil(72*(span-.30)))),previewSteps);
    }
  }
  // Sample the enlarged region with extra initial conditions, and use
  // longer runs at rest to resolve fine structures and narrow islands.
  for(let i=0;i<localCount;i++){
    const v=(i+.413+Math.sin(4.7*i)*.17)/localCount;
    const u=mod(.181+i*.618033988749895);
    const y=low+dy*v;
    if(deep)collect(mod(origin+dx*u),y,detailSteps,i%2===1);
    else collect(mod(left+dx*u),y,detailSteps);
  }
  if(!deep||!fine||visible>=26000)return;
  // At large magnification many iterates leave the window. Keep following
  // those orbits, drawing actual returns in short, cancellable batches.
  // Returns on a regular curve grow rarer in proportion to magnification.
  // Avoid exhausting that budget in a patch with almost no returns at all.
  let k=0,part={},nextPaint=0,shown=orbitRuns.length;
  const perOrbit=Math.ceil(4608+Math.min(z,visible<8?256:maxZoom)*220);
  const more=()=>k<64&&(visible<32000||part.i);
  function refineLocal(){
    if(lastSamples!==sig)return;
    if(puzzle||frozenBox||drawing||animating){cancelRefinement();return}
    const end=performance.now()+5;
    do{
      const u=mod(.127+k*.75487766624669),v=mod(.847+k*.56984029099805);
      if(collect(mod(origin+u*dx),low+v*dy,perOrbit,k%2===1,part)){
        k++;part={};
      }
    }while(more()&&performance.now()<end);
    deepJob=more()?setTimeout(refineLocal,6):0;
    // Only completed trajectories enter the picture and colour scale.
    if(!deepJob||z>64&&end>=nextPaint&&orbitRuns.length>=shown+8){
      shown=orbitRuns.length;nextPaint=end+90;scalePotential=null;
      redrawZoom();
    }
  }
  deepJob=setTimeout(refineLocal,105);
}
// Give each visible orbit one vote, regardless of how often it visits the
// window. The vertical velocity alone need not represent its rotation.
let scaleCam=null,scalePotential=null,scaleFrozen=null,showVelocityRange=false;
const rotationResolution=2e-5;
function distinguishLibrations(runs,tolerance){
  // A whole island can have one rotation number. Order its traces by the
  // velocity range over the *whole orbit*, independent of the clipping box.
  for(let i=0,j;i<runs.length;i=j){
    j=i+1;
    while(j<runs.length&&runs[j].w-runs[i].w<=tolerance)j++;
    if(j-i<3)continue;
    const group=runs.slice(i,j).sort((a,b)=>a.spread-b.spread);
    const trim=Math.floor(.06*group.length);
    const lo=group[trim].spread,hi=group[group.length-1-trim].spread;
    if(hi-lo<1e-9)continue;
    showVelocityRange=true;
    // Keep a small island close to its β colour in a mixed view. Expand
    // the contrast when the island itself fills most of the window.
    const contrast=Math.min(.9,.35+group.length/runs.length);
    for(const run of group){
      const tone=contrast*clamp(2*(run.spread-lo)/(hi-lo)-1,-1,1);
      const base=shadeIndex(run.w);
      run.shade=Math.round(base+Math.abs(tone)*((tone<0?0:500)-base));
    }
  }
}
function adaptRotationScale(){
  const flat=focusPotential.max-focusPotential.min<1e-13;
  const box=bounds();
  if(cam.z===1||flat||!scaleCam)cancelRefinement();
  if(cam.z>1&&!flat)computeCloud(focusPotential,frozenBox||box);
  if(cam===scaleCam&&focusPotential===scalePotential&&frozenBox===scaleFrozen)return;
  scaleCam=cam;scalePotential=focusPotential;scaleFrozen=frozenBox;
  showVelocityRange=false;
  lastPlot=null;
  if(cam.z===1){tintStops=rotationStops;return}
  let lo=signed(box.low),hi=signed(box.high);
  const runs=[];
  if(!flat){
    let start=0;
    for(const run of orbitRuns){
      run.shade=null;
      for(let j=start;j<run.end;j+=2){
        if(samples[j+1]<box.low||samples[j+1]>box.high)continue;
        if(mapX(samples[j],box)<=1){runs.push(run);break}
      }
      start=run.end;
    }
    if(!runs.length){if(!frozenBox)tintStops=rotationStops;return}
    runs.sort((a,b)=>a.w-b.w);
    const trim=Math.floor(.04*runs.length);
    lo=runs[trim].w;hi=runs[runs.length-1-trim].w;
  }else if(box.dy>=1||hi<=lo){
    tintStops=rotationStops;return;
  }
  // Spread the seven interior colour stops over the visible rotations.
  // Keep ±½ anchored for β. On a plateau, centre on the resonance without
  // stretching tiny errors in the estimate of the rotation number.
  const plateau=hi-lo<=rotationResolution;
  const width=Math.min(.999999,plateau?box.dy:hi-lo);
  const left=clamp((lo+hi-width)/2,-.4999995,.4999995-width);
  tintStops=rotationStops.map((w,i)=>Math.abs(w)===.5?w:left+width*(i-1)/(rotationStops.length-3));
  distinguishLibrations(runs,plateau?rotationResolution:Math.min(rotationResolution,width*.0004));
}
function scaleDescription(){
  if(cam.z===1)return "";
  const scaleText=tintStops===rotationStops?"":tr("The colours adapt to the visible rotation numbers. ","Les couleurs s’adaptent aux nombres de rotation visibles. ");
  return scaleText+(showVelocityRange?tr("For nearly equal rotation numbers, darker traces indicate a wider range of velocities. ","À nombres de rotation très proches, les traces sont d’autant plus foncées que la vitesse varie davantage. "):"");
}
function phaseSurface(f,width,height,box){
  const W=2*Math.round(width),H=2*Math.round(height);
  if(!raster||raster.width!==W||raster.height!==H){
    panelSurface.width=W;panelSurface.height=H;
    raster=surfaceCtx.createImageData(W,H);
    peakCoverage=new Uint8ClampedArray(W*H);
    lastPlot=null;
  }
  computeCloud(f,frozenBox||box);
  const origin=box.left;
  const signature=[origin,box.high,box.dy,box.dx,...tintStops].join(",");
  if(lastPlot===signature&&rasterScale===focusScale)return;
  lastPlot=signature;rasterScale=focusScale;
  const a=raster.data,scaleY=H/box.dy,scaleX=W/box.dx,stride=W*4;
  const weight=Math.min(.56,(W>680?.45:.34)+.04*Math.log2(cam.z));
  const colors=focusScale.pixels;
  a.fill(0);peakCoverage.fill(0);
  let k=0,red,green,blue;
  function paint(p,coverage){
    // At crossings, the closest sample sets the hue. All hits add opacity.
    const alpha=a[p+3],pixel=p>>2;
    if(!alpha||coverage*255>peakCoverage[pixel]){
      peakCoverage[pixel]=coverage*255;
      a[p]=red;a[p+1]=green;a[p+2]=blue;
    }
    a[p+3]=alpha+(248-alpha)*coverage;
  }
  for(const run of orbitRuns){
    const i=(showVelocityRange&&run.shade!=null?run.shade:shadeIndex(run.w))*4;
    red=colors[i];green=colors[i+1];blue=colors[i+2];
    for(;k<run.end;k+=2){
      const px=mod(samples[k]-origin)*scaleX;
      if(px>=W-1)continue;
      const py=(box.high-samples[k+1])*scaleY;
      if(py<0||py>=H-1)continue;
      const col=px|0,row=py|0;
      const tx=weight+(1-weight)*(px-col),ty=weight+(1-weight)*(py-row);
      const ax=1+weight-tx,ay=1+weight-ty;
      const p=(row*W+col)*4;
      paint(p,ax*ay);paint(p+4,tx*ay);
      paint(p+stride,ax*ty);paint(p+stride+4,tx*ty);
    }
  }
  surfaceCtx.putImageData(raster,0,0);
}
function livePortrait(){
  const {w,h,c,line,dot,txt}=setup(phasePanel);
  if(!w||!h)return;
  const full=cam.z===1,pend=page===1;
  const positionLabel=angularPositionLabel()+(pend?" x":"");
  const velocityLabel=pend?tr("Relative velocity y","Vitesse relative y"):tr("Velocity","Vitesse");
  const l=full?48:cam.z>=512?77:cam.z>16?71:57,r=Math.round(w)-(full?12:cam.z>=512?31:24),b=Math.round(h)-36,top=10;
  if(r<=l||b<=top)return;
  const box=phaseBox={...bounds(),l,r,top,b};
  const {high,low,left,dx,dy,span}=box;
  const X=x=>l+mapX(x,box)*(r-l),Y=y=>top+(high-y)*(b-top)/dy;
  const ticks=full?[0,.25,.5,.75,1].map(x=>[x,2]):axes(left,left+dx,Math.max(3,Math.floor((r-l)/58)));
  for(const [x,d] of ticks){
    const px=l+(x-left)*(r-l)/dx;
    line(px,top,px,b,thin,.65);
    const name=full?angleLabels[x*4]:fmt(mod(x+1e-10),d);
    txt(name,px,b+13,13);
  }
  const yt=full?(h<215?[-span,0,span]:[-span,-span/2,0,span/2,span]).map(y=>[y,2]):axes(low,high,Math.max(3,Math.floor((b-top)/52)));
  for(const [y,d] of yt){
    if(!full||y===0)line(l,Y(y),r,Y(y),y===0?trace:thin,y===0?.8:.6);
    txt(fmt(y,d),l-(pend?5:11),Y(y),12.5,muted,"right");
  }
  line(l,top,l,b,thin,.8);line(l,b,r,b,thin,.8);
  txt(positionLabel,(r+l)/2,h-7,14,ink);
  c.save();c.translate(7.5,(b+top)/2);c.rotate(-Math.PI/2);txt(velocityLabel,0,0,14,ink);c.restore();
  if(full){
    for(let i=0;i<=40;i++){
      const len=i%10===0?6:i%5===0?4:2;
      const x=l+i*(r-l)/40;
      line(x,b,x,b+len,muted,.65);line(x,top,x,top-len*.65,muted,.65);
    }
    line(l,top,r,top,trace,.75);line(r,top,r,b,trace,.75);
  }
  const flat=focusPotential.max-focusPotential.min<1e-13;
  if(flat)cancelRefinement();
  else phaseSurface(focusPotential,r-l,b-top,box);
  c.save();c.beginPath();c.rect(l,top,r-l,b-top);c.clip();
  const pair=pend?[]:orbitMarks();
  if(flat){
    // At constant potential the invariant circles are exactly horizontal.
    // Plot them directly without the uneven density of sampled iterates.
    const n=2*Math.ceil((b-top)/18);
    c.globalAlpha=1;
    for(let i=1;i<n;i++){
      const y=top+(b-top)*i/n;
      line(l,y,r,y,orbitShade(high-dy*i/n),1.45);
    }
  }else{
    c.globalAlpha=pend?.62:(!pair.length&&markOrbit&&!puzzle)?.91:1;
    c.drawImage(panelSurface,l,top,r-l,b-top);
  }
  const m=pend?moment():null;
  const selected=pend||Boolean(selection?.points.length);
  const point=pend?m:selection?.loop?.points[0]??{x:x0,y:y0};
  const hasPoint=inside(point.x,point.y,box);
  pins=[];
  if(selected){
    const points=pend?null:selection.points;
    if(pend){
      // Preview the orbit under a held finger without advancing the clock.
      if(gesture?.following&&!drag){
        for(const [color,size] of [[paper,3.8],[orbitInk,2.1]]){
          c.fillStyle=color;
          for(const pt of path)if(inside(pt.x,pt.y,box)){
            c.fillRect(X(pt.x)-size/2,Y(pt.y)-size/2,size,size);
          }
        }
      }
      const start=drag?count:Math.max(0,count-240);
      for(let j=start;j<count;j++){
        const s=path[j];
        if(!inside(s.x,s.y,box))continue;
        const age=count-j;
        c.globalAlpha=.54+.46*Math.max(0,1-age/16);
        const size=age<10?3.7:2.55;
        dot(X(s.x),Y(s.y),size,orbitInk,paper,1.3);
      }
      c.globalAlpha=1;
      if(hasPoint&&!drag)observationPulse(c,dot,X(m.x),Y(m.y),10);
    }else if(selection.tracked&&flat){
      if(point.y>=low&&point.y<=high)line(l,Y(point.y),r,Y(point.y),orbitInk,2.4);
    }else if(selection.tracked){
      // Join dense neighbours on the graph. Keep gaps in a broken invariant
      // curve open and never bridge the seam of the angle coordinate.
      for(const pad of [1.35,0]){
        c.strokeStyle=c.fillStyle=pad?paper:orbitInk;
        c.lineWidth=2.6+2*pad;c.beginPath();
        for(let j=0;j<points.length;j++){
          const a=points[j],d=points[(j+1)%points.length];
          const delta=mod(d.x-a.x),px=X(a.x),py=Y(a.y),dy=Y(d.y)-py;
          const step=delta*(r-l)/dx;
          if(delta<dx*.4&&connectedSamples(a,d,points.length)){
            c.moveTo(px,py);c.lineTo(px+step,py+dy);
            if(a.x>d.x||X(d.x)<px){c.moveTo(X(d.x)-step,py);c.lineTo(X(d.x),py+dy)}
          }
          if(inside(a.x,a.y,box))c.fillRect(px-1.3-pad,py-1.3-pad,2.6+2*pad,2.6+2*pad);
        }
        c.stroke();
      }
    }else if(selection.loop||!(family&&selection.i>=0)){
      const tracePoints=selection.loop?.points??points;
      const size=full?2.45:2.8;
      // Separate a chosen trace from neighbours with the same rotation.
      for(const pad of [.85,0]){
        c.fillStyle=pad?paper:orbitInk;c.globalAlpha=pad?.84:1;
        const side=size+2*pad;
        for(const p of tracePoints)if(inside(p.x,p.y,box)){
          c.fillRect(X(p.x)-side/2,Y(p.y)-side/2,side,side);
        }
      }
    }
    if(!pend)for(const {pt,j,alpha} of projected){
      if(!inside(pt.x,pt.y,box))continue;
      c.globalAlpha=alpha;
      if(j)dot(X(pt.x),Y(pt.y),3.4,orbitInk,paper,1.2);
      else if(selection.loop)dot(X(pt.x),Y(pt.y),5.7,paper,orbitInk,2);
    }
    c.globalAlpha=1;
    if(pend&&!drag&&count&&inside(x0,y0,box))dot(X(x0),Y(y0),4,paper,orbitInk,1.6);
    if((gesture?.movePoint||pend&&drag)&&hasPoint){
      c.globalAlpha=pend?.54:1;c.setLineDash([3,4]);line(X(point.x),Y(point.y),X(point.x),b,orbitInk);
      line(l,Y(point.y),X(point.x),Y(point.y),orbitInk);
    }
  }
  c.restore();
  handle.toggleAttribute("data-orbit",pair.length>0);
  if(pair.length){
    const radius=clamp(.27*(r-l)/(dx*family.q),2.5,family.q===1?6:w<375?4:5);
    for(const i of pair)family.options[i].points.forEach((p,j)=>{
      if(!inside(p.x,p.y,box))return;
      pins.push({x:X(full?seamAngle(p.x):p.x),y:Y(p.y),i,j,start:i===selection.i&&j===chosenStop%family.q});
    });
    const dense=family.q*dx>7;
    pins=spacedPins(pins,dense?8:12);
    for(const {x,y,i,start} of pins){
      const subtle=dense&&!start;
      const size=start&&family.q>1?Math.max(radius+1,5):subtle?Math.min(radius,3.2):radius;
      orbitGlyph(c,x,y,size,i>=family.minima,i===selection.i,subtle);
    }
  }
  handle.hidden=!selected||!hasPoint;
  if(!handle.hidden){
    handle.style.left=X(full&&pair.length&&!selection.loop?seamAngle(point.x):point.x)+"px";handle.style.top=Y(point.y)+"px";
    const symbol=!pend&&selection?.loop?tr("Selected oscillation, open circle. ","Oscillation choisie, cercle vide. "):pair.length?(selection.i<family.minima?tr("Minimizer, circle. ","Orbite minimisante, cercle. "):tr("Maximizing orbit, triangle. ","Orbite maximisante, triangle. ")):tr("Orbit point. ","Point de l’orbite. ");
    handle.setAttribute("aria-label",symbol+positionLabel+" "+fmt(point.x,coordDigits())+", "+velocityLabel.toLowerCase()+" "+fmt(point.y,coordDigits())+tr(". The starting point moves by dragging or with the arrow keys.",". Déplacement par glissement ou avec les flèches du clavier."));
  }
  locate.hidden=!selected||hasPoint||full;
  traceButton.hidden=true;
  let caption="";
  if(!full&&selected&&!hasPoint)caption=pend&&(count||elapsed)?tr("Current point outside view.","Point actuel hors du cadre."):tr("Start outside view.","Départ hors du cadre.");

  if(find("phase-hint").textContent!==caption)find("phase-hint").textContent=caption;
  const digits=coordDigits();
  const colorKey=tr("Each orbit’s base colour indicates its estimated rotation number. ","La couleur de base de chaque orbite indique son nombre de rotation estimé. ")+scaleDescription()+(page===2?tr("The selected orbit has the same colour on the graph. ","L’orbite sélectionnée a la même couleur sur le graphique. "):"");
  const heading=page===2&&!puzzle
    ?tr(selectedName()+" phase portrait. ",editRef?"Portrait de phase du potentiel de référence. ":"Portrait de phase du potentiel actif. ")
    :tr("Phase portrait. ","Portrait de phase. ");
  const from=tr(" from "," de "),to=tr(" to "," à ");
  phasePanel.setAttribute("aria-label",heading+positionLabel+from+fmt(mod(left),digits)+to+fmt(full?1:mod(left+dx),digits)+". "+velocityLabel+from+fmt(low,digits)+to+fmt(high,digits)+". "+colorKey+caption);
  phasePanel.dataset.zoomed=String(!full);
  const label=fmt(cam.z,cam.z>=100?0:cam.z>1&&cam.z<1.1?2:1)+"×";
  if(find("factor").textContent!==label)find("factor").textContent=label;
  find("minus").disabled=full;find("fit").hidden=full;
  find("plus").disabled=cam.z>=maxZoom;
}
function coordinates(px,py,box=phaseBox){
  const {l,r,b,top,high,dy,dx,left}=box;
  const a=clamp((px-l)/(r-l),0,1),v=clamp((py-top)/(b-top),0,1);
  return {x:left+a*dx,y:high-v*dy,a,v};
}
function pickPhase(px,py,box=phaseBox){
  const {x,y}=coordinates(px,py,box);
  if(page===2){
    if(animating){clearCycle(true);cycle.textContent=tr("Resume","Reprendre");calculate(true)}
    markOrbit=true;
  }
  const tol=.45*box.dy/(box.b-box.top);
  changeStart(x===1&&box.dx===1?1:mod(x),box.low<=0&&box.high>=0&&Math.abs(y)<tol?0:y,box.span,true);
}
function finishPhasePick(){
  if(page!==2||puzzle)return;
  revealRotation();
  markSelection();
}
locate.onclick=()=>{
  rewind();
  const pt=page===2&&selection?.loop?.points[0]||{x:x0,y:y0};
  cam=camera(cam.z,pt.x,pt.y,Math.max(cam.span,Math.abs(pt.y)));
  positions();render();save();
  if(!handle.hidden)handle.focus({preventScroll:true});
};
handle.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!phaseBox)return;
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta)return;
  e.preventDefault();
  const step=e.shiftKey?10:1;
  pickPhase(parseFloat(handle.style.left)+delta[0]*step,parseFloat(handle.style.top)+delta[1]*step);
  if(!e.repeat)finishPhasePick();
  else if(page===2)revealRotation();
  save();
});
function viewAt(target,focus,ax=.5,ay=.5){
  const z=clamp(target,1,maxZoom),span=phaseBox.span;
  cam=camera(z,focus.x+(.5-ax)/z,focus.y+(ay-.5)*2*span/z,span);
}
function redrawZoom(done=false){
  const previous=tintStops;
  adaptRotationScale();
  if(previous!==tintStops){
    chooseInk(page===1?pendulumSpeed:selection?.w??0);
    drawWave();
    if(page===2)drawProfiles();
  }
  if(page===1&&(done||previous!==tintStops))pendulum();
  livePortrait();
}
function finishZoom(){
  clearTimeout(refineZoom);frozenBox=null;positions();redrawZoom(true);save();
}
function updateZoom(){
  if(!frozenBox)frozenBox=phaseBox;
  redrawZoom();
  clearTimeout(refineZoom);
  if(!pointers.size)refineZoom=setTimeout(finishZoom,160);
}
function buttonZoom(factor){
  if(!phaseBox)return;
  const pt=page===1?moment():selection?.loop?.points[0]??{x:x0,y:y0};
  const focus=factor>1&&(page===1||markOrbit)&&inside(pt.x,pt.y,phaseBox)?pt:cam;
  viewAt(cam.z*factor,focus);finishZoom();
}
find("minus").onclick=()=>buttonZoom(.5);
find("plus").onclick=()=>buttonZoom(2);
find("fit").onclick=()=>{cam=home();finishZoom()};
stage.addEventListener("dblclick",e=>{
  e.preventDefault();cancelPick();
  if(cam.z>1)find("fit").click();
});
find("zoom").addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(move&&cam.z>1){
    cam=camera(cam.z,cam.x+move[0]*phaseBox.dx*.15,cam.y+move[1]*phaseBox.dy*.15,cam.span);
    updateZoom();
  }else if(e.key==="+"||e.key==="=")buttonZoom(2);
  else if(e.key==="-")buttonZoom(.5);
  else if(e.key==="0")find("fit").click();
  else return;
  e.preventDefault();
});
traceButton.onclick=()=>{if(page===2){if(animating)clearCycle();tracking=null;pinned=null;markOrbit=true;rewind();render();save()}};
stage.addEventListener("wheel",e=>{
  if(!phaseBox||!(e.ctrlKey||e.metaKey||e.altKey))return;
  const [x,y]=local(e,phasePanel),focus=coordinates(x,y);
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?200:1);
  viewAt(cam.z*Math.exp(-clamp(delta*.009,-.8,.8)),focus,focus.a,focus.v);
  updateZoom();
},{passive:false});
// Safari can send gesture events as well as two touch pointers. Let only
// one of the two streams update the graph, and never zoom the page with it.
function gesturePoint(event,canvas){
  const pt=local(event,canvas);
  return pt.every(Number.isFinite)?pt:[canvas.clientWidth/2,canvas.clientHeight/2];
}
let trackpad=null;
stage.addEventListener("gesturestart",e=>{
  if(!phaseBox)return;
  e.preventDefault();
  trackpad=pointers.size>1?null:{z:cam.z,focus:coordinates(...gesturePoint(e,phasePanel))};
},{passive:false});
stage.addEventListener("gesturechange",e=>{
  if(!phaseBox)return;
  e.preventDefault();
  if(!trackpad||pointers.size>1||!Number.isFinite(e.scale))return;
  const {z,focus}=trackpad;
  viewAt(z*e.scale,focus,focus.a,focus.v);updateZoom();
},{passive:false});
stage.addEventListener("gestureend",e=>{
  if(!phaseBox)return;
  e.preventDefault();
  if(trackpad){trackpad=null;finishZoom()}
},{passive:false});
const pointers=new Map();
let gesture=null;
function beginGesture(noPick=false,onPoint=false){
  clearTimeout(gesture?.timer);
  delete stage.dataset.dragging;delete stage.dataset.panning;
  const [a,b]=pointers.values();
  if(!a){gesture=null;return}
  const g=gesture={a,cam,box:phaseBox,noPick,moved:false,movePoint:!b&&onPoint};
  if(g.movePoint){
    g.origin=[parseFloat(handle.style.left),parseFloat(handle.style.top)];
    stage.dataset.dragging="";
  }
  if(b){
    trackpad=null;
    g.distance=Math.max(5,Math.hypot(a[0]-b[0],a[1]-b[1]));
    g.focus=coordinates((a[0]+b[0])/2,(a[1]+b[1])/2);
    g.noPick=true;
  }
}
stage.addEventListener("pointerdown",e=>{
  if(e.button!==0||!phaseBox||pointers.size>=2)return;
  const pt=local(e,phasePanel),[x,y]=pt,{l,r,top,b}=phaseBox;
  const onPoint=e.target===handle;
  const outside=!onPoint&&!pointers.size&&(x<l-9||x>r+9||y<top-9||y>b+9);
  if(outside&&cam.z===1)return;
  e.preventDefault();stage.setPointerCapture(e.pointerId);
  if(!pointers.size)holdPlayback(stage);
  pointers.set(e.pointerId,pt);beginGesture(false,onPoint);
  gesture.outside=outside;
  if(e.pointerType==="touch"&&pointers.size===1&&!outside){
    const g=gesture;
    g.timer=setTimeout(()=>{
      if(gesture!==g||g.noPick||g.moved||pointers.size!==1||puzzle)return;
      cancelPick();
      g.following=true;
      stage.dataset.dragging="";
      const finger=pointers.get(e.pointerId);
      if(g.movePoint)moveHandle(finger,g);
      else pickPhase(...finger,g.box);
    },holdMs);
  }
  if(onPoint&&pointers.size===1){
    handle.focus({preventScroll:true});
  }
});
function moveHandle(pt,g){
  pickPhase(g.origin[0]+pt[0]-g.a[0],g.origin[1]+pt[1]-g.a[1],g.box);
}
stage.addEventListener("pointermove",e=>{
  if(!pointers.has(e.pointerId)||!gesture){
    const [x,y]=local(e,phasePanel);
    phasePanel.toggleAttribute("data-targeted",!!closestMark(pins,x,y,false));
    return;
  }
  const g=gesture,pt=local(e,phasePanel);
  pointers.set(e.pointerId,pt);
  const [a,b]=pointers.values();
  if(b){
    const distance=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const pos=coordinates((a[0]+b[0])/2,(a[1]+b[1])/2,g.box);
    viewAt(g.cam.z*distance/g.distance,g.focus,pos.a,pos.v);
    updateZoom();return;
  }
  const dx=a[0]-g.a[0],dy=a[1]-g.a[1];
  if(Math.hypot(dx,dy)>(e.pointerType==="touch"?5:g.movePoint?0.35:4))g.moved=true;
  if(!g.moved&&!g.following)return;
  if(g.movePoint){
    moveHandle(a,g);
  }else if(g.following){
    pickPhase(...a,g.box);
  }else if(g.cam.z>1){
    stage.dataset.panning="";
    const box=g.box;
    cam=camera(g.cam.z,g.cam.x-dx*box.dx/(box.r-box.l),g.cam.y+dy*box.dy/(box.b-box.top),g.cam.span);
    updateZoom();
  }else if(!g.noPick)pickPhase(...a,g.box);
});
for(const event of ["pointerup","lostpointercapture","pointercancel"])stage.addEventListener(event,e=>{
  if(!pointers.has(e.pointerId))return;
  const g=gesture;
  if(event==="pointerup"&&pointers.size===1&&!g.noPick){
    const pt=local(e,phasePanel);
    // The invisible drag handle may cover a different marker.
    const near=!g.moved&&page===2&&family&&closestMark(pins,...pt,e.pointerType==="touch");
    if(g.following){
      if(g.movePoint)moveHandle(pt,g);
      else pickPhase(...pt,g.box);
      finishPhasePick();
    }else if(near){
      const speed=family.p/family.q;
      plotTap(e,g.cam.z,()=>pickCycle(speed,near.i,near.j));
    }
    else if(!g.moved&&(g.movePoint||g.outside))plotTap(e,g.cam.z);
    else if(g.movePoint){
      if(g.moved){moveHandle(pt,g);finishPhasePick()}
    }else if(!g.moved||g.cam.z===1){
      const pick=()=>{pickPhase(...pt,g.box);finishPhasePick()};
      if(g.moved)pick();else plotTap(e,g.cam.z,pick);
    }
  }
  pointers.delete(e.pointerId);beginGesture(true);
  if(!pointers.size){finishZoom();releasePlayback(stage)}
});
function defaultProfile(f,ratio){
  // The table uses the same slider positions as displayedPotential.
  const low=Math.floor(ratio),high=Math.ceil(ratio),blend=ratio-low;
  const half=minimum(f,1,2,128);
  const pts=grid.map(([p,q],i)=>({w:p/q,v:q===2?half.v:(blendTable[low][i]*(1-blend)+blendTable[high][i]*blend)/1e10}));
  return {pts,half,full:true};
}

// The portrait and both graphs share a single scale at each magnification.
// The horizontal coordinate on the beta graph is the rotation number, so we
// colour a whole trajectory by its mean displacement, not each visit by y.
// Reserve most of the contrast for the rotations in the opening view.
const rotationStops=[-.5,-.28,-.14,-.06,0,.06,.14,.28,.5];
const orbitPalettes={
  light:[
    ["#ff9ab3","#f87e9e","#f5538a","#e12577","#b41063","#85075f","#570952","#2e0b3e","#18091f"],
    ["#79cb91","#4dbc85","#1ca973","#009368","#00775d","#005a50","#003e40","#00272e","#001619"]
  ],
  dark:[
    ["#fff1ed","#ffdae1","#ffadca","#ff85ae","#ff579b","#e34190","#c94399","#b049a1","#9e4897"],
    ["#ecffe6","#cbffd2","#89f6b8","#51df9e","#1fca95","#00aa8b","#009888","#0c827e","#197478"]
  ]
};
const shadeTables=new Map();
let focusScale,comparisonScale;
let tintStops=rotationStops;
function shadeIndex(w){
  let u=signed(w);
  if(tintStops!==rotationStops){
    // Invert the piecewise-linear spacing of the same colour stops that
    // canvas uses for the β curves. Keep the full resolution of the palette.
    let j=0;
    while(j<tintStops.length-2&&u>tintStops[j+1])j++;
    const t=(u-tintStops[j])/(tintStops[j+1]-tintStops[j]);
    u=rotationStops[j]+t*(rotationStops[j+1]-rotationStops[j]);
  }
  return clamp(Math.round((u+.5)*500),0,500);
}
function shadeTable(stops){
  if(shadeTables.has(stops))return shadeTables.get(stops);
  const channels=stops.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
  const pixels=new Uint8ClampedArray(501*4),css=[];
  let j=0;
  for(let i=0;i<=500;i++){
    const w=i/500-.5;
    while(j<rotationStops.length-2&&w>rotationStops[j+1])j++;
    const t=(w-rotationStops[j])/(rotationStops[j+1]-rotationStops[j]);
    const rgb=channels[j].map((v,k)=>Math.round(v+(channels[j+1][k]-v)*t));
    pixels.set(rgb,i*4);css.push("rgb("+rgb.join(",")+")");
  }
  const scale={css,pixels,stops};
  shadeTables.set(stops,scale);
  return scale;
}
function orbitShade(w,other=false){
  return (other?comparisonScale:focusScale).css[shadeIndex(w)];
}
function rotationGradient(c,X,other=false){
  const g=c.createLinearGradient(X(-.5),0,X(.5),0);
  (other?comparisonScale:focusScale).stops.forEach((v,i)=>g.addColorStop(.5+tintStops[i],v));
  return g;
}
function readColors(){
  [paper,ink,muted,thin,focusColor,comparisonColor,trace,metal,bright]=Array.from(root.querySelectorAll(".inkset i"),el=>getComputedStyle(el).color);
  const mode=Number(paper.match(/[0-9]+/)[0])<128?"dark":"light";
  const palettes=orbitPalettes[mode];
  kickScale=kickPalettes[mode][editRef?1:0];
  focusScale=shadeTable(palettes[editRef?1:0]);
  comparisonScale=shadeTable(palettes[editRef?0:1]);
}
function chooseInk(w){
  const color=orbitShade(w);
  if(color===orbitInk)return;
  orbitInk=color;
  root.style.setProperty("--orbit-ink",color);
}
function getProfile(f,full){
  const key=f.h.join(",");
  const stored=cache.get(key);
  if(stored&&(!full||stored.full))return stored;
  const result=profile(f,full);
  if(cache.size>=145)cache.delete(cache.keys().next().value);
  cache.set(key,result);
  return result;
}
function updateFunctions(){
  focusPotential=displayedPotential(ref,goal,t);
  const other=editRef?goal:ref;
  if(comparisonPotential?.h!==other)comparisonPotential=spline(other);
  comparisonProfile=focusProfile=null;
}
function calculate(full){
  if(page!==2)return;
  if(puzzle){
    comparisonProfile=gameProfile(ref,puzzle.level);
    focusProfile=gameProfile(goal,puzzle.level);
    return;
  }
  if(initial()){
    comparisonProfile=defaultProfile(comparisonPotential,100-endpoint());
    focusProfile=defaultProfile(focusPotential,t);
    return;
  }
  comparisonProfile=getProfile(comparisonPotential,true);
  focusProfile=eq(comparisonPotential.h,focusPotential.h)?comparisonProfile:getProfile(focusPotential,full);
}
function rewind(){
  count=0;elapsed=0;
  if(page===1&&series)baseTime=performance.now();
  else freeze();
  if(page===1&&pinned!==null){
    resolveSelection();
    const points=selection?.points;
    if(points?.length)path=Array.from({length:1201},(_,i)=>{
      const p=points[i%points.length];return {...p,dv:focusPotential.F(p.x)};
    });
    else path=orbit(focusPotential,x0,y0,1200);
  }else path=orbit(focusPotential,x0,y0,1200);
  if(page===1){resetMotion();pendulumSpeed=pinned??measure(path,focusPotential).w;}
}
// One time unit between kicks.
const unitMs=540;
const throwGain=.42,throwWindow=110,throwGrace=46,throwRest=150;
let trail=[],previousKick=null;
const inExample=()=>pinned===null&&x0===opening.x&&y0===opening.y&&initial()&&t===100;
// In the chosen units a turn takes unitMs milliseconds at y = 1.
// Measure an unwrapped angle so that a crossing of 0 is an ordinary gesture.
function sampleThrow(g,dx,dy,time){
  if(Math.hypot(dx-g.startX,dy-g.startY)>g.slop)g.moved=true;
  const radius=Math.hypot(dx,dy),dead=Math.max(14,.22*g.R);
  if(radius<dead){
    g.samples.length=0;
    g.valid=false;
    return;
  }
  const a=mod(Math.atan2(-dx,-dy)/tau+g.offset);
  const samples=g.samples,prev=samples.at(-1);
  if(prev&&prev.time>time)return;
  g.angle=a;g.valid=true;
  // Neither crossing the pivot nor the initial jump to the mouse imparts
  // momentum. Record the last part of the gesture, not the entire drag.
  if(prev&&(time-prev.time>throwRest||
      Math.abs(mod(a-prev.a+.5)-.5)>.34))samples.length=0;
  const u=samples.length?prev.u+mod(a-prev.a+.5)-.5:a;
  if(samples.length&&time===prev.time)samples.pop();
  samples.push({a,u,time});
  while(samples.length>2&&samples[1].time<=time-throwWindow-throwRest)samples.shift();
}
function throwSpeed(v){
  // Proportional for delicate gestures, more forgiving on a quick flick.
  return clamp(.22*Math.asinh(throwGain*v/.22),-49,49);
}
function releaseSpeed(g,time){
  if(!g.moved)return g.initialY;
  const points=g.samples;
  if(!g.valid||points.length<2)return 0;
  let k=points.length-1;
  const pixels=tau*g.R,last=points[k];
  // Pointerup often repeats the last coordinate a frame or two later.
  // Time the gesture from its last motion, allowing subpixel release jitter.
  while(k>0&&Math.abs(points[k-1].u-last.u)*pixels<.8)k--;
  const end=points[k].time,idle=Math.max(0,time-end);
  if(!k||idle>=throwRest)return 0;
  let distance=0,duration=0,turn=0;
  for(let i=k;i>0;i--){
    const p=points[i-1],q=points[i],span=q.time-p.time;
    const start=Math.max(p.time,end-throwWindow);
    if(start>=q.time||span>=throwGrace&&Math.abs(q.u-p.u)*pixels<.8)break;
    // A deliberate reversal overrides the preceding backswing.
    const delta=points[k].u-p.u;
    if(Math.abs(turn)*pixels>2.5&&(turn-delta)*Math.sign(turn)*pixels>1.8)break;
    if(Math.abs(delta)>Math.abs(turn))turn=delta;
    const weight=Math.exp((q.time-end)/58)-Math.exp((start-end)/58);
    distance+=weight*(q.u-p.u)/span;
    duration+=weight;
  }
  if(Math.abs(turn)*pixels<1.6||!duration)return 0;
  const v=unitMs*distance/Math.max(duration,1-Math.exp(-20/58));
  const s=clamp((idle-throwGrace)/(throwRest-throwGrace),0,1);
  const speed=throwSpeed(v)*(1-s*s*(3-2*s));
  return Math.abs(speed)<.0025?0:speed;
}
const isOpening=()=>pinned===null&&x0===opening.x&&y0===opening.y&&cam.z===1&&
  !editRef&&t===100&&ref.every(v=>v===0)&&eq(goal,gravityPotential())&&eq(anchors(),defaultPoints(0));
function motionLabels(){
  syncPreset();
  writeText("example",tr("Reset","Réinitialiser"));
  find("example").hidden=isOpening();
}
function resetMotion(){
  previousKick=null;
  trail=[{x:x0,time:0}];
}
function moment(){
  if(drag)return {x:drag.angle,y:drag.speed,actual:drag.angle};
  // The recorded state is a left limit. The position between two
  // observations evolves at the new velocity, with no dwell at a kick.
  const {x,y,dv}=path[count];
  return {x,y,actual:!elapsed||reduce.matches?x:mod(x+elapsed*(y+dv))};
}
function flightState(){
  const m=moment();
  return {at:m.actual,speed:m.y+(elapsed&&!reduce.matches?path[count].dv:0)};
}
function advanceMotion(dt){
  const before=elapsed;
  elapsed+=dt;
  if(elapsed>=1){
    elapsed-=1;
    previousKick=path[count];
    count++;
    if(count>=path.length-1){
      const {x,y}=path[count];
      const more=pinned!==null&&selection?.period
        ?Array.from({length:601},(_,i)=>path[(count+i)%selection.period])
        :orbit(focusPotential,x,y,600);
      path=path.slice(count-600,count).concat(more);
      for(const point of trail)point.time-=count-600;
      count=600;
    }
  }
  if(reduce.matches)return;
  const now=count+elapsed,m=moment();
  if(before>elapsed)trail.push({x:path[count].x,time:count});
  trail.push({x:m.actual,time:now});
  while(trail.length>2&&(trail[1].time<now-1||trail.length>480))trail.shift();
}
// Both views use exactly the same sampled impulses. The arrows live
// on the angle axis, straight on the graph and wrapped around the bob.
// Saturate the display smoothly, never the kick used in the map.
function kickStrength(dv){
  const scale=Math.max(.014,(focusPotential.suris?.peak||0)*.5);
  return Math.abs(dv)/Math.hypot(scale,dv);
}
function impulseCue(x=path[count].x){
  // The graph can update between recomputations of the orbit while drawing.
  const dv=focusPotential.F(x);
  if(Math.abs(dv)<1e-10)return null;
  return {x,sign:Math.sign(dv),strength:kickStrength(dv)};
}
const fadeTime=135/unitMs;
function kickSamples(){
  if(drag)return [{x:drag.angle,alpha:1}];
  const x=path[count].x;
  if(!previousKick||reduce.matches||elapsed>=fadeTime||previousKick.x===x)return [{x,alpha:1}];
  // Fade between two observations, never read the slope at an invented angle.
  const s=elapsed/fadeTime,a=s*s*(3-2*s);
  return [{x:previousKick.x,alpha:1-a},{x,alpha:a}];
}
// One solid tone per length, independent of phase-portrait zoom.
const kickPalettes={
  light:[
    [[214,107,148],[133,20,78],[39,4,38]],
    [[73,151,121],[11,85,66],[3,32,31]]
  ],
  dark:[
    [[255,219,232],[232,88,157],[182,48,127]],
    [[198,245,214],[58,184,144],[11,129,109]]
  ]
};
let kickScale;
function kickTint(strength){
  const u=2*strength*strength*(3-2*strength),j=Math.min(1,Math.floor(u));
  const rgb=kickScale[j].map((c,k)=>Math.round(c+(u-j)*(kickScale[j+1][k]-c)));
  return "rgb("+rgb.join(",")+")";
}
// A single silhouette. The last coordinate is transverse to the track.
function kickArrow(c,point,x,from,length,active,opacity,strength){
  const size=Math.abs(length);
  if(size<.5||opacity<=0)return;
  const dir=Math.sign(length),head=Math.min(active?9.2:6.5,size*.55);
  const width=Math.min(active?1.5:.9,.22*head),base=size-head;
  const p=(s,d)=>point(x,from+dir*s,d);
  c.fillStyle=kickTint(strength);
  c.globalAlpha=opacity*Math.min(1,size/6);
  c.beginPath();c.moveTo(...p(0,-width*.7));
  for(let j=1;j<=8;j++)c.lineTo(...p((base+head*.2)*j/8,-width*(.7+.3*j/8)));
  c.lineTo(...p(base,-head*.51));c.lineTo(...p(size,0));c.lineTo(...p(base,head*.51));
  for(let j=8;j>=0;j--)c.lineTo(...p((base+head*.2)*j/8,width*(.7+.3*j/8)));
  c.closePath();c.fill();
}
function kickArrows(c,span,field,active,{motion,samples}){
  if(span<=0||focusPotential.max-focusPotential.min<1e-12)return;
  const w=editor.clientWidth,compact=w<407;
  const n=Math.max(compact?8:12,(focusPotential.suris?.points.length||1)-1);
  // Match both tracks on the dial and graph. The maximum length leaves
  // a gap between adjacent arrows even on the steepest slopes.
  const scale=Math.min(compact?43:51,.88*(w-(w<210?20:34))/n);
  c.save();
  // Fixed arrows stay in place, even where V' vanishes at the bob.
  for(let i=0;i<n;i++){
    const a=(i+.5)/n,dv=focusPotential.F(a);
    const strength=kickStrength(dv),length=Math.sign(dv)*strength*scale;
    kickArrow(c,field,a,-length/2,length,false,1,strength);
  }
  // The graph marks where the kick was delivered. On the dial the same
  // impulse travels with the weight, including when the kick slows it down.
  const cues=motion?[{x:motion.x,alpha:1}]:samples;
  for(const {x,alpha} of cues){
    const cue=impulseCue(x);
    if(!cue)continue;
    const length=cue.sign*scale*cue.strength;
    kickArrow(c,active,motion?motion.actual:x,0,length,true,alpha,cue.strength);
    // Clip at the endpoints and continue on the opposite side.
    if(!motion){
      const tip=x+length/span;
      if(tip<0||tip>1)kickArrow(c,active,x-Math.sign(length),0,length,true,alpha,cue.strength);
    }
  }
  c.restore();
}
function observationPulse(c,dot,x,y,r){
  if(reduce.matches||!elapsed||elapsed>=.58)return;
  const u=elapsed/.58;
  c.save();
  c.globalAlpha=.78*(1-u)**2;
  dot(x,y,r+14*u,'transparent',focusColor,1.8);
  c.restore();
}

// A slice of veined jade with four chamfered edges. Only the mineral
// pattern belongs in the rotating frame. The light is fixed in the room.
const jadeTiles=new Map();
function jadeSlice(dark){
  if(jadeTiles.has(dark))return jadeTiles.get(dark);
  const tile=document.createElement("canvas"),n=160;
  tile.width=tile.height=n;
  const ctx=tile.getContext("2d"),im=ctx.createImageData(n,n);
  let seed=97657;
  const lattice=Float32Array.from({length:65536},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2147483648-1;
  });
  const sample=(x,y)=>lattice[((y&255)<<8)+(x&255)];
  const smooth=t=>t*t*(3-2*t);
  function mist(x,y){
    const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
    return (1-v)*((1-u)*sample(a,b)+u*sample(a+1,b))+
      v*((1-u)*sample(a,b+1)+u*sample(a+1,b+1));
  }
  function layers(x,y){
    let value=0,amp=.62;
    for(let i=0;i<5;i++){
      value+=amp*mist(x,y);
      const next=1.86*x+.94*y+11;
      y=1.86*y-.94*x+23;x=next;amp*=.51;
    }
    return value;
  }
  const jade=dark
    ?[[6,57,51],[15,100,81],[58,152,119],[131,200,167],[209,234,203],[242,246,218]]
    :[[3,44,40],[9,79,63],[38,125,94],[111,182,147],[191,224,190],[235,241,210]];
  const band=(d,w)=>Math.exp(-((d/w)**2));
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
    const a=.87*x+.49*y,b=.87*y-.49*x;
    const cloud=layers(a*2+9,b*2+4),grain=layers(a*8,b*13);
    const fold=b+.26*cloud+.055*grain+.03*layers(a*18,b*32);
    const seam=fold-.075-.1*Math.sin(3*a);
    const hair=seam+.065-.14*a+.026*grain;
    const value=clamp(1.48+.85*cloud+.40*grain+.13*mist(80*x,80*y)
      +1.38*layers(a*1.22+16,fold*3+13)
      +.96*band(seam,.19)+1.55*band(seam,.031)
      +1.3*band(hair,.017)+1.46*band(fold+.47+.09*a,.028)
      +1.12*band(fold-.64,.12)+.75*band(fold-.55,.02),0,4.999);
    const j=Math.floor(value),f=value-j;
    for(let k=0;k<3;k++)im.data[i*4+k]=(1-f)*jade[j][k]+f*jade[j+1][k];
    im.data[i*4+3]=255;
  }
  ctx.putImageData(im,0,0);jadeTiles.set(dark,tile);return tile;
}
const jadeSize=r=>({a:.48*r,b:.84*r});
function clockWeight(c,dot,cx,cy,R,r,u){
  const dark=Number(paper.match(/[0-9]+/)[0])<128;
  const metal=dark?"#c3bda5":"#706653",glint=dark?"#fff0c8":"#e4d7b6";
  const rim=dark?"#85c5a5":"#164c42",deep=dark?"#093931":"#062f28";
  c.save();
  const {a,b}=jadeSize(r),turn=Math.PI-T*u;
  c.translate(cx,cy);c.rotate(turn);
  const w=Math.max(1.7,r*.105);
  c.fillStyle=ink;c.fillRect(-w/2,0,w,R-b);
  c.translate(0,R);
  function mount(y,width,h){
    const edge=c.createLinearGradient(-width/2,0,width/2,0);
    edge.addColorStop(0,metal);edge.addColorStop(.28,glint);
    edge.addColorStop(.78,metal);edge.addColorStop(1,ink);
    c.fillStyle=edge;c.fillRect(-width/2,y,width,h);
    c.strokeStyle=ink;c.lineWidth=.6;c.strokeRect(-width/2,y,width,h);
  }
  mount(-b-r*.28,r*.22,r*.31);mount(-b-r*.11,r*.48,r*.14);
  mount(b-r*.04,r*.11,r*.33);mount(b+r*.09,r*.42,r*.115);
  const bevel=Math.max(1.15,r*.085);
  c.beginPath();c.roundRect(-a,-b,a*2,b*2,bevel*.77);
  c.strokeStyle=dark?rim:deep;c.lineWidth=1.15;c.stroke();c.clip();
  c.imageSmoothingQuality="high";
  c.drawImage(jadeSlice(dark),-b,-b,b*2,b*2);
  const lx=-.55*Math.cos(turn)-.835*Math.sin(turn);
  const ly=.55*Math.sin(turn)-.835*Math.cos(turn);
  const light=c.createLinearGradient(lx*r,ly*r,-lx*r,-ly*r);
  light.addColorStop(0,"rgba(239,255,237,.38)");
  light.addColorStop(.46,"rgba(239,255,237,0)");
  light.addColorStop(1,"rgba(0,36,30,.24)");
  c.fillStyle=light;c.fillRect(-a,-b,2*a,2*b);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const edgeLight=[-ly,lx,ly,-lx];
  for(let i=0;i<4;i++){
    const [x,y]=corners[i],[s,t]=corners[(i+1)%4];
    c.beginPath();c.moveTo(a*x,b*y);c.lineTo(a*s,b*t);
    c.lineTo((a-bevel)*s,(b-bevel)*t);c.lineTo((a-bevel)*x,(b-bevel)*y);
    c.closePath();
    c.globalAlpha=.12+.48*Math.abs(edgeLight[i]);
    c.fillStyle=edgeLight[i]>0?glint:deep;c.fill();
  }
  c.restore();
  dot(cx,cy,4.7,paper,ink,1.35);dot(cx,cy,2.1,rim,deep,.6);
}

function pendulum(){
  const {w,h,c,line,dot,txt}=setup(bob);
  if(!w||!h)return;
  const m=moment(),cx=w/2,cy=h/2;
  const half=Math.min(w,h)*.5,radius=clamp(half*.137,13,24);
  const R=Math.max(12,half-radius*1.32-24);
  pivot={cx,cy,R,radius};
  const p=(u,r=R)=>[cx-r*Math.sin(T*u),cy-r*Math.cos(T*u)];
  c.save();
  // The same four positions as on the potential and the phase portrait.
  if(look.guide){
    dot(cx,cy,R,'transparent',thin,1.1);
    for(let i=0;i<4;i++){
      line(...p(i/4,R-3),...p(i/4,R+4),muted,1);
      txt(angleLabels[i],...p(i/4,half-10),i?16:13,muted);
    }
  }
  const outer=R+1.4*radius+1;
  const track=r=>(u,d,offset)=>p(u+d/(T*r),r+offset);
  kickArrows(c,T*R,track(R),track(outer),{motion:m});
  if(drag?.moved&&drag.speed){
    // A narrow jade wake indicates the motion about to be imparted.
    const sweep=.34*Math.tanh(drag.speed/.45),r=R-radius*.62;
    c.save();
    const tint=c.createLinearGradient(...p(m.actual-sweep,r),...p(m.actual,r));
    tint.addColorStop(0,"transparent");tint.addColorStop(1,editRef?focusColor:comparisonColor);
    c.strokeStyle=tint;c.lineWidth=3.5;
    c.beginPath();
    for(let i=0;i<=60;i++)c.lineTo(...p(m.actual-sweep*(1-i/60),r));
    c.stroke();c.restore();
  }else if(!drag&&look.ghost&&!reduce.matches){
    for(let j=trail.length-1;j>0;j--){
      const a=trail[j-1],z=trail[j],age=count+elapsed-z.time;
      if(age>.82)break;
      c.globalAlpha=.47*(1-age/.82)**1.35;
      line(...p(a.x),...p(z.x),muted,2.1);
    }
    c.globalAlpha=1;
  }
  clockWeight(c,dot,cx,cy,R,radius,m.actual);
  c.restore();
  // These readings refer to the highlighted point in the portrait.
  const precision=cam.z>1?coordDigits():3;
  writeText("xnum",fmt(m.x,precision));
  writeText("ynum",(m.y>.5*10**(-precision)?"+":"")+fmt(m.y,precision));
}


function square(c,x,y,size,color){
  c.fillStyle=color;c.fillRect(x-size,y-size,size*2,size*2);
  c.strokeStyle=paper;c.lineWidth=1.5;c.strokeRect(x-size,y-size,size*2,size*2);
}
// The graph uses a signed interval, centred on an integer rotation.
const signedGrid=grid.slice(1).reverse().map(([p,q])=>[-p,q]).concat(grid).map(([p,q])=>({w:p/q,p,q}));
let pinned=null,chosen=0,chosenStop=0,plotDomain=null,family=null,selection=null;
let pins=[],sealInk="";
let wavePins=[],actionPins=[],restExample=false;
const actionTol=1e-11;
let displayedPair=null;
// Separate passive projections from the selectable periodic-orbit symbols.
let projected=[],graphFocus=[];
function projectOrbit(X,Y,top,b){
  if(page!==2||puzzle||drawing||!selection?.points.length)return [];
  const stops=[];
  // A minimizing graph is sorted by angle. Iterate the marked point
  // in time to keep the very same observations visible during a sweep.
  const path=selection.loop?.points??(selection.tracked?orbit(focusPotential,x0,y0,8):selection.points);
  for(let j=0;j<Math.min(9,path.length);j++){
    const pt=path[j];
    const x=X(pt.x),base=Y(focusPotential.V(pt.x));
    const gap=stops.reduce((d,p)=>Math.min(d,Math.abs(p.x-x)),Infinity);
    if(gap<14)continue;
    const h=j?12:21;
    stops.push({pt,x,base,y:base+(b-base>=h+5?h:-h),j,alpha:clamp((gap-14)/6,0,1)});
  }
  return stops;
}
// In the opening illustration, show one representative of each action.
// Prefer the interior of the angle interval when the minimum is attained twice.
function showRestExample(){
  displayedPair=tracking=null;page=2;restExample=true;markOrbit=true;pinned=0;chosen=chosenStop=0;
}
function orbitMarks(){
  if(!family||!selection||selection.i<0||puzzle||page!==2)return [];
  const {i}=selection,m=family.minima,n=family.options.length-m;
  if(selection.loop||!n)return [i];
  const pair=displayedPair?.w===selection.w?displayedPair:null;
  const other=i<m?m+(pair?.highIndex||0)%n:(pair?.lowIndex||0)%m;
  return [other,i];
}
// Cull only symbols which collide in this particular view. The selected
// stop has priority and is painted last. Retain true hit coordinates.
function spacedPins(list,gap){
  const at=list.findIndex(p=>p.start);
  if(at>=0)list.push(...list.splice(at,1));
  const kept=[];
  for(let k=list.length-1;k>=0;k--){
    const p=list[k];
    if(!kept.some(q=>Math.abs(p.x-q.x)<gap&&Math.abs(p.y-q.y)<gap&&
       (p.x-q.x)**2+(p.y-q.y)**2<gap*gap))kept.push(p);
  }
  return kept.reverse();
}
function orbitGlyph(c,x,y,r,other,selected,subtle=false){
  c.save();
  if(selected&&!subtle){
    c.globalAlpha=.16;c.fillStyle=orbitInk;
    c.beginPath();c.arc(x,y,r+5,0,T);c.fill();c.globalAlpha=1;
  }
  c.beginPath();
  if(other){
    const d=r*1.18;
    c.moveTo(x,y-1.1*d);c.lineTo(x+d,y+.73*d);c.lineTo(x-d,y+.73*d);c.closePath();
  }else c.arc(x,y,r,0,T);
  c.strokeStyle=paper;c.lineWidth=subtle?2.8:4.5;c.stroke();
  c.fillStyle=selected?orbitInk:paper;c.fill();
  c.lineWidth=subtle?.9:1.8;c.strokeStyle=orbitInk;c.stroke();c.restore();
}
function closestMark(points,x,y,touch){
  let distance=touch?18:11,hit=null;
  for(const p of points){
    const d=Math.hypot(x-p.x,y-p.y);
    if(d<=distance){distance=d;hit=p}
  }
  return hit;
}
function chooseMark(p){
  if(!p||!family||!family.options[p.i])return;
  pickCycle(family.p/family.q,p.i,p.j);
}
// A single, simultaneous accent makes the selected orbit easy to follow.
function markSelection(){
  if(reduce.matches||animating||puzzle||page!==2||!selection?.points.length)return;
  const periodic=family&&selection.i>=0;
  const chosenPin=marks=>marks.find(m=>m.i===selection.i&&m.j===chosenStop)||marks.find(m=>m.i===selection.i);
  const marker=periodic?chosenPin(pins):handle.hidden?null:{x:parseFloat(handle.style.left),y:parseFloat(handle.style.top)};
  const wave=periodic?chosenPin(wavePins):projected[0];
  const targets=[[phasePanel,marker],[editor,wave]];
  if(graphFocus.length)for(const p of graphFocus)targets.push([plot,p]);
  else if(periodic)targets.push([plot,chosenPin(actionPins)]);
  for(const [canvas,p] of targets){
    if(!p)continue;
    const accent=document.createElement("span");
    accent.setAttribute("aria-hidden","true");
    accent.className="orbit-accent"+(periodic&&p.i>=family.minima?" is-other":"");
    accent.style.left=canvas.offsetLeft+p.x+"px";
    accent.style.top=canvas.offsetTop+p.y+"px";
    canvas.parentElement.append(accent);
    const effect=accent.animate([{scale:1,opacity:.83},{scale:2.6,opacity:0}],{duration:380,easing:"ease-out"});
    effect.onfinish=effect.oncancel=()=>accent.remove();
  }
}
function closest(samples,u){
  let k=0;
  for(let i=1;i<samples.length;i++)if(Math.abs(samples[i].w-u)<Math.abs(samples[k].w-u))k=i;
  return k;
}
function around(w){return Math.sign(w)*Math.max(0,Math.ceil(Math.abs(w)-.500000001))}
function signed(w){return w-around(w)}
function rational(w){
  // A selected rotation survives a pan, a reset or a return to the pendulum.
  for(let q=1;q<=largestPeriod;q++){
    const p=Math.round(w*q);
    if(Math.abs(w-p/q)<1e-12)return {p,q,w:p/q};
  }
  const centre=around(w);
  const a=signedGrid[closest(signedGrid,w-centre)];
  return {p:a.p+centre*a.q,q:a.q,w:a.w+centre};
}
function fraction(p,q){
  const s=p<0?"−":"";
  const glyph={"1/2":"½","1/3":"⅓","2/3":"⅔","1/4":"¼","3/4":"¾","1/5":"⅕","1/6":"⅙","1/8":"⅛"};
  const v=Math.abs(p)+"/"+q;
  return q===1?s+Math.abs(p):s+(glyph[v]||v);
}
function lapLabel(p,q){
  return "ω = "+fraction(p,q);
}
function drawSeal(){
  const el=find("seal"),key=[ink,focusColor,el.clientWidth,el.clientHeight].join();
  if(!el.clientWidth||key===sealInk)return;
  sealInk=key;
  const {w,h,c}=setup(el);
  c.translate(w/2,h/2);c.scale(w/2,h/2);
  c.lineWidth=.029;
  for(let i=0;i<7;i++){
    c.beginPath();
    c.rotate(.31);
    c.ellipse(0,0,.92,.35,0,0,T);
    c.strokeStyle=i===6?focusColor:ink;c.stroke();
  }
}
// Solve the Euler-Lagrange equations on a lift x_i = i*w + u_i with
// periodic displacements. The two neighbours coincide for periods 1 and 2.
function solve(a){
  const n=a.length;
  for(let j=0;j<n;j++){
    let m=j;
    for(let i=j+1;i<n;i++)if(Math.abs(a[i][j])>Math.abs(a[m][j]))m=i;
    if(Math.abs(a[m][j])<1e-13)return null;
    [a[j],a[m]]=[a[m],a[j]];
    for(let i=j+1;i<n;i++){
      const v=a[i][j]/a[j][j];
      if(v)for(let k=j+1;k<=n;k++)a[i][k]-=v*a[j][k];
    }
  }
  const z=new Float64Array(n);
  for(let i=n-1;i>=0;i--){
    let v=a[i][n];
    for(let j=i+1;j<n;j++)v-=a[i][j]*z[j];
    z[i]=v/a[i][i];
  }
  return z;
}
function stationary(f,w,start){
  const u=start.slice(),q=u.length;
  for(let pass=0;pass<24;pass++){
    let err=0;
    const jac=Array.from({length:q},(_,i)=>{
      const row=new Float64Array(q+1),left=(i+q-1)%q,right=(i+1)%q,x=i*w+u[i];
      row[i]=2+curvature(f,x);row[left]--;row[right]--;
      row[q]=u[left]+u[right]-2*u[i]-f.F(x);
      err=Math.max(err,Math.abs(row[q]));return row;
    });
    if(err<(f.L<1?1e-13:3e-11)){
      let cost=0,first=0;
      const points=u.map((v,i)=>{
        const x=mod(v+i*w),dy=v-u[(i+q-1)%q];
        cost+=f.V(x)+.5*dy*dy;
        return {x:x>1-1e-10?0:x,y:w+dy};
      });
      for(let i=1;i<q;i++)if(seamAngle(points[i].x)<seamAngle(points[first].x))first=i;
      return {points:points.slice(first).concat(points.slice(0,first)),v:cost/q,err};
    }
    const du=solve(jac);if(!du)return null;
    const scale=Math.max(1,...Array.from(du,d=>Math.abs(d)/.08));
    for(let i=0;i<q;i++)u[i]+=du[i]/scale;
  }
  return null;
}
const cyclesCache=new Map();
const longOrbits=new WeakMap();
// Keep long-period points in the portrait and their action samples on the
// same numerical orbit. A short descent is followed by a cyclic Newton solve.
function meshSize(f,q){return f.L>1?48:q<=288?32:24}
function longMinimum(f,p,q){
  return finishLongMinimum(f,p,q,minimum(f,p,q,meshSize(f,q),80));
}
function finishLongMinimum(f,p,q,result){
  const u=result.displacement;
  if(u){
    result.v=refineTrace(f,p/q,u,true);
    for(let i=0;i<u.length;i++)result.stops[i]=mod(i*(p/q)+u[i]);
    // Keep at most one frame of stops per live potential for graph clicks.
    // The full displacement vectors can be released with the solver.
    if(q>48){
      let cache=longOrbits.get(f);
      if(!cache)longOrbits.set(f,cache=new Map());
      cache.set(p/q,{v:result.v,stops:result.stops});
      if(cache.size>100)cache.delete(cache.keys().next().value);
    }
  }
  return result;
}
function cycles(f,p,q){
  const w=p/q,u=Math.abs(signed(w)),num=Math.round(q*u);
  const key=[p,q,...f.h].join(",");
  let base=cyclesCache.get(key);
  if(!base){
    const plain=f.offset?spline(f.h):f;
    const result=q>48?longOrbits.get(plain)?.get(num/q)??longMinimum(plain,num,q)
      :minimum(plain,num,q,q===2?128:80,q>10?960:240);
    const best=result.stops.slice();
    if(signed(w)<0)best.reverse();
    const start=[];
    for(let i=0;i<q;i++){
      const r=best[i]-i*w;
      start.push(r+(i?Math.round(start[i-1]-r):0));
    }
    const options=[];
    function consider(seed){
      const found=stationary(plain,w,seed);
      if(!found)return;
      if(options.some(c=>c.points.some(pt=>Math.abs(pt.y-found.points[0].y)<1e-6&&Math.abs(mod(pt.x-found.points[0].x+.5)-.5)<1e-6)))return;
      options.push(found);
    }
    if(q<=48)consider(start);
    // The highest fixed point of the action is at a global maximum of
    // the spline. Broadly spaced Newton seeds alone can miss narrow peaks.
    if(q===1&&plain.max-plain.min>actionTol)consider([plain.xmax]);
    if(q<=16&&plain.max-plain.min>1e-12){
      const trials=q===1?56:q<=4?22:12;
      for(let j=0;j<trials;j++)consider(Array(q).fill(j/(q*trials)));
    }
    // At weak resonances a Newton step can miss the minimizing branch.
    // Retry from translated lifts spread across one phase cell.
    if(q<=48&&plain.max-plain.min>actionTol){
      for(let j=1;j<=6;j++)consider(start.map(x=>x+j/(7*q)));
    }
    options.sort((a,b)=>a.v-b.v);
    // At a nearly singular critical point, retain the variational solution
    // only if all its steps close numerically. Never iterate a drifting saddle.
    if(!options.length||options[0].v>result.v+actionTol){
      const points=start.map((v,i)=>({x:mod(v+i*w),y:w+v-start[(i+q-1)%q]}));
      const err=Math.max(...points.map(({x,y},i)=>Math.abs(y+plain.F(x)-points[(i+1)%q].y)));
      if(err<1e-6)options.unshift({points,v:result.v,err});
      else options.length=0;
    }
    base={options,v:Math.min(result.v,options[0]?.v??Infinity),stops:best};
    if(cyclesCache.size>=160)cyclesCache.delete(cyclesCache.keys().next().value);
    cyclesCache.set(key,base);
  }
  if(!f.offset)return base;
  return {...base,options:base.options.map(o=>({...o,points:o.points.map(({x,y})=>({x:mod(x+f.offset),y}))}))};
}
function getFamily(p,q){
  const c=cycles(focusPotential,p,q);
  if(!c.options.length)return null;
  const r=cycles(comparisonPotential,p,q);
  const minima=c.options.filter(o=>o.v-c.v<=actionTol).length;
  if(!minima)return null;
  // Compare only orbits of this period and winding. A directly selected
  // intermediate orbit keeps its own trace, without an extremum symbol.
  const highest=c.options.at(-1).v;
  // Order equal extrema geometrically. Sorting by rounding differences
  // in the action made the companion jump between symmetry copies.
  const phase=o=>Math.min(...o.points.map(pt=>seamAngle(pt.x)));
  const order=(a,b)=>phase(a)-phase(b);
  const best=c.options.slice(0,minima);
  const others=c.options.slice(minima).filter(o=>highest-o.v<=actionTol);
  let options=best.sort(order).concat(others.sort(order));
  if(q===1&&focusPotential.max-focusPotential.min<1e-13){
    // At constant potential every angle minimises. Keep the representative
    // in the interior, at the same angle as the initial example.
    options=[{...options[0],points:[{x:.5,y:p}]}];
  }else if(!p){
    const distance=o=>Math.abs(mod(o.points[0].x-focusPotential.offset)-.5);
    options=options.slice(0,minima).sort((a,b)=>distance(a)-distance(b)).concat(options.slice(minima));
  }
  return {p,q,options,a:r.v,d:c.v,minima};
}
function valueAt(profile,w){
  const u=Math.abs(signed(w)),v=profile.pts;
  const j=v.findIndex(o=>o.w>=u-1e-13);
  if(j<0)return v.at(-1).v;
  if(!j)return v[0].v;
  const a=v[j-1],b=v[j],t=(u-a.w)/(b.w-a.w);
  return a.v+t*(b.v-a.v);
}
// A finite average on an island can be slightly off its rotation number.
// Check for repeated reversals in the q-step return, in the lift. A slow
// rotation in just one direction must keep its measured speed.
function librates(points,p,q){
  let lift=0,lo=0,hi=0,sign=0,reversals=0;
  for(let i=q;i<points.length;i+=q){
    let step=-p;
    for(let j=0;j<q;j++)step+=points[i-j].y;
    lift+=step;lo=Math.min(lo,lift);hi=Math.max(hi,lift);
    if(hi-lo>=1)return false;
    if(Math.abs(step)<1e-10)continue;
    if(sign&&sign*step<0)reversals++;
    sign=Math.sign(step);
  }
  return reversals>=4;
}
function islandRotation(points,w){
  for(let q=1;q<=16;q++){
    const p=Math.round(q*w)||0;
    if(Math.abs(w-p/q)<(q===1?1/points.length:2e-6))return librates(points,p,q)?p/q:w;
  }
  return w;
}
function measure(points,f){
  const n=points.length-1,origin=points[0];
  let turns=0;
  for(let j=1;j<=Math.min(48,n/2);j++){
    turns+=points[j].y;
    const p=Math.round(turns);
    if(Math.abs(turns-p)>1e-8||Math.abs(points[j].y-origin.y)>1e-8)continue;
    const next=points[2*j];
    if(Math.abs(mod(next.x-origin.x+.5)-.5)>1e-7||Math.abs(next.y-origin.y)>1e-7)continue;
    if(points.some((pt,k)=>k>=j&&(Math.abs(pt.y-points[k-j].y)>1e-6||Math.abs(mod(pt.x-points[k-j].x+.5)-.5)>1e-6)))continue;
    const w=p/j;
    let v=0;
    for(let i=0;i<j;i++)v+=f.V(points[i].x)+.5*(points[i+1].y-w)**2;
    return {w,v:v/j,period:j};
  }
  let a=0,b=0,c=0;
  for(let i=0;i<n;i++){
    const s=points[i+1].y;
    const k=(i+.5)/n,weight=(k*(1-k))**2;
    a+=weight*s;b+=weight*(.5*s*s+f.V(points[i].x));c+=weight;
  }
  const w=islandRotation(points,a/c);
  return {w,v:b/c-.5*w*w,period:0};
}
// The deformation holds the rotation number, not the initial condition.
let tracking=null;
function trackRotation(w=selection?.w,angle=x0){
  if(page!==2||puzzle||!Number.isFinite(w)||Math.abs(w)>50)return;
  const rat=rational(w);
  // Only an actual rational selection is allowed to use the periodic solver.
  // Never round a measured rotation to one of the graph's tick marks.
  const exact=Math.abs(rat.w-w)<1e-12;
  pinned=exact?rat.w:null;
  markOrbit=true;
  tracking={w:exact?rat.w:w,angle,steps:0};
}
function beginTracking(){
  if(tracking)return;
  trackRotation();
  if(tracking&&family&&(selection.i>=family.minima||displayedPair?.high))tracking.high=true;
  // Inside a resonant island a nonperiodic oscillation can have exactly
  // the same rotation number as a minimizing cycle. Retain its own seed.
  if(tracking&&pinned!==null&&family&&!selection.period&&selection.i<0&&focusPotential.max>focusPotential.min){
    tracking.seed=[x0,y0,focusPotential.max-focusPotential.min];
  }
  // Select the extremum before the slider can jump to an endpoint.
  if(tracking)resolveSelection();
}
// The ends of the full plot are a screen width apart. A point exactly
// on the seam can be drawn at either end without changing its angle.
function nearEdge(x,anchor){
  return x<1e-10||x>1-1e-10?(anchor>.5?1:0):x;
}
// A stationary point can approach zero from either side as the solve
// converges. Stabilize its full-view projection, not the sampled orbit.
function seamAngle(x){return x<1&&x>1-1e-6?0:x}
function horizontalDistance(x,anchor){
  if(cam.z===1)return Math.abs(nearEdge(seamAngle(x),seamAngle(anchor))-seamAngle(anchor));
  return Math.abs(mod(x-cam.x+.5)-mod(anchor-cam.x+.5));
}
function closestExtremum(group,preferHigh){
  let dx=Infinity,dy=Infinity;
  const high=preferHigh&&group.options.length>group.minima;
  for(let i=high?group.minima:0;i<(high?group.options.length:group.minima);i++){
    group.options[i].points.forEach((p,j)=>{
      const a=horizontalDistance(p.x,x0),b=Math.abs(p.y-y0);
      if(a<dx-1e-12||Math.abs(a-dx)<=1e-12&&b<dy){
        dx=a;dy=b;chosen=i;chosenStop=j;
      }
    });
  }
  // Keep the handle and both orbit glyphs on the same side of the seam.
  // The periodic solver's cached points must stay independent of the view.
  const candidate=group.options[chosen],p=candidate.points[chosenStop],x=nearEdge(p.x,seamAngle(x0));
  if(x===p.x)return;
  const points=candidate.points.slice();
  points[chosenStop]={x,y:p.y};
  group.options=group.options.slice();
  group.options[chosen]={...candidate,points};
}
// With fixed endpoints the Hessian is tridiagonal. For a periodic orbit
// solve a second right-hand side for the effect of moving the first point,
// then determine its own step from the remaining equation (Schur complement).
function refineTrace(f,w,u,cyclic=false){
  const n=u.length,diag=new Float64Array(n),step=diag.slice(),trial=u.slice();
  const z=cyclic?diag.slice():null;
  function cost(v){
    let sum=0;
    for(let i=0;i<n;i++)sum+=f.V(i*w+v[i])+.5*(v[i]-v[(i+1)%n])**2;
    return sum;
  }
  let best=cost(u),damping=0;
  const passes=!cyclic?400:n<=288?120:48;
  for(let pass=0;pass<passes;pass++){
    const r=cyclic?u[1]+u[n-1]-2*u[0]-f.F(u[0]):0;
    let valid=true,error=Math.abs(r);
    for(let i=1;i<n;i++){
      const x=i*w+u[i],prev=i===1?0:1/diag[i-1];
      diag[i]=2+curvature(f,x)+damping-prev;
      if(diag[i]<1e-8){valid=false;break}
      const residual=u[i-1]+u[(i+1)%n]-2*u[i]-f.F(x);
      error=Math.max(error,Math.abs(residual));
      step[i]=residual+prev*step[i-1];
      if(cyclic)z[i]=+(i===1)+(i===n-1)+prev*z[i-1];
    }
    if(!valid){damping=Math.max(1e-5,4*damping);continue}
    if(error<(cyclic?1e-9:1e-11))break;
    let norm=0;
    for(let i=n-1;i>0;i--){
      step[i]=(step[i]+(i+1<n?step[i+1]:0))/diag[i];
      if(cyclic)z[i]=(z[i]+(i+1<n?z[i+1]:0))/diag[i];
      else norm=Math.max(norm,Math.abs(step[i]));
    }
    if(cyclic){
      const d=2+curvature(f,u[0])+damping-z[1]-z[n-1];
      if(d<1e-10){damping=Math.max(1e-9,4*damping);continue}
      step[0]=(r+step[1]+step[n-1])/d;
      norm=Math.abs(step[0]);
      for(let i=1;i<n;i++)norm=Math.max(norm,Math.abs(step[i]+=step[0]*z[i]));
    }
    let rate=Math.min(1,.045/norm),accepted=false;
    for(let k=0;k<10;k++,rate*=.5){
      for(let i=cyclic?0:1;i<n;i++)trial[i]=u[i]+rate*step[i];
      const next=cost(trial);
      if(next<=best+1e-15){
        u.set(trial);best=next;accepted=true;break;
      }
    }
    damping=accepted?damping*.25:Math.max(1e-5,4*damping);
  }
  return best/n;
}
const traceCache=new WeakMap();
function minimizingTrace(f){
  const {w}=tracking;
  const cached=traceCache.get(f);
  if(cached?.w===w)return cached;
  // Choose a near return to reduce end effects. Keep w itself unchanged.
  if(!tracking.steps){
    let error=Infinity;
    for(let n=288;n<=512;n++){
      const d=Math.abs(n*w-Math.round(n*w));
      if(d<error){tracking.steps=n;error=d}
    }
  }
  const n=tracking.steps;
  let points=[],v=f.min;
  if(f.max-f.min<1e-13){
    for(let i=0;i<n;i++)points.push({x:i/n,y:w});
  }else{
    const u=minimizeSteps(f,w,n,28,320).displacement;
    v=refineTrace(f,w,u);
    for(let i=1;i<n;i++)points.push({x:mod(i*w+u[i]),y:w+u[i]-u[i-1]});
    points.sort((a,b)=>a.x-b.x);
  }
  const trace={w,points,v};
  traceCache.set(f,trace);
  return trace;
}
// Only interpolate where the portrait actually joins the samples.
function connectedSamples(a,b,n){
  return mod(b.x-a.x)<3/n&&Math.abs(b.y-a.y)<.015;
}
function pointAtAngle(points,x){
  const n=points.length,j=points.findIndex(p=>p.x>=x);
  const b=points[j<0?0:j],a=points[j<=0?n-1:j-1];
  if(b.x===x)return b;
  const gap=mod(b.x-a.x);
  if(gap>0&&connectedSamples(a,b,n)){
    const t=mod(x-a.x)/gap;
    return {x,y:a.y+t*(b.y-a.y)};
  }
  // In a gap choose an actual sample. Never draw a fictitious bridge.
  let stop=points[0],distance=Infinity;
  for(const p of points){
    const d=horizontalDistance(p.x,x);
    if(d<distance){distance=d;stop=p}
  }
  return {x:nearEdge(stop.x,x),y:stop.y};
}
function followTrace(){
  const {w,angle}=tracking;
  const {points,v}=minimizingTrace(focusPotential);
  const stop=pointAtAngle(points,angle);
  x0=stop.x;y0=stop.y;
  selection={w,points,v,d:v,a:minimizingTrace(comparisonPotential).v,gap:0,
    i:-1,period:0,tracked:true,label:fmt(w,4)};
}
function followIsland(){
  if(!tracking?.seed||!family)return;
  // A continuation convention, not a uniqueness claim. Scale velocity
  // relative to the resonance by the square root of the well depth.
  // Show only actual iterates whose measured rotation still matches.
  const [x,y,depth]=tracking.seed,w=tracking.w;
  const scale=Math.sqrt((focusPotential.max-focusPotential.min)/depth);
  // Oscillations slow down near the flat endpoint. Test for bounded
  // returns in the rotating frame over a correspondingly longer interval.
  const length=scale?clamp(Math.ceil(600/scale),1200,4800):1200;
  const pts=orbit(focusPotential,x,w+(y-w)*scale,length);
  const m=measure(pts,focusPotential);
  if(Math.abs(m.w-w)<1e-7||librates(pts,family.p,family.q)){
    selection.loop={v:m.v,points:pts.slice(0,Math.max(600,length/2))};
  }
}
function resolveSelection(){
  family=null;selection=null;
  if(page!==2||pinned===null||pinned!==displayedPair?.w)displayedPair=null;
  if(puzzle||!markOrbit)return;
  if(tracking&&pinned===null){followTrace();return}
  if(pinned!==null){
    const rat=rational(pinned);
    family=getFamily(rat.p,rat.q);
    if(tracking&&!family?.minima){family=null;followTrace();return}
    if(family&&(tracking||displayedPair)&&focusPotential.max-focusPotential.min<1e-13){
      // Uniform rotation has no preferred phase. Preserve the chosen stop
      // through the flat endpoint, including when switching to Reference.
      const shift=chosenStop%rat.q;
      const points=displayedPair?.flat??Array.from({length:rat.q},(_,j)=>({x:j===shift?x0:mod(x0+(j-shift)*rat.w),y:rat.w}));
      family={...family,options:[{points,v:family.d}],minima:1};
    }
    if(family&&(tracking||displayedPair&&displayedPair.f!==focusPotential)){
      // Editing may change the multiplicity, so the old array index no
      // longer identifies the selected extremum.
      closestExtremum(family,tracking?tracking.high:displayedPair.high);
    }
    if(family){
      const i=Math.min(chosen,family.options.length-1),candidate=family.options[i];
      const stop=chosenStop%rat.q,pt=candidate.points[stop];
      x0=pt.x;y0=pt.y;
      const points=candidate.points.slice(stop).concat(candidate.points.slice(0,stop));
      selection={w:rat.w,v:candidate.v,period:rat.q,points,i};
      if(page===2){
        const pair=displayedPair??={w:pinned};
        pair.f=focusPotential;
        pair.flat=focusPotential.max-focusPotential.min<1e-13?candidate.points:null;
        if(family.options.length>family.minima){
          pair.high=i>=family.minima;
          if(pair.high)pair.highIndex=i-family.minima;
          else pair.lowIndex=i;
        }
      }
    }else{
      if(page===1)return;
      selection={w:rat.w,v:null,period:0,points:[],i:-1};
    }
  }else{
    const points=path;
    const m=measure(points,focusPotential);
    const rat=rational(m.w);
    if(Math.abs(rat.w-m.w)<(m.period?1e-8:1e-6)&&(m.period||rat.q<=10))family=getFamily(rat.p,rat.q);
    selection={...m,i:-1,points:points.slice(0,m.period||600)};
    if(family&&m.period){
      for(const [i,c] of family.options.entries()){
        const j=c.points.findIndex(pt=>Math.abs(pt.y-y0)<1e-6&&Math.abs(mod(pt.x-x0+.5)-.5)<1e-6);
        if(j>=0){selection.i=i;chosenStop=j;break}
      }
    }
  }
  followIsland();
  const s=selection;
  s.d=family?family.d:graphValue(focusProfile,s.w);
  s.a=family?family.a:graphValue(comparisonProfile,s.w);
  s.gap=s.v===null?null:s.v-s.d;
  s.label=family&&s.period?fraction(family.p,family.q):fmt(s.w,4);
}
function ring(c,dot,x,y,r){
  dot(x,y,r+1.6,paper);dot(x,y,r,paper,orbitInk,2.1);
}
function pickCycle(w,i=0,j=0,fit=false){
  tracking=null;restExample=false;
  // A symbol on the graph selects an entire orbit. Keep its nearest
  // representative in view. Clicks on a particular stop supply j directly.
  if(j==null&&family?.options[i]&&family.p/family.q===w){
    const pts=family.options[i].points;
    const distance=p=>horizontalDistance(p.x,x0)+Math.abs(p.y-y0)*1e-5+
      (cam.z>1&&phaseBox&&!inside(p.x,p.y,phaseBox)?2:0);
    j=pts.reduce((k,p,t)=>distance(p)<distance(pts[k])?t:k,0);
  }
  pinned=w;chosen=i;chosenStop=j??0;markOrbit=true;
  if(displayedPair&&family)displayedPair.high=i>=family.minima;
  if(fit&&cam.z===1)scale=.3;
  render();
  if(animating)beginTracking();
  if(cam.z>1&&phaseBox&&selection?.period&&!inside(x0,y0,phaseBox)){
    cam=camera(cam.z,x0,y0,Math.max(cam.span,Math.abs(y0)*1.02));
    finishZoom();
  }
  if(!betaGesture?.moved)revealRotation();
  positions();save();
  if(!betaGesture?.moved)markSelection();
}
find("best").onclick=()=>{
  if(!family)return;
  const i=selection.i;
  pickCycle(family.p/family.q,i>=0&&i<family.minima?(i+1)%family.minima:orbitMarks().find(k=>k<family.minima)??0,null,true);
};
find("other").onclick=()=>{
  if(!family)return;
  const m=family.minima,n=family.options.length-m;
  if(n)pickCycle(family.p/family.q,selection.i>=m?m+(selection.i-m+1)%n:orbitMarks().find(k=>k>=m)??m,null,true);
};

function drawWave(animated=false){
  const {c,w,h,line,txt,dot,curve}=setup(editor);
  const inv=page===2,marks=inv?orbitMarks():[],showStops=marks.length>0;
  wavePins=[];projected=[];
  const l=w<210?10:17,r=w-l,b=h-(inv?39:57),top=inv?11:10;
  const scaleV=inv&&!puzzle?betaSpan(false)*(b-top)/(2*Math.max(1,plot.clientHeight-50)):0;
  const bound=U*gameScale(puzzle?.level??0);
  const limit=puzzle ? .00355*gameScale(puzzle.level) : Math.max(U*1.06,scaleV);
  const X=x=>l+x*(r-l),Y=y=>(top+b)/2-(b-top)*y/(2*limit);
  wBox={l,r,b,top,limit};
  angleLabels.forEach((v,i)=>{const x=X(i/4);line(x,top,x,b,thin,.8);if(w>=200||i%2===0)txt(v,x,b+(inv?11:45),13)});
  function caption(tool){
    const label=gestureLabel(tool);
    if(tool?.kind!=="shape"||tool.name)return label;
    c.font="400 13px MH Sans, Avenir Next, sans-serif";
    return c.measureText(label).width<w-8?label:resetHint();
  }
  if(inv&&!puzzle){
    const hint=caption(drawing||hoverTool);
    txt(hint||angularPositionLabel(),(l+r)/2,h-8,hint?12.5:14,hint?focusColor:ink);
  }
  const zeroLine=inv&&!puzzle&&comparisonPotential.min===0&&comparisonPotential.max===0;
  for(const a of [-bound,0,bound])if(Math.abs(a)<=limit&&(a||!zeroLine))line(l,Y(a),r,Y(a),a?thin:trace,a?.7:1);
  if(concealing()&&puzzle.hint&&!puzzle.cleared){
    // Keep the clue on the same point during a drag.
    const u=anchors()[puzzle.hint],width=.14/puzzle.level;
    c.setLineDash([4,3]);
    curve(100,t=>X(u+(2*t-1)*width),Y,t=>comparisonPotential.V(u+(2*t-1)*width),comparisonColor,2.4);
    c.setLineDash([]);
  }
  function potentialLine(f,color,width,points){
    // Thin only the crowded intervals. Adjacent slopes and the highlight
    // must stay distinct even on a narrow phone.
    const parts=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      let turns=0,sign=0;
      for(let k=Math.floor(a*N)+1;k<=Math.floor(b*N);k++){
        const d=f.h[k%N]-f.h[k-1];
        if(Math.abs(d)<1e-10)continue;
        if(sign*d<0)turns++;
        sign=Math.sign(d);
      }
      const step=turns>=4?(X(b)-X(a))/(turns+1):Infinity;
      const pen=clamp(step*.45,.8,width);
      if(parts.at(-1)?.pen===pen)parts.at(-1).b=b;
      else parts.push({a,b,pen});
    }
    let k=0;
    for(const {a,b,pen} of parts){
      const n=Math.max(2,Math.ceil(2*N*(b-a)));
      c.beginPath();c.moveTo(X(a),Y(f.V(a)));
      for(let j=1;j<=n;j++){
        const u=a+(b-a)*j/n;
        // Include local breakpoints even below one pixel.
        while(f.knots&&f.knots[k]<u){
          const x=f.knots[k++];c.lineTo(X(x),Y(f.V(x)));
        }
        c.lineTo(X(u),Y(f.V(u)));
      }
      c.strokeStyle=color;c.lineWidth=pen;c.stroke();
    }
    return x=>parts.find(p=>p.b>=x)?.pen??width;
  }
  const penAt=potentialLine(focusPotential,focusColor,2.4,anchors());
  if(inv&&!concealing()){
    c.setLineDash(comparisonDash());potentialLine(comparisonPotential,comparisonColor,2.1,envelopes[Number(!editRef)]);c.setLineDash([]);
  }
  // Put the orbit symbols beside the curve. The square or diamond at
  // the same angle remains visible and has a separate pointer target.
  if(showStops){
    const size=clamp(.24*(r-l)/family.q,2.4,family.q===1?6:4.6);
    for(const i of marks)family.options[i].points.forEach((pt,j)=>{
      const x=X(seamAngle(pt.x)),y=Y(focusPotential.V(pt.x)),other=i>=family.minima;
      const start=i===selection.i&&j===chosenStop%family.q;
      const subtle=family.q>7&&!start;
      const reach=subtle?14:Math.min(23,12+2*size);
      const above=other?y-top>=reach:b-y<reach+4;
      wavePins.push({x,y:y+(above?-reach:reach),base:y,i,j,subtle,start});
    });
    wavePins=spacedPins(wavePins,family.q>7?10:13);
    for(const p of wavePins)line(p.x,p.base,p.x,p.y,orbitInk,p.subtle?.8:1.2);
    for(const {x,y,i,subtle} of wavePins)orbitGlyph(c,x,y,subtle?Math.min(size,3):Math.max(size,4.4),i>=family.minima,i===selection.i,subtle);
  }
  if(inv&&(!showStops||selection.loop)){
    projected=projectOrbit(X,Y,top,b);
    for(const {x,y,base,j,alpha} of projected){
      c.save();
      c.globalAlpha=j?.75*alpha:1;
      line(x,base,x,y,orbitInk,j?1:1.55);
      if(!j){c.globalAlpha=.18;dot(x,y,10,orbitInk);c.globalAlpha=1}
      if(!j&&selection.loop)dot(x,y,5.4,paper,orbitInk,2);
      else dot(x,y,j?2.75:5.7,orbitInk,paper,j?1:1.5);
      c.restore();
    }
  }
  if(!inv&&r>l){
    const samples=kickSamples(),row=b+9,reach=Math.min(.06,24/(r-l));
    c.save();c.beginPath();c.rect(l,0,r-l,h);c.clip();
    for(const {x,alpha} of samples){
      const px=X(x);
      c.globalAlpha=alpha*.58;
      line(px,Y(focusPotential.V(x)),px,row-3,focusColor,1.1);
      // A quiet highlight on the curve, including across angle zero.
      c.globalAlpha=alpha;
      if(penAt(x)<2.4){dot(px,Y(focusPotential.V(x)),3.1,focusColor,paper,1.3);continue}
      for(const mid of [x-1,x,x+1]){
        if(mid< -reach||mid>1+reach)continue;
        const a=s=>mid+reach*(2*s-1);
        const shade=c.createLinearGradient(X(a(0)),0,X(a(1)),0);
        shade.addColorStop(0,"transparent");shade.addColorStop(.38,focusColor);
        shade.addColorStop(.62,focusColor);shade.addColorStop(1,"transparent");
        curve(56,s=>X(a(s)),Y,s=>focusPotential.V(a(s)),shade,5.3);
      }
    }
    const track=y=>(u,d,offset)=>[X(u)+d,y+offset];
    kickArrows(c,r-l,track(b+25),track(row),{samples});
    c.restore();
  }
  paintEnvelope({c,X,Y,dot,curve,w,animated,penAt});
  if(animated)return;
  if(inv){
    if(puzzle){
      const tool=drawing||hoverTool;
      const idle="V(−x) = V(x)     ·     V(0) = 0";
      const task=caption(tool)||idle;
      txt(task,w/2,h-8,w<310?12:13,tool?focusColor:ink);
    }
    const symbols=selection?.loop?tr("The open circle follows the oscillation. The filled circle marks a minimizer.","Le cercle vide suit l’oscillation. Le cercle plein indique une orbite minimisante."):marks.map(i=>i<family.minima?tr("Circles mark a minimizer.","Les cercles indiquent une orbite minimisante."):tr("Triangles mark a maximizing orbit.","Les triangles indiquent une orbite maximisante.")).join(" ");
    const description=puzzle
      ?(concealing()?tr("Reference is hidden. ","Le potentiel de référence est masqué. "):tr("Reference is green and dashed. ","Le potentiel de référence est en tirets verts. "))+tr("The pink potential is editable.","Le potentiel rose est modifiable.")
      :editRef?tr("Reference in solid green, active in dotted pink.","Référence en vert continu, potentiel actif en pointillés roses."):tr("Active in solid pink, reference in dotted green.","Potentiel actif en rose continu, référence en pointillés verts.");
    const marker=projected.length?tr(" Selected angular position "," Position angulaire choisie ")+fmt(projected[0].pt.x,coordDigits())+".":"";
    editor.setAttribute("aria-label",description+marker+(showStops?" "+lapLabel(family.p,family.q)+". "+symbols:""));
  }else{
    editor.setAttribute("aria-label",tr("Potential over one turn. The highlighted arrow marks where the pendulum receives the kick.","Potentiel sur un tour. La flèche en évidence indique où le pendule reçoit l’impulsion."));
  }
  if(drawing?.kind==="ink"){const x=drawing.u/N;dot(X(x),Y(focusPotential.V(x)),5,focusColor,paper,1.5)}
}
// Neighbouring full-cost secants, located at the interval midpoints.
// The solver stores r(w)=beta(w)-w²/2. Restore the kinetic term exactly.
function slopes(profile){
  const v=profile.pts,blocks=[],left=[];
  for(let i=1;i<v.length;i++){
    const a=v[i-1],b=v[i],dw=b.w-a.w;
    const s=(a.w+b.w)/2+(b.v-a.v)/dw;
    blocks.push({s,width:dw,start:i,end:i});
    // Pool reversals caused by finite numerical resolution. Each merged
    // value is still a secant between the extreme sampled velocities.
    while(blocks.length>1&&blocks[blocks.length-2].s>blocks[blocks.length-1].s){
      const r=blocks.pop(),l=blocks.pop(),width=l.width+r.width;
      blocks.push({s:(l.width*l.s+r.width*r.s)/width,width,start:l.start,end:r.end});
    }
  }
  for(const block of blocks){
    for(let i=block.start;i<=block.end;i++){
      const lo=v[i-1].w,hi=v[i].w;
      const w=(lo+hi)/2;
      left.push({w,v:clamp(block.s,w<0?-.5:0,w<0?0:.5)-w,lo,hi});
    }
  }
  return left;
}
const largestPeriod=4096;
function zoomGrid(left,right,progressive=false){
  const pts=signedGrid.filter(o=>o.w>=left&&o.w<=right),gaps=[];
  const n=signedGrid.length;
  if(pts.length===n)return pts;
  function split(a,b){
    const l=a?.w??left,r=b?.w??right,d=r-l;
    if(d<=0)return;
    // Aim near the midpoint, or near the frame for a clipped interval.
    const t=!a?l+.13*d:!b?r-.13*d:(l+r)/2;
    let best=Infinity,point;
    for(let q=1;q<=largestPeriod&&q<best;q++){
      const lo=Math.ceil(l*q-1e-10),hi=Math.floor(r*q+1e-10);
      const p=Math.max(lo,Math.min(hi,Math.sign(t)*Math.round(Math.abs(t)*q)))||0,w=p/q;
      if(w<l||w>r||w===a?.w||w===b?.w)continue;
      // Lower periods cost less to solve. A reduced fraction wins every tie.
      const score=q*(1+6*((w-t)/d)**2);
      if(score<best){point={p,q,w};best=score}
    }
    if(point)gaps.push({a,b,point,size:a&&b?2*Math.min(point.w-l,r-point.w):1.5*d});
  }
  for(let i=0;i<=pts.length;i++)split(pts[i-1],pts[i]);
  while(pts.length<n&&gaps.length){
    let j=0;
    for(let i=1;i<gaps.length;i++)if(gaps[i].size>gaps[j].size)j=i;
    const {a,b,point}=gaps.splice(j,1)[0];
    pts.push(point);split(a,point);split(point,b);
  }
  if(!progressive)return pts.sort((a,b)=>a.w-b.w);
  // Keep the order of subdivision for progressive drawing. One extra
  // neighbour on either side keeps the edge secants local when panning.
  const step=(right-left)/(n-1);
  for(const [x,sign] of [[left,-1],[right,1]]){
    if(Math.abs(x)>=.5)continue;
    for(let q=1;q<=largestPeriod;q++){
      const p=Math.round((x+sign*step)*q),w=p/q;
      if(sign*(w-x)>0&&Math.abs(w-x)<=2*step&&Math.abs(w)<=.5){
        pts.unshift({p,q,w});
        break;
      }
    }
  }
  return pts;
}

let hoverSpeed=null;
// One horizontal interval lets us compare the two graphs at the same rotation.
// The ordinates have different units, so they have separate vertical centres.
const betaMax=64, betaHome=()=>({z:1,x:0,action:-.0007,slope:0});
const betaSpan=mode=>(mode?.26:.008)/.868;
let betaView=betaHome();
// Zoomed views refine the graph independently of the orbit selection.
const meshCache=new Map();
let mesh=null,meshTimer=0;
const plotGrid=()=>mesh?.grid||signedGrid;
function samplesFor(f){
  const key=f.h.join();
  if(!meshCache.has(key)){
    if(meshCache.size>=12)meshCache.delete(meshCache.keys().next().value);
    meshCache.set(key,new Map());
  }
  const values=meshCache.get(key);
  if(values.size>8192)values.clear();
  return values;
}
function* fillMesh(points,pairs){
  for(const {p,q,w} of points){
    const u=Math.abs(w);
    for(const [f,values] of pairs){
      if(values.has(u))continue;
      if(f.max-f.min<1e-13)values.set(u,f.min);
      // Old profile values can be too coarse for differences of adjacent
      // actions, particularly at small denominators such as 1/3.
      else if(q<=16)values.set(u,cycles(f,Math.abs(p),q).v);
      else if(q<=48)values.set(u,finishLongMinimum(f,Math.abs(p),q,minimum(f,Math.abs(p),q,80,240)).v);
      else{
        const result=yield* solveSteps(f,u,q,meshSize(f,q),80,q>=256);
        values.set(u,finishLongMinimum(f,Math.abs(p),q,result).v);
      }
      yield;
    }
  }
}
function updateSampleReading(){
  if(!selection||family||selection.tracked)return;
  selection.d=graphValue(focusProfile,selection.w);
  selection.a=graphValue(comparisonProfile,selection.w);
  if(selection.v!==null)selection.gap=selection.v-selection.d;
}
function setMesh(){
  const {z,x}=betaView;
  const valid=job=>page===2&&job.z===betaView.z&&job.x===betaView.x&&
    job.a===comparisonProfile&&job.d===focusProfile&&!drawing&&!animating;
  if(mesh&&valid(mesh))return;
  const previous=mesh;
  clearTimeout(meshTimer);mesh=null;plot.removeAttribute("aria-busy");
  if(z===1||drawing||animating||!focusProfile.full||!comparisonProfile.full){
    if(previous?.grid)updateSampleReading();
    return;
  }
  const job=mesh={x,z,a:comparisonProfile,d:focusProfile};
  if(previous?.grid&&previous.a===job.a&&previous.d===job.d){
    // Keep the last actual samples in view through a wheel or pinch gesture.
    job.grid=previous.grid;job.active=previous.active;job.other=previous.other;
  }
  const left=x-.5/z,right=x+.5/z;
  plot.setAttribute("aria-busy","true");
  // Let wheel, pinch and drag gestures settle before starting new work.
  meshTimer=setTimeout(()=>{
    if(mesh!==job||!valid(job))return;
    const points=zoomGrid(left,right,true);
    const pairs=[comparisonPotential,focusPotential].map(f=>[f,samplesFor(f)]);
    const original=new Set(signedGrid.map(o=>o.w));
    const solver=fillMesh(points,pairs);
    let paintAt=0,count=0;
    function batch(){
      if(mesh!==job||!valid(job))return;
      const end=performance.now()+6;
      let done;
      do{done=solver.next().done}while(!done&&performance.now()<end);
      if(!done){
        meshTimer=setTimeout(batch,0);
        if(end<paintAt)return;
      }
      const ready=points.filter(o=>pairs.every(([,values])=>values.has(Math.abs(o.w))));
      if(!done&&ready.length<count+8)return;
      count=ready.length;paintAt=end+75;
      const all=signedGrid.concat(ready.filter(o=>!original.has(o.w))).sort((a,b)=>a.w-b.w);
      job.grid=all;
      [job.other,job.active]=pairs.map(([,values],i)=>all.map(({w})=>({w,v:values.get(Math.abs(w))??valueAt(i?job.d:job.a,w)})));
      // After fast successive + clicks, a coarse secant may have put
      // the selected one-sided derivative outside the frame. Never move
      // a manually positioned window or follow subsequent potential edits.
      updateSampleReading();
      const aim=done&&job.aim;
      let adjusted=false;
      if(aim&&aim.view===betaView&&(!aim.selected||selection&&Math.abs(signed(selection.w)-aim.w)<1e-10)){
        const next={...betaView};
        for(const mode of [false,true]){
          const key=mode?"slope":"action";
          const y=aim.selected?selectedLevel(aim.w,mode):betaLevel(aim.w,z,mode);
          if(Math.abs(y-next[key])>.35*betaSpan(mode)/z){next[key]=y;adjusted=true}
        }
        if(adjusted)betaView=betaWindow(next);
      }
      if(done)plot.removeAttribute("aria-busy");
      drawProfiles();
      if(done)writeText("beta-status",betaDescription()+tr(" Recomputed at 97 rotation numbers."," Calcul affiné pour 97 nombres de rotation."));
      if(adjusted)save();
    }
    batch();
  },85);
}
// At high zoom a whole side of a jump can fit between the first two
// coarse samples. Supply two local secants per side until the full mesh
// is ready. Nearby reduced fractions satisfy p' q - p q' = ±1.
const liveSecants=new WeakMap();
function localSecants(pts,f){
  const u=Math.abs(signed(selection.w)),n=family.q,m=Math.round(u*n),z=Math.round(betaView.z);
  const old=liveSecants.get(f);
  if(old&&old.z===z&&old.u===u)return old.pts;
  const out=pts.slice();
  for(const k of [8,2])for(const sign of [-1,1]){
    let q=Math.max(2,Math.ceil(k*z/n));
    for(let i=0;i<n&&(m*q+sign)%n;i++)q++;
    if((m*q+sign)%n)continue;
    const p=(m*q+sign)/n,w=p/q;
    if(w<=0||w>.5||out.some(o=>o.w===w))continue;
    const r=minimum(f,p,q,q<30?64:16,q<30?180:36);
    const v=q>2&&r.displacement?refineTrace(f,w,r.displacement,true):r.v;
    out.push({w,v},{w:-w,v});
  }
  out.sort((a,b)=>a.w-b.w);
  liveSecants.set(f,{z,u,pts:out});
  return out;
}
function graphPoints(profile){
  const gridValues=mesh?.grid&&mesh.d===focusProfile&&mesh.a===comparisonProfile
    ?profile===mesh.a?mesh.other:mesh.active
    :signedGrid.map(({w},i)=>({w,v:profile.pts[Math.abs(i-grid.length+1)].v}));
  if(selection&&slopeMode&&tracking&&family?.q<=7&&betaView.z>=8&&!mesh?.grid)
    return localSecants(gridValues,profile===focusProfile?focusPotential:comparisonPotential);
  if(!selection||slopeMode||(!selection.tracked&&!family))return gridValues;
  const w=Math.abs(signed(selection.w)),v=profile===comparisonProfile?selection.a:selection.d;
  const result=gridValues.filter(p=>Math.abs(Math.abs(p.w)-w)>1e-12);
  result.push({w,v});if(w)result.push({w:-w,v});
  return result.sort((a,b)=>a.w-b.w);
}
function graphValue(profile,w){
  if(!mesh?.grid)return valueAt(profile,w);
  const x=signed(w),v=graphPoints(profile),j=v.findIndex(a=>a.w>=x);
  if(j<=0)return v[j<0?v.length-1:0].v;
  const a=v[j-1],b=v[j];
  return a.v+(b.v-a.v)*(x-a.w)/(b.w-a.w);
}
function betaWindow(state){
  if(!state||![state.z,state.x,state.action,state.slope].every(Number.isFinite)||state.z<1.001)return betaHome();
  const z=clamp(state.z,1,betaMax),limit=(1-1/z)*.5;
  const centre=(value,home,span)=>clamp(value,home-span*limit,home+span*limit);
  return {z,x:centre(state.x,0,1),action:centre(state.action,betaHome().action,betaSpan(false)),slope:centre(state.slope,0,betaSpan(true))};
}
function betaAxis(){return slopeMode?"slope":"action"}
function betaScaleText(){
  const z=betaView.z;
  return fmt(z,z>1&&z<1.1?2:1)+"×";
}
function betaControls(){
  const full=betaView.z===1;
  plot.toggleAttribute("data-zoomed",!full);
  find("beta-minus").disabled=full;
  find("beta-plus").disabled=betaView.z>=betaMax;
  find("beta-fit").disabled=full;
  writeText("beta-factor",betaScaleText());
}
function slopeSeries(profile){
  return slopes({pts:graphPoints(profile)});
}
function slopeGap(a,b){
  return a.w<0&&b.w>0||b.v-a.v>1.5*(b.w-a.w)+.004;
}
// The sampled secants lie between rotation numbers. For a free selection
// use its own abscissa and never interpolate across a break.
function derivativeAt(d,a,w,periodic){
  const k=d.findIndex(p=>p.w>w);
  const mark=i=>({v:d[i].v,u:a[i].v});
  if(k<=0)return [mark(k<0?d.length-1:0)];
  const l=d[k-1],r=d[k],at=l.hi,split=slopeGap(l,r)||slopeGap(a[k-1],a[k]);
  if((periodic||split)&&Math.abs(at-w)<1e-10){
    // A one-sided estimate belongs to its own branch, never in the gap.
    return [k-1,k].map(i=>({...mark(i),sample:split?d[i].w:w}));
  }
  const t=(w-l.w)/(r.w-l.w);
  const value=pts=>{
    const p=pts[k-1],q=pts[k];
    if(slopeGap(p,q))return w<at?p.v:q.v;
    return p.v+t*(q.v-p.v);
  };
  return [{v:value(d),u:value(a)}];
}
function writeText(id,s){const e=find(id);if(e.textContent!==s)e.textContent=s}
function actionDigits(gap){
  return gap>actionTol?clamp(1-Math.floor(Math.log10(gap)),6,12):6;
}
function betaTicks(low,high,height){
  if(betaView.z===1){
    const ticks=slopeMode?[-.1,0,.1]:height<125?[-.003,0,.002]:[-.004,-.002,0,.002];
    return {factor:1,ticks:ticks.map(y=>[y,3])};
  }
  const e=Math.floor(Math.log10(Math.max(Math.abs(low),Math.abs(high))));
  const factor=e< -2||high-low<.004?10**e:1;
  const ticks=axes(low/factor,high/factor,Math.max(3,Math.floor(height/28)));
  return {e,factor,ticks};
}
find("readings").onclick=()=>{
  const panel=find("equation");
  panel.hidden=!panel.hidden;
  find("readings").setAttribute("aria-expanded",String(!panel.hidden));
};
function readout(){
  const s=selection;
  root.toggleAttribute("data-linked",!!s);
  const other=family&&family.options.length>family.minima;
  find("best").setAttribute("aria-label",family?.minima>1?tr("Cycle through minimizers","Parcourir les orbites minimisantes"):tr("Minimizing orbit","Orbite minimisante"));
  find("paths").hidden=!family;
  find("other").hidden=!other;
  find("best").setAttribute("aria-pressed",String(!!family&&s.i>=0&&s.i<family.minima));
  find("other").setAttribute("aria-pressed",String(!!family&&s.i>=family.minima));
  find("readings").hidden=!s;
  if(!s){
    writeText("speed",tr("Choose a point","Choisir un point"));
    writeText("interpret",tr("An orbit can be selected in the phase portrait or by its rotation number.","Sélection par orbite ou par nombre de rotation."));return;
  }
  const periodic=s.period>0;
  if(!slopeMode){
    const digits=actionDigits(s.gap);
    writeText("eval","β − β₀ ≈ "+fmt(s.d,digits));
    const orbitAction=periodic
      ?tr("Selected orbit relative to free motion  ","Action moyenne de l’orbite choisie − β₀ ≈ ")
      :tr("Trace average relative to free motion  ","Action moyenne estimée − β₀ ≈ ");
    writeText("excess",s.tracked?"":s.v===null?tr("Minimum relative action","Action moyenne minimale diminuée de β₀"):orbitAction+fmt(s.v,digits));
  }
  writeText("speed","ω "+(periodic?"= ":"≈ ")+s.label);
  find("readings").setAttribute("aria-label",tr("Rotation number ","Nombre de rotation ")+s.label+tr(". Show or hide numerical values",". Afficher ou masquer les valeurs numériques"));
  let text;
  if(s.tracked){
    text=tr("Numerical approximation of the minimizing orbit at the selected rotation number.","Approximation numérique de l’orbite minimisante pour le nombre de rotation choisi.");
  }else if(!periodic){
    text=family&&family.p===0?tr("Nearly zero net rotation over 1,200 iterations.","La rotation totale est presque nulle sur 1 200 itérations."):tr("Rotation number estimated over 1,200 iterations.","Nombre de rotation estimé sur 1 200 itérations.");
    if(s.v===null)text=tr("No periodic orbit detected here.","Aucune orbite périodique détectée ici.");
  }else if(!family){
    text=tr("Period ","Période ")+s.period+tr(" · β − β₀ interpolated at this rotation."," · Valeur de β − β₀ interpolée pour ce nombre de rotation.");
  }else if(s.gap>actionTol){
    text=tr("Period ","Période ")+s.period+" · "+fmt(s.gap,actionDigits(s.gap))+tr(" above the minimum."," au-dessus du minimum.");
  }else{
    text=tr("Period ","Période ")+s.period+" · "+(family.minima>1?tr("Tied at the numerical minimum.","Plusieurs orbites atteignent le même minimum numérique."):tr("Matches the numerical minimum.","Cette orbite atteint le minimum numérique."));
  }
  writeText("interpret",text);
}
function drawProfiles(){
  if(puzzle)return;
  const follow=tracking&&selection&&!puzzle&&betaView.z>1&&(animating||tracking.moved)&&!betaPointers.size&&!betaTimer&&!betaPad;
  if(follow){
    // Leave the view still while the selected value fits. At the edge
    // follow it by the minimum shift, preserving the user's zoom.
    const {x,z}=betaView,w=signed(selection.w),axis=betaAxis(),y=selectedLevel(w,slopeMode);
    const dx=.43/z,dy=betaSpan(slopeMode)*.36/z;
    betaView=betaWindow({...betaView,x:clamp(x,w-dx,w+dx),[axis]:clamp(betaView[axis],y-dy,y+dy)});
  }
  setMesh();
  if(follow&&mesh)mesh.aim={view:betaView,w:signed(selection.w),selected:true};
  readout();
  actionPins=[];graphFocus=[];
  const {w,h,c,txt,dot,line}=setup(plot);
  betaControls();
  const {x:centre,z}=betaView,mid=betaView[betaAxis()];
  const s=selection?{...selection,w:signed(selection.w)}:null;
  if(s&&Math.abs(selection.w)>.5)s.label=fmt(s.w,4);
  const l=56,r=w-17,top=11,b=h-39;
  const dx=1/z,dy=betaSpan(slopeMode)/z;
  const left=centre-dx/2,right=centre+dx/2,low=mid-dy/2,high=mid+dy/2;
  const X=x=>l+(r-l)*(x-left)/dx,Y=y=>b-(b-top)*(y-low)/dy;
  const visibleX=x=>x>=left-1e-10&&x<=right+1e-10;
  plotDomain={l,r,top,b,left,right,low,high,dx,dy};
  function data(profile,focused){
    if(slopeMode)return slopeSeries(profile);
    return graphPoints(profile).map(({w,v:base})=>{
      const value=!puzzle&&family&&s&&Math.abs(Math.abs(w)-Math.abs(s.w))<1e-9?(focused?s.d:s.a):base;
      return {w,v:value};
    });
  }
  const a=data(comparisonProfile,false),d=data(focusProfile,true);
  plot.dataset.samples=plotGrid().filter(o=>visibleX(o.w)).length;
  const activeRamp=rotationGradient(c,X),otherRamp=rotationGradient(c,X,true);
  const focus=s&&visibleX(s.w)?X(s.w):-200;
  const xt=z===1?[-.5,-.25,0,.25,.5].map(x=>[x,2]):axes(left,right,Math.max(3,Math.floor((r-l)/43)));
  const {e,factor,ticks}=betaTicks(low,high,b-top);
  let lastLabel=-100;
  for(const [x,prec] of xt){
    line(X(x),top,X(x),b,x===0?trace:thin,x===0?.85:.6);
    const v=z!==1?fmt(x,prec):x===0?"0":Math.abs(x)===.5?fraction(2*x,2):fraction(4*x,4);
    const at=clamp(X(x),20,w-19);
    if(Math.abs(at-focus)>38&&at-lastLabel>(z===1?27:38)){
      txt(v,at,b+11,13);lastLabel=at;
    }
  }
  if(factor!==1)txt("×10⁻"+"⁰¹²³⁴⁵⁶⁷⁸⁹"[-e],l-7,9,11,ink,"right");
  for(const [y,prec] of ticks){
    const py=Y(y*factor);
    line(l,py,r,py,y===0?trace:thin,.75);
    if(factor===1||py>=22)txt(fmt(y,prec),l-7,py,12.5,muted,"right");
  }
  c.save();
  c.beginPath();c.rect(l,top,r-l,b-top);c.clip();
  const outside=[];
  function draw(pts,other){
    const f=other?comparisonPotential:focusPotential;
    const flat=f.max-f.min<1e-13;
    c.beginPath();
    let min=Infinity,max=-Infinity;
    const include=v=>{min=Math.min(v,min);max=Math.max(v,max)};
    for(let i=0;i<pts.length;i++){
      const p=pts[i],prev=pts[i-1];
      if(visibleX(p.w))include(p.v);
      if(!i||slopeMode&&!flat&&slopeGap(prev,p))c.moveTo(X(p.w),Y(p.v));
      else{
        c.lineTo(X(p.w),Y(p.v));
        if(prev.w<left&&p.w>=left)include(prev.v+(p.v-prev.v)*(left-prev.w)/(p.w-prev.w));
        if(prev.w<=right&&p.w>right)include(prev.v+(p.v-prev.v)*(right-prev.w)/(p.w-prev.w));
      }
    }
    if(z>1&&(min>high||max<low))outside.push({name:other?otherName():selectedName(),above:min>high});
    c.strokeStyle=other?otherRamp:activeRamp;c.lineWidth=other?2.55:3.1;
    c.setLineDash(other?comparisonDash():[]);c.stroke();c.setLineDash([]);
  }
  draw(d,false);draw(a,true);
  c.restore();
  c.save();c.beginPath();c.rect(l-13,top-13,r-l+26,b-top+26);c.clip();
  let reading="";
  const digits=actionDigits();
  const comparisonText=(ref,active)=>tr(" Reference "," Référence ")+fmt(ref,digits)+tr(". Active ",". Actif ")+fmt(active,digits)+".";
  if(s){
    const x=X(s.w);
    if(visibleX(s.w)){
      c.save();c.globalAlpha=.53;c.setLineDash([2,3]);
      line(x,top,x,b,orbitInk,1.1);c.restore();
    }
    if(slopeMode){
      const marks=derivativeAt(d,a,s.w,s.period);
      if(visibleX(s.w)){
        const shown=[];
        for(const {u} of marks){
          if(u>=low&&u<=high&&!shown.some(y=>Math.abs(Y(u)-y)<3)){
            square(c,x,Y(u),4.8,orbitShade(s.w,true));shown.push(Y(u));
          }
        }
        for(const {v,sample} of marks){
          if(v<low||v>high||graphFocus.some(p=>Math.abs(Y(v)-p.y)<3))continue;
          const px=sample!==undefined&&visibleX(sample)&&Math.abs(X(sample)-x)>5?X(sample):x;
          dot(px,Y(v),5.2,orbitInk,paper,1.35);
          graphFocus.push({x:px,y:Y(v)});
        }
      }
      const values=marks.map(o=>fmt(o.v,digits));
      writeText("eval","β′ − β₀′ ≈ "+values.join(" / "));
      writeText("excess",marks.length>1?tr("Left and right estimates","Estimations à gauche et à droite"):tr("Estimated derivative","Dérivée estimée"));
      reading=tr(" Estimated derivative ",marks.length>1?" Estimations à gauche et à droite, ":" Dérivée estimée, ")+values.join(tr(" and "," et "))+".";
    }else if(visibleX(s.w)){
      const y=Y(s.d),ay=Y(s.a),overlap=Math.abs(y-ay)<9;
      const pair=orbitMarks();
      if(pair.length){
        const lowIndex=pair.find(i=>i<family.minima);
        const highIndex=pair.find(i=>i>=family.minima);
        const other=family.options[highIndex];
        const otherY=other?Y(other.v):s.loop?Y(s.loop.v):-Infinity;
        const gap=y-otherY;
        if((other||s.loop)&&otherY<=b&&y>=top){
          line(x,Math.max(top,otherY),x,Math.min(y,b),orbitInk,1.6);
          if(otherY<top){
            line(x-4,top+5,x,top+1,orbitInk,1.4);line(x+4,top+5,x,top+1,orbitInk,1.4);
          }
          if(y>b){
            line(x-4,b-6,x,b-2,orbitInk,1.4);line(x+4,b-6,x,b-2,orbitInk,1.4);
          }
        }
        // Same winding p/q for both orbits. Only their actions can differ.
        // Vary the symbol sizes as they overlap, never their coordinates.
        const both=other&&otherY>=top&&y<=b;
        const nested=both?clamp((15-gap)/11,0,1):0;
        function marker(i,py,radius){
          if(py<top||py>b)return;
          actionPins.push({x,y:py,i,j:null});
          orbitGlyph(c,x,py,radius,i>=family.minima,i===s.i,nested>.7&&i===lowIndex);
        }
        if(other){
          marker(highIndex,otherY,6+3*nested);
          const delta=other.v-s.d;
          reading+=tr(" The triangle is "," Le triangle se situe à ")+fmt(delta,actionDigits(delta))+tr(" above the minimum."," au-dessus du minimum.");
        }
        marker(lowIndex,y,6-2.7*nested);
        if(s.loop){
          if(gap>15&&otherY>=top&&otherY<=b)dot(x,otherY,5.4,paper,orbitInk,2);
        }
      }else if(s.v!==null&&s.gap>1e-9&&y-Y(s.v)>9){
        const z=Math.max(top+3,Y(s.v));line(x,z,x,y,orbitInk,1.8);
        if(Y(s.v)<top+3){
          line(x-4,z+5,x,z,orbitInk,1.6);line(x+4,z+5,x,z,orbitInk,1.6);
        }else ring(c,dot,x,z,4.4);
      }
      if(!pair.length&&!overlap&&ay>=top&&ay<=b)square(c,x,ay,4.7,orbitShade(s.w,true));
      if(!pair.length&&y>=top&&y<=b){
        graphFocus.push({x,y});
        c.globalAlpha=.16;dot(x,y,11,orbitInk);c.globalAlpha=1;
        dot(x,y,6.6,paper,orbitInk,1.1);dot(x,y,5.1,orbitInk);
      }
      reading+=comparisonText(editRef?s.d:s.a,editRef?s.a:s.d);
    }
  }
  c.restore();
  // The axis doubles as the key. Its colours stay registered to the
  // graph's coordinates when panning or zooming.
  line(l,b-1,r,b-1,activeRamp,4);
  if(focus>=0)dot(focus,b-1,4.4,orbitInk,paper,1.3);
  if(focus>=0)txt(s.label,clamp(focus,24,w-24),b+11,13,focusColor,"center",650);
  if(hoverSpeed!=null&&Math.abs(X(hoverSpeed)-focus)>7){
    const x=X(hoverSpeed),rat=rational(hoverSpeed);
    line(x,top,x,b,ink,.9);
    const label=fraction(rat.p,rat.q);
    const pad=Math.max(19,label.length*3.8);
    const u=clamp(x,pad,w-pad);
    c.fillStyle=paper;c.fillRect(u-pad,top-5,2*pad,15);
    txt(label,u,top+2,13,ink);
  }
  if(hoverSpeed!=null){
    const value=(profile,series)=>slopeMode?series[closest(series,hoverSpeed)].v:graphValue(profile,hoverSpeed);
    const other=value(comparisonProfile,a),selected=value(focusProfile,d);
    const [v1,v2]=editRef?[selected,other]:[other,selected];
    c.font="500 12.5px MH Sans, Avenir Next, sans-serif";
    let left=fmt(v1,digits),right=fmt(v2,digits);
    const ref=tr("Reference ","Référence ")+left,active=tr("Active ","Actif ")+right;
    if(w>=290&&c.measureText(ref+active).width+36<w){left=ref;right=active}
    const wl=c.measureText(left).width,wr=c.measureText(right).width;
    const start=(w-wl-wr-29)/2;
    function key(x,text,focused){
      if(puzzle)line(x-4,h-9,x+4,h-9,orbitShade(hoverSpeed,!focused),2.3);
      else if(focused)dot(x,h-9,3.5,orbitShade(hoverSpeed));
      else square(c,x,h-9,3.8,orbitShade(hoverSpeed,true));
      txt(text,x+8,h-8,12.5,focused?focusColor:comparisonColor,"left",500);
    }
    key(start+3,left,editRef);
    key(start+wl+22,right,!editRef);
  }else if(outside.length){
    const labels=compact=>outside.map(({name,above})=>name+(compact?"":above?tr(" above"," au-dessus"):tr(" below"," au-dessous"))+(above?" ↑":" ↓")).join("   ·   ");
    const full=labels(false);
    c.font="400 12.5px MH Sans, Avenir Next, sans-serif";
    txt(c.measureText(full).width>w-4?labels(true):full,w/2,h-8,12.5,ink);
  }else txt(tr("Rotation number","Nombre de rotation"),(l+r)/2,h-8,14,ink);
  const styles=puzzle?"":tr(selectedName()+" is solid. "+otherName()+" is dotted. ",editRef?"La courbe de référence est en trait plein et la courbe active en pointillés. ":"La courbe active est en trait plein et la courbe de référence en pointillés. ");
  const quantity=slopeMode?tr("Estimated slope relative to free motion, β′ − β₀′. ","Estimation de la dérivée par rapport au mouvement libre, β′ − β₀′. "):tr("Minimum action relative to free motion, β − β₀. ","Action moyenne minimale par rapport au mouvement libre, β − β₀. ");
  const pick=puzzle?"":tr(" Selecting a rotation number displays the corresponding periodic orbit."," La sélection d’un nombre de rotation affiche l’orbite périodique correspondante.");
  plot.setAttribute("aria-label",quantity+styles+scaleDescription()+betaDescription()+(s?tr(" Rotation number "," Nombre de rotation ")+s.label+".":"")+reading+pick+(z>1?tr(" Drag to pan."," Déplacement du graphe par glissement."):""));
}
function selectPlot(mode){
  slopeMode=mode==="slope";updatePlotLabel();render();revealRotation();save();
}
function updatePlotLabel(){
  for(const mode of ["cost","slope"]){
    const button=find(mode);
    button.setAttribute("aria-pressed",String(mode===(slopeMode?"slope":"cost")));
    if(puzzle)button.removeAttribute("aria-keyshortcuts");
    else button.setAttribute("aria-keyshortcuts","ArrowLeft ArrowRight Escape");
  }
}
for(const m of ["cost","slope"])find(m).onclick=()=>selectPlot(m);
function betaDescription(){
  const {left,right,low,high}=plotDomain;
  const scale=betaScaleText(),digits=actionDigits();
  return tr(scale+" zoom. Rotation from ","Zoom "+scale+". Nombre de rotation de ")+fmt(left,5)+tr(" to "," à ")+fmt(right,5)+tr(". Vertical range from ",". Ordonnées de ")+fmt(low,digits)+tr(" to "," à ")+fmt(high,digits)+".";
}
function betaPoint([px,py],domain=plotDomain){
  const {l,r,b,top,dx,dy,left,high}=domain;
  const a=clamp((px-l)/(r-l),0,1),v=clamp((py-top)/(b-top),0,1);
  return {x:left+a*dx,y:high-v*dy,a,v};
}
// A button zoom should never focus on the empty space between two distant curves.
function betaLevel(x,z,mode){
  if(!mode&&family&&selection.i>=family.minima&&Math.abs(x-signed(selection.w))<1e-10)return selection.v;
  function sample(profile){
    if(!mode)return graphValue(profile,x);
    const pts=slopeSeries(profile);
    const near=pts[closest(pts,x)];
    if(Math.abs(x)<1e-10){
      const right=pts.find(a=>a.w>0).v;
      return Math.abs(right)<.42*betaSpan(true)/z?0:right;
    }
    return near.v;
  }
  const a=sample(comparisonProfile),d=sample(focusProfile);
  return Math.abs(a-d)<betaSpan(mode)*.8/z?(a+d)/2:puzzle?a:d;
}
let betaTimer=0;
function finishBetaZoom(){
  clearTimeout(betaTimer);betaTimer=0;
  if(page!==2||!plotDomain)return;
  writeText("beta-status",betaDescription());save();
}
function moveBeta(z,x,y,done=false){
  z=clamp(z,1,betaMax);
  const edge=(1-1/z)/2;
  x=clamp(x,-edge,edge);
  const other=slopeMode?"action":"slope";
  const next={...betaView,z,x,[betaAxis()]:y};
  if(z!==betaView.z||Math.abs(x-betaView.x)>1e-12)next[other]=betaLevel(x,z,!slopeMode);
  betaView=betaWindow(next);
  hoverSpeed=null;drawProfiles();
  clearTimeout(betaTimer);
  if(done)finishBetaZoom();
  else if(!betaPointers.size)betaTimer=setTimeout(finishBetaZoom,170);
}
function selectedLevel(w,mode){
  if(!mode)return selection.i>=0?selection.v:selection.d;
  const heights=derivativeAt(slopeSeries(focusProfile),slopeSeries(comparisonProfile),w,selection.period);
  const mid=betaView.slope;
  return heights.map(o=>o.v).reduce((a,b)=>Math.abs(a-mid)<Math.abs(b-mid)?a:b);
}
// Only a deliberate change of orbit may bring an off-screen marker back
// into the current zoom. Leave manual framing alone while editing or playing.
function revealRotation(){
  if(!selection||!plotDomain||betaView.z===1)return;
  const w=signed(selection.w),{left,right,low,high}=plotDomain;
  if(w>=left&&w<=right&&graphFocus.length)return;
  const y=selectedLevel(w,slopeMode);
  if(w>=left&&w<=right&&y>=low&&y<=high)return;
  moveBeta(betaView.z,w,y,true);
  if(mesh)mesh.aim={view:betaView,w,selected:true};
}
function focusBeta(target,focus,at=focus){
  const z=clamp(target,1,betaMax);
  moveBeta(z,focus.x+(.5-at.a)/z,focus.y+(at.v-.5)*betaSpan(slopeMode)/z);
}
function betaZoom(factor){
  if(!plotDomain||page!==2)return;
  const z=clamp(betaView.z*factor,1,betaMax);
  if(z===betaView.z)return;
  let x=betaView.x,y=betaView[betaAxis()],aim=false;
  if(factor>1){
    const focus=selection?signed(selection.w):x;
    if(focus>=plotDomain.left-1e-10&&focus<=plotDomain.right+1e-10){
      const target=betaLevel(focus,z,slopeMode);
      if(betaView.z===1||Math.abs(target-y)<=plotDomain.dy/2||Math.abs(x-focus)<1e-10){x=focus;y=target;aim=true}
    }
  }
  moveBeta(z,x,y,true);
  if(aim&&mesh)mesh.aim={view:betaView,w:x};
}
find("beta-plus").onclick=()=>betaZoom(2);
find("beta-minus").onclick=()=>betaZoom(.5);
find("beta-fit").onclick=()=>moveBeta(1,0,0,true);
plot.addEventListener("dblclick",e=>{
  e.preventDefault();cancelPick();
  if(betaView.z>1)find("beta-fit").click();
});
find("beta-head").addEventListener("keydown",e=>{
  if(!plotDomain||e.ctrlKey||e.altKey||e.metaKey)return;
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(move&&betaView.z>1&&find("beta-zoom").contains(e.target)){
    moveBeta(betaView.z,betaView.x+move[0]*plotDomain.dx*.15,betaView[betaAxis()]+move[1]*plotDomain.dy*.15);
  }else if(e.key==="+"||e.key==="=")betaZoom(2);
  else if(e.key==="-")betaZoom(.5);
  else if(e.key==="0")find("beta-fit").click();
  else return;
  e.preventDefault();
});
plot.addEventListener("wheel",e=>{
  if(!plotDomain||!(e.ctrlKey||e.metaKey||e.altKey))return;
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?200:1);
  focusBeta(betaView.z*Math.exp(-clamp(delta*.009,-.8,.8)),betaPoint(local(e,plot)));
},{passive:false});
let betaPad=null;
plot.addEventListener("gesturestart",e=>{
  if(!plotDomain)return;
  e.preventDefault();
  betaPad=betaPointers.size>1?null:{z:betaView.z,focus:betaPoint(gesturePoint(e,plot))};
},{passive:false});
plot.addEventListener("gesturechange",e=>{
  if(!plotDomain)return;
  e.preventDefault();
  if(!betaPad||betaPointers.size>1||!Number.isFinite(e.scale))return;
  focusBeta(betaPad.z*e.scale,betaPad.focus);
},{passive:false});
plot.addEventListener("gestureend",e=>{
  if(!plotDomain)return;
  e.preventDefault();
  if(betaPad){betaPad=null;finishBetaZoom()}
},{passive:false});
function speedAt(e){
  const {l,r,left,right,dx}=plotDomain;
  const u=betaPoint(local(e,plot)).x;
  const inRange=w=>w>=left-1e-10&&w<=right+1e-10;
  if(!e.shiftKey){
    const v=[-.5,-1/3,-.25,0,.25,1/3,.5].find(w=>inRange(w)&&Math.abs(u-w)<Math.min(.04,dx*(e.pointerType==="touch"?10:5)/(r-l)));
    if(v!==undefined)return v;
  }
  const visible=plotGrid().filter(p=>inRange(p.w));
  return visible.length?visible[closest(visible,u)].w:rational(u).w;
}
const betaPointers=new Map();
function actionTarget(x,y,touch){
  const hit=closestMark(actionPins,x,y,touch);
  // When the symbols form one target, a tap switches extrema at this ω.
  if(hit&&actionPins.length===2&&Math.abs(actionPins[0].y-actionPins[1].y)<(touch?14:6))
    return actionPins.find(p=>p.i!==selection.i);
  return hit;
}
let betaGesture=null;
function startBetaGesture(blockTap=false){
  const [a,b]=betaPointers.values();
  plot.removeAttribute("data-panning");
  if(!a){betaGesture=null;return}
  const g=betaGesture={a,view:betaView,box:plotDomain,blockTap,moved:false};
  if(b){
    betaPad=null;g.blockTap=true;
    g.length=Math.max(5,Math.hypot(a[0]-b[0],a[1]-b[1]));
    g.focus=betaPoint([(a[0]+b[0])/2,(a[1]+b[1])/2]);
  }
}
function cancelBetaGesture(){
  cancelPick();
  clearTimeout(betaTimer);clearTimeout(meshTimer);mesh=null;
  betaPointers.clear();betaPad=null;hoverSpeed=null;plot.removeAttribute("data-targeted");startBetaGesture();
}
plot.addEventListener("pointerdown",e=>{
  if(!plotDomain||e.button!==0||betaPointers.size>=2)return;
  e.preventDefault();
  plot.setPointerCapture(e.pointerId);
  betaPointers.set(e.pointerId,local(e,plot));
  clearTimeout(betaTimer);startBetaGesture();
  if(hoverSpeed!==null){hoverSpeed=null;drawProfiles()}
});
plot.addEventListener("pointermove",e=>{
  if(!plotDomain||page!==2)return;
  if(!betaPointers.has(e.pointerId)){
    if(betaPointers.size||e.pointerType==="touch")return;
    const [x,y]=local(e,plot),{l,r,top,b}=plotDomain;
    const pin=!e.shiftKey&&closestMark(actionPins,x,y,false);
    plot.toggleAttribute("data-targeted",!!pin);
    const w=pin?signed(selection.w):x<l-4||x>r+4||y<top-4||y>b+4?null:speedAt(e);
    if(w!==hoverSpeed){hoverSpeed=w;drawProfiles()}
    return;
  }
  betaPointers.set(e.pointerId,local(e,plot));
  const g=betaGesture,[a,b]=betaPointers.values();
  if(b){
    const at=betaPoint([(a[0]+b[0])/2,(a[1]+b[1])/2],g.box);
    focusBeta(g.view.z*Math.hypot(a[0]-b[0],a[1]-b[1])/g.length,g.focus,at);
    return;
  }
  const dx=a[0]-g.a[0],dy=a[1]-g.a[1];
  if(Math.hypot(dx,dy)>4)g.moved=true;
  if(!g.moved)return;
  if(g.view.z>1){
    plot.setAttribute("data-panning","");
    moveBeta(g.view.z,g.view.x-dx*g.box.dx/(g.box.r-g.box.l),g.view[betaAxis()]+dy*g.box.dy/(g.box.b-g.box.top));
  }else if(!g.blockTap&&!puzzle){
    const w=speedAt(e);if(w!==pinned)pickCycle(w,0,0,true);
  }
});
plot.addEventListener("pointerleave",()=>{
  if(hoverSpeed===null)return;
  hoverSpeed=null;if(page===2)drawProfiles();
});
for(const name of ["pointerup","pointercancel","lostpointercapture"])plot.addEventListener(name,e=>{
  if(!betaPointers.has(e.pointerId))return;
  const g=betaGesture;
  const pick=name==="pointerup"&&betaPointers.size===1&&!g.blockTap&&(!g.moved||g.view.z===1);
  betaPointers.delete(e.pointerId);startBetaGesture(true);
  if(pick&&puzzle&&!g.moved)plotTap(e,g.view.z);
  else if(pick&&!puzzle){
    const [x,y]=local(e,plot);
    const hit=!g.moved&&!e.shiftKey&&actionTarget(x,y,e.pointerType==="touch");
    const w=hit?family.p/family.q:speedAt(e);
    plotTap(e,g.view.z,()=>hit?pickCycle(w,hit.i,hit.j):pickCycle(w,0,0,true));
  }else if(!betaPointers.size)finishBetaZoom();
});
find("quantities").addEventListener("keydown",e=>{
  if(puzzle)return;
  if(e.key==="Escape"){traceButton.click();return}
  if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
  const w=signed(selection?.w??betaView.x);
  const points=plotGrid(),k=closest(points,signed(w))+(e.key==="ArrowLeft"?-1:1);
  const next=points[clamp(k,0,points.length-1)].w;
  if(betaView.z>1&&(next<plotDomain.left||next>plotDomain.right))moveBeta(betaView.z,next,betaLevel(next,betaView.z,slopeMode));
  e.preventDefault();pickCycle(around(w)+next,0,0,true);
});

function challengeIntro(){
  if(root.hasAttribute("data-won"))return tr("The hidden potential is shown in green for comparison.","Le potentiel caché apparaît en vert pour la comparaison.");
  if(puzzle.cleared)return tr("The reference potential is shown in green dashes.","Le potentiel de référence apparaît en tirets verts.");
  if(puzzle.hint)return tr("The dashed arc reveals part of the hidden potential.","L’arc en pointillés révèle une partie du potentiel caché.");
  return [
    "",
    tr("Two heights to find, at ¼ and ½. The other half follows by symmetry.","Deux hauteurs à retrouver, en ¼ et en ½. L’autre moitié se dessine par symétrie."),
    "",
    tr("Four heights to find. The phase portrait gives a clue to the location of the wells.","Quatre hauteurs à retrouver. Le portrait de phase donne un indice sur la position des creux."),
    tr("Five heights to recover a hidden Suris potential.","Cinq hauteurs à retrouver pour reconstituer un potentiel de Suris.")
  ][puzzle.level-1];
}
let celebration=0,allowCelebration=false;
function stopCelebration(){
  cancelAnimationFrame(celebration);celebration=0;
  root.removeAttribute("data-celebrating");find("celebrate").hidden=true;
}
function celebrate(){
  // The graph can still be in view when its toolbar is just off screen.
  const next=find("advance");
  requestAnimationFrame(()=>{
    if(!puzzle?.cleared||!next.getClientRects().length)return;
    const box=next.getBoundingClientRect();
    if(box.top<0||box.bottom>window.innerHeight){
      next.scrollIntoView({block:"nearest",behavior:reduce.matches?"instant":"smooth"});
    }
  });
  if(reduce.matches)return;
  stopCelebration();root.setAttribute("data-celebrating","");
  const layer=find("celebrate");layer.hidden=false;
  const {w,h,c}=setup(layer),start=performance.now();
  const nodes=anchors().slice(1,puzzle.level+1);
  const origins=(nodes.length?nodes:[.5]).filter((_,i)=>i%Math.max(1,Math.ceil(nodes.length/5))===0).map(u=>[
    wBox.l+(wBox.r-wBox.l)*u,
    clamp((wBox.top+wBox.b)/2-(wBox.b-wBox.top)*focusPotential.V(u)/(2*wBox.limit),7,h-47)
  ]);
  function burst(now){
    if(reduce.matches||!puzzle||now-start>1250+(origins.length-1)*145){stopCelebration();return}
    c.clearRect(0,0,w,h);
    origins.forEach(([x,y],j)=>{
      const u=(now-start-j*145)/1250;
      if(u<0||u>=1)return;
      const radius=Math.min(68,w*.165),r=1-(1-u)**3;
      c.save();c.translate(x,y);
      c.globalAlpha=(1-u)**2;
      c.strokeStyle=comparisonColor;c.lineWidth=1.5;
      const ring=10+r*radius*.68;
      c.beginPath();c.ellipse(0,0,ring,Math.min(ring,y-1,h-y-40),0,0,tau);c.stroke();
      for(let k=0;k<15;k++){
        const a=tau*k/15+j*.85+.42*u;
        const dist=10+r*radius*(.54+.46*((7*k+3*j)%13)/12);
        const dy=dist*Math.sin(a)+u*u*15;
        const room=dy<0?y-4:h-y-42;
        c.save();c.translate(dist*Math.cos(a),room*Math.tanh(dy/room));
        c.rotate(a+u*3);c.globalAlpha=Math.min(1,3*(1-u))*Math.min(1,u*22);
        c.fillStyle=k%2?focusColor:comparisonColor;
        const size=(k%3?2.2:5.1)*(1-.48*u);
        c.beginPath();
        if(k%3)c.arc(0,0,size,0,tau);
        else for(let i=0;i<8;i++){
          const s=i%2?size*.34:size;c.lineTo(s*Math.cos(i*tau/8),s*Math.sin(i*tau/8));
        }
        c.fill();c.restore();
      }
      c.restore();
    });
    celebration=requestAnimationFrame(burst);
  }
  celebration=requestAnimationFrame(burst);
}
function challengeFeedback(){
  const {gap}=targetGap(),wasWon=root.hasAttribute("data-won");
  const near=insideBand(gap),won=near&&(!drawing||wasWon);
  drawGamePhase();
  drawGameBeta();
  if(won&&!drawing&&!puzzle.cleared){
    puzzle.cleared=true;puzzle.hint=false;
    ui();drawWave();
  }
  const final=puzzle.level===lastLevel;
  const message=won?(final?tr("All five solved!","Défi réussi !"):tr("Level ","Niveau ")+puzzle.level+tr(" solved!"," réussi !")):"";
  root.toggleAttribute("data-cleared",!!puzzle.cleared);
  stepsRow.forEach((el,i)=>el.className=i<puzzle.level-1||i===puzzle.level-1&&puzzle.cleared?"complete":i===puzzle.level-1?"current":"");
  writeText("advance",final?tr("Play again","Rejouer"):tr("Next level →","Niveau suivant →"));
  find("advance").disabled=!puzzle.cleared;
  writeText("verdict",message);
  if(!drawing){
    const next=final?tr(" Play again is available."," Nouvelle partie disponible."):tr(" Next level is available."," Niveau suivant disponible.");
    writeText("status",won?message+next:"");
  }
  root.toggleAttribute("data-won",won);
  if(won&&!wasWon&&allowCelebration)celebrate();
  if(!won&&celebration)stopCelebration();
}
function explainView(){
  if(puzzle){
    challengeFeedback();
    if(!drawing)writeText("intro",challengeIntro());
  }else if(page===2){
    writeText("intro",selection?.loop
      ?tr("The open circle follows the selected oscillation. The filled circle marks a minimizer.","Le cercle vide suit l’oscillation choisie. Le cercle plein indique une orbite minimisante.")
      :family&&selection.i>=family.minima
      ?tr("The triangle marks the highest average action found for this period and rotation number.","Le triangle indique la plus grande action moyenne trouvée à période et nombre de rotation fixés.")
      :tracking
      ?tr("The animation follows a minimizing orbit at fixed rotation number.","L’animation suit une orbite minimisante à nombre de rotation fixé.")
      :!animating&&focusPotential.max===0&&focusPotential.min===0
      ?tr("Without kicks, the velocity stays constant and β coincides with β₀.","Sans impulsion, la vitesse reste constante et β coïncide avec β₀.")
      :slopeMode
        ?tr("A jump may indicate a point where β is not differentiable.","Un saut peut signaler un point où β n’est pas différentiable.")
        :family?.p===0&&selection?.i>=0
          ?tr("At zero average angular velocity, the least average action is β(0) = min V.","À vitesse moyenne de rotation nulle, l’action moyenne minimale vaut β(0) = min V.")
          :tr("For a given average angular velocity ω, the least possible average action is β(ω).","La plus petite action moyenne d’une orbite de nombre de rotation ω est β(ω)."));
  }
}
function pct(el){el.style.setProperty("--pct",100*(+el.value-Number(el.min))/(+el.max-Number(el.min))+"%")}
function positions(){
  find("xnum").textContent=fmt(x0,coordDigits());
  find("ynum").textContent=(y0>.000005?"+":"")+fmt(y0,coordDigits());
  bob.setAttribute("aria-label",tr("Drag and release the pendulum to launch it. Initial angular position x ","Un glissement suivi d’un lâcher lance le pendule. Position angulaire initiale x ")+fmt(x0,coordDigits())+tr(", relative velocity y ",", vitesse relative y ")+fmt(y0,coordDigits())+".");
}
function syncPreset(){
  if(puzzle)return;
  const menu=find("preset");
  // In II the menu edits one endpoint, even during the deformation.
  const selected=(page===1?focusPotential.preset:matchPreset(selectedDrawing())?.id)||"custom";
  if(menu.value!==selected)menu.value=selected;
  const name=page===1?tr("Potential preset","Choix du potentiel"):editRef
    ?tr("Reference potential preset","Choix du potentiel de référence")
    :tr("Active potential preset","Choix du potentiel actif");
  if(menu.getAttribute("aria-label")!==name)menu.setAttribute("aria-label",name);
}
function amount(){
  root.toggleAttribute("data-edit-ref",editRef);
  find("edit-ref").setAttribute("aria-pressed",String(editRef));
  find("edit-active").setAttribute("aria-pressed",String(!editRef));
  find("equation").setAttribute("aria-label",tr(selectedName()+" values relative to free motion","Écarts par rapport au mouvement libre pour le potentiel "+(editRef?"de référence":"actif")));
  sweep.value=t;pct(sweep);
  sweep.setAttribute("aria-valuetext",Math.round(t)+tr("% from Reference to Active"," % de la référence vers le potentiel actif"));
  find("undo").hidden=!!puzzle||!history.length;
  if(page===2){
    syncPreset();
    sweep.disabled=cycle.disabled=eq(ref,goal);
    writeText("example",tr("Load example","Charger l’exemple"));
    find("example").hidden=initial()||!!puzzle;
  }
}
function ui(){
  root.dataset.view=String(page);
  root.toggleAttribute("data-puzzle",!!puzzle);
  if(puzzle){
    cancelRefinement();clearTimeout(refineZoom);
    frozenBox=null;scaleCam=null;tintStops=rotationStops;
  }
  if(!puzzle){root.removeAttribute("data-won");stopCelebration()}
  configureLevel();
  find("return").setAttribute("aria-pressed",String(!!puzzle?.hint));
  writeText("return",puzzle?.hint?tr("Hide hint","Masquer l’indice"):tr("Hint","Indice"));
  find("puzzle").hidden=!puzzle;
  find("key").setAttribute("aria-label",puzzle?tr("Potentials","Potentiels"):tr("Choose a potential to edit","Choisir le potentiel à modifier"));
  find("key").querySelector("span.reference").toggleAttribute("data-hidden",!!concealing());
  tabs.forEach(el=>{if((puzzle?3:page)===+el.dataset.view)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current")});
  find("title").innerHTML=page===1?tr("From the pendulum to the standard map","Du pendule à l’application standard"):puzzle?tr("The hidden potential","Le potentiel caché"):tr("Mather’s <var>β</var>-function","La fonction <var>β</var> de Mather");
  find("kac").hidden=!puzzle;
  find("rules").hidden=!puzzle;
  find("notes").hidden=page!==1;
  find("beta-notes").hidden=page!==2||!!puzzle;
  writeText("vtitle",page===2?tr("Potential","Potentiel"):editRef?tr("Draw the reference potential","Dessiner le potentiel de référence"):tr("Draw the potential","Dessiner le potentiel"));
  updatePlotLabel();
  positions();amount();
}
function render(){if(!root.clientWidth)return;readColors();drawSeal();if(!puzzle)adaptRotationScale();
  if(page===2){
    if(!focusProfile)calculate(true);
    resolveSelection();
    const pt=selection?.loop?.points[0]??{x:x0,y:y0};
    if(tracking&&cam.z>1&&phaseBox&&!pointers.size&&!frozenBox&&
        (animating||tracking.moved)&&!inside(pt.x,pt.y,phaseBox)){
      const centreX=mapX(pt.x,phaseBox)<=1?cam.x:pt.x;
      cam=camera(cam.z,centreX,pt.y,Math.max(cam.span,Math.abs(pt.y)*1.02));
      adaptRotationScale();
    }
    chooseInk(selection?.w??0);drawWave();
    if(puzzle){actionPins=[];graphFocus=[];plotDomain=null}
    else drawProfiles();
    if(tracking)tracking.moved=false;
    if(!puzzle)livePortrait();
  }else{
    chooseInk(pendulumSpeed);motionLabels();pendulum();drawWave();livePortrait();
  }
  explainView();
}
function clearCycle(paused=false){
  cyclePaused=paused;
  if(!paused)resumeDirection=1;
  animating=false;cancelAnimationFrame(cycleFrame);cycle.classList.remove("running");cycle.textContent=tr("Animate","Animer");clearTimeout(refine);
}
function translate(){
  writeText("beta-status","");writeText("status","");
  playbackLabel();
  cycle.textContent=animating?"Pause":cyclePaused?tr("Resume","Reprendre"):tr("Animate","Animer");
  ui();render();
}
function refresh(full=true){
  updateFunctions();
  if(tracking&&page===2&&!puzzle)tracking.moved=true;
  else rewind();
  calculate(full);amount();render();
}
function changed(full){
  clearTimeout(refine);allowCelebration=!!puzzle&&full;
  try{refresh(full)}finally{allowCelebration=false}
  if(!full&&page===2&&!animating&&!drawing)refine=setTimeout(()=>{if(page===2){calculate(true);render()}},180);
}
function snapshot(){
  return {version:15,...(puzzle?{gameVersion:4}:{}),speed:pinned,...(tracking?{fixedRotation:tracking.w,orbitAngle:tracking.angle,maximum:tracking.high,oscillation:tracking.seed}:{}),choice:chosen,stop:chosenStop,view:page,restExample,editRef,challenge:!!puzzle,level:puzzle?.level??0,cleared:!!puzzle?.cleared,slope:slopeMode,position:x0,velocity:y0,amount:t,highlight:markOrbit,zoom:cam.z,center:[cam.x,cam.y],span:cam.span,betaView};
}
function save(){
  // Avoid saving insignificant spline roundoff in several copies of a drawing.
  const snapshotData={modelContent:snapshot(),privateContent:{ref,goal,scale,puzzle,envelopes,storedChallenge:puzzle?null:storedChallenge}};
  const compact=JSON.parse(JSON.stringify(snapshotData,(_,v)=>Array.isArray(v)&&v.length===N?v.map(x=>Math.round(x*1e16)/1e16):v));
  setStandard(compact);
}
function remember(start=null){
  // Suris drawings are immutable. Retain their analytic kick across undo.
  const copy=h=>customSuris.has(h)?h:h.slice();
  history.push({ref:copy(ref),goal:copy(goal),editRef,t,envelopes,start});if(history.length>35)history.shift();
}
// Recognise games saved under the former version key.
const gameVersion=m=>m?.gameVersion??m?.jetGame;
function restore(data,local=false){
  const m=data?.modelContent,p=data?.privateContent;
  if(m?.version!==15||!p||![1,2].includes(m.view)||!Number.isFinite(m.position)||m.position<0||m.position>1||!Number.isFinite(m.velocity)||Math.abs(m.velocity)>50||!Number.isFinite(m.amount)||m.amount<0||m.amount>100)return;
  if(m.challenge&&![1,2,3,4].includes(gameVersion(m))){
    const original=p.puzzle?.before;
    if(original?.modelContent?.version===15&&!original.modelContent.challenge)restore(original,true);
    enterChallenge(true);return;
  }
  const level=m.challenge?m.level:0;
  if(m.challenge&&(!Number.isInteger(level)||level<1||level>lastLevel||p.puzzle?.before?.modelContent?.version!==15||m.view!==2||m.amount!==100))return;
  if(level&&(gameVersion(m)<3||level===5&&gameVersion(m)<4)){
    restore(p.puzzle.before,true);
    enterChallenge(true,level);return;
  }
  const valid=validPotential;
  if(![p.ref,p.goal].every(valid))return;
  envelopes=readEnvelopes(p.envelopes,level);
  if(JSON.stringify(snapshot())===JSON.stringify(m)&&eq(p.ref,ref)&&eq(p.goal,goal)&&puzzle?.hint===p.puzzle?.hint){render();return}
  if(!Number.isFinite(m.zoom)||!Array.isArray(m.center)||m.center.length!==2||!m.center.every(Number.isFinite)||!Number.isFinite(m.span)||m.span<extent||m.span>50)return;
  if(!local)storedChallenge=[1,2,3,4].includes(gameVersion(p.storedChallenge?.modelContent))?p.storedChallenge:null;
  cancelBetaGesture();betaView=betaWindow(m.betaView);
  cam=camera(m.zoom,m.center[0],m.center[1],m.span);
  displayedPair=null;
  clearCycle();page=m.view;pinned=!level&&Number.isFinite(m.speed)?clamp(m.speed,-49,49):null;chosen=Number.isInteger(m.choice)?clamp(m.choice,0,50):0;chosenStop=Number.isInteger(m.stop)?clamp(m.stop,0,largestPeriod-1):0;slopeMode=m.slope===true;updatePlotLabel();x0=m.position;y0=m.velocity;markOrbit=!level&&!!m.highlight;
  editRef=!level&&m.editRef===true;
  const bound=U*gameScale(level);
  const restoreCurve=h=>level?gameDrawing(Array.from({length:level},(_,i)=>clamp(h[N*(i+1)/(2*level)],-bound,bound))):h.slice();
  t=savedAmount(m);ref=restoreCurve(p.ref);goal=restoreCurve(p.goal);history=[];
  puzzle=level?{before:p.puzzle.before,hint:!m.cleared&&Number.isInteger(p.puzzle.hint)&&p.puzzle.hint>=1&&p.puzzle.hint<=level?p.puzzle.hint:false,level,cleared:!!m.cleared}:null;
  tracking=null;
  if(!puzzle&&page===2&&Number.isFinite(m.fixedRotation)){
    trackRotation(m.fixedRotation,Number.isFinite(m.orbitAngle)?clamp(m.orbitAngle,0,1):x0);
    if(tracking&&m.maximum===true)tracking.high=true;
    const a=m.oscillation;
    if(tracking&&Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&a[0]>=0&&a[0]<=1&&Math.abs(a[1])<=50&&a[2]>=1e-13)tracking.seed=a;
  }
  restExample=!!m.restExample&&!puzzle&&page===2&&pinned===0;
  scale=Math.max(.3,Math.abs(y0),Number.isFinite(p.scale)?Math.min(50,p.scale):0);
  updateFunctions();rewind();ui();render();
}
function playbackLabel(){
  if(page===1&&focusPotential)motionLabels();
  play.classList.toggle("running",series);
  play.textContent=series?"Pause":(elapsed||count)?tr("Resume","Reprendre"):tr("Play","Lecture");
}
function freeze(){
  // Keep the exact position within the flight, including an unfinished fade.
  playbackHolds.clear();
  series=false;
  cancelAnimationFrame(frame);playbackLabel();
}
// Keep Play on while editing. A second touch may start another gesture,
// so restart the clock only when the last surface has been released.
function holdPlayback(surface){
  if(page!==1||!series)return;
  playbackHolds.add(surface);
  cancelAnimationFrame(frame);
}
function releasePlayback(surface){
  if(playbackHolds.delete(surface)&&!playbackHolds.size&&series&&page===1)runClock();
}
function pageSelect(n,{followOrbit=false}={}){
  if(n===(puzzle?3:page)||drawing||pendingMark||drag)return;
  lastHover=hoverTool=lastTap=null;editor.dataset.tool="";
  clearCycle();freeze();
  cancelBetaGesture();
  if(n===3){enterChallenge();save();return}
  if(puzzle){
    storedChallenge={modelContent:snapshot(),privateContent:{ref,goal,scale,envelopes},hint:puzzle.hint};
    challengeHistory=history;
    restore(puzzle.before,true);history=savedHistory;
  }
  if(n===1&&restExample){
    // The automatic illustration belongs to II. Keep a moving pendulum in I.
    restExample=false;pinned=null;chosen=chosenStop=0;x0=opening.x;y0=opening.y;cam=home();
  }else if(n===2&&page===1&&followOrbit){
    markOrbit=true;
  }else if(n===2&&page===1&&inExample()&&cam.z===1){
    showRestExample();
  }
  page=n;
  if(page===1)tracking=null;
  if(page===1||pinned===null)rewind();ui();if(page===2)calculate(true);render();save();
}
function tick(now){
  if(!series)return;
  const dt=clamp((now-baseTime)/unitMs,0,.24);
  const step=count,wasFading=previousKick&&!reduce.matches&&elapsed<fadeTime;
  const wasPulsing=!reduce.matches&&elapsed<.58;
  baseTime=now;
  if(dt>0)advanceMotion(dt);
  pendulum();
  if(count!==step||wasFading)drawWave(true);
  if(count!==step||wasPulsing)livePortrait();
  if(series)frame=requestAnimationFrame(tick);
}
function startSeries(){
  if(series){freeze();return}
  if(page!==1||drag||drawing||pointers.size)return;
  series=true;playbackLabel();
  runClock();
}
function runClock(){
  cancelAnimationFrame(frame);
  baseTime=performance.now();
  frame=requestAnimationFrame(tick);
}
function changeStart(x,y,r=scale,fromPlot=false){
  tracking=null;restExample=false;pinned=null;chosen=chosenStop=0;
  const precision=1e10;
  if(x!==x0)x0=clamp(Math.round(x*precision)/precision,0,1);
  if(y!==y0)y0=Math.round(y*precision)/precision;
  if(!fromPlot&&cam.z>1&&phaseBox&&!inside(x0,y0,phaseBox))cam=camera(cam.z,x0,y0,Math.max(cam.span,Math.abs(y0)));
  scale=Math.max(.3,r,Math.abs(y0));
  rewind();positions();render();
  if(animating)beginTracking();
}
function animateSweep(){
  if(animating){clearCycle(true);cycle.textContent=tr("Resume","Reprendre");changed(true);save();return}
  beginTracking();
  clearTimeout(refine);animating=true;cycle.classList.add("running");cycle.textContent="Pause";
  render();
  const phase=resumeDirection*Math.acos(clamp(1-.02*t,-1,1));
  const precision=initial()?100:1;
  const started=performance.now();
  function animate(now){
    if(!animating)return;
    const u=Math.max(0,(now-started)/(reduce.matches?12800:8800))%1;
    const angle=phase+u*tau;
    const target=Math.round(precision*50*(1-Math.cos(angle)))/precision;
    resumeDirection=Math.sin(angle)>=0?1:-1;
    if(t!==target){t=target;changed(false)}
    cycleFrame=requestAnimationFrame(animate);
  }
  cycleFrame=requestAnimationFrame(animate);
}
function local(e,el){
  const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];
}
function sampleCurve(){
  return focusPotential.h.slice()
}
function storeDrawing(values){
  if(editRef)ref=values;
  else goal=values;
}
function newEdit(unpin=false){
  clearCycle();
  // Reshaping the potential starts a new orbit at the visible position
  // with the velocity of the current flight. Keep a locked orbit in II.
  if(page===1&&(unpin||pinned===null&&(count||elapsed))){
    const {at,speed}=flightState();
    remember({x0,y0,scale,cam,pinned,chosen,chosenStop,at,speed});
    pinned=tracking=null;chosen=chosenStop=0;
    x0=at;y0=speed;
    if(cam.z>1&&phaseBox&&!inside(x0,y0,phaseBox))cam=camera(cam.z,x0,y0,Math.max(cam.span,Math.abs(y0)));
    positions();
  }else remember();
  if(!puzzle&&t!==endpoint())storeDrawing(sampleCurve());
  t=endpoint();
}
// Distances on the periodic domain in the same units as the brush radius.
const arcDistance=(a,b)=>Math.min(Math.abs(a-b),N-Math.abs(a-b))*brushGrid/N;
const brushRadius=7.6;
const falloff=d=>d>=brushRadius?0:.5+.5*Math.cos(Math.PI*d/brushRadius);
const cardinal=spline(Array.from({length:N},(_,i)=>Number(i===0)));
// The handles are an editing aid only. The dynamics, action solver and
// portrait all use the same periodic C² interpolant, including local knots.
const ordered=(l,x,r)=>l<x&&x<r;
// Brush width and close-handle corrections are measured in angular units,
// independently of the resolution used to sample a wave.
const brushGrid=120;
function hasDiamond(l,r,width){
  // Leave the squares as the only targets where a diamond would overlap.
  return (r-l)*width>=20 && r-l>=4/brushGrid;
}
// In the game one square controls each sampled height in (0, 1/2].
// The reflected half is drawn without duplicate controls.
const lockedSquare=i=>puzzle&&(i===0||i>puzzle.level);
function defaultPoints(level){
  return level?Array.from({length:2*level+1},(_,i)=>i/(2*level)):[0,.25,.5,.75,1];
}
function readEnvelopes(saved,level=0){
  if(level)return [defaultPoints(level),defaultPoints(level)];
  return [0,1].map(i=>{
    const a=saved?.[i],fallback=defaultPoints(0);
    return Array.isArray(a)&&a.length>=2&&a[0]===0&&a.at(-1)===1&&
      a.every((u,j)=>Number.isFinite(u)&&(!j||u>a[j-1]))?a:fallback;
  });
}
// Cardinal cosine interpolation at j/(2n). Every handle stays exactly
// at its chosen height, including when a neighbouring handle moves.
const gameBases=new Map();
function gameDrawing(heights){
  const n=heights.length,stride=N/(2*n),scale=gameScale(n);
  if(!heights.some(Boolean))return zeroPotential();
  // Reconstruct the analytic Suris family from two samples and apply the
  // other three as independent corrections. No target data enter the fit.
  const baseline=n===5?surisDrawing(heights[0],heights[4],.1,3):zeroPotential();
  const delta=heights.map((v,j)=>v-baseline[(j+1)*stride]);
  if(n===5&&delta.every(d=>Math.abs(d)<1e-13))return baseline;
  if(!gameBases.has(n)){
    const basis=heights.map((_,j)=>Float64Array.from({length:N/2+1},(_,k)=>{
      const x=tau*k/N,y=Math.PI*(j+1)/n;
      let v=1+Math.cos(n*x)*Math.cos(n*y);
      for(let m=1;m<n;m++)v+=2*Math.cos(m*x)*Math.cos(m*y);
      return v/(j===n-1?2*n:n);
    }));
    gameBases.set(n,basis);
  }
  const basis=gameBases.get(n),h=zeroPotential();
  for(let k=1;k<=N/2;k++){
    let v=baseline[k];
    for(let j=0;j<n;j++)v+=delta[j]*basis[j][k];
    // Ease only overshoots between samples into the graph's margin.
    if(Math.abs(v)>scale*U)v=Math.sign(v)*scale*(U+.0004*Math.tanh((Math.abs(v)/scale-U)/.0004));
    h[k]=h[N-k]=k%stride===0?heights[k/stride-1]:v;
  }
  return h;
}
let envelopes=readEnvelopes(),hoverTool=null,lastTap=null;
const anchors=()=>envelopes[Number(editRef)];
function setAnchors(points){
  envelopes=envelopes.slice();envelopes[Number(editRef)]=points;
}
const envelope=find("envelope");
const command=/Mac|iPhone|iPad/.test(navigator.platform)?"⌘":"Ctrl";
const modified=e=>e.metaKey||e.ctrlKey;
const resetHint=()=>matchMedia("(pointer:coarse)").matches
  ?tr("Double-tap to reset","Double-clic pour réinitialiser")
  :tr("Double-click to reset","Double-clic pour réinitialiser");
function gestureLabel(tool){
  if(!tool&&lastTap?.touch&&lastTap.kind==="shape"&&lastTap.points===anchors())return resetHint();
  if(tool?.kind==="orbit")return tool.hit.i<family?.minima?tr("Minimizing orbit","Orbite minimisante"):tr("Maximizing orbit","Orbite maximisante");
  if(tool?.kind==="remove")return tr("Click to remove","Clic pour supprimer");
  if(tool?.kind==="move"&&puzzle)return tr("Height ","Hauteur ")+tool.i+" / "+puzzle.level;
  if(tool?.kind==="move"&&tool.i&&!drawing)return moveHint();
  if(tool?.kind==="shape"){
    if(tool.name)return tool.name;
    const points=anchors(),i=segmentIndex(points,tool.i);
    const s=segmentSpec({base:focusPotential.h,initial:focusPotential,points,i});
    const label=s.start?segmentName(s,s.start):tr("↑ Waves  ↓ Triangles","↑ Ondes  ↓ Triangles");
    return label+" · "+resetHint();
  }
  return "";
}
function moveHint(){
  return matchMedia("(pointer:coarse)").matches
    ?tr("Double-tap to remove","Double-clic pour supprimer")
    :command+tr(" + click to remove"," + clic pour supprimer");
}
// The help panel is a sibling of the canvas, outside its drawing gestures.
const drawInfo=find("draw-info"),infoButton=find("info-button"),commands=find("draw-commands");
function drawingHelp(open,input="mouse"){
  if(open){
    const touch=input==="touch",keyboard=input==="keyboard";
    const twice=tr(touch?"Double-tap":"Double-click","Double-clic");
    commands.replaceChildren();
    function row(subject,description,mark){
      const pair=document.createElement("div"),term=document.createElement("dt"),action=document.createElement("dd");
      term.textContent=subject;action.textContent=description;
      if(mark)term.dataset.mark=mark;
      pair.append(term,action);commands.append(pair);
    }
    if(keyboard){
      row(tr("Arrows","Flèches"),tr("Move the selected point. Hold Shift for finer steps.","Déplacer le point sélectionné. Maj affine le déplacement."));
      row(tr("Ins / Del","Inser / Suppr"),tr("Add a point or remove an interior point.","Ajouter un point ou supprimer un point intérieur."));
      row("Page ↑ / ↓",tr("Reshape the segment on the right.","Modifier la forme du segment à droite."));
      row(tr("Home","Début"),tr("Reset this segment.","Réinitialiser ce segment."));
    }else{
      row(tr(touch?"Tap":"Click","Clic"),tr("Add a point.","Ajouter un point."));
      row(tr("Drag","Glisser"),tr("Draw on the background or bend the curve.","Dessiner sur le fond ou déformer la courbe."));
      row(tr("Square","Carré"),tr("Drag to move a point.","Glisser pour déplacer un point."),"square");
      row(tr("Diamond","Losange"),tr("Drag up for waves, down for triangles.","Glisser vers le haut pour des oscillations, vers le bas pour des triangles."),"diamond");
      row(twice,tr("Remove an interior square or reset a diamond’s segment.","Supprimer un carré intérieur ou réinitialiser le segment d’un losange."));
      row(touch?tr("Hold","Maintenir"):command+tr(" + click"," + clic"),tr("Remove an interior square.","Supprimer un carré intérieur."));
    }
  }
  commands.hidden=!open;
  if(open){
    const {top,bottom}=drawInfo.getBoundingClientRect(),below=window.innerHeight-bottom;
    commands.toggleAttribute("data-above",below<commands.offsetHeight+8&&top>below);
  }
  infoButton.setAttribute("aria-expanded",String(open));
}
drawInfo.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&!e.buttons)drawingHelp(true)});
drawInfo.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")drawingHelp(false)});
infoButton.addEventListener("focus",()=>{if(infoButton.matches(":focus-visible"))drawingHelp(true,"keyboard")});
infoButton.addEventListener("blur",()=>drawingHelp(false));
infoButton.addEventListener("click",e=>{
  const mode=!e.detail?"keyboard":e.pointerType||(matchMedia("(pointer:coarse)").matches?"touch":"mouse");
  drawingHelp(commands.hidden,mode);
});
document.addEventListener("pointerdown",e=>{if(!commands.hidden&&!drawInfo.contains(e.target))drawingHelp(false)},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!commands.hidden)drawingHelp(false)});
function paintEnvelope({c,X,Y,dot,curve,w,animated,penAt}){
  const a=anchors(), tool=drawing||hoverTool;
  const help=tr("A click adds a point. Double-clicking an interior square or clicking it with "+command+" removes it. Dragging moves a square, bends the curve or draws on the background. Insert adds a point and Delete removes it.",
        "Un clic ajoute un point. Un double-clic ou "+command+" + clic supprime un carré intérieur. Un glissement déplace un carré, infléchit la courbe ou dessine à main levée sur le fond. Inser ajoute un point et Suppr le retire.");
  const gestures=tr("Moving a diamond up adds waves, moving it down creates triangles. A double-click or double-tap resets that segment. Arrow keys move the selected point. Shift allows fine adjustments. Page Up and Page Down reshape the segment to its right. Home resets it.",
    "Le losange ajoute des oscillations vers le haut et forme des triangles vers le bas. Un double-clic réinitialise le segment. Les flèches déplacent le point sélectionné, plus finement avec Maj. Page précédente et Page suivante modifient le segment à droite. Début le réinitialise.");
  const guide=tr("Up and down change the height of the selected square. The other half of the curve follows by symmetry.","Les flèches haut et bas règlent la hauteur du carré sélectionné. L’autre moitié de la courbe suit par symétrie.");
  if(!animated)writeText("envelope-help",puzzle?guide:help+" "+gestures);
  if(envelope.childElementCount!==a.length-1){
    envelope.replaceChildren();
    for(let i=0;i<a.length-1;i++){
      const el=document.createElement("button");
      el.type="button";el.setAttribute("role","slider");el.setAttribute("aria-orientation","vertical");
      el.setAttribute("aria-describedby","kp-envelope-help");
      el.setAttribute("aria-valuemin",-U);el.setAttribute("aria-valuemax",U);
      envelope.append(el);
    }
  }
  const segment=["bend","shape"].includes(tool?.kind);
  if(segment&&tool.i<a.length-1){
    c.save();c.globalAlpha=.16;
    const u=a[tool.i],v=a[tool.i+1],pen=penAt((u+v)/2);
    curve(480,t=>X(u+t*(v-u)),Y,t=>focusPotential.V(u+t*(v-u)),focusColor,pen<2.4?pen*1.6:9);
    c.restore();
  }
  const large=page===1||puzzle;
  a.forEach((u,i)=>{
    const y=focusPotential.V(u),x=X(u),py=Y(y),j=i%(a.length-1);
    const remove=tool?.kind==="remove"&&tool.i===j;
    const hot=remove||tool?.kind==="move"&&tool.i===j;
    const size=remove?6.6:hot?5.4:large?4.7:4;
    if(hot){c.save();c.globalAlpha=.14;dot(x,py,12,focusColor);c.restore()}
    if(lockedSquare(j)){
      if(!j){c.fillStyle=focusColor;c.fillRect(x-1,py-5,2,10)}
    }else{
      c.fillStyle=hot?focusColor:paper;c.fillRect(x-size,py-size,2*size,2*size);
      c.strokeStyle=focusColor;c.lineWidth=1.65;c.strokeRect(x-size,py-size,2*size,2*size);
    }
    if(remove){c.fillStyle=paper;c.fillRect(x-4,py-1,8,2)}
    if(i===a.length-1)return;
    if(!puzzle&&hasDiamond(u,a[i+1],X(1)-X(0))){
    const mid=(u+a[i+1])/2,on=tool?.kind==="shape"&&tool.i===i;
    const side=on?5:Math.min(large?4:3.6,(X(a[i+1])-x)*.14);
    c.save();c.translate(X(mid),Y(focusPotential.V(mid)));c.rotate(Math.PI/4);
    c.strokeStyle=paper;c.lineWidth=2.2;c.strokeRect(-side,-side,2*side,2*side);
    c.fillStyle=focusColor;c.fillRect(-side,-side,2*side,2*side);c.restore();
    }
    if(animated)return;
    const el=envelope.children[i];
    el.hidden=!!lockedSquare(i);
    if(el.hidden)return;
    const max=puzzle?gameScale(puzzle.level)*U:U,min=-max;
    el.setAttribute("aria-valuemin",min);el.setAttribute("aria-valuemax",max);
    el.style.left=100*x/w+"%";el.style.top=py+"px";
    // Describe the direction only when the corresponding hint is visible.
    const adjust=puzzle?.hint===i&&concealing()?comparisonPotential.V(u)-y:0;
    const cue=adjust>0?tr(", move up",", à relever"):adjust<0?tr(", move down",", à abaisser"):"";
    el.setAttribute("aria-label",tr("Potential at angular position ","Potentiel à la position angulaire ")+fmt(u,4)+cue);
    el.setAttribute("aria-valuenow",clamp(y,min,max));
    el.setAttribute("aria-valuetext",fmt(y,puzzle?7:6));
  });
}
function toolAt(x,y,touch=false,shortcut=false){
  const {l,r,top,b,limit}=wBox,a=anchors();
  const px=u=>l+u*(r-l),py=u=>(b+top)/2-focusPotential.V(u)*(b-top)/(2*limit);
  const u=clamp((x-l)/(r-l),0,1);
  const i=clamp(a.findLastIndex(t=>t<u),0,a.length-2);
  // Pick the closest handle on short segments, even on a touch screen.
  let best=puzzle?(touch?23:14):(touch?18:10),k=-1;
  for(let j=puzzle?1:0;j<a.length-(puzzle?1:0);j++){
    if(lockedSquare(j))continue;
    const d=Math.hypot(x-px(a[j]),y-py(a[j]));
    if(d<best){best=d;k=j}
  }
  const mid=(a[i]+a[i+1])/2;
  const distance=!puzzle&&hasDiamond(a[i],a[i+1],r-l)?Math.hypot(x-px(mid),y-py(mid)):Infinity,diamond=distance<best;
  if(shortcut&&!touch){
    return !puzzle&&!diamond&&k>0&&k<a.length-1?{kind:"remove",i:k,u:a[k]}:null;
  }
  if(page===2&&!puzzle){
    const hit=closestMark(wavePins,x,y,touch);
    if(hit&&Math.hypot(x-hit.x,y-hit.y)<Math.min(distance,best))return {kind:"orbit",hit};
  }
  if(diamond)return {kind:"shape",i,u:mid};
  if(k>=0)return {kind:"move",i:k%(a.length-1),u:a[k]};
  if(puzzle)return null;
  // Measure distance to the curve in screen pixels, including steep parts.
  const tol=touch?11:7;
  for(let j=0;j<=2*tol;j++){
    const q=clamp(u+(j-tol)/(r-l),a[i],a[i+1]);
    if(Math.hypot(x-px(q),y-py(q))<=tol)return {kind:"bend",i,u:q};
  }
  return {kind:"ink",i,u};
}
function hoverEnvelope(tool){
  if(hoverTool?.i===tool?.i&&hoverTool?.kind===tool?.kind&&hoverTool?.hit?.i===tool?.hit?.i)return;
  hoverTool=tool;editor.dataset.tool=tool?.kind||"";
  if(!drawing)drawWave();
}
let lastHover=null;
function trackEnvelope(x,y,shortcut){
  lastHover=y<=wBox.b+10?[x,y]:null;
  hoverEnvelope(lastHover?toolAt(x,y,false,shortcut):null);
}
function clearHover(){
  lastHover=null;
  if(!drawing)hoverEnvelope(null);
}
for(const name of ["keydown","keyup"])window.addEventListener(name,e=>{
  if(lastHover&&!drawing&&!pendingMark&&(e.key==="Meta"||e.key==="Control"))
    trackEnvelope(...lastHover,modified(e));
});
window.addEventListener("blur",clearHover);
editor.addEventListener("pointerleave",clearHover);
// Interpolate the old shape on each side of the dragged point, then
// adjust the adjacent samples so that the on-screen handles stay anchored.
const ramp=t=>(1-Math.cos(Math.PI*t))/2;
// In the game the independent data are on [0, 1/2]. Reflect both the
// regular samples and the local corrections for off-grid handles.
function evenPotential(h){
  const out=h.slice(0,N);
  out[0]=0;
  for(let k=1;k<N/2;k++)out[N-k]=out[k];
  for(let i=N;i<h.length;i+=4){
    const [l,x,r,v]=h.slice(i,i+4);
    if(x<=0||x>.5||l<0)continue;
    if(x===.5){
      if(1-l>.5)out.push(l,.5,1-l,v);
    }else if(r<=.5&&1-r<1-x&&1-x<1-l){
      out.push(l,x,r,v,1-r,1-x,1-l,v);
    }
  }
  return out;
}
function writeEnvelope(h){
  storeDrawing(puzzle?evenPotential(h):h);
}
function segmentIndex(points,i){
  return puzzle?Math.min(i,points.length-2-i):i;
}
function constrain(a,h,targets){
  const n=a.length-1,reach=6/brushGrid;
  const supports=a.slice(0,-1).map((x,i)=>{
    const l=i?a[i-1]:a[n-1]-1,r=a[i+1];
    if(Math.min(x-l,r-x)>=4/brushGrid)return null;
    return [Math.max(l,x-reach),x,Math.min(r,x+reach)];
  });
  // Factor sharp jumps out of the coarse samples before interpolation.
  // On a narrow segment the two complementary ramps sum to one.
  const taper=Array(N).fill(1);
  for(const s of supports)if(s){
    const [l,x,r]=s;
    for(let k=Math.ceil(l*N);k<=Math.floor(r*N);k++){
      const u=k/N;
      taper[(k+N)%N]-=knotRamp(u<=x?(u-l)/(x-l):(r-u)/(r-x));
    }
  }
  for(let k=0;k<N;k++)h[k]*=Math.max(0,taper[k]);
  const rows=a.slice(0,-1).map((u,i)=>supports[i]?null:h.map((_,j)=>cardinal.V(u-j/N)));
  for(let pass=0;pass<5;pass++){
    let worst=0;
    rows.forEach((row,i)=>{
      if(!row)return;
      const err=targets[i]-row.reduce((s,v,j)=>s+v*h[j],0);
      worst=Math.max(worst,Math.abs(err));
      if(Math.abs(err)<1e-10)return;
      const weight=row.reduce((s,v,j)=>s+(Math.sign(v*err)*h[j]<U?v*v:0),0);
      if(weight<.02)return;
      row.forEach((v,j)=>{h[j]=clamp(h[j]+v*err/weight,-U,U)});
    });
    if(worst<1e-9)break;
  }
  return correctHeights(h,a,targets,supports);
}
function correctHeights(h,a,targets,supports){
  const uniform=spline(h.slice(0,N));
  const n=a.length-1;
  for(let i=0;i<n;i++){
    const x=a[i],diff=targets[i]-uniform.V(x);
    if(Math.abs(diff)<1e-9)continue;
    const left=Math.max(i?a[i-1]:a[n-1]-1,x-1.6/N);
    const right=Math.min(a[i+1],x+1.6/N);
    h.push(...(supports[i]||[left,x,right]),diff);
  }
  return h;
}
// A section between different heights is a half-wave. Odd multiples keep
// both ends fixed. At equal heights use complete waves through the existing
// extremum. Recognize existing shapes so a second drag continues the first.
function segmentSpec(z){
  const left=z.points[z.i],right=z.points[z.i+1],a=z.initial.V(left),b=z.initial.V(right);
  // The spline may include corrections at closely spaced handles. Compare
  // against the curve actually visible at each sample, including those terms.
  const data=z.initial.knots?Array.from({length:N},(_,k)=>z.initial.V(k/N)):z.base;
  const closed=Math.abs(b-a)<1e-7;
  let height=b-a,flat=false;
  const first=Math.ceil(left*N-1e-8)+2,last=Math.floor(right*N+1e-8)-2;
  if(closed){
    for(let k=first;k<=last;k++)if(Math.abs(data[k]-a)>Math.abs(height))height=data[k]-a;
    if(Math.abs(height)<1e-6){height=a>0?-amp:amp;flat=true}
  }
  // Keep at least five samples per oscillation on unusually short segments.
  // Unequal endpoints need a final half-wave to join the two heights.
  const cap=clamp(Math.floor((right-left)*N/5-(closed?0:.5)+1e-8),1,20);
  const s={left,right,a,height,closed,flat,first,last,data,lo:-cap,hi:closed&&!flat?cap-1:cap};
  if(flat){s.start=0;return s}
  let min=Infinity,fitted=height;
  for(let n=s.lo;n<=s.hi;n++){
    let err=0,projection=0,norm=0;
    for(let k=first;k<=last;k++){
      const v=levelAt(s,n,k/N)-a,y=data[k]-a;
      err+=(v-y)**2;
      if(closed){projection+=v*y;norm+=v*v}
    }
    // At high frequencies a peak may fall between samples. Fit the
    // amplitude too, so successive drags do not shrink the waveform.
    const ratio=closed&&norm?projection/norm:1;
    err-=norm*(ratio-1)**2;
    if(err<min){min=err;s.start=n;fitted=height*ratio}
  }
  if(min>.003*height**2*(last-first+1))s.start=0;
  else s.height=clamp(s.a+fitted,-U,U)-s.a;
  return s;
}
function periods(s,n){
  return s.closed?Math.max(1,n<0?-n:s.flat?n:n+1):2*Math.abs(n)+1;
}
function levelAt(s,n,x){
  const t=(x-s.left)/(s.right-s.left);
  const u=t*periods(s,n)*(s.closed?2:1);
  return s.a+s.height*(n<0?1-Math.abs(1-2*mod(u/2)):ramp(u));
}
function segmentName(s,n){
  if(s.flat&&n===0)return tr("Flat","Constant");
  const m=periods(s,n),wave=n<0?"Triangle":tr("Sine","Sinusoïde");
  if(!s.closed&&m===1)return tr("Half-wave","Demi-onde");
  const count=s.closed?m:(m-1)/2;
  return wave+" · "+(s.closed?"":"+")+count+tr(count===1?" cycle":" cycles",count===1?" période":" périodes");
}
// Keep the first steps generous for fine adjustments. A longer drag
// covers the entire range without having to leave the screen.
function diamondSteps(dy,touch){
  const d=Math.abs(dy)/(touch?1.15:1);
  return Math.sign(dy)*(d<48?d/24:2+(d-48)/9);
}
// Build the change out of compact cubic B-splines with support strictly
// inside the chosen interval. The tridiagonal solve fits their values at
// the interior knots. Even the derivative outside this interval is unchanged.
function fitSection(base,s,value){
  const {first,last}=s,h=base.slice(),diag=[],coef=[];
  for(let k=first;k<=last;k++){
    const prev=k===first?0:1/diag[k-1];
    diag[k]=4-prev;
    coef[k]=6*(clamp(value(k),-U,U)-s.data[k])-(k===first?0:coef[k-1]*prev);
  }
  for(let k=last;k>=first;k--)coef[k]=(coef[k]-(coef[k+1]||0))/diag[k];
  for(let k=first-1;k<=last+1;k++){
    const delta=((coef[k-1]||0)+4*(coef[k]||0)+(coef[k+1]||0))/6;
    h[k]=clamp(h[k]+delta,-U,U);
  }
  return h;
}
function modulate(z,steps,settle=false){
  const s=z.section??=segmentSpec({...z,i:segmentIndex(z.points,z.i)});
  const value=clamp(s.start+steps,s.lo,s.hi);
  const n=Math.round(value);
  z.name=segmentName(s,n);
  const offset=settle?0:value-n,adjacent=n+Math.sign(offset);
  // Dwell around each exact waveform to make it easy to land on by hand.
  const blend=ramp(clamp((Math.abs(offset)-.24)/.26,0,1)/2);
  if(!blend&&n===s.start){writeEnvelope(z.base);return}
  const sample=(k,i)=>i===s.start?s.data[k]:levelAt(s,i,k/N);
  writeEnvelope(fitSection(z.base,s,k=>sample(k,n)*(1-blend)+sample(k,adjacent)*blend));
}
function regularSamples(f){
  return f.knots?Array.from({length:N},(_,k)=>clamp(f.V(k/N),-U,U)):f.h;
}
function shape(z,dx,dy){
  const {points:a,i,initial:f,kind}=z;
  if(puzzle){
    if(kind!=="move"||lockedSquare(i))return;
    const heights=a.slice(1,puzzle.level+1).map(u=>f.V(u));
    const bound=U*gameScale(puzzle.level);
    heights[i-1]=clamp(heights[i-1]+dy,-bound,bound);
    storeDrawing(gameDrawing(heights));
    return;
  }
  const next=a.slice(),values=a.map(u=>f.V(u));
  let at=a[i],h;
  if(kind==="bend"){
    const l=a[i],r=a[i+1];
    at=clamp(z.u0,l+.24*(r-l),r-.24*(r-l));
    h=regularSamples(f).map((v,k)=>{
      const x=k/N;
      if(x<=l||x>=r)return v;
      const u=x<at?(x-l)/(at-l):(r-x)/(r-at);
      return clamp(v+dy*ramp(u),-U,U);
    });
  }else{
    const l=i?a[i-1]:a.at(-2)-1,r=a[i+1],old=a[i];
    if(i){
      // Every strictly interior abscissa is admissible. When a gesture
      // actually crosses a neighbour, approach from the original side.
      at=old+dx;
      const pixel=z.r>z.l?.2/(z.r-z.l):Infinity;
      if(at<=l)at=l+Math.min(pixel,(old-l)/2);
      if(at>=r)at=r-Math.min(pixel,(r-old)/2);
      next[i]=at=ordered(l,at,r)?at:old;
    }
    values[i]=clamp(values[i]+dy,-U,U);
    const change=values[i]-f.V(old);
    // When an endpoint moves, scale the waves already drawn on either
    // side with it. Freehand detail is transported with the segment.
    const side=j=>{
      if(a.length===2||!change)return ramp;
      const s=segmentSpec({...z,i:j});
      if(!s.start||s.closed)return ramp;
      const unit={...s,left:0,right:1,a:0,height:1};
      return t=>levelAt(unit,s.start,t);
    };
    const before=side(i?i-1:a.length-2),after=side(i);
    h=regularSamples(f).map((v,k)=>{
      if(a.length===2)return clamp(v+change,-U,U);
      const x=!i&&k/N>r?k/N-1:k/N;
      if(x<l||x>r)return v;
      const t=x<at?(x-l)/(at-l):(r-x)/(r-at);
      const oldX=x<at?l+(old-l)*t:r+(old-r)*t;
      return clamp(f.V(oldX)+change*(x<at?before(t):after(t)),-U,U);
    });
  }
  setAnchors(next);
  if(kind==="bend"&&a[i+1]-a[i]<4/brushGrid&&ordered(a[i],at,a[i+1])){
    const knots=next.slice();knots.splice(i+1,0,at);
    values.splice(i+1,0,clamp(f.V(at)+dy,-U,U));
    storeDrawing(constrain(knots,h,values));
  }else writeEnvelope(constrain(next,h,values));
}
function removePoint(i){
  const a=anchors();
  if(puzzle||i<=0||i>=a.length-1||drawing)return;
  newEdit();
  const f=spline(selectedDrawing()),l=a[i-1],r=a[i+1],next=a.filter((_,k)=>k!==i);
  const h=regularSamples(f).map((v,k)=>k/N<=l||k/N>=r?v:f.V(l)+(f.V(r)-f.V(l))*ramp((k/N-l)/(r-l)));
  setAnchors(next);storeDrawing(constrain(next,h,next.map(u=>f.V(u))));
  lastHover=hoverTool=lastTap=null;editor.dataset.tool="";changed(true);save();
}
function insertPoint(z,u,y){
  const a=z.points,i=a.findIndex(v=>v>u);
  if(puzzle||i<1||!ordered(a[i-1],u,a[i]))return false;
  const points=a.slice();points.splice(i,0,u);
  shape({...z,kind:"move",points,i},0,y-z.initial.V(u));return true;
}
function editBase(){
  const base=selectedDrawing().slice();
  return {base,initial:spline(base),points:anchors()};
}
// A reset changes only this interval, using its current endpoint values.
function resetSegment(i){
  const points=anchors();
  if(drawing||i<0||i+1>=points.length)return;
  i=segmentIndex(points,i);
  const base=focusPotential.h,s=segmentSpec({base,initial:focusPotential,points,i});
  const rise=focusPotential.V(s.right)-s.a;
  const next=fitSection(base,s,k=>s.a+rise*ramp((k/N-s.left)/(s.right-s.left)));
  if(eq(next,base))return;
  newEdit();
  writeEnvelope(next.every(v=>Math.abs(v)<1e-12)?zeroPotential():next);
  lastHover=hoverTool=null;editor.dataset.tool="";
  changed(true);save();
}
function envelopeTap({x,y,tool,touch}){
  if(tool.kind==="shape"||tool.kind==="move"){
    const now=performance.now(),points=anchors();
    const twice=lastTap?.points===points&&lastTap.kind===tool.kind&&lastTap.i===tool.i&&
      now-lastTap.time<460&&Math.hypot(x-lastTap.x,y-lastTap.y)<13;
    lastTap=twice?null:{x,y,i:tool.i,kind:tool.kind,time:now,points,touch};
    if(twice){
      if(tool.kind==="shape")resetSegment(tool.i);
      else if(!puzzle&&tool.i)removePoint(tool.i);
    }
    return;
  }
  lastTap=null;
  if(puzzle)return;
  if(tool.kind==="remove"){removePoint(tool.i);return}
  if(tool.kind==="orbit"){chooseMark(tool.hit);return}
  const {top,b,limit,l,r}=wBox,{i}=tool;
  if(y<top-4||y>b+4)return;
  const points=anchors(),left=points[i],right=points[i+1];
  let u=tool.u;
  // A click directly above an existing handle shares its screen column.
  // Separate only exact ties, by less than a display pixel.
  if(u===left||u===right){
    const shift=Math.min(.25/(r-l),(right-left)/2);
    u+=u===left?shift:-shift;
  }
  if(!ordered(left,u,right))return;
  newEdit();
  const z=editBase();
  const value=tool.kind==="ink"?(top+b-2*y)*limit/(b-top):z.initial.V(u);
  if(!insertPoint(z,u,value)){undoEdit();return}
  lastHover=hoverTool=lastTap=null;editor.dataset.tool="";changed(true);save();
}
envelope.addEventListener("keydown",e=>{
  if(drawing)return;
  const i=Array.from(envelope.children).indexOf(e.target);
  if(i<0)return;
  lastTap=null;
  if(puzzle&&["Home","PageUp","PageDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();return}
  if(e.key==="Home"&&!modified(e)){e.preventDefault();resetSegment(i);return}
  if(puzzle&&["Delete","Backspace","Insert"].includes(e.key)){e.preventDefault();return}
  if(e.key==="Delete"||e.key==="Backspace"){
    e.preventDefault();removePoint(i);envelope.children[Math.max(0,i-1)]?.focus({preventScroll:true});return;
  }
  const d=({ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
  const stepShape=e.key==="PageUp"?1:e.key==="PageDown"?-1:0;
  if(modified(e)||(!d&&!stepShape&&e.key!=="Insert"))return;
  if(d?.[0]&&(i===0||puzzle&&2*i===anchors().length-1)){e.preventDefault();return}
  e.preventDefault();newEdit();
  const z=editBase(),step=e.shiftKey?.1:1;
  if(stepShape){
    modulate({...z,i,game:!!puzzle},stepShape,true);
  }else if(d)shape({...z,kind:"move",i},d[0]*.01*step,d[1]*.0001*step*(puzzle?gameScale(puzzle.level):1));
  else{
    const u=(z.points[i]+z.points[i+1])/2;
    if(!insertPoint(z,u,z.initial.V(u))){undoEdit();return}
  }
  const wasCleared=puzzle?.cleared;
  changed(true);save();
  const focus=puzzle?.cleared&&!wasCleared?find("advance"):envelope.children[Math.min(e.key==="Insert"?i+1:i,envelope.childElementCount-1)];
  focus?.focus({preventScroll:true});
});
function secondaryEdit(tool){
  if(tool?.kind==="move")removePoint(tool.i);
}
editor.addEventListener("contextmenu",e=>{
  if(puzzle||modified(e)||pendingMark||drawing||e.pointerType==="touch"){e.preventDefault();return}
  const hit=toolAt(...local(e,editor));
  if(hit?.kind==="move"){e.preventDefault();secondaryEdit(hit)}
});

function drawAt(z,u,height){
  if(z.single){
    z.u??=Math.round(u);
    const h=z.base.slice();h[z.u%N]=height;
    return h;
  }
  // Sample each knot at the exact position the pointer crosses it, even
  // if several were crossed between two events. Retracing replaces a sample.
  if(z.u!=null&&u!==z.u){
    const lo=Math.ceil(Math.min(z.u,u)),hi=Math.floor(Math.max(z.u,u));
    for(let k=lo;k<=hi;k++){
      const t=(k-z.u)/(u-z.u);
      z.targets.set(k%N,z.height+(height-z.height)*t);
    }
  }
  z.u=u;z.height=height;
  // Smooth the heights drawn by the pointer, not the difference from the
  // old waveform. A pass over a ripple must erase the ripple completely.
  const sum=new Float64Array(N),weights=new Float64Array(N),cover=new Float64Array(N);
  const radius=brushRadius*N/brushGrid;
  function dab(x,y,strength){
    if(!strength)return;
    for(let i=Math.ceil(x-radius);i<=x+radius;i++){
      const k=(i+N)%N,d=Math.abs(i-x)*brushGrid/N,taper=falloff(d);
      const w=strength*taper*Math.exp(-.5*(d/1.5)**2);
      sum[k]+=y*w;weights[k]+=w;
      cover[k]=Math.max(cover[k],taper);
    }
  }
  for(const [x,y] of z.targets)dab(x,y,Math.min(1,arcDistance(u,x)));
  dab(u,height,N/brushGrid);
  // Fade a close handle by the same amount as the surrounding samples.
  // Subtract what stays in its local correction, so it is only drawn once.
  const extra=[],adjust=new Float64Array(N);
  let retainedAtPen=0;
  for(let i=N;i<z.base.length;i+=4){
    const [l,x,r,v]=z.base.slice(i,i+4);
    const q=x*N,j=Math.floor(q);
    const mix=Math.max(falloff(arcDistance(q,u)),cover[j]+(q-j)*(cover[(j+1)%N]-cover[j]));
    if(mix<1){
      const t=x+mod(u/N-x+.5)-.5;
      retainedAtPen+=v*(1-mix)*knotRamp(t<=x?(t-l)/(x-l):(r-t)/(r-x));
      extra.push(l,x,r,v*(1-mix));
    }
    for(let m=Math.ceil(l*N);m<=r*N;m++){
      const k=(m+N)%N,a=m/N;
      adjust[k]+=(mix-cover[k])*v*knotRamp(a<=x?(a-l)/(x-l):(r-a)/(r-x));
    }
  }
  const h=z.base.slice(0,N).map((v,k)=>{
    const y=weights[k]?sum[k]/weights[k]:v;
    // At a reversal or the periodic seam, approach the latest pen height
    // without carrying an offset past the end of the line.
    const tip=falloff(2.5*arcDistance(k,u));
    return clamp(v+cover[k]*(y+tip*(height-y)-v)+adjust[k],-U,U);
  });
  // Cubic interpolation is linear in the knot heights. Correct its value
  // at the actual pen position, including between knots, using a local bump.
  const coeff=h.map((_,k)=>cardinal.V((u-k)/N));
  const shape=h.map((_,k)=>falloff(arcDistance(k,u)));
  for(let pass=0;pass<6;pass++){
    const err=height-retainedAtPen-h.reduce((s,v,k)=>s+v*coeff[k],0);
    if(Math.abs(err)<1e-12)break;
    for(let k=0;k<N;k++)if(h[k]*Math.sign(err)>=U)shape[k]=0;
    let response=shape.reduce((s,v,k)=>s+v*coeff[k],0);
    if(response<.08){
      // When both adjacent knots are saturated, use the smaller side
      // lobes of the spline basis to reach the requested value.
      for(let k=0;k<N;k++)shape[k]=arcDistance(k,u)<brushRadius&&h[k]*Math.sign(err*coeff[k])<U?coeff[k]:0;
      response=shape.reduce((s,v,k)=>s+v*coeff[k],0);
      if(response<1e-10)break;
    }
    for(let k=0;k<N;k++)h[k]=clamp(h[k]+shape[k]*err/response,-U,U);
  }
  return h.concat(extra);
}
function previewStroke(z){
  z.raf=0;
  if(z!==drawing)return;
  // Paint every input frame. Keep the more expensive portrait and action
  // calculations live at a lower rate, then refine fully on release.
  const wait=z.next-performance.now();
  if(wait<=0){
    z.next=performance.now()+50;
    changed(false);
    if(puzzle&&!puzzle.cleared&&z.kind!=="shape"&&insideBand(targetGap().gap))z.inBand=attempt();
  }else{
    focusPotential=spline(selectedDrawing());
    if(page===1)pendulum();
    drawWave();
    z.timer=setTimeout(()=>{if(z===drawing&&!z.raf)z.raf=requestAnimationFrame(()=>previewStroke(z))},wait);
  }
}
function stroke(e,settle=false){
  const z=drawing,x=z.x0+e.clientX-z.clientX,y=z.y0+e.clientY-z.clientY;
  const u=clamp(N*(x-z.l)/(z.r-z.l),0,N);
  const height=clamp((z.top+z.b-2*y)*z.limit/(z.b-z.top),-U,U);
  if(z.kind==="shape")modulate(z,diamondSteps(z.y0-y,e.pointerType==="touch"),settle);
  else if(z.kind==="ink")storeDrawing(drawAt(z,u,height));
  else{
    const fine=e.shiftKey?.15:1;
    const dx=fine*(x-z.x0)/(z.r-z.l);
    const dy=fine*(z.y0-y)*2*z.limit/(z.b-z.top);
    shape(z,dx,dy);
  }
  if(z.inBand&&goal.some((v,i)=>Math.abs(v-z.inBand.values[i])>(e.pointerType==="touch"?6:4)*2*z.limit/(z.b-z.top)))z.inBand=null;
  clearTimeout(z.timer);
  if(!z.raf)z.raf=requestAnimationFrame(()=>previewStroke(z));
}
// Wait for release before selecting an orbit or removing a control point.
let pendingMark=null;
function beginStroke(e,x,y,tool){
  e.preventDefault();editor.setPointerCapture(e.pointerId);holdPlayback(editor);newEdit();
  drawing={...wBox,...editBase(),game:!!puzzle,kind:tool.kind,i:tool.i,x0:x,y0:y,clientX:tool.clientX,clientY:tool.clientY,u0:tool.u,u:null,id:e.pointerId,raf:0,next:0,single:e.shiftKey,targets:new Map()};
  if(tool.kind==="ink")drawAt(drawing,tool.u*N,clamp((wBox.top+wBox.b-2*y)*wBox.limit/(wBox.b-wBox.top),-U,U));
  stroke(e);
}
find("field").addEventListener("pointerdown",e=>{
  if(e.button!==0||drawing||pendingMark)return;
  const [x,y]=local(e,editor);
  if(y>wBox.b+10)return;
  const touch=e.pointerType==="touch",tool=toolAt(x,y,touch,modified(e));
  if(!tool)return;
  e.preventDefault();editor.setPointerCapture(e.pointerId);
  const start=pendingMark={id:e.pointerId,x,y,clientX:e.clientX,clientY:e.clientY,tool,touch};
  if(touch&&!puzzle){
    start.timer=setTimeout(()=>{
      if(pendingMark!==start||start.cancelled)return;
      start.cancelled=true;
      lastTap=null;
      secondaryEdit(tool);
    },holdMs);
  }
});
const isClick=(e,start)=>Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<
  (puzzle&&start.tool?.kind==="move"?(start.touch?2:1.2):5);
editor.addEventListener("pointermove",e=>{
  const [x,y]=local(e,editor);
  if(e.pointerType==="mouse"&&!e.buttons&&(drawing?.id===e.pointerId||pendingMark?.id===e.pointerId)){
    endStroke("lostpointercapture",e);return;
  }
  if(pendingMark?.id===e.pointerId){
    const start=pendingMark;
    if(start.cancelled||isClick(e,start))return;
    clearTimeout(start.timer);
    if(start.tool.kind==="remove"||start.tool.kind==="orbit"){
      start.cancelled=true;
      lastTap=null;clearHover();return;
    }
    editor.dataset.tool=start.tool.kind;
    lastTap=null;pendingMark=null;
    beginStroke(e,start.x,start.y,{...start.tool,clientX:start.clientX,clientY:start.clientY});return;
  }
  if(!drawing&&e.pointerType!=="touch")trackEnvelope(x,y,modified(e));
  if(drawing&&drawing.id===e.pointerId)stroke(e)
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])editor.addEventListener(event,e=>endStroke(event,e));
function endStroke(event,e){
  if(pendingMark?.id===e.pointerId){
    const start=pendingMark;pendingMark=null;
    clearTimeout(start.timer);
    if(event==="pointerup"&&!start.cancelled&&isClick(e,start))envelopeTap(start);
    if(e.pointerType==="touch"||event!=="pointerup")clearHover();
    if(start.touch&&start.tool.kind==="shape"&&!start.cancelled&&event==="pointerup"){
      const tap=lastTap;
      drawWave();
      if(tap)setTimeout(()=>{
        if(lastTap===tap){lastTap=null;if(editor.clientWidth)drawWave()}
      },2000);
    }
    return;
  }
  if(!drawing||drawing.id!==e.pointerId)return;
  if(event==="pointerup"){
    stroke(e,true);
    const previous=drawing.inBand;
    if(previous&&!eq(goal,previous.values)){
      // Only assist a slightly overshot release if the player actually
      // visited an accepted position during this drag.
      const fits=h=>insideBand(targetGap(gameProfile(h,puzzle.level)).gap);
      if(!fits(goal)&&fits(previous.values))applyAttempt(previous);
    }
  }
  // A tiny drag can snap back to its starting shape. Restore the original
  // endpoints and slider as well, including for a cancelled touch.
  if(event==="pointercancel"||(eq(selectedDrawing(),drawing.base)&&eq(anchors(),drawing.points)))undoEdit();
  lastHover=hoverTool=null;editor.dataset.tool="";
  clearTimeout(drawing.timer);cancelAnimationFrame(drawing.raf);drawing=null;changed(true);
  releasePlayback(editor);save();
}
function previewThrow(g,time){
  if(g!==drag||page!==1)return;
  g.raf=0;
  // Keep the orbit, camera and phase background intact while aiming.
  // The release commits the starting conditions and recomputes them once.
  g.speed=releaseSpeed(g,time);
  pendulum();drawWave(true);livePortrait();
  if(g.moved&&g.speed)g.raf=requestAnimationFrame(now=>previewThrow(g,now));
}
function collectThrow(g,e){
  const r=bob.getBoundingClientRect();
  const collect=pt=>sampleThrow(g,pt.clientX-r.left-g.cx,pt.clientY-r.top-g.cy,pt.timeStamp);
  for(const sample of e.getCoalescedEvents?.()||[])collect(sample);
  collect(e);
}
bob.addEventListener("pointerdown",e=>{
  if(page!==1||drag||e.button!==0||drawing||pendingMark||pointers.size||!pivot)return;
  const [x,y]=local(e,bob),{cx,cy,R,radius}=pivot,dx=x-cx,dy=y-cy;
  if(Math.hypot(dx,dy)<Math.max(14,.22*R))return;
  const {at:actual,speed}=flightState();
  const {a,b}=jadeSize(radius),sin=Math.sin(tau*actual),cos=Math.cos(tau*actual);
  const pad=e.pointerType==="touch"?12:6;
  const onWeight=Math.abs(dx*cos-dy*sin)<=a+pad&&Math.abs(dx*sin+dy*cos+R)<=b+pad;
  const offset=onWeight?actual-Math.atan2(-dx,-dy)/tau:0;
  e.preventDefault();bob.setPointerCapture(e.pointerId);holdPlayback(bob);
  drag={id:e.pointerId,cx,cy,R,offset,startX:dx,startY:dy,slop:e.pointerType==="touch"?5:3,
    touch:e.pointerType==="touch",pressedAt:e.timeStamp,
    angle:actual,initialY:speed,speed,onWeight,baseScale:cam.z===1?extent:cam.span,
    samples:[],moved:false,raf:0};
  sampleThrow(drag,dx,dy,e.timeStamp);
  previewThrow(drag,e.timeStamp);
});
bob.addEventListener("pointermove",e=>{
  const g=drag;
  if(g?.id!==e.pointerId)return;
  collectThrow(g,e);
  if(!g.raf)g.raf=requestAnimationFrame(now=>previewThrow(g,now));
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])bob.addEventListener(type,e=>{
  const g=drag;
  if(g?.id!==e.pointerId)return;
  cancelAnimationFrame(g.raf);
  if(type==="pointerup")collectThrow(g,e);
  drag=null;
  const held=g.touch&&e.timeStamp-g.pressedAt>=holdMs;
  if(type!=="pointerup"||!g.valid||g.onWeight&&!g.moved&&!held){
    render();releasePlayback(bob);return;
  }
  // A stationary release is a launch from rest. A flick uses only the
  // recent motion of the finger, regardless of how long it held the weight.
  const y=held&&!g.moved?0:releaseSpeed(g,e.timeStamp);
  changeStart(g.angle,y,g.moved?g.baseScale:scale);
  releasePlayback(bob);
  if(!series&&(held||g.moved&&(g.touch||y!==0)))startSeries();
  save();
});
function selectTab(view, options){
  pageSelect(view,options);
  // A gesture in progress can block a tab change. Record the actual view.
  recordView(puzzle?3:page);
}
tabs.forEach(el=>el.onclick=()=>selectTab(+el.dataset.view));
function continueTo(view){
  selectTab(view,{followOrbit:view===2});
  tabs.find(el=>+el.dataset.view===view).focus({preventScroll:true});
  root.scrollIntoView({block:"start",behavior:reduce.matches?"instant":"smooth"});
}
find("go-beta").onclick=()=>continueTo(2);
find("go-challenge").onclick=()=>continueTo(3);

play.onclick=startSeries;
sweep.oninput=()=>{beginTracking();clearCycle();t=+sweep.value;changed(false)};
sweep.onchange=()=>{changed(true);save()};
cycle.onclick=animateSweep;
function editPotential(reference){
  if(puzzle||drawing||pendingMark)return;
  clearCycle();
  editRef=reference;t=endpoint();
  changed(true);save();
}
find("edit-ref").onclick=()=>editPotential(true);
find("edit-active").onclick=()=>editPotential(false);
function loadPreset(preset){
  storeDrawing(preset.h.slice());
  setAnchors(preset.points?.slice()||defaultPoints(0));
}
find("preset").onchange=e=>{
  const preset=potentialPresets.find(p=>p.id===e.target.value);
  if(puzzle||drawing||drag||pendingMark||!preset){syncPreset();return}
  newEdit(true);
  loadPreset(preset);
  changed(true);save();
};
find("example").onclick=()=>{
  if(puzzle||drawing)return;
  clearCycle();
  remember(page===1?{x0,y0,scale,cam,pinned,chosen,chosenStop}:null);
  if(page===1){
    pinned=tracking=null;chosen=chosenStop=0;
    x0=opening.x;y0=opening.y;cam=home();scale=extent;
  }
  ref=zeroPotential();goal=page===1?gravityPotential():wave(2);editRef=false;envelopes=readEnvelopes();
  t=100;ui();changed(true);save();
};
function undoEdit(){
  const old=history.pop();
  if(!old)return;
  const start=old.start;
  if(page===1&&start&&(start.at===undefined?isOpening():x0===start.at&&y0===start.speed)){
    ({x0,y0,scale,cam,pinned,chosen,chosenStop}=start);positions();
  }
  ref=old.ref;goal=old.goal;envelopes=old.envelopes;editRef=old.editRef;t=old.t;
}
find("undo").onclick=()=>{
  if(!history.length||drawing)return;
  clearCycle();undoEdit();ui();changed(true);save();
};
let savedHistory=[],challengeHistory=[],storedChallenge=null;
// Each target is made by the same edits that the player can perform.
// Level handles can be moved but their number is fixed.
function setRound(level){
  const pick=count=>Math.floor(Math.random()*count);
  envelopes=readEnvelopes(null,level);
  goal=zeroPotential();
  const unit=gameScale(level)/10000;
  if(level===5){
    ref=randomSurisTarget();
    return;
  }
  if(level===1){
    const height=16+2*pick(4),sign=pick(2)?1:-1;
    ref=gameDrawing([height*sign*(.9+.1*pick(3))*unit]);
    return;
  }
  // Choose which handle guarantees a visible excursion before sampling
  // the heights. Every other handle still starts outside the winning band.
  const prominent=pick(level);
  ref=gameDrawing(Array.from({length:level},(_,i)=>{
    const u=2*Math.random()-1,minimum=i===prominent?16:7;
    return (u<0?-1:1)*(minimum+(24-minimum)*Math.abs(u))*unit;
  }));
}
function enterChallenge(restart=false,level=1){
  lastTap=hoverTool=lastHover=null;
  const before=puzzle?.before??{modelContent:snapshot(),privateContent:{ref,goal,scale,envelopes}};
  if(!puzzle)savedHistory=history;
  if(storedChallenge&&!restart){
    const {modelContent,privateContent,hint}=storedChallenge;
    storedChallenge=null;
    restore({modelContent,privateContent:{...privateContent,puzzle:{before,hint}}},true);
    history=challengeHistory;amount();return;
  }
  tracking=null;page=2;restExample=false;editRef=false;history=[];challengeHistory=[];storedChallenge=null;
  stopCelebration();puzzle={before,level,cleared:false,hint:false};
  setRound(level);
  scale=.3;t=100;cancelBetaGesture();betaView=betaHome();
  slopeMode=false;cam=home();pinned=null;chosen=chosenStop=0;markOrbit=false;x0=.5;y0=0;
  updateFunctions();rewind();ui();render();
}
function showRound(){
  const heading=root.querySelector(".heading");
  if(heading.getBoundingClientRect().top<0)heading.scrollIntoView({block:"start",behavior:reduce.matches?"instant":"smooth"});
}
function startTarget(e,level){
  enterChallenge(true,level);save();
  if(e.detail===0)envelope.children[1].focus({preventScroll:true});
  showRound();
}
find("return").onclick=e=>{
  if(!puzzle||puzzle.cleared||drawing)return;
  puzzle.hint=puzzle.hint?false:targetGap().index;
  if(puzzle.hint){
    cancelBetaGesture();betaView=betaHome();markOrbit=false;pinned=null;
    slopeMode=false;
  }
  ui();render();save();
  if(puzzle.hint)showRound();
};
find("advance").onclick=e=>{
  if(!puzzle?.cleared||drawing)return;
  startTarget(e,puzzle.level%lastLevel+1);
};

updateFunctions();rewind();if(saved)restore(saved);else if(initialView===3){enterChallenge()}else if(initialView===2){page=2;pinned=null;x0=.35;y0=.09;rewind()}ui();render();
new ResizeObserver(render).observe(root);system.addEventListener("change",render);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["class","style","data-theme"]});
return {
  select(view){
    pageSelect(view);
    return puzzle?3:page;
  },
  follow(pt){
    pageSelect(1);clearCycle();cam=home();markOrbit=true;
    changeStart(pt.x,pt.y,.3);save();
  },
  render,translate,
  pause(){
    if(series)freeze();
    if(animating){clearCycle(true);cycle.textContent=tr("Resume","Reprendre");changed(true)}
    stopCelebration();cancelBetaGesture();save();
  }
};
}
function setStandard(state){storedMap=state;}

function setupArchive(){
  const choices=all(".mh-years button");
  const saved=readSession("archive");
  let kind=saved?.kind==="organisation"?"organisation":"talks";
  let year=choices.some(el=>el.dataset.year===saved?.year)?saved.year:choices[0].dataset.year;
  function show(){
    for(const el of all("#mh-event-types button"))el.setAttribute("aria-pressed",String(el.dataset.kind===kind));
    for(const el of choices)el.setAttribute("aria-pressed",String(el.dataset.year===year));
    site.querySelector(".mh-years").hidden=kind==="organisation";
    site.querySelector(".mh-archive").dataset.group=kind;
    for(const el of all(".mh-event"))el.hidden=el.dataset.group!==(kind==="talks"?year:kind);
  }
  site.addEventListener("click",event=>{
    const button=event.target.closest("#mh-event-types button,.mh-years button");
    if(!button)return;
    kind=button.dataset.kind||kind;
    year=button.dataset.year||year;
    show();
    writeSession("archive",{kind,year});
  });
  show();
}

// The experiment's three views share one drawing and one undo history.
const mapAnchors=["","#beta","#challenge"];
function recordView(view,replace=false){
  const url=new URL(location.href);
  url.hash=mapAnchors[view-1];
  if(url.href===location.href)return;
  if(replace)window.history.replaceState(null,"",url.href);
  else window.history.pushState(null,"",url.href);
}
function openView(){
  const hash=location.hash==="#jet"?"#beta":location.hash;
  const view=Math.max(1,mapAnchors.indexOf(hash)+1);
  const orbit=/^#orbit=([^,]+),([^,]+)$/.exec(hash);
  if(!standard)standard=mountStandard(storedMap,view);
  const actual=standard.select(view);
  if(orbit&&actual===1&&Number.isFinite(+orbit[1])&&Number.isFinite(+orbit[2])){
    standard.follow(seed(+orbit[1],+orbit[2]));
  }
  // Remove the temporary orbit fragment and normalize old tab names.
  if(orbit||hash!==location.hash||hash==="#standard-map"||actual!==view)recordView(actual,true);
}

function loadPreferences(){
  applyAppearance(readSession("theme"));
  applyLanguage(readSession("language"));
}
fern.addEventListener("load",drawSite,{once:true});
loadPreferences();
if(current==="seminars")setupArchive();
if(current==="standard"){
  openView();
  window.addEventListener("popstate",openView);
  window.addEventListener("hashchange",openView);
  window.addEventListener("pagehide",()=>{
    standard.pause();
    writeSession("map",storedMap);
  });
}
drawSite();
window.addEventListener("pageshow",event=>{
  if(!event.persisted)return;
  loadPreferences();
  if(current==="home")storedMap=readSession("map");
  if(current==="standard")openView();
  drawSite();
});

// Canvas text needs repainting when the typefaces replace the initial fallback.
document.fonts.ready.then(()=>{if(current==="standard")standard?.render()});
new ResizeObserver(drawSite).observe(site);
new MutationObserver(drawSite).observe(document.documentElement,{attributes:true,attributeFilter:["class","style","data-theme"]});

})();
