// Each move holds a direction for N simulation ticks, jumping only on the first.
// A shot optionally specifies its world-space aim point. Actions consume no tick.
const Routes = [
  // 01 薄墙那边 · 从台阶折返拿晶片
  [
    ['move',1,33],['move',0,12],['phase'],['move',0,16],
    ['move',1,61],['move',1,36,true],['move',0,9],['move',-1,21],
    ['move',-1,29,true],['move',1,27],['move',1,38,true],['move',1,22],
    ['move',1,42,true],['move',1,40]
  ],
  // 02 穿墙的昨天 · 先向左录制，回溯后再向右开孔
  [
    ['record'],['phase',[250,380]],['move',0,16],['move',-1,75],
    ['move',0,20],['record'],['phase'],['move',0,18],
    ['move',1,136]
  ],
  // 03 差一个肩膀 · 穿墙后再录制
  [
    ['phase'],['move',0,23],['move',1,81],['move',0,9],
    ['record'],['move',1,32],['move',0,12],['record'],
    ['move',0,32],['move',1,32,true],['move',0,17],['move',1,45,true],
    ['move',1,65]
  ],
  // 04 悬停试验 · 提前瞄准顶点
  [
    ['move',1,30],['gravity',[453,318]],['move',0,22],['move',1,26],
    ['move',1,23,true],['move',0,20],['move',1,6],['move',1,39,true],
    ['move',1,90]
  ],
  // 05 顺流而去 · 推箱上带，接触失重
  [
    ['move',1,70],['gravity'],['move',1,26,true],['move',0,66],
    ['move',1,22,true],['move',0,114],['move',1,80,true]
  ],
  // 06 落点 · 站箱顶开墙，搭箱穿过墙，解除重力落在 B 上
  [
    ['move',1,23,true],['move',0,36],['phase'],['move',0,34],
    ['move',-1,19],['move',0,26],['move',1,70],['gravity'],
    ['move',1,26,true],['move',0,123],['gravity'],['move',0,65],
    ['move',1,55,true]
  ],
  // 07 影子阶梯 · 按照光照顺序跳上两块投影
  [
    ['move',1,78],['move',0,26],['move',1,39,true],['move',1,11],
    ['move',0,15],['move',1,39,true],['move',1,21],['move',0,15],
    ['move',1,39,true],['move',1,46]
  ],
  // 08 光的摆渡 · 改变跳跃节奏，借移动的光横渡
  [
    ['move',1,31],['move',0,10],['move',1,29,true],['move',0,65],
    ['move',1,30,true],['move',0,83],['move',1,70,true]
  ],
  // 09 熄灯以后 · 在感应点记录原地等待，离开后断开光路
  [
    ['phase',[353,165]],['move',0,31],['move',1,45],['move',1,52,true],
    ['move',0,24],['record'],['move',0,28],['record'],
    ['move',1,20],['move',1,54,true],['move',0,18],['phase'],
    ['move',0,14],['move',1,60]
  ],
  // 10 光的渡船 · 留下回声、打通光路、瞄准惯性货箱
  [
    ['record'],['phase',[158,380]],['move',0,14],['move',-1,49],
    ['move',0,31],['record'],['phase',[449,154]],['move',0,35],
    ['move',1,16],['move',0,59],['gravity',[365,153]],['move',0,14],
    ['move',1,22,true],['move',0,171],['move',1,61,true]
  ],
  // 11 空载列车 · 载具上录制，卸货后改乘回声
  [
    ['move',1,70],['gravity'],['move',1,26,true],['move',0,55],
    ['record'],['move',0,151],['record'],['move',0,29],
    ['gravity'],['move',1,22,true],['move',0,128],['move',1,68,true]
  ]
];

