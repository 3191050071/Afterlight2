const Afterlight=(()=>{
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const {Stage,CAP,clamp}=Lab;
 const duet=!!Rooms[0].duet;
 const store=duet?'afterlight.duet.1':'afterlight.station.2';
 const lastRoom=i=>i===Rooms.length-1||!!Rooms[i+1]?.secret;
 let saved={room:0,done:{},notes:[],sound:'all'};
 try{const v=JSON.parse(localStorage.getItem(store));if(v&&Rooms[v.room]&&v.done&&Array.isArray(v.notes))saved=v}catch{}
 let permanent=true;
 function persist(){try{localStorage.setItem(store,JSON.stringify(saved))}catch{permanent=false}}
 const done=()=>Rooms.filter((m,i)=>!m.secret&&saved.done[i]).length;
 const count=()=>saved.notes.length;
 const info=[
   [0,'留给值夜的人','“明天拆掉车站。要是还有人没赶上末班车，就把西边那扇窗留着。”'],
   [4,'空载列车','“轨道早就断了。今天小橙又把车送到了对岸。没人告诉它，不会再有人上车了。”'],
   [7,'日照记录','“站里最后一点电，够那面镜子再转一次。朝东，那里有一座天亮前就得开工的城。”']
 ];
 const pad=n=>String(n).padStart(2,'0');
 let stage,mode='',film=null,holdState=null,clock=0,transition=0,fadeIn=0;
 let meta={hover:'',door:0,fx:[],wipe:0,fade:0};
 let keys=new Set(),jump=false,toastTime=0,shown=0,filmKey='';
 const controls=Array.from(document.querySelectorAll('[data-key]'));
 const powers=Array.from(document.querySelectorAll('.power'));
 if(duet){
   document.body.classList.add('duet');
   q('h1').textContent='余光站 · 借光';
   q('.eng').textContent='AFTERLIGHT  /  DUET';
   $('collection').hidden=true;powers[2].hidden=true;
 }
 const allowed=key=>!duet||key==='record'||(key==='phase'&&!!stage.m.seams);
 const special={KeyE:'phase',KeyG:'gravity',KeyF:'record'};
 const names={phase:'相位球',gravity:'重力弹',record:'F  ·  回溯'};
 const mirror={KeyA:'ArrowLeft',KeyD:'ArrowRight',ArrowUp:'Space',KeyW:'Space',KeyS:'ArrowDown',ShiftRight:'ShiftLeft',NumpadEnter:'Enter',KeyR:'KeyQ'};
 function tell(str,seconds=1.85){
   $('toast').textContent=str;toastTime=seconds;$('toast').classList.toggle('show',!!str)
 }
 function spray(x,y,c,n=11){
   for(let i=0;i<n;i++){
     const a=Math.random()*6.283,sp=40+Math.random()*135;
     meta.fx.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-36,life:.22+Math.random()*.35,size:2+Math.random()*3,color:c})
   }
 }
 function listen(type,data){
   if(type==='return'){if(!film&&stage.m.belt)tell('货箱已回收 · 推回传送带再试');return}
   if(type==='fire'){Sound.fx('fire');return}
   if(type==='spark'){spray(data.x,data.y,data.type==='phase'?'#159dd7':'#ab7de7',13);return}
   if(type==='miss'){if(!film&&stage.i<2)tell('瞄准蓝色墙面 · 可用鼠标左键',1);return}
   if(type==='expired'&&!film)tell('回声已消散 · 按 Q 重播或按 F 重新录制',1.55);
   if(type==='start'){meta.wipe=.18;spray(stage.p.x,stage.p.y-7,'#fc7938',7);tell('')}
   if(type==='launch'&&(mode||!stage.active))return;
   if(type==='shard'){
     spray(data[0],data[1],'#ffad25',23);
     if(!film&&!saved.notes.includes(stage.i)){
       saved.notes.push(stage.i);persist();tell('晶片 '+count()+'/3 · 录制与停留各延长 2 秒'+(count()===3?' · 支线接通':''),2)
     }
   }
   if(type==='jump'||type==='land')spray(data.x,data.y-2,'#fff6c9',6);
   if(type==='phase'||type==='close')spray(data[0],data[3],'#1cbbe7',20);
   if(type==='grav'||type==='drop')spray(data.x,data.y,'#a580fd',16);
   if(type==='echo'){
     meta.wipe=1;meta.door=stage.gate?1:0;spray(stage.p.x,stage.p.y-10,'#19c5ab');
     if(!film&&data)tell('录制已满 · 已回到录制点',1.1)
   }
   if(type==='reset'){
     meta.door=stage.gate?1:0;meta.wipe=.52;
     if(!film)tell(data==='clear'?'本室已重置':data==='undo'?'已撤销 · 回到录制点':stage.tape?'已从录制点重播':stage.active?'回到录制点':'回到起点',1)
   }
   if(type==='deny'&&!film)tell(data);
   if(type==='win'&&!film){
     const old=saved.done[stage.i],time=stage.elapsed/60,echo=+!!stage.tape;
     if(!old||old.echo>echo||old.echo===echo&&old.time>time)saved.done[stage.i]={echo,time};
     persist();releaseAll();transition=48;
     spray(...stage.m.end,'#ffd169',32);
     if(lastRoom(stage.i))type='end';
   }
   Sound.fx(type)
 }
 function setText(el,v){if(el.textContent!==v)el.textContent=v}
 /*HUD*/
 function load(i,fade=false){
   stage=new Stage(i,listen,count());stage.got=saved.notes.includes(i);meta={hover:'',door:0,fx:[],wipe:0,fade:0};
   film=null;holdState=null;transition=0;fadeIn=fade?16:0;shown=0;clock=0;
   saved.room=i;persist();Sound.zone(duet?6+i:i);hide();tell('');$('film').hidden=true;
   if(duet)powers[1].hidden=!stage.m.seams;
   update()
 }
 function releaseAll(){keys.clear();jump=false;pointerKeys.clear();dragAim.clear();meta.aim=null}
 function hide(){
   $('overlay').hidden=true;mode='';releaseAll();
   if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
 }
 const btn=(action,txt,main=false)=>'<button data-menu="'+action+'" class="'+(main?'primary':'')+'">'+txt+'</button>';
 function show(screen,brow,title,body,buttons='',wide=false){
   releaseAll();mode=screen;const d=$('dialog');d.className=wide?'wide':'';
   d.innerHTML='<div class="brow">'+brow+'</div><h2 id="modalTitle">'+title+'</h2>'+
     (stage.win?'':'<button class="x" data-menu="close" aria-label="关闭">×</button>')+
     body+(buttons?'<div class="actions">'+buttons+'</div>':'');
   $('overlay').hidden=false;d.scrollTop=0;
 }
 function map(){
   if(duet){
     const list=Rooms.map((r,i)=>'<button class="'+(i===stage.i?'here':'')+'" data-menu="go'+i+'"><span>'+pad(i+1)+(saved.done[i]?'<i>✓</i>':'')+'</span>'+r.title+'</button>').join('');
     show('map','借光　/　已通过 '+done()+' 间','站区图','<div class="chapter">'+list+'</div>',btn('close','返回',true));
     return
   }
   let html='';
   for(let [id,title,items] of [['01','晨光环站',[0,1,2]],['02','涡轮机房',[3,4,5]],['03','日落阵列',[6,7,8,9]]]){
     html+='<div class="chapter"><h3><small>AREA '+id+'</small>'+title+'</h3>';
     for(let i of items){
       let a=saved.done[i],m=Rooms[i],gem=m.mote?(saved.notes.includes(i)?'◆':'◇'):'';
       html+='<button class="'+(i===stage.i?'here':'')+'" data-menu="go'+i+'"><span>'+pad(i+1)+(a?'<i>✓</i>':'')+'</span>'+m.title+'<em>'+gem+'</em>'+(a?'<small>'+a.echo+' 回声 · '+a.time.toFixed(2)+' s</small>':'')+'</button>'
     }
     html+='</div>';
   }
   show('map','已通过 '+done()+' / 10　 ·　 晶片 '+count()+' / 3','站区图',html+'<p class="faint" style="margin-top:1.55em">选房间可直接前往，会重置本轮和回声。'+(count()===3?'货运支线已接通。':'每枚晶片给录制与停留各加 2 秒，集齐后接通支线。')+'</p>',(stage.win?btn('restart','从第一间出发'):btn('close','返回'))+btn('log','查看晶片',count()<3)+secretButton(),true);
 }
 function secretButton(){
   if(count()!==3)return '';
   return btn('go10','EX　空载列车'+(saved.done[10]?'　✓':''),true)
 }
 function hints(){
   const a=stage.m.tips;shown=Math.max(1,shown);
   show('hint','提示 '+pad(shown)+' / 03',stage.m.title,a.slice(0,shown).map((v,i)=>'<p><b>'+pad(i+1)+'</b>　'+v+'</p>').join(''),
     btn('close','回到现场')+(shown<3?btn('more','再给一点提示',true):btn('demo','观看演示',true)))
 }
 function journal(){
   let html=info.map(([i,name,text])=>'<div class="row"><b>'+pad(i+1)+'  '+(saved.notes.includes(i)?name:'信号微弱')+'</b><span>'+(saved.notes.includes(i)?text:'在「'+Rooms[i].title+'」中寻找金色晶片。')+'</span></div>').join('');
   show('log','晶片 '+count()+' / 3　·　可录 '+stage.cap/60+' 秒　·　停留 '+stage.hold/60+' 秒','旧车站的留言',html,btn('map','站区图')+btn('close',stage.win?'返回':'回到现场',true)+secretButton(),true)
 }
 function ending(){
   if(duet){
     const line=done()===Rooms.length?'第一趟，你在岸上送自己过河。第二趟，桥没了，你还在往前走。':'还有一盏灯，留在第一间的岸边。';
     show('end','余光站　/　借光','抵达对岸','<p>'+line+'</p>',btn('again','再走一次')+btn('map','站区图')+btn('restart','从头出发',true));
     return
   }
   if(stage.m.secret){
     show('end','EX　/　货运支线','末班车上的乘客',
       '<p>谷底，货箱稳稳落在月台上。<br>小橙搭着昨天的自己，赶上了最后一班车。</p><p class="faint">支线完成　·　最佳用时 '+saved.done[10].time.toFixed(2)+' 秒</p>',
       btn('again','再坐一次')+btn('map','站区图',true));return
   }
   let all=count()===3&&done()===10;
   show('end','AFTERLIGHT　/　'+(all?'03 · 03':'观测台'),all?'天亮以前':'最后一班渡船',
     '<p>'+(all?'小橙把最后一面镜子转向东方。山那头，一排排还没开灯的窗户，先接到了昨天的阳光。':'渡船靠岸了。观测台的镜面上只留着一行小字。<br>“把最后一点光，留给早起的人。”')+'</p>'+
     '<p class="faint">房间 '+done()+' / 10　　晶片 '+count()+' / 3'+(all?'　　全部信号已接收':'　　点开站区图可以回去寻找遗漏的信号。')+'</p>',
     btn('log','读取留言')+btn('restart','重新出发')+btn('map','站区图',!all)+secretButton())
 }
 function demo(){
   hide();holdState={stage,clock,meta,toast:$('toast').textContent,toastTime};
   let i=stage.i;stage=new Stage(i,listen,count());
   film={list:Routes[i],index:0,left:0,rest:48,freeze:0};meta={hover:'',door:0,fx:[],wipe:0,fade:0};clock=0;
   $('film').hidden=false;filmKey='路线演示';tell('');
 }
 function endDemo(){
   if(!film)return;
   ({stage,clock,meta}=holdState);film=null;
   $('film').hidden=true;tell(holdState.toast,holdState.toastTime);holdState=null;hide();update()
 }
 function playFilm(){
   if(film.rest>0){film.rest--;return}
   if(stage.win||film.index>=film.list.length&&film.left===0){
     filmKey='演示结束';film.highlight='';if(++film.freeze>82)endDemo();return;
   }
   if(!film.left){
     const [a,dir,n,j]=film.list[film.index++];
     if(a!=='move'){
       stage.act(a,dir);meta.aim=Array.isArray(dir)?dir:null;meta.kind=a;filmKey=names[a];if(a==='record')filmKey=stage.recording?'F · 开始录制':'F · 回到录制点';film.highlight=Object.keys(special).find(k=>special[k]===a);
       film.rest=22;return;
     }
     film.left=n;film.dir=dir;film.jump=j;meta.aim=null;
     filmKey=(j?'空格 · 跳跃　':'')+(dir>0?'向右 →':dir<0?'← 向左':'等待');
     film.highlight=j?'Space':dir>0?'ArrowRight':dir<0?'ArrowLeft':'';
   }
   stage.step(film.dir,film.jump);film.jump=false;film.left--;
 }
 function audioMode(){
   let sel=q('[data-menu=sound]');
   sel.querySelector('use').setAttribute('href','#'+(saved.sound==='all'?'music':saved.sound));
   let text={all:'音乐和音效',fx:'仅音效',off:'已静音'}[saved.sound];
   sel.title=text+' · M 切换';sel.setAttribute('aria-label',sel.title);Sound.set(saved.sound);return text;
 }
 async function menu(k){
   if(k==='sound'){
     saved.sound={all:'fx',fx:'off',off:'all'}[saved.sound]||'all';persist();tell(audioMode(),1.1);Sound.fx('click');return;
   }
   if(k==='full'){
     try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
     catch{tell('浏览器不支持全屏，可以试试 F11')}return;
   }
   if(film){endDemo();return}
   if(transition)return;
   Sound.fx('click');
   if(k==='close'||mode===k&&['pause','hint','map','log'].includes(k)){
     if(stage.win)ending();else hide();return;
   }
   if(k==='pause'){
     show('pause','站区 '+pad(stage.i+1)+'　/　暂停',stage.m.title,
       '<p><b>F</b> 开始录制，再按回到录制点。<br><b>Q</b> 重播　<b>Z</b> 撤销　<b>Shift</b> 慢放　<b>↓</b> 落下</p>'+
       (duet?'<p>'+(stage.m.rail?'左右移动就能推灯座，回声也能推。':'鼠标左键瞄准墙面投出相位球。触屏可以从相位球图标拖向目标。回声的头顶可以落脚。')+'</p>':
       '<p>鼠标左键投相位球，右键发重力弹。<b>E / G</b> 向前发射，贴箱或踩箱时 <b>G</b> 直接切换。触屏可从模块拖向目标。</p>')+
       '<p class="faint">'+(duet?'按 H 查看提示和路线演示。':'每枚晶片使录制和回声停留各延长 2 秒。')+(permanent?'进度保存在本机。':'当前无法保存进度。')+'</p>',
       btn('map','站区图')+btn('again','重置本室')+btn('close','继续　Esc',true))
   }else if(k==='map')map();
   else if(k==='hint')hints();
   else if(k==='log')journal();
   else if(k==='more'){shown++;hints()}
   else if(k==='demo')demo();
   else if(k==='restart')load(0);
   else if(k==='again')load(stage.i);
   else if(/^go\d+$/.test(k))load(+k.slice(2));
 }
 const pointerKeys=new Map();
 function press(k){
   if(mode||film||stage.win||(special[k]&&!allowed(special[k])))return;
   keys.add(k);
   if(k==='Space')jump=true;
   if(special[k]){
     if(special[k]!=='record'){
       const dir=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
       if(dir)stage.p.face=dir;
       meta.aim=null;meta.kind='';
     }
     stage.act(special[k]);
   }
   if(k==='KeyZ')stage.anchor?stage.reset('undo'):tell('还没有可撤销的回声');
   if(k==='KeyQ'||k==='KeyT')stage.reset(k==='KeyT'?'clear':'reset');
 }
 const command={KeyM:'sound',KeyH:'hint',Tab:'map',KeyV:'full',KeyP:'pause'};
 const accepted=new Set(['Enter','Space','ArrowLeft','ArrowRight','ArrowDown','ShiftLeft','KeyZ','KeyQ','KeyT',...Object.keys(special)]);
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   let k=mirror[e.code]||e.code;
   if(!accepted.has(k)&&!command[k]&&k!=='Escape')return;
   if(mode&&e.target.tagName==='BUTTON'&&(k==='Space'||k==='Enter'))return;
   e.preventDefault();if(e.repeat)return;
   Sound.start();
   if(film&&(k==='Escape'||k==='Enter')){endDemo();return}
   if(k==='Escape')return menu(mode?'close':'pause');
   if(command[k]){
     if(stage.win&&!['KeyM','KeyV','Tab'].includes(k))return;
     menu(command[k]);return;
   }
   if(mode){if(k==='Enter')q('#dialog .primary')?.click();return}
   press(k)
 });
 window.addEventListener('keyup',e=>keys.delete(mirror[e.code]||e.code));
 const dragAim=new Map();
 function point(e){
   const r=$('world').getBoundingClientRect();
   return [(e.clientX-r.left)*1120/r.width,(e.clientY-r.top)*500/r.height]
 }
 function inRoom(a){return a[0]>=0&&a[0]<=1120&&a[1]>=0&&a[1]<=500}
 document.addEventListener('pointerdown',e=>{
   Sound.start();
   let b=e.target.closest('[data-key]');if(!b||e.button!==0||mode||film||stage.win)return;
   e.preventDefault();b.setPointerCapture(e.pointerId);
   const k=b.dataset.key;pointerKeys.set(e.pointerId,k);
   if(k==='KeyE'||k==='KeyG'){
     dragAim.set(e.pointerId,k);keys.add(k);
     meta.kind=special[k];meta.aim=null
   }else press(k)
 });
 document.addEventListener('pointermove',e=>{
   if(!dragAim.has(e.pointerId)||mode||film)return;
   const a=point(e);meta.aim=inRoom(a)?a:null
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,e=>{
   const code=pointerKeys.get(e.pointerId);if(!code)return;
   if(dragAim.has(e.pointerId)){
     dragAim.delete(e.pointerId);
     const a=point(e);
     if(name==='pointerup'&&!mode&&!film&&!stage.win)stage.act(special[code],inRoom(a)?a:undefined);
     meta.aim=null;meta.kind=''
   }
   keys.delete(code);pointerKeys.delete(e.pointerId)
 });
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-menu]');if(b){b.blur();menu(b.dataset.menu)}
 });
 $('world').addEventListener('pointermove',e=>{
   if(mode||film||stage.win||e.pointerType==='touch'||!allowed('phase'))return;
   meta.aim=point(e);meta.kind=e.buttons===2?'gravity':'';
   $('world').style.cursor='crosshair'
 });
 $('world').addEventListener('pointerleave',()=>{if(!film)meta.aim=null});
 $('world').addEventListener('contextmenu',e=>e.preventDefault());
 $('world').addEventListener('pointerdown',e=>{
   if(stage.win||mode||film||![0,2].includes(e.button))return;
   e.preventDefault();Sound.start();
   const a=point(e);
   const kind=e.button===2?'gravity':'phase';
   if(!allowed(kind))return;
   if(e.pointerType!=='touch'){meta.aim=a;meta.kind=kind}
   stage.act(kind,a)
 });
 function blur(){
   releaseAll();Sound.pause(true);
   if(!mode&&!film&&!stage.win&&stage.active)menu('pause');
 }
 window.addEventListener('blur',blur);
 window.addEventListener('focus',()=>Sound.pause(false));
 document.addEventListener('visibilitychange',()=>document.hidden?blur():Sound.pause(false));
 function tick(){
   if(mode)return;
   if(transition){
     transition--;
     meta.fade=Math.max(0,1-transition/19);
     if(!transition){
       if(lastRoom(stage.i)){meta.fade=0;ending()}else load(stage.i+1,true)
     }return;
   }
   if(fadeIn){meta.fade=--fadeIn/16}
   if(film){playFilm();return}
   stage.step(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),jump,keys.has('ArrowDown'));
   jump=false;
 }
 let prev=performance.now(),pool=0,dirty=true;
 function frame(now){
   let delta=Math.max(0,Math.min(.12,(now-prev)*.001));prev=now;
   if(!mode){
     if(toastTime>0){toastTime-=delta;if(toastTime<=0)tell('')}
     if(keys.has('ShiftLeft')&&!film)delta*=.36;
     clock+=delta;
     pool+=delta*60;
     while(pool>=1){tick();pool--}
     meta.door=clamp(meta.door+(stage.gate?1:-1)*delta*7.5,0,1);
     meta.wipe=Math.max(0,meta.wipe-delta*2.8);
     for(let f of meta.fx){f.x+=f.vx*delta;f.y+=f.vy*delta;f.vy+=270*delta;f.life-=delta}
     meta.fx=meta.fx.filter(a=>a.life>0);dirty=true;
   }
   if(dirty){update();Paint.paint(stage,clock,meta);dirty=false}
   requestAnimationFrame(frame)
 }
 function status(){
   let s=stage;
   return {room:s.i+1,recording:s.recording,cap:s.cap,hold:s.hold,remaining:s.ghost?Math.max(0,s.tape.length-1+s.hold-s.tick):0,world:s.world,box:s.b?[s.b.x,s.b.y,s.b.vx,s.b.vy]:null,shots:s.balls.length,tick:s.tick,x:s.p.x,y:s.p.y,ride:s.p.ride,open:s.open,tapes:+!!s.tape,ghost:!!s.ghost,lit:s.lit,free:!!s.b?.free,won:s.win,mode,demo:!!film,completed:done(),motes:count(),sound:saved.sound}
 }
 audioMode();load(saved.room);requestAnimationFrame(frame);
 return {status,ready:Paint.ready};
})();
window.Afterlight=Afterlight;
