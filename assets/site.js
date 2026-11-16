(() => {
 const button=document.querySelector('.menu'),nav=document.querySelector('#primary-nav');
 if(button&&nav){button.hidden=false;document.documentElement.classList.add('js');const close=()=>{button.setAttribute('aria-expanded','false');nav.classList.remove('open');};button.addEventListener('click',()=>{const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&button.getAttribute('aria-expanded')==='true'){close();button.focus();}});nav.addEventListener('click',e=>{if(e.target.closest('a'))close();});}
 document.querySelectorAll('.portrait img').forEach(img=>{const loaded=()=>img.closest('.portrait').classList.add('loaded');if(img.complete&&img.naturalWidth)loaded();img.addEventListener('load',loaded);img.addEventListener('error',()=>img.closest('.portrait').classList.add('failed'));});
})();

// Small, user-started motion studies. No automatic playback or flashing effects.
(() => {
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const ease=t=>t*t*(3-2*t);
 const studies=[];
 const curve=weight=>{const points=[];for(let i=0;i<=160;i++){const x=-4+i/20,y=Math.max(Math.abs(x)-2,0)+weight*.15*x*x;points.push(`${(24+(x+4)*26.5).toFixed(2)},${(173-y*32).toFixed(2)}`);}return 'M'+points.join(' L');};
 document.querySelectorAll('[data-motion-art]').forEach(root=>{
  const kind=root.dataset.motionArt,duration=Number(root.dataset.duration);
  const start=root.querySelector('[data-art-start]'),pause=root.querySelector('[data-art-pause]'),status=root.querySelector('.art-status');
  let elapsed=0,playing=false,last=null,raf=0,inView=false;
  const paths=Object.fromEntries([...root.querySelectorAll('[data-route]')].map(p=>[p.dataset.route,{path:p,length:p.getTotalLength()}]));
  const position=(key,t)=>paths[key].path.getPointAtLength(paths[key].length*ease(Math.max(0,Math.min(1,t))));
  function draw(){
   const phase=Math.min(1,elapsed/duration);root.dataset.phase=phase.toFixed(4);
   if(kind==='contract'){
    const radius=1-.30*(1-Math.cos(phase*2*Math.PI))/2;
    root.dataset.radius=radius.toFixed(4);
    root.querySelectorAll('[data-node],[data-spoke]').forEach(node=>{
     const x=300+(Number(node.dataset.x)-300)*radius,y=180+(Number(node.dataset.y)-180)*radius;
     if(node.hasAttribute('data-node'))node.setAttribute('transform',`translate(${x} ${y})`);
     else node.setAttribute('d',`M300 180L${x} ${y}`);
    });
   }
   else if(kind==='flow')for(const name of ['a','b']){
    const p=phase<.28?position('in',phase/.28):phase<.72?position('branch-'+name,(phase-.28)/.44):position('out',(phase-.72)/.28);
    const dot=root.querySelector('[data-ball="'+name+'"]');dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);
   }
   else {const weight=(1+Math.cos(phase*2*Math.PI))/2;root.querySelector('[data-curve]').setAttribute('d',curve(weight));root.dataset.regularization=(.15*weight).toFixed(4);}
  }
  function sync(){
   root.dataset.running=String(playing);
   start.hidden=false;pause.hidden=!playing;
   start.setAttribute('aria-label',preference.matches?'Show next static view · '+root.dataset.action:playing?'Animation running · Escape or pause control to stop':elapsed>0&&elapsed<duration?'Continue · '+root.dataset.action:root.dataset.action);
   status.textContent=preference.matches?'Reduced motion: static views only.':playing?'Animating one cycle. Escape to pause.':elapsed>=duration?'Complete. Activate to repeat.':elapsed>0?'Paused. Activate the illustration to continue.':'';
  }

  function stop(){playing=false;last=null;if(raf)cancelAnimationFrame(raf);raf=0;sync();}
  function frame(time){
   raf=0;if(!playing||document.hidden||!inView||preference.matches){stop();return;}
   if(last!==null)elapsed+=Math.min((time-last)/1000,.05);last=time;
   if(elapsed>=duration){elapsed=duration;draw();stop();return;}
   draw();raf=requestAnimationFrame(frame);
  }
  function activate(){
   if(preference.matches){stop();elapsed=((Math.floor(elapsed/duration*4)+1)%4)*duration/4;draw();sync();return;}
   if(playing)return;
   document.dispatchEvent(new Event('codi:pause-motion'));
   if(elapsed>=duration)elapsed=0;
   playing=true;last=null;inView=true;sync();raf=requestAnimationFrame(frame);
  }
  start.addEventListener('click',activate);
  root.querySelector('.motion-art-stage').addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&!preference.matches)activate();});
  pause.addEventListener('click',()=>{stop();start.focus({preventScroll:true});});
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(!inView)stop();},{threshold:.1}).observe(root);
  document.addEventListener('codi:pause-motion',stop);
  studies.push({stop,root});draw();sync();
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape')studies.forEach(s=>s.stop());});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)studies.forEach(s=>s.stop());});
 preference.addEventListener('change',()=>studies.forEach(s=>s.stop()));
})();
