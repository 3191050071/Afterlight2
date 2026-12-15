 // This fragment runs in the input controller so replay and play share one HUD.
 function update(){
   const s=stage,m=s.m;
   setText($('num'),m.secret?'EX':pad(s.i+1));
   setText($('roomname'),m.title);
   setText($('goal'),m.task);
   setText($('gems'),count()+' / 3');

   const rec=s.recording,live=!!(s.tape&&s.ghost&&!rec);
   const duration=s.tape?s.tape.length-1:0;
   const waiting=live&&s.tick>=duration;
   const total=live?(waiting?s.hold:duration):s.cap;
   const used=rec?Math.max(0,s.cache.length-1):live?s.tick-(waiting?duration:0):0;
   const left=Math.max(0,total-used);
   const title=rec?'正在录制':live?(waiting?'回声停留':'回声重演'):s.tape?'回声已消散':'时光回溯';
   const label=rec?'再按回到录制点':live?'Q 重播 · Z 撤销':s.tape?'重新录制 · Q 重播':'开始录制 · 再按回溯';
   function icon(id,ref){
     if($(id).getAttribute('href')!=='#'+ref)$(id).setAttribute('href','#'+ref)
   }
   icon('timeicon',rec?'capture':live?'replay':'time');
   setText($('clocktitle'),title);setText($('clockstate'),label);
   setText($('secondsLabel'),rec||live?'剩余':'可录');
   setText($('secs'),(rec||live?(left/60).toFixed(2):left/60)+'s');
   setText($('reserve'),live&&waiting?'':'停留 '+(s.hold/60)+'s');
   q('.meter em').style.transform='scaleX('+left/Math.max(1,total)+')';
   const clockButton=powers[0];
   clockButton.classList.toggle('active',!!rec||live);
   clockButton.classList.toggle('recording',!!rec);
   clockButton.classList.toggle('playback',live);
   const legend=rec?'按 F 结束录制，回到录制点':live?'Q 重播 · Z 撤销':'按 F 从当前位置开始录制，再按一次回到录制点';
   if(clockButton.title!==legend)clockButton.title=legend;
   powers[1].classList.toggle('active',s.open>=0);
   powers[2].classList.toggle('active',!!s.b?.free);

   let name='相位通道',state=s.open>=0?'已贯通':'未贯通',source='channel',on=s.open>=0;
   if(m.glass){
     source='light';name='光路';on=!!s.lit;
     state=on?'投影可踩':m.optical!==undefined&&!s.lights[0]?.ray?.clear?'光路受阻':'未照到货箱';
     if(m.duet){
       if(m.rail){
         name='灯座';
         state=s.echoPush?'回声推灯中':s.pushing?'推灯中':s.lens===m.rail[0]?'已到左端':s.lens===m.rail[1]?'已到右端':'停在轨道上';
       }else{
         name='光桥';state=on?'已照亮':s.open<0?'光被墙挡住了':'光没有穿过洞口';
       }
     }
   }else if(m.belt){
     source='belt';name='传送带';state='持续运转';on=true;
   }else if(s.b){
     source='grav';name='货箱';on=!!s.b.free;state=on?'失重中':'重力正常';
   }
   icon('readout',source);
   const env=$('environment');
   if(env.dataset.source!==source)env.dataset.source=source;
   env.classList.toggle('on',on);
   setText($('envTitle'),name);setText($('envState'),state);

   for(const b of controls)b.classList.toggle('pressed',keys.has(b.dataset.key)||!!(film&&film.highlight===b.dataset.key));
   if(film)setText($('film').firstChild,filmKey||'路线演示');
   $('heading').style.opacity=s.p.x<520&&s.p.y<130?.18:1;
 }
