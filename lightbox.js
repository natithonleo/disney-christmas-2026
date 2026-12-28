/* Christmas Challenge V4.0: no API calls or replacement image requests.
   Render the existing image on a canvas; cross-origin images can be drawn
   without reading pixels or exporting the canvas. */
(() => {
  'use strict';
  const q=(s,root=document)=>root.querySelector(s);
  const qa=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const wrappers='.question-photo,.prize-image,.reveal-photo,.winner-photo';
  const roots=['#question-list','#prize-grid','#result-body'].map(s=>q(s)).filter(Boolean);
  if(!roots.length||q('#event-lightbox'))return;
  const dialog=document.createElement('dialog');
  dialog.id='event-lightbox';
  dialog.setAttribute('aria-labelledby','lb-title');
  dialog.innerHTML=`<div class="lb-head"><h2 id="lb-title" class="lb-title">ดูภาพขนาดใหญ่</h2><button type="button" id="lb-close" autofocus aria-label="ปิดภาพ">✕ ปิด</button></div>
    <div class="lb-stage"><canvas role="img" hidden></canvas><div class="lb-message" role="status" hidden></div></div>
    <div class="lb-footer"><div class="lb-nav-group" hidden><button type="button" id="lb-prev" aria-label="ภาพก่อนหน้า">❮</button><output class="lb-count" aria-live="polite"></output><button type="button" id="lb-next" aria-label="ภาพถัดไป">❯</button></div>
    <div class="lb-zoom-group"><button type="button" id="lb-minus" aria-label="ย่อภาพ">−</button><output class="lb-percent" aria-live="polite">100%</output><button type="button" id="lb-plus" aria-label="ขยายภาพ">+</button><button type="button" id="lb-reset">ขนาดเดิม</button></div>
    <p class="lb-help">ถ่างสองนิ้วหรือลูกกลิ้งเพื่อซูม • ลากเพื่อเลื่อนภาพ • Esc เพื่อปิด</p></div>`;
  document.body.append(dialog);
  const stage=q('.lb-stage',dialog),canvas=q('canvas',dialog),message=q('.lb-message',dialog),
    close=q('#lb-close'),prev=q('#lb-prev'),next=q('#lb-next'),minus=q('#lb-minus'),plus=q('#lb-plus'),reset=q('#lb-reset');
  let images=[],index=0,opener=null,scale=1,x=0,y=0,w=0,h=0,token=0,previousOverflow='',cleanupLoad=()=>{};
  const pointers=new Map();
  let gesture=null;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M10.5 7.5v6M7.5 10.5h6"/></svg>';
  function titleFor(img){
    if(img.closest('.winner-photo'))return img.alt||'ภาพผู้โชคดี';
    const card=img.closest('.prize-card,.result-reveal-card,.question');
    const title=card?.querySelector('h3,h2')?.textContent?.trim();
    const choice=img.closest('.pick-card');
    if(choice)return [title,choice.querySelector('.pick-top')?.textContent,choice.querySelector('.pick-caption')?.textContent].filter(Boolean).join(' · ');
    return title||img.alt||'ภาพประกอบกิจกรรม';
  }
  function decorate(root){
    qa(wrappers,root).forEach(el=>{
      if(!q('img',el)||q('.lb-trigger',el))return;
      el.classList.add('lb-photo');
      const button=document.createElement('button');
      button.type='button';button.className='lb-trigger';button.innerHTML=icon;
      button.setAttribute('aria-label','ขยายภาพ '+titleFor(q('img',el)));
      button.title='ขยายภาพ';
      el.append(button);
    });
  }
  const observer=new MutationObserver(()=>{
    roots.forEach(decorate);
    // A public refresh can remove a revealed photo or deactivate a prize.
    if(dialog.open&&images.some(img=>!img.isConnected))dialog.close();
  });
  roots.forEach(root=>{decorate(root);observer.observe(root,{childList:true,subtree:true})});
  function apply(){
    const bx=Math.max(0,(w*scale-stage.clientWidth)/2),by=Math.max(0,(h*scale-stage.clientHeight)/2);
    x=clamp(x,-bx,bx);y=clamp(y,-by,by);
    canvas.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
    stage.dataset.zoomed=String(scale>1);
    q('.lb-percent',dialog).textContent=Math.round(scale*100)+'%';
    minus.disabled=scale<=1||canvas.hidden;plus.disabled=scale>=3||canvas.hidden;
    reset.disabled=scale===1||canvas.hidden;
  }
  function fit(){
    if(canvas.hidden)return;
    const ratio=Math.min(stage.clientWidth/canvas.width,stage.clientHeight/canvas.height,1);
    w=canvas.width*ratio;h=canvas.height*ratio;
    canvas.style.width=w+'px';canvas.style.height=h+'px';apply();
  }
  function zoomTo(value,fromX=stage.clientWidth/2,fromY=stage.clientHeight/2,toX=fromX,toY=fromY){
    if(canvas.hidden)return;
    const target=clamp(value,1,3),ratio=target/scale,cx=stage.clientWidth/2,cy=stage.clientHeight/2;
    x=toX-cx-(fromX-cx-x)*ratio;y=toY-cy-(fromY-cy-y)*ratio;scale=target;
    if(scale===1)x=y=0;
    apply();
  }
  function show(){
    cleanupLoad();pointers.clear();gesture=null;stage.dataset.dragging='false';
    const current=++token,img=images[index];scale=1;x=y=w=h=0;canvas.hidden=true;
    canvas.width=canvas.height=1;
    q('#lb-title').textContent=titleFor(img);canvas.setAttribute('aria-label',titleFor(img));
    q('.lb-nav-group',dialog).hidden=images.length<2;prev.disabled=index===0;next.disabled=index===images.length-1;
    q('.lb-count',dialog).textContent=(index+1)+' / '+images.length;
    message.hidden=false;message.textContent='กำลังโหลดภาพ…';apply();
    function draw(){
      if(current!==token||!dialog.open)return;
      if(!img.naturalWidth){message.textContent='ไม่สามารถโหลดภาพได้';return}
      // Fit within a safe canvas size for mobile; no new image request.
      const r=Math.min(1,4096/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*r));canvas.height=Math.max(1,Math.round(img.naturalHeight*r));
      try{canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)}catch{message.textContent='ไม่สามารถแสดงภาพนี้ได้';return}
      canvas.hidden=false;message.hidden=true;fit();
    }
    function fail(){if(current===token){message.textContent='ไม่สามารถโหลดภาพได้';apply()}}
    if(img.complete){img.naturalWidth?draw():fail()}
    else{
      img.addEventListener('load',draw,{once:true});img.addEventListener('error',fail,{once:true});
      cleanupLoad=()=>{img.removeEventListener('load',draw);img.removeEventListener('error',fail)};
      img.loading='eager'; // only start an image if the viewer actually asks for it
      if(img.complete)img.naturalWidth?draw():fail();
    }
  }
  function open(img,button){
    if(dialog.open||!img)return;
    const winner=img.closest('.winner-photo');
    const gallery=img.closest('#prize-grid');
    images=winner?qa('.winner-photo img',img.closest('.view')||document):gallery?qa('.prize-image img',gallery):[img];
    index=images.indexOf(img);if(index<0)return;
    opener=button;previousOverflow=document.body.style.overflow;
    dialog.showModal();document.body.style.overflow='hidden';show();
    close.focus({preventScroll:true});
  }
  // Capture only the zoom button on image choices; the radio label still selects the answer.
  document.addEventListener('click',e=>{
    const target=e.target.closest?.('.pick-zoom,.lb-trigger,.lb-photo');
    if(!target||!roots.some(root=>root.contains(target)))return;
    const box=target.closest('.pick-card')||target.closest('.lb-photo');
    const img=box?.querySelector('img');
    if(!img)return; // Keep existing Google Drive iframe behaviour.
    if(target.classList.contains('lb-photo')&&e.target.closest('a,button'))return;
    e.preventDefault();e.stopImmediatePropagation();
    open(img,target.matches('button')?target:q('.lb-trigger',box));
  },true);
  const step=d=>{const i=index+d;if(i>=0&&i<images.length){index=i;show()}};
  close.onclick=()=>dialog.close();prev.onclick=()=>step(-1);next.onclick=()=>step(1);
  minus.onclick=()=>zoomTo(scale-.25);plus.onclick=()=>zoomTo(scale+.25);reset.onclick=()=>zoomTo(1);
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  dialog.addEventListener('close',()=>{
    ++token;cleanupLoad();cleanupLoad=()=>{};images=[];pointers.clear();gesture=null;
    canvas.width=canvas.height=1;canvas.hidden=true;document.body.style.overflow=previousOverflow;
    if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;
  });
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
    else if(['+','=','-','0'].includes(e.key)){e.preventDefault();zoomTo(e.key==='0'?1:scale+(e.key==='-'?-.25:.25))}
  });
  stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoomTo(scale*Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  function local(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function measure(){
    const a=[...pointers.values()];if(!a.length)return null;
    if(a.length===1)return {x:a[0].x,y:a[0].y,d:0};
    return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.max(1,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y))};
  }
  stage.addEventListener('pointerdown',e=>{
    if(canvas.hidden||(e.pointerType==='mouse'&&e.button!==0))return;
    pointers.set(e.pointerId,local(e));gesture=measure();stage.setPointerCapture(e.pointerId);stage.dataset.dragging='true';
  });
  stage.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,local(e));const g=measure();
    if(gesture&&g){if(g.d&&gesture.d)zoomTo(scale*g.d/gesture.d,gesture.x,gesture.y,g.x,g.y);
      else if(!g.d&&!gesture.d&&scale>1){x+=g.x-gesture.x;y+=g.y-gesture.y;apply()}}
    gesture=g;
  });
  function end(e){pointers.delete(e.pointerId);gesture=measure();stage.dataset.dragging=String(pointers.size>0)}
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>stage.addEventListener(event,end));
  stage.addEventListener('dblclick',e=>{const p=local(e);zoomTo(scale>1?1:2,p.x,p.y)});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(dialog.open)fit()}).observe(stage);
  else window.addEventListener('resize',()=>{if(dialog.open)fit()});
})();
