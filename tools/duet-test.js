// Run separately from the campaign tests. Only the local Node process uses this room list.
const {Stage,rooms}=require('../src/sim');
const assert=require('node:assert/strict');
rooms.splice(0,rooms.length,...require('../src/duet'));
const routes=require('./duet-routes');
const move=(s,dir,n,jump=false)=>{for(let j=0;j<n;j++)s.step(dir,jump&&j===0)};
function run(s,steps){
  for(let [action,...args] of steps){
    if(action==='move')move(s,...args);
    else s.act(action,...args);
  }
}
for(let i=0;i<rooms.length;i++){
  const s=new Stage(i);
  run(s,routes[i]);
  assert(s.win&&s.ghost&&!s.restarts);
  console.log('PASS',s.m.title);
}
// Pausing in the middle of a push must pause the platform too.
const s=new Stage(0);
s.act('record');
move(s,0,65);move(s,-1,64);
const mid=s.lens;
move(s,0,35);move(s,-1,111);
s.act('record');
assert.equal(s.lens,s.m.lampStart);
move(s,1,22,true);move(s,0,107);
assert.equal(s.p.ride,'light0');
assert(Math.abs(s.lens-mid)<.01);
const stop=s.lights[0].x;
move(s,0,35);
assert.equal(s.lights[0].x,stop);
move(s,0,111);
assert.equal(s.lens,s.m.rail[0]);
assert(s.p.x>850&&s.p.ride==='light0');
s.reset('reset');
assert.equal(s.lens,s.m.lampStart);
move(s,-1,49);
const now=s.lens;
move(s,0,21);
assert.equal(s.lens,now,'the echo should not pull the lamp back to its recorded position');
s.reset('undo');
assert.equal(s.lens,s.m.lampStart);
assert(!s.ghost&&!s.tape);
console.log('PASS echo moves the physical lamp only by contact, pauses, Q and Z');
// Boarding the shadow works with different waiting times; no preassigned time or distance.
for(let wait of [0,22,60,110,180]){
  const r=new Stage(0);
  r.act('record');
  move(r,0,wait);move(r,-1,173);
  r.act('record');
  move(r,1,22,true);move(r,0,wait+185);
  assert(r.p.ride==='light0'&&r.p.x>820,wait);
  move(r,1,63,true);
  assert(r.win&&!r.restarts);
}
console.log('PASS ferry with 0 to 3 seconds of recorded delay');
// Second valid solution: walk the bridge first, use a stationary echo as a ledge.
// The close-range ball still has to hit the wall before the light disappears.
for(let y of [225,234,246,253]){
  const b=new Stage(1);
  b.act('phase',[751,165]);move(b,0,60);
  assert(b.lit);
  move(b,1,130);
  assert.equal(b.p.ride,'light0');
  b.act('record');move(b,0,16);b.act('record');
  move(b,0,48,true);
  assert.equal(b.p.ride,'echo');
  b.act('phase',[752,y]);
  assert(b.lit&&b.balls.length);
  move(b,0,12);
  assert(!b.lit&&b.p.ride==='echo');
  move(b,1,118,true);
  assert(b.win&&!b.restarts);
}
console.log('PASS a second route with near-wall aiming and no moving jump');
// No light-transmitting aperture can also let a floor-level jumper exit.
for(let y=130;y<=201;y++){
  const b=new Stage(1);
  b.act('phase',[748,y]);move(b,0,60);
  if(!b.lit) continue;
  move(b,1,130);move(b,1,120,true);
  assert(!b.win&&b.p.x<=713);
}
console.log('PASS a single opening cannot double as both bridge light and passage');
