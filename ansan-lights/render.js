// usage: node render.js <photo dir with 1.jpg..11.jpg> <@fontsource/noto-sans-kr package dir> <out.mp4> [music.wav]   (needs playwright, ffmpeg)
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
const [photos,font,out,music]=process.argv.slice(2);
// [photo, label, title, seconds]
const S=[[1,'안산문화광장','안산 겨울<br>빛의나라',3],[5,'입장하는 순간','빛기둥이<br>번쩍!',2],[3,'겨울 놀이','반짝반짝<br>회전목마',2],
[4,'포토 스팟 01','별빛 터널 속으로',2],[6,'포토 스팟 02','빛으로 핀 꽃밭',2],[11,'포토 스팟 03','황금빛 사슴',2],[10,'쉬어 가기','소나무에 걸린 별',2],
[8,'커플 추천','반지 벤치 한 컷',2],[9,'체험','새해 소원 적기',2],[7,'새해 인사','WELCOME 2027',2],[2,'올겨울 산책 코스','안산에서<br>만나요!',3]];
const total=S.reduce((a,s)=>a+s[3],0),N=Math.round(total*30);
let css='';for(const w of [500,900])css+=fs.readFileSync(`${font}/${w}.css`,'utf8').replace(/'Noto Sans KR'/g,"'NK'").replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(`${font}/files/${f}`).toString('base64')})`);
// whole photo is always shown (never cropped) so the watermark stays; a blurred copy fills the frame
const html=`<meta charset="utf-8"><style>${css}
*{margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;background:#000;font-family:NK;color:#fff;text-align:center;word-break:keep-all}
.s{position:absolute;inset:0;perspective:1600px;opacity:0;overflow:hidden}.bg{position:absolute;inset:-80px;width:1240px;height:2080px;object-fit:cover;filter:blur(45px) brightness(.35)}
.ph{position:absolute;left:0;width:1080px}.t{position:absolute;left:0;right:0;bottom:70px;text-shadow:0 4px 24px #000}
.fx{position:absolute;inset:0}#fl{background:#fff;opacity:0}.l{font-size:44px;font-weight:900;color:#ffd166;letter-spacing:3px}h1{font-size:92px;font-weight:900;line-height:1.2;margin-top:8px}</style>
`+S.map(([n,l,h])=>{const u=`data:image/jpeg;base64,${fs.readFileSync(`${photos}/${n}.jpg`).toString('base64')}`;return `<div class="s"><img class="bg" src="${u}"><img class="ph" src="${u}"><div class="t"><div class="l">${l}</div><h1>${h}</h1></div></div>`}).join('')+'<canvas class="fx" id="cv" width="1080" height="1920"></canvas><div class="fx" id="fl"></div>';
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.setContent(html);
 await p.evaluate(async()=>{for(const w of [500,900])await document.fonts.load(`${w} 50px NK`,document.body.innerText);await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode()));
  for(const i of document.querySelectorAll('.ph')){const h=1080*i.naturalHeight/i.naturalWidth;i.style.top=(h>1200?150:(1920-h)/2)+'px'}});
 await p.evaluate(S=>{const els=[...document.querySelectorAll('.s')],c=x=>Math.min(1,Math.max(0,x)),out=x=>1-Math.pow(1-c(x),4);
  const g=cv.getContext('2d'),r=n=>{const x=Math.sin(n*91.7)*43758.5;return x-Math.floor(x)};
  window.seek=t=>{let a=0,cur=0,u0=0;els.forEach((e,i)=>{const d=S[i][3],u=t-a;if(u>=0&&u<d){cur=i;u0=u}a+=d;
   e.style.opacity=u>=0&&u<d?1:0;if(u<0||u>=d)return;
   // 3D: the photo card flies in from depth, floats, then rushes past the camera
   const k=out(u/.6),o=i===S.length-1?0:c((u-(d-.3))/.3)**2,side=i%2?1:-1,ph=e.querySelector('.ph');
   const z=-3200*(1-k)+1150*o+40*c(u/d)+35*Math.exp(-9*(u%.5))*(u>.6);
   ph.style.transform=`translateZ(${z}px) rotateY(${side*(80*(1-k)+7*Math.sin(u*2.2)*k-40*o)}deg) rotateX(${18*(1-k)-4*Math.sin(u*1.7)*k}deg) scale(.94)`;
   ph.style.filter=`brightness(${1+.6*(1-k)+.8*o}) saturate(1.2)`;ph.style.opacity=1-.7*o;ph.style.boxShadow='0 0 90px rgba(255,205,110,.55)';
   const x=e.querySelector('.t'),q=c((u-.12)/.35),pop=q?1+2.7*Math.pow(q-1,3)+1.7*Math.pow(q-1,2):0;
   x.style.opacity=c(q*3);x.style.transform=`scale(${.4+.6*pop})`});
  fl.style.opacity=t<.05?0:.75*Math.exp(-u0*14);
  g.clearRect(0,0,1080,1920);
  for(let n=0;n<130;n++){const y=(r(n)*2000+t*(70+r(n+1)*160))%2000-40,x=r(n+2)*1080+Math.sin(t*1.5+n)*25;
   g.fillStyle=`rgba(255,255,255,${.25+r(n+3)*.5})`;g.beginPath();g.arc(x,y,2+r(n+4)*5,0,7);g.fill()}
  // light streaks flying toward the viewer
  for(let n=0;n<90;n++){const q=(r(n+40)+t*.55)%1,an=r(n+11)*6.283,R0=80+q*q*1400,R1=R0+20+q*q*(u0<.45||u0>1.7?260:60);
   g.strokeStyle=`rgba(${n%3?'255,215,130':'200,225,255'},${q*.75})`;g.lineWidth=1+q*4;g.beginPath();
   g.moveTo(540+Math.cos(an)*R0,960+Math.sin(an)*R0);g.lineTo(540+Math.cos(an)*R1,960+Math.sin(an)*R1);g.stroke()}
  g.lineCap='round';for(let n=0;n<14;n++){const p=(t*1.3+r(n+7))%1,s=Math.sin(p*3.14)*(14+r(n)*26),seed=n+Math.floor(t*1.3+r(n+7))*31,x=r(seed)*1080,y=250+r(seed+5)*1150;
   g.strokeStyle='rgba(255,232,160,.9)';g.lineWidth=3;g.beginPath();g.moveTo(x-s,y);g.lineTo(x+s,y);g.moveTo(x,y-s);g.lineTo(x,y+s);g.stroke()}};},S);
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-r','30','-i','-',...(music?['-i',music,'-c:a','aac','-shortest']:[]),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();ff.on('close',c=>{console.log('ffmpeg exit',c,total+'s');b.close()});
})();
