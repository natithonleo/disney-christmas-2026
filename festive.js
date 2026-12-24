(()=>{
 const bar=document.querySelector('#musicBar'),start=document.querySelector('#playMusic');
 const audio=bar.querySelector('audio'),backup=document.querySelector('#drivePlayer');
 const key='bungkan.christmas.volume';
 let source='',userVolume=null;
 try{const saved=localStorage.getItem(key);if(saved!==null&&+saved>=0&&+saved<=1)userVolume=+saved}catch{}
 audio.onvolumechange=()=>{userVolume=audio.volume;try{localStorage.setItem(key,String(userVolume))}catch{}};
 function clear(a,b){
  a.onerror=null;a.pause();a.removeAttribute('src');a.load();a.hidden=b.hidden=true;b.replaceChildren()
 }
 function play(a,b,url,level,loop){
  const id=driveId(url);if(!id)return;
  clear(a,b);a.hidden=false;a.loop=loop;a.volume=Math.min(1,Math.max(0,Number(level)||0));
  const token='https://drive.usercontent.google.com/download?export=download&id='+id;
  const k=new URL(url).searchParams.get('resourcekey');
  const suffix=k?'&resourcekey='+encodeURIComponent(k):'';
  const fallback=()=>{
   if(a.getAttribute('src')!==token+suffix||!b.hidden)return;
   a.pause();a.hidden=true;b.hidden=false;
   const frame=document.createElement('iframe'),link=document.createElement('a');
   frame.title='ฟังเพลงผ่าน Google Drive';frame.width='260';frame.height='112';
   frame.src='https://drive.google.com/file/d/'+id+'/preview'+(k?'?resourcekey='+encodeURIComponent(k):'');
   link.href=frame.src.replace('/preview','/view');link.target='_blank';link.rel='noopener noreferrer';link.textContent='เปิดใน Google Drive ↗';
   b.replaceChildren('เล่นโดยตรงไม่ได้ ลองกดเล่นในกรอบ Drive หรือส่งคำทายต่อได้เลย',frame,link)
  };
  a.onerror=fallback;a.src=token+suffix;
  a.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')fallback()})
 }
 window.applyMusic=m=>{
  const next=m?.enabled&&driveId(m.url)?m.url:'';
  if(next!==source){clear(audio,backup);source=next;start.hidden=false}
  bar.hidden=!source;
  if(source){audio.loop=!!m.loop;start.onclick=()=>{start.hidden=true;play(audio,backup,source,userVolume??Number(m.volume??30)/100,!!m.loop)}}
 };
 document.addEventListener('click',e=>{
  if(!e.target.closest('#testMusic'))return;
  const url=document.querySelector('#mus-url').value.trim();
  if(!driveId(url)){toast('กรุณาวางลิงก์ไฟล์ Google Drive');return}
  const dialog=document.querySelector('#musicDialog'),p=dialog.querySelector('audio'),b=dialog.querySelector('div');
  audio.pause();if(!backup.hidden){clear(audio,backup);start.hidden=false}
  dialog.onclose=()=>clear(p,b);dialog.showModal();
  play(p,b,url,document.querySelector('#mus-volume').value/100,document.querySelector('#mus-loop').checked)
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function burst(parent,x,y,n,r){
  if(reduced.matches||document.querySelectorAll('.magicStar').length>64)return;
  for(let i=0;i<n;i++){
   const s=document.createElement('span'),a=Math.PI*2*i/n,d=r*(.5+Math.random()*.5);
   s.className='magicStar';s.setAttribute('aria-hidden','true');s.textContent=['✦','❄','★','✧'][i%4];
   Object.assign(s.style,{left:x+'px',top:y+'px',color:['#edac28','#47badd','#df4057','#38bb89'][i%4]});
   parent.append(s);
   s.animate([{transform:'scale(.4)'},{transform:'translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px) rotate(150deg)',opacity:0}],{duration:n>10?1250:540,easing:'ease-out'}).finished.then(()=>s.remove())
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const p=b.getBoundingClientRect();burst(b.closest('dialog')||document.body,e.detail?e.clientX:p.x+p.width/2,e.detail?e.clientY:p.y+p.height/2,8,60)
 },true);
 document.addEventListener('input',e=>{
  if(!e.target.matches('.text-answer'))return;
  const t=e.target,filled=!!t.value.trim();
  if(filled&&!t.dataset.lit){const p=t.getBoundingClientRect();burst(document.body,p.right-24,p.top+18,6,36)}
  t.dataset.lit=filled?'1':''
 });
 window.celebrate=()=>{const d=document.querySelector('#success-dialog'),p=d.getBoundingClientRect();burst(d,p.left+p.width/2,p.top+100,36,175)};
})();
