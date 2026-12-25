// usage: node render.js <@fontsource/noto-sans-kr package dir> <out.mp4>   (needs playwright, ffmpeg)
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
const [font,out]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+path.join(__dirname,'index.html'));
 let css='';for(const w of [500,900])css+=fs.readFileSync(`${font}/${w}.css`,'utf8').replace(/'Noto Sans KR'/g,"'NK'").replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(`${font}/files/${f}`).toString('base64')})`);
 await p.addStyleTag({content:css});
 await p.evaluate(async()=>{for(const w of [500,900])await document.fonts.load(`${w} 50px NK`,document.body.innerText);await document.fonts.ready});
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-r','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20',out],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<900;i++){await p.evaluate(t=>seek(t),i/30);const s=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();ff.on('close',c=>{console.log('ffmpeg exit',c);b.close()});
})();
