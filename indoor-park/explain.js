// usage: node explain.js <robot-slide.mp4> <dance.mp4> <@fontsource/noto-sans-kr package dir> <workdir> <out.mp4>   (needs playwright, ffmpeg)
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),fs=require('fs');
const [a,b,font,work,out]=process.argv.slice(2);
// [source, start, seconds, zoom from, zoom to, y focus 0..1, label, headline, explanation]
const S=[[a,0,3.5,1.25,1.0,.2,'20초 안내','실내 놀이터<br>뭐가 있을까?','영상으로 핵심만 정리했어요'],
[a,0.8,4,1.0,1.1,.3,'POINT 1','대형 슬라이드','거대 로봇 아래로 쭉 뻗은 미끄럼틀'],
[a,3.3,4,1.05,1.12,.4,'POINT 2','우주 테마','로봇과 우주인 조형물, 네온 조명'],
[b,0,4.5,1.0,1.08,.45,'POINT 3','댄스타임','선생님을 따라 아이들이 함께 춤춰요'],
[b,4.5,4,1.45,1.6,.4,'관람 팁','앞자리를 노려요','춤 시간은 현장에서 미리 확인하세요'],
[a,6.3,2.5,1.0,1.2,.2,'정리','슬라이드 + 우주 + 댄스','이번 주말, 여기 어때?']];
let css=fs.readFileSync(`${font}/900.css`,'utf8').replace(/'Noto Sans KR'/g,"'NK'").replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(`${font}/files/${f}`).toString('base64')})`);
(async()=>{
 const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
 for(const [i,s] of S.entries()){
  await p.setContent(`<meta charset="utf-8"><style>${css}body{margin:0;width:1080px;height:1920px;font-family:NK;font-weight:900;text-align:center;color:#fff;word-break:keep-all}
  div{position:absolute;left:0;right:0;bottom:300px}span{display:inline-block;background:#ffe14d;color:#111;font-size:46px;padding:6px 26px;border-radius:40px}
  p{margin:26px 50px 0;font-size:44px;-webkit-text-stroke:9px #111;paint-order:stroke fill}h1{margin:18px 0 0;font-size:96px;line-height:1.18;-webkit-text-stroke:14px #111;paint-order:stroke fill}</style><div><span>${s[6]}</span><h1>${s[7]}</h1><p>${s[8]}</p></div>`);
  await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${work}/cap${i}.png`,omitBackground:true});
  const [src,ss,d,z0,z1,fy]=s,z=`(${z0}+(${z1-z0})*t/${d}+0.12*exp(-9*t))`;
  execFileSync('ffmpeg',['-y','-v','error','-ss',ss,'-t',d,'-i',src,'-loop','1','-t',d,'-i',`${work}/cap${i}.png`,'-filter_complex',
   `[0:v]fps=30,scale=w='trunc(1080*${z}/2)*2':h='trunc(1920*${z}/2)*2':eval=frame,crop=1080:1920:(iw-1080)/2:(ih-1920)*${fy},eq=saturation=1.2:contrast=1.06,fade=in:st=0:d=0.15:color=white,setsar=1[v0];[1:v]format=rgba,fade=in:st=0.15:d=0.2:alpha=1[c];[v0][c]overlay=format=auto:shortest=1,format=yuv420p[v];[0:a]aresample=44100,afade=in:d=0.05,afade=out:st=${d-.08}:d=0.08[au]`,
   '-map','[v]','-map','[au]','-c:v','libx264','-crf','20','-c:a','aac','-ac','2',`${work}/seg${i}.mp4`].map(String));
 }
 await br.close();
 fs.writeFileSync(`${work}/list.txt`,S.map((_,i)=>`file 'seg${i}.mp4'`).join('\n'));
 execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',`${work}/list.txt`,'-c','copy','-movflags','+faststart',out]);
})();
