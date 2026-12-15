// Tracks share a time scale, so waits and jumps can be lined up across takes.
const Hud=(()=>{
  const el=id=>document.getElementById(id);
  const clock=el('clock'),bar=el('timebar'),ctx=bar.getContext('2d');
  const colors=['#12bda1','#a58aff','#ff8772'],recColor='#ff975c';
  const W=bar.width,H=bar.height,left=57,right=W-36;
  const labels=['1','2','3'];
  const put=(id,text)=>{const node=el(id);if(node.textContent!==text)node.textContent=text};
  const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  function text(content,x,y,shade,size=29){
    ctx.fillStyle=shade;ctx.font='bold '+size+'px Consolas,monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(content,x,y);
  }
  function timeline(s,at,view){
    const rows=s.m.slots, saved=s.tapes.length;
    const width=right-left,step=width/s.cap,pos=t=>left+step*t;
    const top=48,extent=H-top-5,dy=extent/rows;
    const ht=Math.min(57,dy-8);
    ctx.clearRect(0,0,W,H);
    for(let i=0;i<rows;i++){
      const y=top+dy*(i+.5),tape=s.tapes[i];
      const rec=s.recording&&i===saved,color=rec?recColor:colors[i];
      text(labels[i],19,y+1,tape||rec?color:'#94a7b0',31);
      fill(left,y-ht/2,width,ht,'#0e191f');
      fill(left,y-ht/2,5,ht,color);
    }
    const duration=s.cap/60;
    const major=Math.max(1,Math.ceil(duration/8));
    for(let j=0;j<duration*2;j++){
      const x=Math.round(pos(j*30)),mark=j%(major*2)===0;
      fill(x-1,mark?30:36,2,mark?13:7,mark?'#97a9b2':'#51636c');
      if(mark&&j/2<duration-.65)text(String(j/2),x,13,'#99afb8');
      if(j>0&&j%2===0)fill(x,top+3,2,extent-6,'#3c505956');
    }
    text(duration+'s',right-8,13,'#c6d6db');
    fill(right-2,30,2,13,'#97a9b2');
    for(let i=0;i<rows;i++){
      const rec=s.recording&&i===saved;
      const track=rec?s.cache:s.tapes[i];
      if(!track?.length)continue;
      const y=top+dy*(i+.5),color=rec?recColor:colors[i];
      const n=Math.min(track.length-1,s.cap);
      // Waiting, running, and airborne frames form a low, middle and high band.
      // A single path per band keeps the time display cheap even on long takes.
      const band=j=>!track[j].ground?2:track[j].x!==track[j+1].x?1:0;
      const spans=new Path2D();
      let before=0,last=0;
      for(let j=0;j<=n;j++){
        const state=j<n?band(j):-1;
        if(state===last)continue;
        const h=Math.max(6,ht*[.24,.61,1][last]);
        spans.rect(pos(before),y-h/2,step*(j-before),h);
        before=j;last=state;
      }
      ctx.fillStyle=color;ctx.globalAlpha=.21;
      ctx.fillRect(left,y-ht/2,pos(n)-left,ht);
      ctx.globalAlpha=.56;ctx.fill(spans);
      ctx.globalAlpha=1;
      ctx.save();ctx.beginPath();ctx.rect(left,0,step*at,H);ctx.clip();
      ctx.fill(spans);ctx.restore();
      fill(pos(n)-2,y-ht/2-1,5,ht+2,color);
      if(s.required)for(let j=0;j<=n;j++){
        const gain=track[j].light&~(track[j-1]?.light||0);
        if(!gain)continue;
        ctx.save();ctx.translate(pos(j),y);ctx.rotate(Math.PI/4);
        fill(-10,-10,20,20,'#18303e');
        fill(-6,-6,12,12,gain===2?'#ff96b0':'#ffce62');ctx.restore()
      }
    }
    if(s.anchor){
      const x=pos(at),c=s.recording?recColor:'#fff1c9';
      fill(x-2,43,4,H-43,c);
      ctx.beginPath();ctx.moveTo(x-9,34);ctx.lineTo(x+9,34);ctx.lineTo(x,46);ctx.closePath();
      ctx.fillStyle=c;ctx.fill();
    }
    if(view!=null){
      const u=pos(view);
      fill(u-4,32,8,H-32,'#152027');
      fill(u-2,32,4,H-32,'#fff9da');
      fill(u-8,30,16,7,'#fff9da');
    }
  }
  let signature='',lastFrame=-1,previous=null,oldView=null;
  function update(s,view=null){
    const count=s.tapes.length,slots=s.m.slots;
    const rec=s.recording,full=count>=slots,sec=s.cap/60;
    const end=Math.max(0,...s.tapes.map(a=>a.length-1));
    const at=s.anchor?Math.min(Math.max(s.tick,0),rec?s.cap:end):0;
    const done=full&&!s.armed&&at>=end;
    const state=[s.i,s.cap,slots,count,end,rec,s.armed,done,!!s.anchor].join('-');
    if(state===signature&&s===previous&&at===lastFrame&&view===oldView)return;
    oldView=view;
    if(state!==signature||s!==previous){
      signature=state;previous=s;
      put('num',String(s.i+1).padStart(2,'0'));put('roomname',s.m.title);put('goal',s.m.task);
      const title=rec?'收录并回溯':full?(s.armed?'回声就绪':done?'回声停留':'回声重演'):count?'录制下一段':'开始录制';
      const sub=rec?'正在录制第 '+(count+1)+' 段':full?(s.armed?'移动或跳跃开始':'Q 重播 · Z 撤销'):count?(s.armed?'移动重演 · 按键加录':'回到起点同步录制'):'再按一次收录并回溯';
      const reverse=s.m.reverse;
      put('clocktitle',reverse?(rec?'收录并倒放':full?(s.armed?'倒放就绪':done?'停在起点':'回声倒放'):title):title);
      put('clockstate',reverse&&!count&&!rec?'收录后倒放':sub);
      clock.classList.toggle('recording',rec);
      clock.classList.toggle('full',full);
      clock.setAttribute('aria-disabled',String(full));
      clock.title=full?'回声已满，按 Z 撤销上一段':rec?'按回车或 F 保存本段并回到录制起点':count?'按回车或 F 从共同起点录制下一段':'按回车或 F 从当前位置开始录制';
      put('filled',count+' / '+slots);put('limit','/ '+sec+'s');
      el('spools').innerHTML=colors.slice(0,slots).map((color,k)=>
        '<i class="'+(k<count?'saved':k===count&&rec?'rec':'')+'" style="--lane:'+color+'"></i>').join('');
      bar.setAttribute('aria-label',(reverse?'倒放 · ':'')+'已录制 '+count+' 段回声，最多 '+slots+' 段，每段 '+sec+' 秒');
    }
    lastFrame=at;
    put('secs',((view??at)/60).toFixed(2));
    bar.style.cursor=s.tapes.length&&!rec?'ew-resize':'default';
    timeline(s,at,view);
  }
  return {update};
})();
