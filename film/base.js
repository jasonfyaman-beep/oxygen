const W=1920,H=1080,INK='#0a2a4d',SKY='#8fd0ff',MASK='#ffc400';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,seg=(t,a,b)=>cl((t-a)/(b-a));
const E={cub:x=>1-Math.pow(1-x,3),quint:x=>1-Math.pow(1-x,5),expo:x=>x>=1?1:1-Math.pow(2,-10*x),io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,io5:x=>x<.5?16*x**5:1-Math.pow(-2*x+2,5)/2,sine:x=>-(Math.cos(Math.PI*x)-1)/2,in2:x=>x*x,in3:x=>x*x*x,lin:x=>x};
const ez=(f,t,a,b)=>f(seg(t,a,b));
function spr(t,t0,f=2.8,z=.72){if(t<=t0)return 0;const u=t-t0,w=2*Math.PI*f;if(z>=1)return 1-Math.exp(-w*u)*(1+w*u);const wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*u)*(Math.cos(wd*u)+z*w/wd*Math.sin(wd*u))}
function KF(rows){const n=rows.length,P=rows[0].length,M=[];for(let j=1;j<P;j++){const m=new Array(n).fill(0),d=[];for(let i=0;i<n-1;i++)d.push((rows[i+1][j]-rows[i][j])/(rows[i+1][0]-rows[i][0]));
 for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const h0=rows[i][0]-rows[i-1][0],h1=rows[i+1][0]-rows[i][0];m[i]=3*(h0+h1)/((2*h1+h0)/d[i-1]+(h1+2*h0)/d[i])}M[j]=m}
 return t=>{if(t<=rows[0][0])return rows[0].slice(1);if(t>=rows[n-1][0])return rows[n-1].slice(1);let i=0;while(rows[i+1][0]<t)i++;const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=(t-a[0])/h;
  const h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u;return a.slice(1).map((v,j)=>h00*v+h10*h*M[j+1][i]+h01*b[j+1]+h11*h*M[j+1][i+1])}}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,u)=>{a=hex(a);b=hex(b);return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],u))).join(',')})`};
const set=(el,o)=>{for(const k in o)el.style[k]=o[k]};
const tf=(el,x,y,s=1,r=0)=>{el.style.transform=`translate(${x.toFixed(3)}px,${y.toFixed(3)}px)${r?` rotate(${r.toFixed(3)}deg)`:''}${s!==1?` scale(${s.toFixed(5)})`:''}`};
const op=(el,o)=>{o=cl(o);el.style.opacity=o>.999?1:o.toFixed(3);el.style.visibility=o<.004?'hidden':'visible'};
const blur=(el,b)=>{el.style.filter=b>.12?`blur(${b.toFixed(2)}px)`:'none'};
const h=(html,cls)=>{const d=document.createElement('div');if(cls)d.className=cls;d.innerHTML=html;return d};
const ic=(n,s=24,c='currentColor',w=2)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const PHD={made:'made4',feet:'feet1'},picURI=k=>'photos/'+(PHD[k]||k)+'.jpg';
// which real photo stands in for which of Sam's days
const DAYPIC={16:'made4',15:'feet1',14:'made3',12:'made2',11:'made7',9:'made8',8:'made1',7:'made6',6:'feet2',5:'made5',3:'made2',1:'made7',30:'made3'};
const img=(k,css='')=>`<img decoding="sync" src="${picURI(k)}" style="${css}">`;
// the Oxygen mark: 6 filled electrons, 2 open ones for a friend
function mark(size,{line=INK,dot=MASK,spark='#fff',gap='none',spin=0}={}){const a=[-103,-77,167,193,-13,103],o=[13,77];const p=d=>[100+74*Math.cos((d+spin)*Math.PI/180),100+74*Math.sin((d+spin)*Math.PI/180)].map(v=>v.toFixed(2));
 return `<svg class="mk" width="${size}" height="${size}" viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="none" stroke="${line}" stroke-width="9"/><circle cx="100" cy="100" r="38" fill="${line}"/><path d="M100 70c4 19.300 10.700 26 30 30-19.300 4-26 10.700-30 30-4-19.300-10.700-26-30-30 19.300-4 26-10.700 30-30z" fill="${spark}"/>${a.map(d=>{const[x,y]=p(d);return `<circle cx="${x}" cy="${y}" r="15" fill="${dot}" stroke="${line}" stroke-width="7"/>`}).join('')}${o.map(d=>{const[x,y]=p(d);return `<circle cx="${x}" cy="${y}" r="12.500" fill="${gap==='none'?'#dff1ff':gap}" stroke="${line}" stroke-width="6"/>`}).join('')}</svg>`}
// ---------- silk: a folded sheet of light, drawn small and scaled up smoothly ----------
const SW=640,SH=360;
function ramp(stops){const L=new Float32Array(1024*3);for(let i=0;i<1024;i++){const u=i/1023;let k=0;while(k<stops.length-2&&stops[k+1][0]<=u)k++;const a=stops[k],b=stops[k+1],v=E.sine(cl((u-a[0])/(b[0]-a[0])));const A=hex(a[1]),B=hex(b[1]);for(let j=0;j<3;j++)L[i*3+j]=lerp(A[j],B[j],v)}return L}
const RAMP={
 a:ramp([[0,'#fbfdff'],[.13,'#f4faff'],[.19,'#cfe6fd'],[.25,'#6fb0ee'],[.29,'#8cc3f6'],[.335,'#d9f0ff'],[.352,'#f0fcff'],[.36,'#8accff'],[.42,'#8ecfff'],[.62,'#8fd0ff'],[.74,'#a5dcff'],[.88,'#d4eefe'],[1,'#f3faff']]),
 b:ramp([[0,'#c7f0ff'],[.12,'#9ad4ff'],[.22,'#86c4fb'],[.34,'#6aa9ea'],[.42,'#a9dcfb'],[.455,'#dffaff'],[.47,'#7fbdf4'],[.55,'#5f9fe2'],[.62,'#8ecbfb'],[.7,'#dcf6ff'],[.78,'#ffffff'],[1,'#f7fbff']]),
 c:ramp([[0,'#7db9f0'],[.2,'#74b2ec'],[.34,'#6aa8e6'],[.42,'#a8dcfc'],[.45,'#e2fbff'],[.465,'#86c6f7'],[.5,'#d4f3ff'],[.53,'#6da9e8'],[.6,'#b9defb'],[.66,'#ffffff'],[1,'#ffffff']]),
 d:ramp([[0,'#e6f6ff'],[.1,'#a9dcff'],[.22,'#74b4f0'],[.33,'#bfe4fd'],[.4,'#f1fdff'],[.415,'#8accff'],[.55,'#8fd0ff'],[.7,'#c4e8ff'],[.8,'#78b7f2'],[.9,'#d2efff'],[1,'#ffffff']])};
function silk(cv,name,f){const g=cv._g||(cv.width=SW,cv.height=SH,cv._g=cv.getContext('2d')),im=cv._i||(cv._i=g.createImageData(SW,SH)),D=im.data,L=RAMP[name];let o=0;
 for(let y=0;y<SH;y++){const v=y/SH,[x0,w,b]=f(v);for(let x=0;x<SW;x++){const u0=(x/SW-x0)/w;let u=u0+b*Math.sin(u0*5.2+v*2.1);u=u<0?0:u>1?1:u;const p=u*1023,i=p|0,fr=p-i,j=i*3,k=i<1023?j+3:j;D[o]=L[j]+(L[k]-L[j])*fr;D[o+1]=L[j+1]+(L[k+1]-L[j+1])*fr;D[o+2]=L[j+2]+(L[k+2]-L[j+2])*fr;D[o+3]=255;o+=4}}
 g.putImageData(im,0,0)}
// ---------- kinetic line: words arrive one by one while the line keeps itself centred ----------
class Line{constructor(root,words,{fs=56,y=540,color=INK,w=460,ls=-.028,icon=null,iconGap=.42}={}){this.fs=fs;this.y=y;this.color=color;this.el=h('','ln');this.el.style.cssText=`position:absolute;left:0;top:0;font-size:${fs}px;font-weight:${w};letter-spacing:${ls}em;color:${color};white-space:pre;transform-origin:0 0`;
  this.hl=h('','');this.hl.style.cssText='position:absolute;left:0;top:0;transform-origin:0 50%';this.el.append(this.hl);
  this.ws=words.map(t=>{const s=document.createElement('span');s.textContent=t;s.style.cssText='position:absolute;left:0;top:0;line-height:1.3';this.el.append(s);return s});
  if(icon){const s=document.createElement('span');s.innerHTML=icon;s.style.cssText='position:absolute;left:0;top:0;line-height:0';this.el.append(s);this.ico=s}
  this.iconGap=iconGap;root.append(this.el)}
 measure(){if(this.m)return;this.m=this.ws.map(s=>s.offsetWidth);this.sp=this.fs*.235;this.hh=this.ws[0].offsetHeight;if(this.ico)this.iw=this.ico.firstChild.getBoundingClientRect?Number(this.ico.firstChild.getAttribute('width')):this.fs}
 // o: starts[], enter:'plain'|'blue'|'gold', zoom:[t,scale,dur], hl:{t,from,to,dur,gold}, out:t, iconAt
 draw(t,o){this.measure();const n=this.ws.length;let xs=[],x=0;const vis=[];
  for(let i=0;i<n;i++){const a=o.starts[i],p=E.cub(seg(t,a-.06,a+.26));vis.push(p);xs.push(x);x+=(this.m[i]+(i<n-1?this.sp:0))*p}
  let total=x,A=0;if(o.wipe){A=(xs[o.wipe.upto+1]??0)*E.io(seg(t,o.wipe.t,o.wipe.t+o.wipe.dur));total-=A;for(let i=0;i<n;i++)xs[i]-=A}let ix=0,ip=0;if(this.ico){ip=E.cub(seg(t,o.iconAt??o.starts[0]-.3,(o.iconAt??o.starts[0]-.3)+.25));ix=total+(total>1?this.fs*this.iconGap:0);total=ix+this.iw*ip}
  let s=1+.010*(t-o.starts[0]);let zp=0;if(o.zoom){zp=ez(E.io,t,o.zoom[0],o.zoom[0]+(o.zoom[2]||.3));s*=lerp(1,o.zoom[1],zp)}
  let ob=0,oo=1;if(o.out!==undefined){const q=seg(t,o.out,o.out+.24);oo=1-E.in2(q);ob=q*q*13;s*=1+.05*E.in2(q)}
  const cx=960+(o.dx?o.dx(t):0),cy=this.y+(o.dy?o.dy(t):0);this.s=s;this.x0=cx-total*s/2;
  tf(this.el,cx-total*s/2,cy-this.hh*s/2,s);op(this.el,t<o.starts[0]-.32&&!this.ico?0:oo);blur(this.el,ob/s);
  const mode=o.enter||'plain',C1=mode==='gold'?'#c98a00':'#2f86e5';
  this.ws.forEach((w,i)=>{const a=o.starts[i],p=E.cub(seg(t,a,a+.2)),q=seg(t,a,a+.2);op(w,p);w.style.transform=`translate(${xs[i].toFixed(2)}px,${((1-p)*this.fs*.24).toFixed(2)}px) rotate(${((1-p)*3).toFixed(2)}deg)`;blur(w,(1-q)*this.fs*.12);if(o.wipe)w.style.clipPath=xs[i]<0?`inset(-10% 0 -10% ${cl(-xs[i]/this.m[i],0,1)*100}%)`:'none';
   w.style.color=mode==='plain'?this.color:mix(C1,this.color,E.sine(seg(t,a+.26,a+.52)))});
  if(this.ico){op(this.ico,ip);this.ico.style.transform=`translate(${ix.toFixed(2)}px,${((this.hh-this.iw)/2).toFixed(2)}px) rotate(${(o.iconRot?o.iconRot(t):0).toFixed(2)}deg)`}
  if(o.hl){const k=o.hl,a=Math.max(o.wipe&&A>0?0:-1e9,xs[k.from])-this.fs*.075,b=Math.max(...xs.slice(0,k.to+1).map((v,i)=>v+this.m[i]*vis[i]))+this.fs*.075,p=E.io(seg(t,k.t,k.t+(k.dur||.34)));this.hl.style.opacity=1;set(this.hl,{width:(b-a).toFixed(2)+'px',height:(this.hh*.94).toFixed(1)+'px',background:k.gold?'linear-gradient(100deg,#ffd75c,#ffe9a6 70%,#fff1c7)':'linear-gradient(100deg,#a9d8ff,#cfe8ff 60%,#e0f1ff)',transform:`translate(${a.toFixed(2)}px,${(this.hh*.03).toFixed(1)}px) scaleX(${p.toFixed(4)})`});op(this.hl,p>.001?1-(k.off?seg(t,k.off,k.off+.3):0):0)}else op(this.hl,0)}}
const ACTS=[];const scene=(id,a,b,build,draw)=>{const el=h('','sc');el.id=id;document.getElementById('stage').append(el);const st=build(el)||{};ACTS.push({a,b,el,draw,st})};
const IN=(t,a,d=.28)=>seg(t,a,a+d);
// a whole scene arriving out of a blur, or leaving into one
function whole(el,t,{in:i,out:o,id=.3,od=.28,from=.94,to=1.06,ox='50%',oy='50%',b=18}){let s=1,op_=1,bl=0;if(i!==undefined){const p=seg(t,i,i+id),q=E.cub(p);s*=lerp(from,1,q);op_*=E.sine(p);bl+=(1-q)*b}if(o!==undefined){const p=seg(t,o,o+od);s*=lerp(1,to,E.in2(p));op_*=1-E.in2(p);bl+=p*p*b}el.style.transformOrigin=`${ox} ${oy}`;el.style.transform=`scale(${s.toFixed(5)})`;op(el,op_);blur(el,bl)}
const CUR={arrow:`<svg width="44" height="44" viewBox="0 0 24 24"><path d="M5.500 3.200l13.200 7.300-5.800 1.700-3.100 5.300z" fill="#0b1626" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></svg>`,
 hand:`<svg width="44" height="44" viewBox="0 0 24 24"><path d="M9 11V4.700a1.500 1.500 0 0 1 3 0V10l.2-.1a1.400 1.400 0 0 1 2.600.6 1.400 1.400 0 0 1 2.500.7 1.300 1.300 0 0 1 2.200 1V15c0 3.600-2.100 6-5.700 6-2.900 0-4.200-1.200-5.500-3.400L5.700 13.900c-.9-1.500.9-2.800 2.100-1.600z" fill="#fff" stroke="#0b1626" stroke-width="1.300" stroke-linejoin="round"/></svg>`};
