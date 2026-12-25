// usage: node render.js <photo dir with 1.jpg..11.jpg> <@fontsource/noto-sans-kr package dir> <out.mp4>   (needs playwright, ffmpeg)
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
const [photos,font,out]=process.argv.slice(2);
// [photo, label, title, seconds]
const S=[[1,'안산문화광장','안산 겨울<br>빛의나라',4],[5,'빛의나라 입구','광장을 가르는<br>빛기둥',3],[3,'겨울 놀이','반짝이는<br>회전목마',3.5],
[4,'포토 스팟 01','별빛 터널',3.5],[6,'포토 스팟 02','빛으로 핀 꽃밭',3],[11,'포토 스팟 03','황금빛 사슴 가족',3],[10,'쉬어 가기','소나무에 걸린 별',3],
[8,'커플 추천','반지 벤치에서<br>한 컷',3],[9,'체험','소원박스에<br>새해 소원',3],[7,'새해 인사','WELCOME 2027',3],[2,'올겨울 산책 코스','안산에서 만나요',4]];
const total=S.reduce((a,s)=>a+s[3],0),N=Math.round(total*30);
let css='';for(const w of [500,900])css+=fs.readFileSync(`${font}/${w}.css`,'utf8').replace(/'Noto Sans KR'/g,"'NK'").replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(`${font}/files/${f}`).toString('base64')})`);
// whole photo is always shown (never cropped) so the watermark stays; a blurred copy fills the frame
const html=`<meta charset="utf-8"><style>${css}
*{margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;background:#000;font-family:NK;color:#fff;text-align:center;word-break:keep-all}
.s{position:absolute;inset:0;opacity:0;overflow:hidden}.bg{position:absolute;inset:-80px;width:1240px;height:2080px;object-fit:cover;filter:blur(45px) brightness(.35)}
.ph{position:absolute;left:0;width:1080px}.t{position:absolute;left:0;right:0;bottom:70px;text-shadow:0 4px 24px #000}
.l{font-size:40px;font-weight:900;color:#ffd166;letter-spacing:3px}h1{font-size:76px;font-weight:900;line-height:1.2;margin-top:8px}</style>
`+S.map(([n,l,h])=>{const u=`data:image/jpeg;base64,${fs.readFileSync(`${photos}/${n}.jpg`).toString('base64')}`;return `<div class="s"><img class="bg" src="${u}"><img class="ph" src="${u}"><div class="t"><div class="l">${l}</div><h1>${h}</h1></div></div>`}).join('');
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.setContent(html);
 await p.evaluate(async()=>{for(const w of [500,900])await document.fonts.load(`${w} 50px NK`,document.body.innerText);await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode()));
  for(const i of document.querySelectorAll('.ph')){const h=1080*i.naturalHeight/i.naturalWidth;i.style.top=(h>1200?150:(1920-h)/2)+'px'}});
 await p.evaluate(S=>{const els=[...document.querySelectorAll('.s')],c=x=>Math.min(1,Math.max(0,x));
  window.seek=t=>{let a=0;els.forEach((e,i)=>{const d=S[i][3],u=t-a;a+=d;
   // next slide fades in on top of the previous one, so no black flash between photos
   e.style.opacity=u<0||u>d+.5?0:(i?c(u/.5):1);
   e.querySelector('.ph').style.transform=`scale(${1+.035*c(u/(d+.5))})`;
   const k=1-Math.pow(1-c((u-.25)/.6),3),x=e.querySelector('.t');x.style.opacity=k*c((d-u)/.3+(i===S.length-1?9:0));x.style.transform=`translateY(${(1-k)*50}px)`})}},S);
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-r','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();ff.on('close',c=>{console.log('ffmpeg exit',c,total+'s');b.close()});
})();