if(typeof module!=='undefined'){
  module.exports=Routes;
  if(require.main===module){
    const assert=require('node:assert/strict');
    const {Stage,rooms}=require('../src/sim.js');
    assert.equal(Routes.length,rooms.length);
    const rides=[[],[],['echo'],['box'],['box'],['box'],['light0','light1'],
      ['light0'],['light0'],['light0'],['box','echo']];
    for(const campaign of [false,true]){
      let shards=0;
      for(const [i,steps] of Routes.entries()){
        const title=(i+1)+'. '+rooms[i].title;
        const seen=new Set();
        let pushed=false,carried=false,recordings=0;
        const room=new Stage(i,(event,data)=>{
          assert(!['reset','miss','deny','return'].includes(event),title+' '+event+' '+(data||''));
          if(event==='shard')shards++;
        },campaign?shards:0);
        for(const [cmd,arg,n,jump=false] of steps){
          assert(!room.win,title+' trailing inputs');
          if(cmd!=='move'){
            assert(['phase','record','gravity'].includes(cmd));
            if(cmd==='record'){
              if(!room.recording){
                recordings++;
                if(i===2)assert(room.p.x>400,title);
                if(i===8)assert(room.p.ride==='light0'&&room.signal(),title);
                if(i===10)assert(room.p.ride==='box'&&room.b.free&&room.b.vx>0,title);
              }else{
                assert(room.cache.length>1&&room.cache.length<=room.cap+1,title);
                if(i===10)assert(room.b.x>=788&&room.b.free,title);
                else assert(room.signal(),title);
              }
            }
            if(cmd==='gravity'&&room.m.freight&&room.b.free)assert(room.spot?.ok,title);
            const old=room.recording&&room.anchor;
            room.act(cmd,arg);
            if(cmd==='record'&&old){
              assert(room.ghost&&!room.recording,title);
              assert.deepEqual(room.snapshot(),old,title+' failed to restore recording anchor');
            }
            continue;
          }
          assert([-1,0,1].includes(arg)&&Number.isInteger(n)&&n>0,title);
          for(let k=0;k<n&&!room.win;k++){
            room.step(arg,k===0&&jump);
            pushed ||= room.pushing;
            carried ||= room.b?.onBelt===true&&room.b.vx>0;
            if(room.p.ride)seen.add(room.p.ride);
          }
        }
        assert(room.win&&!room.recording,title+' exit not reached');
        if(room.m.mote)assert(room.got,title+' missed shard');
        for(const id of rides[i])assert(seen.has(id),title+' skipped '+id);
        if(room.m.belt)assert(pushed&&carried,title+' missing push or conveyor');
        if(room.m.rail)assert(pushed&&room.lens>230,title+' missing movable lamp');
        if(room.m.pad&&!room.m.freight){
          assert(recordings===1&&room.ghost&&room.ghost.ground&&room.signal(),title+' missing echo');
        }
        if(i===8)assert(!room.lit&&room.open===1,title);
        if(i===9)assert(room.lit&&room.b.free&&room.b.vy===0,title);
        if(i===10)assert(room.ghost&&room.b.ground&&room.signal(),title);
        if(campaign)console.log('PASS '+title+' ('+(room.elapsed/60).toFixed(2)+' s)'+(room.got?' + shard':''));
      }
      assert.equal(shards,3);
    }
    console.log('PASS all '+Routes.length+' routes without upgrades and in campaign order, 3 shards, no falls or retries.');

    // A player needn't start recording in sync with the moving launcher.
    // For every launch phase, intentionally miss once, rewind with Q,
    // reopen the beam and wait for the next ascent. No upgrades required.
    const trial=new Stage(9);
    let period=0;
    do{trial.step();period++}while(trial.stamp===0&&period<600);
    assert(period<600,'the launcher failed to recycle');
    for(let frame=0;frame<period;frame++){
      const r=new Stage(9);
      const wait=n=>{for(let j=0;j<n;j++)r.step()};
      function play(steps){
        for(const [a,arg,n,jump] of steps){
          if(a==='move'){
            for(let j=0;j<n&&!r.win;j++)r.step(arg,j===0&&jump);
          }else r.act(a,arg);
        }
      }
      wait(frame);
      play(Routes[9].slice(0,5));
      wait(180); // leave three seconds on A for waiting out a launch
      r.act('record');
      const anchor=r.snapshot();
      r.act('gravity',[1082,342]);
      wait(70);
      r.reset('reset');
      assert.deepEqual(r.snapshot(),anchor);
      assert(r.ghost&&r.tape);
      wait(60);
      play(Routes[9].slice(6,9));
      if(r.open!==1){
        // The moving crate may have physically intercepted the phase shot.
        wait(35);r.act('phase',[449,154]);wait(30);
      }
      for(let n=0;n<=period+30;n++){
        if(r.b.x>=334&&r.b.x<=352&&r.b.vy<0)break;
        r.step();
      }
      play(Routes[9].slice(10));
      assert(r.win&&!r.restarts,'ferry retry failed at launch phase '+frame);
    }
    console.log('PASS ferry retry from all '+period+' starting phases at base capacity.');
  }
}
