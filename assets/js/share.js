(()=>{
'use strict';
const shareBtn=document.getElementById('tz-share-btn');
const copyBtn=document.getElementById('tz-copy-btn');
const cardCopyBtn=document.getElementById('tz-card-copy-btn');
const cardNumber=document.querySelector('.tz-card-number');
const status=document.getElementById('tz-share-status');
if(!status)return;
const url=location.href.split('#')[0];
const shareData={title:document.title,text:'ابزار رایگان تیزاندیش برای حذف پس‌زمینه و ویرایش تصویر را ببین:',url};
const msg=text=>{status.textContent=text;};
async function copyText(value){
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
    try{await navigator.clipboard.writeText(value);return true;}catch(_){}
  }
  const field=document.createElement('textarea');
  field.value=value;
  field.setAttribute('readonly','');
  field.setAttribute('aria-hidden','true');
  field.style.position='fixed';
  field.style.opacity='0';
  field.style.pointerEvents='none';
  document.body.appendChild(field);
  field.select();
  let copied=false;
  try{copied=typeof document.execCommand==='function'&&document.execCommand('copy');}
  finally{field.remove();}
  if(!copied)throw new Error('Clipboard access unavailable');
  return true;
}
if(shareBtn)shareBtn.addEventListener('click',async()=>{
  try{
    if(typeof navigator.share==='function'){
      await navigator.share(shareData);
      msg('ممنون از معرفی ابزار 🌱');
    }else{
      await copyText(url);
      msg('لینک سایت کپی شد؛ برای دوستانتان ارسال کنید.');
    }
  }catch(error){
    if(error&&error.name==='AbortError')return;
    try{await copyText(url);msg('لینک سایت کپی شد؛ برای دوستانتان ارسال کنید.');}
    catch(_){msg('اشتراک‌گذاری در این مرورگر در دسترس نیست؛ لینک را از نوار آدرس کپی کنید.');}
  }
});
if(copyBtn)copyBtn.addEventListener('click',async()=>{
  try{await copyText(url);msg('لینک سایت کپی شد.');}
  catch(_){msg('کپی خودکار در این مرورگر فعال نیست؛ لینک را از نوار آدرس کپی کنید.');}
});
if(cardCopyBtn)cardCopyBtn.addEventListener('click',async()=>{
  if(!cardNumber){msg('شماره کارت پیدا نشد.');return;}
  const digits=cardNumber.textContent
    .replace(/[۰-۹]/g,char=>String(char.charCodeAt(0)-0x06f0))
    .replace(/[٠-٩]/g,char=>String(char.charCodeAt(0)-0x0660))
    .replace(/\D/g,'');
  if(digits.length!==16){msg('شماره کارت معتبر نیست؛ امکان کپی وجود ندارد.');return;}
  try{await copyText(digits);msg('شماره کارت ۱۶ رقمی کپی شد.');}
  catch(_){msg('کپی شماره کارت در این مرورگر در دسترس نیست.');}
});
})();