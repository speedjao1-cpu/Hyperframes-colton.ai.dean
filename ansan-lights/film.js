// usage: node film.js <photo dir with 1.jpg..11.jpg> <@fontsource/noto-sans-kr package dir> <out.mp4> [music.wav]   (needs playwright, ffmpeg)
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
const [photos,font,out,music]=process.argv.slice(2);
// original short "금빛을 깨우는 사슴": one colour rule (gold wakes the world), handheld camera, 35mm grain, hard cuts
// [photo, label, line, seconds]
const S=[[11,'금빛을 깨우는 사슴','불이 꺼진 겨울밤,',3.5],[1,'','사슴 한 마리가<br>깨어났습니다',2.5],[5,'','첫 번째 빛',2],[4,'','빛의 길을 따라',2],
[6,'','얼었던 땅에<br>꽃이 피고',2],[3,'','멈춘 말들이<br>달립니다',2],[10,'','별은 소나무에',1.5],[9,'','소원은 상자에',2],[8,'','약속은 반지에',1.5],
[7,'','2027년으로',1.5],[2,'안산문화광장','당신의 빛도<br>여기 있어요',3.5]];
const total=S.reduce((a,s)=>a+s[3],0),N=Math.round(total*30);
let css='';for(const w of [500,900])css+=fs.readFileSync(`${font}/${w}.css`,'utf8').replace(/'Noto Sans KR'/g,"'NK'").replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(`${font}/files/${f}`).toString('base64')})`);
// whole photo is always shown (never cropped) so the watermark stays; a blurred copy fills the frame
const html=`<meta charset="utf-8"><style>${css}
*{margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;background:#000;font-family:NK;color:#fff;text-align:center;word-break:keep-all}
.cam{position:absolute;inset:0}.g{filter:grayscale(1) brightness(.45) contrast(1.15)}.s{position:absolute;inset:0;opacity:0;overflow:hidden}.bg{position:absolute;inset:-80px;width:1240px;height:2080px;object-fit:cover;filter:blur(45px) brightness(.35)}
.ph{position:absolute;left:0;width:1080px}.t{position:absolute;left:0;right:0;bottom:70px;text-shadow:0 4px 24px #000}
.fx{position:absolute;inset:0}.l{font-size:44px;font-weight:900;color:#ffd166;letter-spacing:3px}h1{font-size:82px;font-weight:900;line-height:1.2;margin-top:8px}</style>
`+S.map(([n,l,h])=>{const u=`data:image/jpeg;base64,${fs.readFileSync(`${photos}/${n}.jpg`).toString('base64')}`;return `<div class="s"><img class="bg" src="${u}"><div class="cam"><img class="ph g" src="${u}"><img class="ph c" src="${u}"></div><div class="t"><div class="l">${l}</div><h1>${h}</h1></div></div>`}).join('')+'<canvas class="fx" id="cv" width="540" height="960" style="width:1080px;height:1920px"></canvas>';
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.setContent(html);
 await p.evaluate(async()=>{for(const w of [500,900])await document.fonts.load(`${w} 50px NK`,document.body.innerText);await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode()));
  for(const i of document.querySelectorAll('.ph')){const h=1080*i.naturalHeight/i.naturalWidth;i.style.top=(h>1200?150:(1920-h)/2)+'px'}});
 await p.evaluate(S=>{const els=[...document.querySelectorAll('.s')],c=x=>Math.min(1,Math.max(0,x)),g=cv.getContext('2d');
  const r=n=>{const x=Math.sin(n*91.7)*43758.5;return x-Math.floor(x)};
  const grain=[0,1,2,3,4,5].map(k=>{const d=g.createImageData(540,960);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=30}return d});
  window.seek=t=>{let a=0;els.forEach((e,i)=>{const d=S[i][3],u=t-a;a+=d;e.style.opacity=u>=0&&u<d?1:0;if(u<0||u>=d)return;
   // handheld camera: never still
   const x=9*Math.sin(t*2.3)+5*Math.sin(t*5.1+i),y=8*Math.sin(t*1.9+i)+4*Math.sin(t*6.7),z=1.0+.05*u/d;
   e.querySelector('.cam').style.transform=`translate(${x}px,${y}px) rotate(${.35*Math.sin(t*1.4+i)}deg) scale(${z})`;
   // colour rule: the world is grey until golden light reaches it
   const k=c((u-(i?0.1:1.2))/(i?0.7:1.8)),R=k*k*(3-2*k)*1500,col=e.querySelector('.c');
   col.style.clipPath=`circle(${R}px at 50% 50%)`;col.style.filter=`saturate(1.25) brightness(${1+.35*(1-k)}) drop-shadow(0 0 40px rgba(255,200,69,.6))`;
   const tx=e.querySelector('.t');tx.style.opacity=c((u-.2)/.4);tx.style.transform=`translate(${x*.4}px,${20*(1-c((u-.2)/.5))}px)`});
  g.putImageData(grain[Math.floor(t*24)%6],0,0);
  for(let n=0;n<45;n++){const q=(r(n)+t*(.04+r(n+1)*.07))%1,px=r(n+2)*540+Math.sin(t+n)*20,py=960-q*960,s=1+r(n+3)*3;
   g.fillStyle=`rgba(255,200,69,${Math.sin(q*3.14)*.8})`;g.beginPath();g.arc(px,py,s,0,7);g.fill()}};},S);
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-r','30','-i','-',...(music?['-i',music,'-c:a','aac','-shortest']:[]),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();ff.on('close',c=>{console.log('ffmpeg exit',c,total+'s');b.close()});
})();
