/*
  GTVK Museum MVP
  Các phần bạn sẽ sửa nhiều nhất:
  - EXHIBIT_DATA: nội dung
  - EXHIBIT_POSITIONS: vị trí tương tác
  - PLAYER_CONFIG: tốc độ và giới hạn di chuyển
*/
(() => {
  'use strict';

  const player = document.querySelector('#player');
  const roomStatus = document.querySelector('#roomStatus');
  const prompt = document.querySelector('#interactionPrompt');
  const promptText = document.querySelector('#promptText');
  const panel = document.querySelector('#contentPanel');
  const panelBackdrop = document.querySelector('#panelBackdrop');
  const panelClose = document.querySelector('#panelClose');
  const panelType = document.querySelector('#panelType');
  const panelTitle = document.querySelector('#panelTitle');
  const panelVisual = document.querySelector('#panelVisual');
  const panelDescription = document.querySelector('#panelDescription');
  const panelMeta = document.querySelector('#panelMeta');
  const panelExtra = document.querySelector('#panelExtra');
  const panelActions = document.querySelector('#panelActions');
  const toast = document.querySelector('#toast');

  const EXHIBIT_DATA = {
    ashes: {
      type: 'GAME PROJECT',
      title: 'Ashes of a Dying World',
      description: 'Một game hành động đang phát triển, tập trung vào không khí, nhịp chiến đấu và cảm giác đi qua một thế giới đã tới đoạn cuối.',
      theme: 'ashes',
      meta: [['Vai trò','Solo developer'],['Trạng thái','Prototype'],['Đang làm','Gameplay loop, combat, world']],
      extra: '<h3>Ghi chú hiện tại</h3><p>Phần hình ảnh trong MVP chỉ là minh họa. Sau này thay bằng screenshot, gameplay clip hoặc concept art thật của Ashes.</p>',
      actions: [['Devlog','#',true],['Gameplay','#',false]]
    },
    eris: {
      type: 'AI EXPERIMENT',
      title: 'Eris',
      description: 'Một trợ lý AI cá nhân để thử nghiệm trí nhớ, công cụ hỗ trợ công việc và cách một hệ thống có thể hữu ích mà không giả vờ biết mọi thứ.',
      theme: 'eris',
      meta: [['Loại','Personal AI'],['Trạng thái','Đang thử nghiệm'],['Mục tiêu','Memory, tools, workflow']],
      extra: '<h3>Eris hiện đang thử</h3><ul><li>Ghi nhớ ngữ cảnh có kiểm soát.</li><li>Kết nối công cụ phục vụ công việc cá nhân.</li><li>Biết lúc nào nên nói “tôi không chắc”. Một tính năng hiếm.</li></ul>',
      actions: [['Project notes','#',true],['Architecture','#',false]]
    },
    notes: {
      type: 'FIELD NOTES',
      title: 'Ghi chép',
      description: 'Devlog, thử nghiệm và những thứ tôi đã đổi ý sau khi tự tin hơi quá sớm.',
      theme: 'notes',
      meta: [['Loại','Devlog / Review / Experiment'],['Nhịp đăng','Khi có điều đáng viết']],
      extra: '<div class="note-list"><div class="note-item"><time>04.08.2026</time><span>Sửa nhịp combat của Ashes</span></div><div class="note-item"><time>21.07.2026</time><span>Eris nên nhớ bao nhiêu?</span></div><div class="note-item"><time>02.07.2026</time><span>Một shader đẹp nhưng vô dụng</span></div></div>',
      actions: [['Xem tất cả','#',true]]
    },
    about: {
      type: 'ABOUT',
      title: 'gtvkun',
      description: 'Sinh viên phát triển phần mềm, quan tâm đến game, AI và những hệ thống tương tác đủ thú vị để tự làm lấy.',
      theme: 'about',
      meta: [['Thương hiệu','GTVK'],['Đang làm','Ashes, Eris'],['Quan tâm','Game systems, AI, web'],['Tên cũ','hkgaming, đã lưu kho']],
      extra: '<h3>Hiện tại</h3><p>Tôi đang ưu tiên hoàn thiện gameplay cốt lõi của Ashes và xây Eris như một dự án nghiên cứu cá nhân.</p>',
      actions: [['Email','mailto:hello@example.com',true],['GitHub','#',false],['CV','#',false]]
    },
    play: {
      type: 'MINI GAME',
      title: 'Reaction Test',
      description: 'Bấm khi vùng chơi chuyển xanh. Đây là nghiên cứu khoa học theo nghĩa là cuối cùng có một con số.',
      theme: 'play',
      meta: [['Mục đích','Giải trí rất ngắn'],['Giá trị học thuật','Đáng ngờ']],
      extra: '<div class="mini-game"><button class="reaction-button" id="reactionButton" type="button">Bấm để bắt đầu</button><strong id="reactionBest">Kỷ lục: chưa có</strong></div>',
      actions: []
    }
  };

  // Tọa độ tâm theo phần trăm. Chỉnh cùng vị trí exhibit trong index.html.
  const EXHIBIT_POSITIONS = {
    about: {x:13,y:21,radius:15,label:'Chân dung gtvkun'},
    eris: {x:76,y:23,radius:15,label:'Màn hình Eris'},
    ashes: {x:24,y:69,radius:17,label:'Khu trưng bày Ashes'},
    notes: {x:70,y:70,radius:17,label:'Bàn ghi chép'},
    play: {x:49,y:34,radius:14,label:'Máy arcade'}
  };

  const PLAYER_CONFIG = { speed:22, minX:8, maxX:92, minY:35, maxY:84 };
  const state = {x:49,y:69,facing:'right',moving:false,near:null};
  const keys = new Set();
  let lastTime = performance.now();
  let toastTimer = null;

  function showToast(message){
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.classList.remove('is-visible'),2300);
  }

  function renderMeta(items){
    panelMeta.innerHTML = items.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }

  function renderActions(actions){
    panelActions.innerHTML = actions.map(([label,href,primary])=>`<a class="${primary?'primary-action':''}" href="${href}" data-placeholder-link>${label}</a>`).join('');
    panelActions.querySelectorAll('[data-placeholder-link]').forEach(link=>{
      if(link.getAttribute('href')==='#') link.addEventListener('click',e=>{e.preventDefault();showToast('Đây là link mẫu. Thay URL thật trong script.js.');});
    });
  }

  function openExhibit(id){
    const data = EXHIBIT_DATA[id]; if(!data) return;
    panelType.textContent=data.type;
    panelTitle.textContent=data.title;
    panelDescription.textContent=data.description;
    panelVisual.dataset.theme=data.theme;
    panelExtra.innerHTML=data.extra;
    renderMeta(data.meta); renderActions(data.actions);
    panel.classList.add('is-open'); panel.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    if(id==='play') setupReactionGame();
    requestAnimationFrame(()=>panelClose.focus());
  }

  function closePanel(){
    panel.classList.remove('is-open'); panel.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  }

  panelClose.addEventListener('click',closePanel);
  panelBackdrop.addEventListener('click',closePanel);
  document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openExhibit(b.dataset.open)));
  document.querySelectorAll('[data-exhibit]').forEach(b=>b.addEventListener('click',()=>openExhibit(b.dataset.exhibit)));

  function clamp(v,min,max){return Math.min(max,Math.max(min,v));}
  function movementVector(){
    let x=0,y=0;
    if(keys.has('ArrowLeft')||keys.has('a')||keys.has('A')) x--;
    if(keys.has('ArrowRight')||keys.has('d')||keys.has('D')) x++;
    if(keys.has('ArrowUp')||keys.has('w')||keys.has('W')) y--;
    if(keys.has('ArrowDown')||keys.has('s')||keys.has('S')) y++;
    if(x&&y){x*=Math.SQRT1_2;y*=Math.SQRT1_2;} return {x,y};
  }
  function distance(ax,ay,bx,by){return Math.hypot(ax-bx,ay-by);}
  function updatePlayer(){
    player.style.setProperty('--player-x',`${state.x}%`);
    player.style.setProperty('--player-y',`${state.y}%`);
    player.classList.toggle('is-moving',state.moving);
    player.classList.toggle('facing-left',state.facing==='left');
  }
  function updateNear(){
    let nearest=null,nearestDistance=Infinity;
    for(const [id,e] of Object.entries(EXHIBIT_POSITIONS)){
      const d=distance(state.x,state.y,e.x,e.y);
      if(d<e.radius&&d<nearestDistance){nearest=id;nearestDistance=d;}
    }
    if(nearest===state.near) return;
    state.near=nearest;
    document.querySelectorAll('[data-exhibit]').forEach(b=>b.classList.toggle('is-near',b.dataset.exhibit===nearest));
    if(nearest){
      roomStatus.textContent=EXHIBIT_POSITIONS[nearest].label;
      promptText.textContent=`Xem ${EXHIBIT_DATA[nearest].title}`;
      prompt.hidden=false;
    }else{roomStatus.textContent='Đến gần một hiện vật';prompt.hidden=true;}
  }
  function interact(){state.near?openExhibit(state.near):showToast('Chưa đủ gần. Nhân vật này không có tương tác tầm xa.');}

  function tick(now){
    const dt=Math.min((now-lastTime)/1000,.05); lastTime=now;
    const m=movementVector(); state.moving=!!(m.x||m.y);
    if(state.moving&&!panel.classList.contains('is-open')){
      state.x=clamp(state.x+m.x*PLAYER_CONFIG.speed*dt,PLAYER_CONFIG.minX,PLAYER_CONFIG.maxX);
      state.y=clamp(state.y+m.y*PLAYER_CONFIG.speed*dt,PLAYER_CONFIG.minY,PLAYER_CONFIG.maxY);
      if(m.x<0) state.facing='left'; if(m.x>0) state.facing='right';
    }
    updatePlayer(); updateNear(); requestAnimationFrame(tick);
  }

  window.addEventListener('keydown',e=>{
    const move=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','W','a','A','s','S','d','D'];
    if(move.includes(e.key)){e.preventDefault();keys.add(e.key);}
    if((e.key==='e'||e.key==='E'||e.key==='Enter')&&!e.repeat&&!panel.classList.contains('is-open')){e.preventDefault();interact();}
    if(e.key==='Escape'&&panel.classList.contains('is-open')) closePanel();
  });
  window.addEventListener('keyup',e=>keys.delete(e.key));
  window.addEventListener('blur',()=>keys.clear());

  document.querySelectorAll('[data-move]').forEach(button=>{
    const map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}; const key=map[button.dataset.move];
    const start=e=>{e.preventDefault();keys.add(key);button.setPointerCapture?.(e.pointerId);};
    const stop=e=>{keys.delete(key);if(button.hasPointerCapture?.(e.pointerId))button.releasePointerCapture(e.pointerId);};
    button.addEventListener('pointerdown',start);button.addEventListener('pointerup',stop);button.addEventListener('pointercancel',stop);button.addEventListener('pointerleave',stop);
  });
  document.querySelector('#mobileInteract').addEventListener('click',interact);

  function setupReactionGame(){
    const btn=document.querySelector('#reactionButton'); const bestText=document.querySelector('#reactionBest'); if(!btn||btn.dataset.ready) return;
    btn.dataset.ready='1'; let mode='idle',timer=null,readyAt=0,best=Number(localStorage.getItem('gtvk-museum-best-reaction'))||0;
    const renderBest=()=>bestText.textContent=best?`Kỷ lục: ${best} ms`:'Kỷ lục: chưa có';
    const reset=msg=>{clearTimeout(timer);mode='idle';btn.className='reaction-button';btn.textContent=msg||'Bấm để bắt đầu';};
    btn.addEventListener('click',()=>{
      if(mode==='idle'||mode==='result'){
        mode='waiting';btn.className='reaction-button waiting';btn.textContent='Chờ xanh. Đừng hấp tấp.';
        timer=setTimeout(()=>{mode='ready';readyAt=performance.now();btn.className='reaction-button ready';btn.textContent='BẤM';},1200+Math.random()*2500);return;
      }
      if(mode==='waiting'){reset('Sớm quá. Bấm để thử lại.');return;}
      if(mode==='ready'){
        const result=Math.round(performance.now()-readyAt);mode='result';btn.className='reaction-button result';btn.textContent=`${result} ms · bấm để chơi lại`;
        if(!best||result<best){best=result;localStorage.setItem('gtvk-museum-best-reaction',String(best));renderBest();showToast('Kỷ lục mới. Vẫn chưa đổi được tín chỉ.');}
      }
    }); renderBest();
  }

  updatePlayer(); updateNear(); requestAnimationFrame(tick);
})();
