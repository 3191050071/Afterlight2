// Exhaustive no-echo search over the current static geometry. Every edge is one
// real left, right or idle input, optionally jumping. Usage: node probe.js [room]
const {Stage,rooms,R,PAD}=require('./sim');
function explore(i){
 const s=new Stage(i);
 const seen=new Set(), q=[];
 const put=()=>{
  const {x,y,vy,ground}=s.p;
  // Arriving empty and arriving with a star have different reachable endings.
  const code=((((x*14000+Math.round(y*20))*600+Math.round(vy*20)+220)*10+s.coyote)*2+Number(ground))*(s.required+1)+s.p.light;
  if(seen.has(code))return;
  seen.add(code);q.push([{...s.p},s.coyote]);
 };
 let maxX=0,maxP=0;
 put();
 while(q.length){
  const [p,coyote]=q.pop();
  for(const dir of [1,0,-1]) for(let j=0;j<=(p.ground||coyote?1:0);j++){
   // Branch the normal simulator at each reachable input state. A buffered jump
   // can equivalently be tapped on its actual takeoff tick.
   s.p={...p}; s.coyote=coyote; s.buffer=0;s.active=true; s.falls=0;
   s.step(dir,!!j);
   if(s.win)throw Error('Room '+(i+1)+' can be finished without recording');
   if(s.falls)continue;
   if(s.p.y<=s.m.end[1]+.001) maxX=Math.max(maxX,s.p.x);
   // For upper exits, estimate how far right a first recording can project
   // a surface within one jump of exit height. A bound, not a solver for echoes.
   if(s.preview.lit&&s.preview.y>0&&s.preview.y<=s.m.end[1]+105)maxP=Math.max(maxP,s.preview.x);
   put();
  }
 }
 console.log('PASS no direct route, room',i+1,{states:seen.size, maxX,maxP,maxLaunchX:maxP+PAD/2+R+24});
}
if(process.argv[2])explore(+process.argv[2]-1);
else for(let i=0;i<rooms.length;i++)explore(i)
