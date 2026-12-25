const W=1920,H=1080;let NOW=0,c,G={},OFF,OF2,NZ=[];
const OR='#f0592b',CR='#f4ead6',AM='#ffb861',DK='#05070c';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>{x=cl(x);return x*x*(3-2*x)},pr=(t,a,d=.6)=>ez((t-a)/d),lerp=(a,b,k)=>a+(b-a)*k;
const wd=(t,a,b,d=.5)=>pr(t,a,d)*(1-pr(t,b-d,d));
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
function A(a,fn){if(a<=0.003)return;c.save();c.globalAlpha*=cl(a);fn();c.restore()}
function R(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function rg(x,y,r,col,a=1,op){c.save();if(op)c.globalCompositeOperation=op;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
// photo with camera move: z from->to, pan in px
let used=[];const MISS=new Set();
function P(n,k,o={}){const{z=[1,1.1],x=[0,0],y=[0,0],d=0,r=0}=o,s=lerp(z[0],z[1],k),im=G[n];if(used.indexOf(n)<0)used.push(n);if(!im){MISS.add(n);R(0,0,W,H,'#223');return}c.save();c.translate(960+lerp(x[0],x[1],k),540+lerp(y[0],y[1],k));if(r)c.rotate(r);c.scale(s,s);c.drawImage(im,-1056,-594,2112,1188);c.restore();if(d)R(0,0,W,H,`rgba(3,5,10,${d})`)}
function T(s,x,y,size,o={}){const{col=CR,k=1,al='center',f='Kufi',w=700,sh=1}=o;if(k<=0.003)return;c.save();c.globalAlpha*=cl(k);c.direction='rtl';c.textAlign=al;c.textBaseline='middle';c.font=`${w} ${size}px ${f}`;if(sh){c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=size*.3;c.shadowOffsetY=3}c.fillStyle=col;c.fillText(s,x,y+(1-cl(k))*16);c.restore()}
// lower-third style heading: big kufi, thin line, small second line. right aligned
function HD(a,b,k,o={}){const{x=1800,y=250,size=104,col=OR}=o;if(k<=0)return;c.save();c.translate(x-300,y+50);c.scale(1,.42);rg(0,0,760,'rgba(3,5,10,.85)',cl(k));c.restore();T(a,x,y,size,{col,k,al:'right'});c.save();c.globalAlpha*=cl(k);R(x-420*k,y+size*.68,420*k,4,'rgba(244,234,214,.85)');c.restore();if(b)T(b,x,y+size*.68+52,50,{k:cl(k*1.6-.6),al:'right',w:500})}
function BIG(s,k,o={}){T(s,o.x||960,o.y||470,o.size||170,{col:o.col||OR,k})}
const tag='مشهد تخيلي';
function flash(t,at,d=.45){if(t>=at&&t<at+d)A(1-(t-at)/d,()=>R(0,0,W,H,'#fff'))}
function env(t){return ENV[Math.floor(t*100)]||0}
function wave(y,amp,t,a=1,col=AM){A(a,()=>{const n=120,w=1500/n;c.fillStyle=col;for(let i=0;i<n;i++){const e=env(t-Math.abs(i-60)*.012),h=4+amp*e*(.55+.45*Math.sin(i*2.3+t*9))*Math.exp(-(((i-60)/42)**2));c.fillRect(210+i*w,y-h/2,w*.5,h)}})}
function torch(n,k,t,path,o={}){P(n,k,{...o,d:.86});const[x,y,r]=path(t);const x2=OF2.getContext('2d');const keep=c;c=x2;c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);if(o.draw)o.draw();else P(n,k,o);c.globalCompositeOperation='destination-in';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#000');g.addColorStop(.55,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c=keep;c.drawImage(OF2,0,0);rg(x,y,r*.9,'#ffe6b8',.16,'screen')}
function stamp(s,t,at,x=1420,y=330){const k=(t-at)/.22;if(k<=0)return;A(k*2,()=>{c.save();c.translate(x,y);c.rotate(-.09);const z=lerp(1.9,1,ez(k));c.scale(z,z);c.font='700 118px Kufi';const w=c.measureText(s).width+100;c.fillStyle='rgba(5,7,12,.72)';c.fillRect(-w/2,-95,w,190);c.strokeStyle=OR;c.lineWidth=9;c.strokeRect(-w/2,-95,w,190);T(s,0,2,118,{col:OR,sh:0});c.restore()})}
