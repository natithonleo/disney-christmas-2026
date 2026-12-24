(()=>{
 const bar=document.querySelector('#musicBar'),slot=bar.querySelector('.driveSlot'),dialog=document.querySelector('#musicDialog'),test=dialog.querySelector('.driveSlot');
 let source='';
 function mount(box,url){
  if(!window.validMusic(url))return;
  const key=new URL(url).searchParams.get('resourcekey');
  const base='https://drive.google.com/file/d/'+driveId(url)+'/',suffix=key?'?resourcekey='+encodeURIComponent(key):'';
  const f=document.createElement('iframe'),a=document.createElement('a');
  f.title='เพลงคริสต์มาสจาก Google Drive';f.src=base+'preview'+suffix;
  a.href=base+'view'+suffix;a.target='_blank';a.rel='noopener noreferrer';a.textContent='เปิดใน Google Drive ↗';
  box.replaceChildren(f,a)
 }
 bar.ontoggle=()=>{if(bar.open&&source)mount(slot,source);else slot.replaceChildren()};
 window.applyMusic=m=>{
  const next=m?.enabled&&window.validMusic(m.url)?m.url:'';
  if(next===source)return;
  source=next;bar.open=false;slot.replaceChildren();bar.hidden=!source
 };
 document.addEventListener('click',e=>{
  if(!e.target.closest('#testMusic'))return;
  const url=document.querySelector('#mus-url').value.trim();
  if(!window.validMusic(url))return toast('กรุณาวางลิงก์ไฟล์เพลง Google Drive');
  bar.open=false;slot.replaceChildren();mount(test,url);
  dialog.onclose=()=>test.replaceChildren();dialog.showModal()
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
