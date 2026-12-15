const {Stage,rooms}=require('./sim'),routes=require('./routes'),assert=require('node:assert/strict');
function drive(i,str,debug=false){
 const s=new Stage(i),rides=new Set();
 let elapsed=0;
 for(let token of str.trim().split(/\s+/)){
   if(token==='F')s.record();
   else for(let k=0;k<Math.abs(parseInt(token.replace(/^[JW]/,'')))&&!s.win;k++){
     s.step(token.startsWith('W')?0:token.includes('-')?-1:1,k===0&&token.startsWith('J'));elapsed++;
     if(s.p.ride!==-1)rides.add(s.p.ride)
   }
   if(debug)console.log(token,'tick',s.tick,s.recording?'rec':'   ',Math.round(s.p.x),Math.round(s.p.y),s.p.ground?'G':'-',s.p.ride,'pads',s.pads.map(a=>[Math.round(a.x),Math.round(a.y),+a.lit]),s.falls)
 }
 if(debug)console.log(s.win?'PASS':'FAIL',i+1,rooms[i].title,elapsed);
 return {s,rides}
}
module.exports={drive};
function farChecks(){
 // No reference solution should rely on an exact wait. Vary one pause at a time,
 // without changing any travel distances or moving the jumping-off points.
 let variants=0;
 for(let i=8;i<routes.length;i++){
   const route=routes[i],steps=route.split(' ');
   const {s}=drive(i,route);
   assert.equal(s.p.light,s.required);
   assert(s.tapes.every(t=>t.length<=s.cap+1));
   for(const [j,token] of steps.entries()){
     if(!token.startsWith('W'))continue;
     for(let d=-30;d<=30;d++){
       if(!d||Number(token.slice(1))+d<1)continue;
       const run=steps.slice();run[j]='W'+(Number(token.slice(1))+d);
       const attempt=drive(i,run.join(' ')).s;
       assert(attempt.win&&!attempt.falls,'room '+(i+1)+' wait '+j+' delta '+d);
       variants++
     }
   }
 }
 console.log('PASS',variants,'single-wait variations up to half a second');
 const trip=drive(8,routes[8].replace('W235 -132','W235')).s;
 assert(!trip.win,'a one-way crossing cannot bring the flame home');
 const locked=new Stage(8);
 for(let n=0;n<24;n++)locked.step(-1);
 assert(locked.atDoor&&!locked.win);
 const pickup=drive(9,routes[9].split(' W50 7')[0]+' W50').s;
 assert(pickup.p.light===1&&pickup.p.ride===0);
 pickup.reset();assert(!pickup.p.light&&pickup.tapes[0].at(-1).light===1);
 pickup.reset('undo');assert(!pickup.ghosts.length&&!pickup.p.light);
 const back=drive(11,routes[11]).s;
 assert(back.tapes[0][0].x===1040&&back.tapes[0].at(-1).x===back.anchor.p.x);
 assert(back.tapes[0][0].light===1&&back.tapes[0].at(-1).light===1);
 const relay=drive(14,routes[14]).s;
 assert(!routes[14].includes('J'));
 assert(relay.tapes[1].some(f=>f.ride===0&&f.light===1));
 assert(relay.p.ride===1&&relay.p.light===1);
 // Room 16 must also work when both couriers and the rider swap banks.
 const reflected=routes[15].replace(/(J?)(-?\d+)/g,(m,k,n,offset,str)=>
   str[offset-1]==='W'?m:k+(-Number(n)));
 const other=drive(15,reflected).s;
 assert(other.win&&!other.falls&&other.tapes[0][0].light===2&&other.p.light===3);
 console.log('PASS locked door, return trip, rewind, reverse, jump-free relay, both finale orders')
}
if(require.main===module){
 if(process.argv[2]){
    const i=Number(process.argv[2])-1;drive(i,process.argv[3]||routes[i],true)
 }else{
    assert.equal(rooms.length,routes.length);
    routes.forEach((r,i)=>{
      const {s,rides}=drive(i,r);
      console.log(s.win&&!s.falls?'PASS':'FAIL',i+1,rooms[i].title,'rides',[...rides],s.tapes.length,s.falls);
      assert(s.win&&!s.falls&&!s.recording&&s.tapes.length===s.m.slots&&rides.size===s.m.slots)
    });
    for (const [num,route,limit] of [
      [3,'205 W38 F W90 J1 W46 F -12 J1 W77 J12 W64 J60',1],
      [7,'F 20 J114 W30 J1 W9 F F 36 W154 66 J32 W34 6 J59 F 20 J16 W401 53 J43 W48 J55',2]
    ]){
      const {s}=drive(num-1,route);
      assert(s.win&&!s.falls&&s.tapes.length===limit);
      console.log('PASS alternative solution',num,limit,'echoes')
    }
    const a=new Stage(0);
    a.record();for(let n=0;n<1080;n++)a.step();
    assert(a.armed&&a.tapes.length===1&&a.tapes[0].length===1081);
    a.step(1);for(let n=0;n<2100;n++)a.step();
    assert(a.ghosts[0].x===a.m.start[0]);a.reset('undo');assert(!a.anchor);
    const b=new Stage(6);
    b.record();for(let i=0;i<70;i++)b.step(1);b.record();
    const tape=b.tapes[0];b.record();b.step(-1);b.reset('undo');
    assert(b.tapes[0]===tape&&b.armed&&b.p.x===b.m.start[0]);
    b.record();b.step(1);b.record();b.reset('undo');assert.equal(b.tapes.length,1);
    b.reset('all');assert(!b.anchor&&!b.armed&&!b.tapes.length);
    console.log('PASS auto seal, persistent last pose, partial recording cancellation and layered undo')
    farChecks()
 }
}
