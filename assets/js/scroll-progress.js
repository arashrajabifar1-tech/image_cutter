(()=> {
 const fill=document.getElementById('scrollProgressFill');
 if(!fill)return;
 let frame=0;
 const update=()=>{
  const root=document.documentElement;
  const maxScroll=Math.max(0,Math.max(root.scrollHeight,document.body?.scrollHeight||0)-window.innerHeight);
  const progress=maxScroll>0?Math.min(100,Math.max(0,window.scrollY/maxScroll*100)):0;
  fill.style.width=progress.toFixed(2)+'%';
  frame=0;
 };
 const schedule=()=>{if(!frame)frame=window.requestAnimationFrame(update)};
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 schedule();
})();
