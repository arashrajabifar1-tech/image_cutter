(()=> {
 const root=document.documentElement,btn=document.getElementById('themeToggle');
 if(!btn)return;
 const icon=btn.querySelector('.theme-icon'),label=btn.querySelector('.theme-label');
 const setTheme=(theme)=>{
   const light=theme==='light';
   root.dataset.theme=light?'light':'dark';
   root.style.colorScheme=light?'light':'dark';
   if(icon)icon.textContent=light?'🌙':'☀️';
   if(label)label.textContent=light?'حالت شب':'حالت روز';
   btn.setAttribute('aria-label',light?'فعال‌کردن حالت شب':'فعال‌کردن حالت روز');
   btn.title=light?'تغییر به حالت شب':'تغییر به حالت روز';
 };
 let saved='dark';
 try{saved=localStorage.getItem('tizandish-theme')||'dark'}catch(_){}
 setTheme(saved);
 btn.addEventListener('click',()=>{
   const next=root.dataset.theme==='light'?'dark':'light';
   setTheme(next);
   try{localStorage.setItem('tizandish-theme',next)}catch(_){}
 });
})();
