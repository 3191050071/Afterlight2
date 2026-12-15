const Afterlight=(()=>{
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const {Stage,clamp}=Mirror;
 const STORE='afterlight.reflection.1';
 let saved={room:0,done:{},sound:'all'},permanent=true;
 try{
   const a=JSON.parse(localStorage.getItem(STORE));
   if(a&&Number.isInteger(a.room)&&Rooms[a.room]&&a.done&&['all','fx','off'].includes(a.sound))saved=a
 }catch{}
 function save(){try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{permanent=false}}
 const count=()=>Rooms.filter((_,i)=>saved.done[i]).length;
 const pad=i=>String(i).padStart(2,'0');
 let s,t=0,mode='',fx=[],jump=false,showing=1,toastLeft=0,film=null,view=null,transition=0,flash=0;
 const keys=new Set(),touches=new Map(),buttons=[...document.querySelectorAll('[data-key]')];
 const box=$('dialog'),filmTitle=$('film').firstChild;
 function tell(msg,ttl=1.65){
   if(film)return;
   toastLeft=ttl;$('toast').textContent=msg;$('toast').classList.toggle('show',!!msg)
 }
 function release(){keys.clear();touches.clear();jump=false;view=null}
 function particle(p,c){
   for(let i=0;i<13;i++){
     let vx=(Math.random()-.5)*130;
     fx.push({x:p.x+vx*.17,y:p.y-4,vx,vy:-16-Math.random()*62,life:.18+Math.random()*.29,c})
   }
 }
 function signal(event,data){
   if(event==='start'){tell('');particle(s.p,'#ff9849')}
   if(event==='board'){Sound.fx('light');return}
   if(event==='star'){
     Sound.fx('shard');particle(s.p,'#ffdc83');
     if(!s.recording)tell(s.p.light===s.required?'星火已齐 · 拱门亮了':'已接到一颗星火 · 还差一颗',1.15);
     return
   }
   if(event==='locked'){
     tell('拱门还缺星火 · 亲自去取，或踩上带火的倒影');
     Sound.fx('deny');return
   }
   if(event==='seal'){
     flash=.16;release();particle(s.p,'#69f5d6');Sound.fx('echo');
     if(data)tell('已录满 18 秒，移动后开始回放');
     else if(s.m.reverse)tell('移动后倒放 · 从收录处回到起点');
     else if(s.i===0)tell('已回溯 · 移动或跳跃后，回声开始走');
     else tell('');
     return
   }
   if(event==='deny')tell(data);
   if(event==='reset'){
     release();flash=.1;
     const msg=data==='all'?'已回到房间起点':data==='fall'?(s.tapes.length?'回到录制点 · 移动后重播':'已返回起点'):data==='undo'?'已撤销这一段':s.tapes.length?'移动后重新播放':'已重置本轮';
     tell(msg,1.2)
   }
   if(event==='win'){
     if(film)return;
     const record={n:s.tapes.length,time:s.elapsed},old=saved.done[s.i];
     if(!old||old.n>record.n||old.n===record.n&&old.time>record.time)saved.done[s.i]=record;
     save();tell('');release();transition=33;
     particle(s.p,'#ffcb6b');Sound.fx(s.i===Rooms.length-1?'end':'win');return
   }
   Sound.fx(event)
 }
 const farStart=8;
 function load(i){
   const announce=!s&&i<farStart&&Rooms.length>farStart&&Rooms.slice(0,farStart).every((_,k)=>saved.done[k])&&count()===farStart;
   hide();s=new Stage(i,signal);transition=0;showing=1;fx=[];t=0;film=null;flash=0;view=null;
   $('film').hidden=true;saveRoom(i);tell('');Sound.zone(i>=8?[7,7,8,5,5,6,8,9][i-8]:i===7?9:i);
   Hud.update(s)
   if(announce)tell('新章「远岸」已开放 · 按 Tab 查看站区图',4)
 }
 function saveRoom(i){saved.room=i;save()}
 function hide(){
   $('overlay').hidden=true;mode='';release();
   if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
 }
 const btn=(k,txt,prim=false)=>'<button data-menu="'+k+'"'+(prim?' class="primary"':'')+'>'+txt+'</button>';
 function show(kind,eyebrow,title,body,actions,wide=false){
   release();mode=kind;box.className=wide?'wide':'';
   box.innerHTML='<div class="brow">'+eyebrow+'</div><h2 id="modalTitle">'+title+'</h2>'+
    (kind==='won'?'':'<button class="x" data-menu="close" aria-label="关闭">×</button>')+body+
    '<div class="actions">'+actions+'</div>';
   $('overlay').hidden=false;box.scrollTop=0
 }
 function map(){
   tell('');
   function shore(start,end,title,icon){
     const rooms=Rooms.slice(start,end);
     if(!rooms.length)return '';
     const cleared=rooms.filter((_,k)=>saved.done[start+k]).length;
     const cards=rooms.map(({title,slots},k)=>{
       const i=start+k,rec=saved.done[i];
       const status=rec?rec.n+' 回声 · '+(rec.time/60).toFixed(1)+' s':'可录 '+slots+' 段';
       return '<button data-menu="go'+i+'"'+(i===s.i?' aria-current="step"':'')+'><span>'+pad(i+1)+
         (rec?'<i aria-label="已抵达">✓</i>':'')+'</span>'+title+'<small>'+status+'</small></button>'
     }).join('');
     return '<section class="chapter"><h3><svg aria-hidden="true" viewBox="0 0 28 22">'+icon+'</svg>'+title+
       '<small>'+cleared+' / '+rooms.length+'</small></h3>'+cards+'</section>'
   }
   const near=shore(0,farStart,'近岸','<path d="M5 13a9 9 0 0 1 18 0M1 13h26M5 17h18M10 21h8"/>');
   const far=shore(farStart,Rooms.length,'远岸','<path d="M14 1a7 7 0 0 0 8 9 9 9 0 0 1-17 3A9 9 0 0 1 14 1ZM21 1v5m-2.5-2.5h5M3 20h21"/>');
   show('map','已抵达 '+count()+' / '+Rooms.length,'站区图','<div class="shores">'+near+far+'</div>',
     '<p class="faint">选关会重置本轮路线，保留通关记录。</p>'+
     (far&&s.i<farStart?btn('far','从远岸出发'):btn('first','从第一间出发'))+btn('close','返回',true),true);
   box.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
 }
 function won(){
   const end=s.i===Rooms.length-1,all=count()===Rooms.length;
   let text=all&&end?'水面又静了。刚才托住你的那些脚步，都留在了湖的另一边。':end?'站区图中还能回到没有抵达的房间。':s.tapes.length<s.m.slots?'你找到了更短的路，还有空余的回声。':'';
   if(s.i===6)text=s.tapes.length<3?'你省下了一段回声，完成了「接力」的双轨挑战。':'还有一条路可以省下一段回声。想再试试，可以从站区图回来。';
   if(s.i===7)text='近岸的路走完了。对岸还有八座站台，第一盏灯已经亮了。';
   if(end&&all)text='天亮了。两岸的星火一起照亮了回家的路。';
   show('won','ROOM '+pad(s.i+1)+' / '+pad(Rooms.length),all&&end?'两岸天明':s.m.title+' · 抵达',
     (text?'<p>'+text+'</p>':'')+'<p>用了 <b>'+s.tapes.length+' 段回声</b>　用时 <b>'+(s.elapsed/60).toFixed(2)+' s</b>　已完成 <b>'+count()+' / '+Rooms.length+'</b></p>',
     btn('again','再走一遍')+(end?btn('map','站区图　↵',true):btn('next',s.i===7?'前往远岸　↵':'下一间　↵',true)))
 }
 function hints(){
   const body=s.m.tips.slice(0,showing).map((txt,i)=>'<p><b>'+pad(i+1)+'</b>　'+txt+'</p>').join('');
   show('hint','提示　'+showing+' / 3',s.m.title,body,
     btn('close','回到现场')+(showing<3?btn('more','再看一条',true):btn('demo','观看演示',true)))
 }
 function pause(){
   show('pause','倒影　/　操作说明','时间停在这里',
     '<p>按 <b>回车</b> 或 <b>F</b> 从当前位置录制，再按一次回到原点。移动或起跳后回放，回声会停在终点。多条轨道共用同一起点，再次录制时会从头同步播放已有的回声。</p>'+
     '<p>带水纹的机器人是倒影。录制时，浅色的倒影只作预览。回溯后，跳到<b>倒影的脚底</b>，松开方向键就能随它移动。石墙和石梁会挡住倒影，玻璃不会。细栈道能从下方跳上去。</p>'+
     (s.required?'<p><b>星火</b>　每个空星槽对应一颗星火。本体可以直接取火，也可以踩住带火的倒影接火。后一段回声同样可以接火。回溯时本体回到录制前的状态。</p>':'')+
     (s.m.reverse?'<p><b>倒放</b>　这间房的回声从收录处出发，沿原路退回起点。最后录下的等待最先播放。</p>':'')+
     '<p><b>Q</b> 重播　<b>Z</b> 撤销上一段　<b>T</b> 重来　<b>Shift</b> 慢放<br>录好后，鼠标移到时间线上可以预览各段位置。</p>'+
     '<p class="faint">'+(permanent?'已通关的成绩保存在这个浏览器里。':'当前浏览器无法保存成绩。')+'</p>',
     btn('map','站区图')+btn('again','重置本室')+btn('close','继续　Esc',true))
 }
 function demo(){
   hide();
   film={old:{s,t,fx,toastLeft,msg:$('toast').textContent},steps:Routes[s.i].split(' '),i:0,hold:48,left:0,text:'路线演示',key:''};
   $('toast').classList.remove('show');$('film').hidden=false;
   s=new Stage(s.i,signal);fx=[];t=0
 }
 function endDemo(){
   if(!film)return;
   const old=film.old;
   s=old.s;t=old.t;fx=old.fx;film=null;
   $('film').hidden=true;hide();tell(old.msg,old.toastLeft)
 }
 function playFilm(){
   if(film.hold>0){film.hold--;return}
   if(!film.left){
     if(s.win||film.i>=film.steps.length){
       if(film.text==='演示结束'){endDemo();return}
       film.text='演示结束';film.hold=67;film.key='';return
     }
     const k=film.steps[film.i++];
     if(k==='F'){
       s.record();film.key='KeyF';
       film.text=s.recording?'回车 / F · 录第 '+(s.tapes.length+1)+' 段':s.m.reverse?'回车 / F · 倒放就绪':'回车 / F · 回到录制点';
       film.hold=34;return
     }
     const n=Number(k.replace(/^[JW]/,''));
     film.dir=k.startsWith('W')?0:Math.sign(n);film.left=Math.abs(n);film.jump=k.startsWith('J');
     film.key=film.dir===1?'ArrowRight':film.dir===-1?'ArrowLeft':'';
     film.text=(film.jump?'跳　':'')+(film.dir>0?'向右 →':film.dir<0?'← 向左':'松开方向键')
   }
   s.step(film.dir,film.jump);film.jump=false;film.left--
 }
 function audio(){
   const b=q('[data-menu=sound]');
   b.title={all:'音乐和音效',fx:'仅音效',off:'静音'}[saved.sound]+' · M';
   b.querySelector('use').setAttribute('href','#'+(saved.sound==='all'?'music':saved.sound));
   b.setAttribute('aria-label',b.title);Sound.set(saved.sound)
 }
 async function menu(k){
   if(k==='sound'){saved.sound={all:'fx',fx:'off',off:'all'}[saved.sound];save();audio();Sound.fx('click');return}
   if(k==='full'){
     try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
     catch{tell('请用浏览器的全屏按钮')}return
   }
   if(film){endDemo();return}
   if(transition)return;
   Sound.fx('click');
   if(k==='close'||k===mode&&['hint','map','pause'].includes(k)){if(s.win)won();else hide();return}
   if(k==='map')map();
   else if(s.win&&k==='pause')won();
   else if(k==='pause')pause();
   else if(k==='again')load(s.i);
   else if(k==='next')load(s.i+1);
   else if(k==='far')load(farStart);
   else if(k==='first')load(0);
   else if(/^go\d+$/.test(k))load(+k.slice(2));
   else if(k==='demo')demo();
   else if(k==='hint'&&!s.win)hints();
   else if(k==='more'){showing=Math.min(3,showing+1);hints()}
 }
 const aliases={KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'Space',ArrowUp:'Space',ShiftRight:'ShiftLeft',NumpadEnter:'Enter'};
 const commands={KeyM:'sound',KeyV:'full',KeyH:'hint',Tab:'map',Escape:'close',KeyP:'pause'};
 function press(k){
   if(mode||film||s.win)return;
   if(k==='KeyF')s.record();
   if(k==='KeyQ')s.reset();
   if(k==='KeyZ'){
     if(!s.anchor)return tell('还没有录制的回声');
     s.reset('undo')
   }
   if(k==='KeyT')s.reset('all');
   if(k==='Space')jump=true;
   keys.add(k)
 }
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   const k=aliases[e.code]||e.code;
   if(!commands[k]&&k!=='Enter'&&!buttons.some(el=>el.dataset.key===k))return;
   if(mode&&e.target.tagName==='BUTTON'&&(k==='Space'||k==='Enter'))return;
   e.preventDefault();if(e.repeat)return;
   Sound.start();view=null;
   if(k==='Enter'){
     if(film)endDemo();
     else if(mode)q('#dialog .primary')?.click();
     else press('KeyF');
     return
   }
   if(k==='Escape'){menu(mode?'close':'pause');return}
   if(commands[k]){menu(commands[k]);return}
   press(k)
 });
 window.addEventListener('keyup',e=>{
   const k=aliases[e.code]||e.code;
   keys.delete(k==='Enter'?'KeyF':k)
 });
 document.addEventListener('pointerdown',e=>{
   Sound.start();view=null;
   const b=e.target.closest('[data-key]');
   if(!b||mode||film||s.win||e.button!==0)return;
   e.preventDefault();b.setPointerCapture(e.pointerId);
   press(b.dataset.key);touches.set(e.pointerId,b.dataset.key)
 });
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
   const k=touches.get(e.pointerId);if(k){keys.delete(k);touches.delete(e.pointerId)}
 });
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-menu]');if(b){b.blur();menu(b.dataset.menu)}
 });
 const bar=$('timebar');
 bar.title='悬停预览回声 · 细线停留，中线行走，粗线跳跃，菱形标记取火';
 bar.addEventListener('pointermove',e=>{
   if(mode||film||s.win||s.recording||!s.tapes.length||e.pointerType==='touch')return;
   const b=bar.getBoundingClientRect();
   view=clamp(Math.round(((e.clientX-b.left)/b.width*1680-57)/1587*s.cap),0,s.cap)
 });
 bar.addEventListener('pointerleave',()=>view=null);
 function blur(){release();Sound.pause(true);if(s.active&&!s.win&&!mode&&!film)pause()}
 window.addEventListener('blur',blur);
 window.addEventListener('focus',()=>Sound.pause(false));
 document.addEventListener('visibilitychange',()=>document.hidden?blur():Sound.pause(false));
 function tick(){
   if(transition){if(!--transition)won();return}
   if(film){playFilm();return}
   s.step(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),jump);jump=false
 }
 let last=performance.now(),debt=0;
 function frame(now){
   const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
   if(!mode){
     if(toastLeft>0&&!film&&(toastLeft-=dt)<=0)tell('');
     const delta=keys.has('ShiftLeft')?dt*.32:dt;
     if(view===null){
       t+=delta;debt+=delta*60;
       while(debt>=1&&!mode){tick();debt--}
       for(const a of fx){a.x+=a.vx*delta;a.y+=a.vy*delta;a.vy+=196*delta;a.life-=delta}
       fx=fx.filter(a=>a.life>0)
     }
     Paint.draw(s,t,fx,view);
     if(flash>0){
       const g=$('world').getContext('2d');g.fillStyle='rgba(255,255,243,'+flash+')';
       g.fillRect(0,0,1120,600);flash-=dt
     }
     if(view!==null){
       $('toast').classList.add('show');$('toast').textContent='预览　'+(view/60).toFixed(2)+' s　·　移开鼠标继续';
       toastLeft=.06
     }
     Hud.update(s,view);
     if(film)filmTitle.textContent=film.text;
     for(let b of buttons)b.classList.toggle('pressed',keys.has(b.dataset.key)||film?.key===b.dataset.key)
   }
   requestAnimationFrame(frame)
 }
 function status(){
   return {room:s.i+1,completed:count(),mode,demo:!!film,recording:s.recording,armed:s.armed,tick:s.tick,
     tapes:s.tapes.length,x:s.p.x,y:s.p.y,ride:s.p.ride,won:s.win,falls:s.falls,view,sound:saved.sound,
     light:s.p.light,required:s.required,reverse:!!s.m.reverse}
 }
 audio();load(saved.room);requestAnimationFrame(frame);
 return {status}
})();
window.Afterlight=Afterlight;
