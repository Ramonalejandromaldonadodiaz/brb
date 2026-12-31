// Hornea el relieve de jeroglíficos (normal + máscara) y la foto provisional. Uso: node hornear.mjs <node_modules> <destino>
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(import.meta.url)('playwright');
const [nm,out]=process.argv.slice(2);
const f=p=>'data:font/woff2;base64,'+fs.readFileSync(path.join(nm,p)).toString('base64');
const b=await chromium.launch();const p=await b.newPage();
await p.setContent(`<style>@font-face{font-family:H;src:url(${f('@fontsource/noto-sans-egyptian-hieroglyphs/files/noto-sans-egyptian-hieroglyphs-egyptian-hieroglyphs-400-normal.woff2')})}
@font-face{font-family:C;src:url(${f('@fontsource/cinzel/files/cinzel-latin-400-normal.woff2')})}</style><p style="font-family:H">𓋹</p><p style="font-family:C">A</p>`);
const r=await p.evaluate(async()=>{
 await document.fonts.load('80px H','𓋹');await document.fonts.load('80px C','A');
 const S=2048,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const c=mk(S,S),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,S,S);
 let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 const G=[...'𓋹𓂀𓆣𓇳𓄤𓊽𓌸𓆼𓇼𓅃𓆃𓈖𓇋𓏏𓎟𓆸𓅓𓂋𓋴𓇯𓁹𓃭𓅱'],N=8,W=S/N;
 x.fillStyle='#000';x.textAlign='center';x.textBaseline='alphabetic';
 for(let i=0;i<N;i++){x.fillRect(i*W-5,0,10,S);if(!i)x.fillRect(S-5,0,10,S);
  let y=20,last='';while(y<S-90){let g;do g=G[Math.floor(R()*G.length)];while(g===last);last=g;
   x.font='200px H';let m=x.measureText(g),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   const k=Math.min(168/w,190/h);x.font=200*k+'px H';m=x.measureText(g);h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   if(y+h>S-16)break;
   x.fillText(g,i*W+W/2+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,y+m.actualBoundingBoxAscent);y+=h+30}}
 const c2=mk(S,S),y=c2.getContext('2d');y.filter='blur(3.5px)';y.drawImage(c,0,0);
 const d=y.getImageData(0,0,S,S).data,n=mk(S,S),z=n.getContext('2d'),o=z.createImageData(S,S),q=o.data,
 H=(i,j)=>d[(((j+S)%S)*S+(i+S)%S)*4]/255;
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const a=(H(i-1,j)-H(i+1,j))*5,e=-(H(i,j-1)-H(i,j+1))*5,l=Math.hypot(a,e,1),k=(j*S+i)*4;
  q[k]=(a/l*.5+.5)*255;q[k+1]=(e/l*.5+.5)*255;q[k+2]=(1/l*.5+.5)*255;q[k+3]=255}
 z.putImageData(o,0,0);
 const m=mk(1024,1024);m.getContext('2d').drawImage(c2,0,0,1024,1024);
 const P=mk(1800,1200),t=P.getContext('2d'),g=t.createRadialGradient(900,520,80,900,600,1100);g.addColorStop(0,'#5b3d18');g.addColorStop(1,'#120b05');
 t.fillStyle=g;t.fillRect(0,0,1800,1200);t.strokeStyle='#e8bf6a';t.lineWidth=3;t.strokeRect(70,70,1660,1060);
 t.fillStyle='#f3d692';t.textAlign='center';t.font='300px H';t.fillText('𓋹',900,600);t.font='84px C';t.fillText('AQUÍ VA SU FOTO',900,820);
 t.font='40px C';t.fillStyle='#c9a566';t.fillText('MARCO PROVISIONAL',900,910);
 return [n.toDataURL('image/webp',.86),m.toDataURL('image/webp',.7),P.toDataURL('image/jpeg',.88)]});
['relieve-n.webp','relieve-m.webp','foto.jpg'].forEach((k,i)=>fs.writeFileSync(path.join(out,k),Buffer.from(r[i].split(',')[1],'base64')));
await b.close();
