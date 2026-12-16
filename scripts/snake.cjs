// Render GitHub's public activity calendar. No authentication or dependencies.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const page=execFileSync('curl',['-fsSL','--max-time','35','--retry','2','https://github.com/users/RXQ6/contributions'],{encoding:'utf8',maxBuffer:4000000});
const days=[...page.matchAll(/data-date="([\d-]+)"[^>]*data-level="([0-4])"/g)].map(([,date,l])=>({date,l:+l})).sort((a,b)=>a.date.localeCompare(b.date));
if(days.length<360||days.length>371||!days.some(d=>d.l)||days.some((d,i)=>Date.parse(d.date)!==Date.parse(days[0].date)+86400000*i)) throw Error('Invalid calendar');
const offset=new Date(days[0].date).getUTCDay();
const grid=days.map(({l},i)=>({l,x:Math.floor((i+offset)/7),y:(i+offset)%7}));
const width=grid.at(-1).x+1;
let x=-1,y=3;
const path=[[x,y]];
const seen=new Map();
function walk(a,b){
 while(x!==a||y!==b){
  if(x!==a)x+=Math.sign(a-x);else y+=Math.sign(b-y);
  if(!seen.has(x*7+y))seen.set(x*7+y,path.length);
  path.push([x,y]);
 }
}
// Sweep only active columns, alternating vertical direction.
for(let col=0;col<width;col++){
 const ys=grid.filter(c=>c.x===col&&c.l).map(c=>c.y);
 if(!ys.length)continue;
 const lo=ys[0],hi=ys.at(-1);
 const down=Math.abs(y-lo)<=Math.abs(y-hi);
 walk(col,y);walk(col,down?lo:hi);walk(col,down?hi:lo);
}
walk(width+6,y);
const steps=path.length+18,seconds=steps*.105;
const pct=i=>(100*i/steps).toFixed(3)+'%';
console.log(days[0].date,days.at(-1).date,days.length,grid.filter(c=>c.l).length,seconds);
for(const theme of ['light','dark']){
 const dark=theme==='dark';
 const colors=dark?['#161b22','#0e4429','#006d32','#26a641','#39d353']:['#ebedf0','#9be9a8','#40c463','#30a14e','#216e39'];
 const rect=(a,b,s=12)=>'<rect x="'+a+'" y="'+b+'" width="'+s+'" height="'+s+'" rx="2.5"/>';
 let css='.food{animation:fade '+seconds+'s linear infinite}.body{fill:'+(dark?'#a371f7':'#8250df')+'}';
 let svg='<g fill="'+colors[0]+'">';
 for(const c of grid)svg+=rect(c.x*16+2,c.y*16+2);
 svg+='</g>';
 for(const {l,x,y} of grid.filter(c=>c.l)){
  const i=seen.get(x*7+y);
  if(i===undefined) throw Error('missed cell');
  css+='@keyframes f'+i+'{0%,'+pct(i-.3)+'{opacity:1}'+pct(i)+',94%{opacity:0}99%,100%{opacity:1}}';
  svg+='<g class="food" style="animation-name:f'+i+'" fill="'+colors[l]+'">'+rect(x*16+2,y*16+2)+'</g>';
 }
 css+='@keyframes crawl{'+path.map(([a,b],i)=>pct(i)+'{transform:translate('+16*a+'px,'+16*b+'px)}').join('')+'100%{transform:translate(1100px,0)}}.body{animation:crawl '+seconds+'s linear infinite both}@media(prefers-reduced-motion:reduce){.food{animation:none!important}.body{display:none}}';
 for(let i=4;i>=0;i--)svg+='<g class="body" style="animation-delay:'+i*.105+'s">'+rect(i*.8,i*.8,16-i*1.6)+'</g>';
 fs.writeFileSync(__dirname+'/../assets/snake-'+theme+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -16 '+width*16+' 144" width="'+width*16+'" height="144"><title>RXQ6 · GitHub contributions</title><style>'+css+'</style>'+svg+'</svg>');
}
