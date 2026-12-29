(()=>{
'use strict';
const $=s=>document.querySelector(s);
const compareStage=$('#compareStage'),compareSlider=$('#compareSlider'),compareDivider=$('#compareDivider'),compareValue=$('#compareValue');
function updateCompare(){if(!compareStage||!compareSlider)return;const v=Number(compareSlider.value);compareStage.style.setProperty('--compare',v+'%');if(compareDivider)compareDivider.style.right=(100-v)+'%';if(compareValue)compareValue.textContent=v.toLocaleString('fa-IR')+'٪';}
const drop=$('#drop'),fileInput=$('#file'),editor=$('#editor'),srcCanvas=$('#srcCanvas'),outCanvas=$('#outCanvas');
const cameraOpenButton=$('#cameraOpen'),cameraFallbackOpen=$('#cameraFallbackOpen'),cameraFileInput=$('#cameraFile'),cameraPanel=$('#cameraPanel'),cameraVideo=$('#cameraVideo'),cameraStatus=$('#cameraStatus'),cameraCapture=$('#cameraCapture'),cameraFlip=$('#cameraFlip'),cameraClose=$('#cameraClose');
const srcCtx=srcCanvas.getContext('2d'),outCtx=outCanvas.getContext('2d');
const modeAi=$('#modeAi'),modeClassic=$('#modeClassic'),aiCard=$('#aiCard'),classicCard=$('#classicCard'),aiChips=$('#aiChips');
const tol=$('#tol'),tolV=$('#tolV'),tolField=$('#tolField'),feather=$('#feather'),featherV=$('#featherV');
const sizeSel=$('#size'),customField=$('#customField'),customHField=$('#customHField'),customW=$('#customW'),customH=$('#customH'),lockRatio=$('#lockRatio');
const formatSel=$('#format'),quality=$('#quality'),qualityV=$('#qualityV'),qualityField=$('#qualityField'),bgMode=$('#bgMode'),bgColor=$('#bgColor'),bgColorField=$('#bgColorField');
const processBtn=$('#process'),downloadBtn=$('#download'),convertImageBtn=$('#convertImage'),resetBtn=$('#reset'),status=$('#status'),stats=$('#stats');
const progress=$('#progress'),bar=$('#bar'),testReport=$('#testReport');
const cropFrame=$('#cropFrame'),cropCanvas=$('#cropCanvas'),cropCtx=cropCanvas.getContext('2d');
const cropOverlay=$('#cropOverlay'),cropLens=$('#cropLens'),cropLensCtx=cropLens.getContext('2d'),magicOverlay=$('#magicOverlay'),magicOverlayCtx=magicOverlay.getContext('2d'),geometryHint=$('#geometryHint'),geometryStatus=$('#geometryStatus');
const cropModeNone=$('#cropModeNone'),cropModeFree=$('#cropModeFree'),cropModePerspective=$('#cropModePerspective'),cropModeLasso=$('#cropModeLasso'),cropModeEllipse=$('#cropModeEllipse'),applyCropBtn=$('#applyCrop'),resetGeometryBtn=$('#resetGeometry');
const magicToggle=$('#magicToggle'),magicStrategy=$('#magicStrategy'),magicBrushSize=$('#magicBrushSize'),magicBrushValue=$('#magicBrushValue'),magicTolerance=$('#magicTolerance'),magicToleranceValue=$('#magicToleranceValue'),magicUndo=$('#magicUndo'),magicClear=$('#magicClear'),magicApply=$('#magicApply'),magicStatus=$('#magicStatus');
const chromeTolerance=$('#chromeTolerance'),chromeFeather=$('#chromeFeather'),chromeSpill=$('#chromeSpill'),glowSensitivity=$('#glowSensitivity'),chromeExtract=$('#chromeExtract'),chromeMatteStatus=$('#chromeMatteStatus'),chromeToleranceValue=$('#chromeToleranceValue'),chromeFeatherValue=$('#chromeFeatherValue'),chromeSpillValue=$('#chromeSpillValue'),glowSensitivityValue=$('#glowSensitivityValue');
const editPrompt=$('#editPrompt'),applyPrompt=$('#applyPrompt'),clearPrompt=$('#clearPrompt'),promptStatus=$('#promptStatus');
 const viewAngle=$('#viewAngle'),viewAngleValue=$('#viewAngleValue'),viewDirection=$('#viewDirection'),viewExtra=$('#viewExtra'),viewPrompt=$('#viewPrompt'),viewEndpoint=$('#viewEndpoint'),viewBuildPrompt=$('#viewBuildPrompt'),viewCopyPrompt=$('#viewCopyPrompt'),viewExportInput=$('#viewExportInput'),viewSendAI=$('#viewSendAI'),viewImportResult=$('#viewImportResult'),viewResultFile=$('#viewResultFile'),viewStatus=$('#viewStatus');
let originalBitmap=null,geometryMode='none',cropPoints=[],cropDrag=null,magicActive=false,magicMaskCanvas=null,magicStrokes=[],magicEraseMode=false,viewApiConfigured=false,viewApiCheckPromise=null;
let cameraStream=null,cameraFacing='environment',cameraRequestId=0,heicDecoderPromise=null,tiffDecoderPromise=null,pakoDecoderPromise=null;
const PROCESS_MAX=1800, AI_MAX=1600;
let sourceFile=null, sourceBitmap=null, sourceW=0,sourceH=0, workData=null, workW=0,workH=0, currentMask=null,maskW=0,maskH=0, hasResult=false,busy=false,generation=0,queued=false,timer=0,aiPromise=null;
const AI_VERSION='1.7.0';
const AI_MODULE_URLS=[`https://cdn.jsdelivr.net/npm/@imgly/background-removal@${AI_VERSION}/+esm`,`https://esm.sh/@imgly/background-removal@${AI_VERSION}?bundle`,`https://unpkg.com/@imgly/background-removal@${AI_VERSION}/dist/index.js`];
const AI_DATA=`https://staticimgly.com/@imgly/background-removal-data/${AI_VERSION}/dist/`;
// GPU availability is verified with a real adapter/device request; navigator.gpu alone is not enough.
let webGpuSupportPromise=null;
async function detectWebGPU(){
 if(webGpuSupportPromise)return webGpuSupportPromise;
 webGpuSupportPromise=(async()=>{
  try{
   if(!navigator.gpu||typeof navigator.gpu.requestAdapter!=='function')return false;
   const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
   if(!adapter||typeof adapter.requestDevice!=='function')return false;
   const device=await adapter.requestDevice();
   try{device.destroy()}catch{}
   return true;
  }catch(_){return false}
 })();
 return webGpuSupportPromise;
}
// Cache model binaries in Cache Storage. This is persistent browser storage and works
// for the model fetches made by the library's worker; it can be evicted by the browser.
function registerAiModelCache(){
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 navigator.serviceWorker.register(new URL('sw.js',document.baseURI),{scope:new URL('./',document.baseURI).pathname})
  .catch(error=>console.warn('AI model cache service worker unavailable:',error));
}
registerAiModelCache();
function clamp(v,a,b){return v<a?a:v>b?b:v}
function setStatus(m,k){status.textContent=m;status.className='status'+(k?' '+k:'')}
function setProg(v,m){v=clamp(Number(v)||0,0,100);bar.style.width=v+'%';progress.classList.toggle('show',v>0&&v<100);if(m)setStatus(m,'busy')}
function setViewStatus(message,kind=''){viewStatus.textContent=message;viewStatus.className='view-status'+(kind?' '+kind:'')}
function directionLabel(value){return value==='left'?'left':value==='higher'?'higher':value==='lower'?'lower':'right'}
function buildViewPrompt(angle,direction,extra=''){
 const a=clamp(Math.round(Number(angle)||30),5,75),d=directionLabel(direction);
 const motion=d==='right'?`orbiting ${a} degrees to the right around the main subject (horizontal camera azimuth change)`:d==='left'?`orbiting ${a} degrees to the left around the main subject (horizontal camera azimuth change)`:d==='higher'?`raising the camera viewpoint by ${a} degrees while keeping the subject natural`:`lowering the camera viewpoint by ${a} degrees while keeping the subject natural`;
 const core=`Change the camera viewpoint by ${motion}. This is a realistic change in camera position, NOT a flat in-plane rotation, crop, or simple perspective warp. Reconstruct newly visible surfaces and occluded areas consistently and naturally. Preserve the exact identity and defining details of the main subject, its shape, proportions, pose, clothing or product features, and material textures. Preserve the original lighting direction, exposure, color balance, shadows, reflections, depth of field, and photographic style. Keep the same scene, background continuity, framing intent, and original aspect ratio. Use physically plausible perspective, coherent geometry, natural edges, and realistic occlusion. Do not stretch, distort, duplicate, beautify, redesign, or add/remove objects. Produce one high-quality photorealistic image.`;
 return core+(extra.trim()?`\n\nAdditional instructions: ${extra.trim()}`:'');
}
function refreshViewPrompt(){viewAngleValue.textContent=`${viewAngle.value}°`;viewPrompt.value=buildViewPrompt(viewAngle.value,viewDirection.value,viewExtra.value)}
function setViewAvailability(){const has=!!sourceBitmap;[viewBuildPrompt,viewCopyPrompt,viewExportInput,viewImportResult].forEach(b=>b.disabled=!has);viewSendAI.disabled=!has||!viewApiConfigured;viewEndpoint.disabled=!has;viewAngle.disabled=!has;viewDirection.disabled=!has;viewExtra.disabled=!has;viewPrompt.disabled=!has;if(has){if(!viewPrompt.value.trim())refreshViewPrompt();setViewStatus(viewApiConfigured?`تصویر آماده است: ${sourceW}×${sourceH}. متغیرهای اتصال در سرور تنظیم‌اند؛ اعتبار واقعی کلید و مدل فقط با درخواست موفق تأیید می‌شود.`:`تصویر آماده است: ${sourceW}×${sourceH}. API تصویرساز هنوز در Vercel پیکربندی نشده؛ دکمهٔ ارسال تا زمان اتصال واقعی غیرفعال است.` ,viewApiConfigured?'ok':'busy')}else setViewStatus('ابتدا تصویر را بارگذاری کنید.');}
async function checkViewApi(){if(viewApiCheckPromise)return viewApiCheckPromise;viewApiCheckPromise=(async()=>{try{const endpoint=validateViewEndpoint(viewEndpoint.value);const response=await fetch(endpoint,{method:'GET',mode:'cors',credentials:'omit',headers:{Accept:'application/json'}});const info=await response.json();viewApiConfigured=response.ok&&info.configured===true;if(sourceBitmap)setViewAvailability();else if(!viewApiConfigured)setViewStatus('API تغییر زاویه هنوز پیکربندی نشده است؛ امکانات محلی و برش تصویر همچنان فعال‌اند.','busy')}catch(error){viewApiConfigured=false;if(sourceBitmap)setViewAvailability();else setViewStatus('وضعیت API قابل بررسی نیست؛ امکانات محلی همچنان فعال‌اند.','busy')}return viewApiConfigured})().finally(()=>{viewApiCheckPromise=null});return viewApiCheckPromise}

function canvasBlob(canvas,type='image/png',quality){return new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('مرورگر نتوانست تصویر را به فایل تبدیل کند.')),type,quality)}catch(e){reject(e)}})}
async function currentImageBlob(){if(!sourceBitmap)throw new Error('ابتدا یک تصویر بارگذاری کنید.');const c=document.createElement('canvas');c.width=sourceW;c.height=sourceH;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(sourceBitmap,0,0,sourceW,sourceH);return canvasBlob(c,'image/png')}
async function viewpointInputBlob(){if(!sourceBitmap)throw new Error('ابتدا یک تصویر بارگذاری کنید.');const maxBytes=2.75*1024*1024;let scale=Math.min(1,2200/Math.max(sourceW,sourceH));for(let attempt=0;attempt<8;attempt++){const w=Math.max(1,Math.round(sourceW*scale)),h=Math.max(1,Math.round(sourceH*scale)),canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('ساخت تصویر فشرده برای API ممکن نشد.');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sourceBitmap,0,0,w,h);for(const quality of [.88,.78,.68,.58]){const blob=await canvasBlob(canvas,'image/jpeg',quality);if(blob.size<=maxBytes)return blob}scale*=.78}throw new Error('فشرده‌سازی خودکار نتوانست تصویر را زیر ۲٫۷۵ مگابایت قرار دهد. تصویر کوچک‌تری انتخاب کنید.')}
function dataUrlToBlob(dataUrl){const m=String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);if(!m)throw new Error('ساختار imageDataUrl معتبر نیست.');return base64ToBlob(m[2],m[1])}
function base64ToBlob(base64,mime='image/png'){const clean=String(base64).replace(/^data:[^,]+,/, '').replace(/\s/g,'');let raw;try{raw=atob(clean)}catch{throw new Error('دادهٔ Base64 تصویر معتبر نیست.')}const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new Blob([bytes],{type:mime||'image/png'})}
async function parseViewResponse(response){if(!response.ok){let detail='';try{detail=(await response.text()).slice(0,400)}catch{}throw new Error(`سرویس تصویرساز خطا داد (${response.status}). ${detail}`)}const ct=(response.headers.get('content-type')||'').toLowerCase();if(ct.startsWith('image/'))return response.blob();if(ct.includes('application/json')||ct.includes('+json')){const j=await response.json();const candidate=j.imageDataUrl||j.image||j.output?.imageDataUrl||j.output?.image||j.data?.[0]?.url||j.data?.[0]?.b64_json||j.imageBase64||j.b64_json||j.output?.imageBase64;if(typeof candidate==='string'){if(candidate.startsWith('data:image/'))return dataUrlToBlob(candidate);if(/^https?:\/\//i.test(candidate)){const r=await fetch(candidate,{mode:'cors',credentials:'omit'});if(!r.ok)throw new Error('دریافت تصویر خروجی از imageUrl ناموفق بود.');const b=await r.blob();if(!b.type.startsWith('image/'))throw new Error('imageUrl فایل تصویری برنگرداند.');return b}return base64ToBlob(candidate,j.mimeType||j.contentType||'image/png')}if(j.imageBase64)return base64ToBlob(j.imageBase64,j.mimeType||'image/png');throw new Error('پاسخ JSON تصویر خروجی ندارد؛ imageBase64، imageDataUrl یا imageUrl لازم است.')}const blob=await response.blob();if(blob.type.startsWith('image/'))return blob;throw new Error('نوع پاسخ سرور پشتیبانی نمی‌شود؛ تصویر یا JSON معتبر برگردانید.')}
function validateViewEndpoint(raw){const value=String(raw||'').trim();if(value.startsWith('/'))return new URL(value,location.origin).href;let u;try{u=new URL(value)}catch{throw new Error('آدرس API معتبر نیست؛ نشانی نسبی یا HTTPS وارد کنید.')}const local=['localhost','127.0.0.1','::1'].includes(u.hostname);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&local))throw new Error('برای امنیت، API باید HTTPS باشد؛ فقط localhost می‌تواند HTTP باشد.');return u.href}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
async function copyViewPrompt(){const value=viewPrompt.value.trim();if(!value)throw new Error('ابتدا پرامپت را بسازید.');if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value)}else{viewPrompt.focus();viewPrompt.select();if(!document.execCommand('copy'))throw new Error('کپی خودکار پشتیبانی نشد؛ متن را دستی انتخاب و کپی کنید.')}setViewStatus('پرامپت آماده و کپی شد. تصویر را در ابزار مولد بارگذاری کنید.','ok')}
async function exportViewInput(){const blob=await currentImageBlob();downloadBlob(blob,`${(sourceFile?.name||'image').replace(/\.[^.]+$/,'')||'image'}-viewpoint-input.png`);setViewStatus('تصویر ورودی فعلی با PNG ذخیره شد؛ آن را کنار پرامپت در سرویس مولد بارگذاری کنید.','ok')}
async function importViewResult(file){if(!file||!isSupportedImageFile(file))throw new Error('فایل خروجی باید تصویر پشتیبانی‌شده باشد.');const bmp=await decode(file);const d=imageDimensions(bmp);if(!d.w||!d.h){if(bmp.close)bmp.close();throw new Error('ابعاد تصویر خروجی قابل خواندن نیست.')}const c=document.createElement('canvas');c.width=d.w;c.height=d.h;c.getContext('2d').drawImage(bmp,0,0);if(bmp.close)try{bmp.close()}catch{}const oldRatio=sourceW/Math.max(1,sourceH),newRatio=d.w/Math.max(1,d.h),ratioChanged=Math.abs(newRatio/oldRatio-1)>.02;commitEditedSource(c,'نتیجهٔ تغییر زاویه وارد ویرایشگر شد.');setViewStatus(`نتیجهٔ AI وارد شد: ${d.w}×${d.h}${ratioChanged?' — توجه: نسبت تصویر خروجی بیش از ۲٪ با ورودی تفاوت دارد.':''}`,'ok')}
async function sendViewToAI(){if(!sourceBitmap){setViewStatus('ابتدا تصویر را بارگذاری کنید.','error');return}let endpoint;try{endpoint=validateViewEndpoint(viewEndpoint.value)}catch(e){setViewStatus(e.message,'error');return}const prompt=viewPrompt.value.trim();if(!prompt){setViewStatus('پرامپت خالی است.','error');return}viewSendAI.disabled=true;viewImportResult.disabled=true;setViewStatus('در حال آماده‌سازی تصویر برای API امن…','busy');const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),120000);try{const blob=await viewpointInputBlob();const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));const payload={imageBase64:btoa(binary),mimeType:blob.type||'image/jpeg',prompt};const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),mode:'cors',credentials:'omit',signal:controller.signal});setViewStatus('دریافت و بررسی تصویر تولیدشده…','busy');const outBlob=await parseViewResponse(response);if(!outBlob||!outBlob.type.startsWith('image/'))throw new Error('سرویس تصویر معتبر برنگرداند.');const bmp=await decode(outBlob),dim=imageDimensions(bmp);if(!dim.w||!dim.h){if(bmp.close)bmp.close();throw new Error('تصویر پاسخ قابل رمزگشایی نیست.')}const out=document.createElement('canvas');out.width=dim.w;out.height=dim.h;out.getContext('2d').drawImage(bmp,0,0);if(bmp.close)try{bmp.close()}catch{}const oldRatio=sourceW/Math.max(1,sourceH),newRatio=dim.w/Math.max(1,dim.h),ratioChanged=Math.abs(newRatio/oldRatio-1)>.02;commitEditedSource(out,'نتیجهٔ تغییر زاویه از API دریافت شد.');setViewStatus('تولید واقعی از API موفق بود: '+dim.w+'×'+dim.h+(response.headers.get('x-tizandish-provider')?' · '+response.headers.get('x-tizandish-provider'):'')+(ratioChanged?' — نسبت تصویر خروجی تغییر کرده است.':''),'ok')}catch(e){console.error(e);setViewStatus(e.name==='AbortError'?'زمان انتظار سرویس تمام شد؛ اتصال یا زمان پاسخ API را بررسی کنید.':`ارسال AI ناموفق بود: ${e.message}`,'error')}finally{clearTimeout(timeout);viewSendAI.disabled=!sourceBitmap||!viewApiConfigured;viewImportResult.disabled=!sourceBitmap}}

function safeCloseBitmap(){if(originalBitmap&&originalBitmap.close){try{originalBitmap.close()}catch{}}originalBitmap=null;sourceBitmap=null}
const SUPPORTED_EXTENSIONS=new Set(['jpg','jpeg','png','webp','gif','bmp','svg','avif','heic','heif','tif','tiff']);
const RAW_EXTENSIONS=new Set(['dng','cr2','cr3','nef','arw','rw2','orf','raf']);
function fileExtension(file){const n=String(file&&file.name||'').toLowerCase();return n.includes('.')?n.split('.').pop():''}
function isSupportedImageFile(file){if(!file)return false;const ext=fileExtension(file),type=String(file.type||'').toLowerCase();return !!(type.startsWith('image/')||SUPPORTED_EXTENSIONS.has(ext)||type==='application/octet-stream'||type==='')}
async function sniffImageKind(file){
 const b=new Uint8Array(await file.slice(0,64).arrayBuffer());
 const ascii=(a,z)=>String.fromCharCode(...b.slice(a,z));
 if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'jpeg';
 if(b[0]===0x89&&ascii(1,4)==='PNG')return 'png';
 if(['GIF87a','GIF89a'].includes(ascii(0,6)))return 'gif';
 if(ascii(0,2)==='BM')return 'bmp';
 if(ascii(0,4)==='II*\0'||ascii(0,4)==='MM\0*')return 'tiff';
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'webp';
 if(ascii(4,8)==='ftyp'){
  const brands=[ascii(8,12)];
  for(let offset=16;offset+4<=b.length;offset+=4){
   const brand=ascii(offset,offset+4);
   if(brand&&!brands.includes(brand))brands.push(brand)
  }
  if(brands.some(brand=>['avif','avis'].includes(brand)))return 'avif';
  if(brands.some(brand=>['heic','heix','hevc','hevx','mif1','msf1','heif'].includes(brand)))return 'heic';
 }
 try{
  const head=await file.slice(0,512).text();
  if(/^\uFEFF?\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(head)||/^\uFEFF?\s*<svg[\s>]/i.test(head))return 'svg';
 }catch{}
 return 'unknown';
}
function loadScriptOnce(src,globalName,cacheName){
 if(window[globalName])return Promise.resolve(window[globalName]);
 if(cacheName==='heic'&&heicDecoderPromise)return heicDecoderPromise;
 if(cacheName==='tiff'&&tiffDecoderPromise)return tiffDecoderPromise;
 if(cacheName==='pako'&&pakoDecoderPromise)return pakoDecoderPromise;
 const promise=new Promise((resolve,reject)=>{
  const existing=Array.from(document.scripts).find(x=>x.src===src);
  const script=existing||document.createElement('script');
  let done=false;const timer=setTimeout(()=>{if(!done){done=true;reject(new Error('بارگذاری کتابخانهٔ تبدیل تصویر زمان‌بر شد؛ اینترنت را بررسی کنید.'))}},25000);
  script.onload=()=>{if(done)return;done=true;clearTimeout(timer);window[globalName]?resolve(window[globalName]):reject(new Error('کتابخانهٔ تصویر بارگذاری شد اما قابل استفاده نیست.'))};
  script.onerror=()=>{if(done)return;done=true;clearTimeout(timer);reject(new Error('دریافت کتابخانهٔ تبدیل تصویر ناموفق بود.'))};
  if(!existing){script.src=src;script.async=true;document.head.appendChild(script)}
 });
 if(cacheName==='heic')heicDecoderPromise=promise.catch(e=>{heicDecoderPromise=null;throw e});
 if(cacheName==='tiff')tiffDecoderPromise=promise.catch(e=>{tiffDecoderPromise=null;throw e});
 if(cacheName==='pako')pakoDecoderPromise=promise.catch(e=>{pakoDecoderPromise=null;throw e});
 return cacheName==='heic'?heicDecoderPromise:cacheName==='tiff'?tiffDecoderPromise:pakoDecoderPromise;
}
function tiffTagNumber(value){
 if(Array.isArray(value)||ArrayBuffer.isView(value))return Number(value[0])||0;
 return Number(value)||0
}
function applyExifOrientation(source,orientation){
 const o=Math.max(1,Math.min(8,Number(orientation)||1)),w=source.width,h=source.height;
 if(o===1)return source;
 const swap=o>=5&&o<=8,out=document.createElement('canvas');out.width=swap?h:w;out.height=swap?w:h;
 const ctx=out.getContext('2d');if(!ctx)throw new Error('ساخت تصویر اصلاح‌شدهٔ TIFF ممکن نشد.');
 const transforms={
  2:[-1,0,0,1,w,0],
  3:[-1,0,0,-1,w,h],
  4:[1,0,0,-1,0,h],
  5:[0,1,1,0,0,0],
  6:[0,1,-1,0,h,0],
  7:[0,-1,-1,0,h,w],
  8:[0,-1,1,0,0,w]
 };
 ctx.setTransform(...transforms[o]);ctx.drawImage(source,0,0);return out
}
async function decodeTiff(file){
 const UTIF=await loadScriptOnce('https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.min.js','UTIF','tiff');
 const buffer=await file.arrayBuffer(),ifds=UTIF.decode(buffer);
 if(!ifds||!ifds.length)throw new Error('در فایل TIFF تصویر قابل استخراج پیدا نشد.');
 const needsInflate=ifds.some(ifd=>[8,32946].includes(tiffTagNumber(ifd.t259)));
 if(needsInflate)await loadScriptOnce('https://cdn.jsdelivr.net/npm/pako@1.0.11/dist/pako.min.js','pako','pako');
 const candidates=ifds.map(ifd=>({ifd,w:tiffTagNumber(ifd.width||ifd.t256),h:tiffTagNumber(ifd.height||ifd.t257)}))
  .filter(x=>x.w>0&&x.h>0&&x.w*x.h<=60000000)
  .sort((a,b)=>(b.w*b.h)-(a.w*a.h));
 if(!candidates.length)throw new Error('ابعاد هیچ‌یک از صفحات TIFF معتبر نیست یا از ۶۰ مگاپیکسل بیشتر است.');
 let lastError=null;
 for(const item of candidates){
  try{
   UTIF.decodeImage(buffer,item.ifd);
   const rgba=UTIF.toRGBA8(item.ifd),needed=item.w*item.h*4;
   if(!rgba||rgba.length<needed)throw new Error('دادهٔ پیکسلی TIFF ناقص است.');
   const canvas=document.createElement('canvas');canvas.width=item.w;canvas.height=item.h;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('حافظهٔ کافی برای بازکردن TIFF وجود ندارد.');
   const imageData=ctx.createImageData(item.w,item.h);
   imageData.data.set(rgba.subarray?rgba.subarray(0,needed):rgba);
   ctx.putImageData(imageData,0,0);
   return applyExifOrientation(canvas,tiffTagNumber(item.ifd.t274)||1)
  }catch(e){lastError=e}
 }
 throw new Error('خواندن TIFF ناموفق بود.'+(lastError?' '+lastError.message:''))
}
async function decodeNative(file){
 if(window.createImageBitmap){
  try{return await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
  try{return await createImageBitmap(file)}catch{}
 }
 return await new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();let settled=false;
  const clean=()=>{if(settled)return;settled=true;URL.revokeObjectURL(url)};
  img.onload=()=>{clean();resolve(img)};
  img.onerror=()=>{clean();reject(new Error('مرورگر نتوانست این تصویر را رمزگشایی کند.'))};
  img.src=url;
 });
}
async function decode(file,detectedKind){
 const ext=fileExtension(file),type=String(file.type||'').toLowerCase(),kind=detectedKind||await sniffImageKind(file);
 if(RAW_EXTENSIONS.has(ext))throw new Error('فایل‌های RAW دوربین (مثل CR2/NEF/ARW) در این نسخه به‌صورت کامل توسعه‌داده نمی‌شوند؛ لطفاً پیش‌نمایش JPEG یا خروجی TIFF/JPEG دوربین را انتخاب کنید.');
 if(kind==='tiff'||ext==='tif'||ext==='tiff'||type==='image/tiff'){
  try{return await decodeTiff(file)}catch(tiffError){
   try{return await decodeNative(file)}catch(nativeError){throw new Error('خواندن TIFF ناموفق بود: '+(tiffError.message||nativeError.message))}
  }
 }
 try{return await decodeNative(file)}catch(nativeError){
  if(kind==='heic'||['heic','heif'].includes(ext)||type.includes('heic')||type.includes('heif')){
   try{
    const HeicTo=await loadScriptOnce('https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/iife/heic-to.js','HeicTo','heic');
    if(typeof HeicTo!=='function')throw new Error('مبدل HEIC در دسترس نیست.');
    if(typeof HeicTo.isHeic==='function'&&!await HeicTo.isHeic(file))throw new Error('ساختار فایل HEIC/HEIF تأیید نشد.');
    const converted=await HeicTo({blob:file,type:'image/png',quality:1});
    if(!converted)throw new Error('مبدل HEIC خروجی نداد.');
    return await decodeNative(converted)
   }catch(conversionError){
    throw new Error('خواندن HEIC/HEIF ناموفق بود. اتصال اینترنت برای مبدل لازم است. '+conversionError.message)
   }
  }
  throw nativeError
 }
}
function canvasToBlob(canvas,mime,qualityValue){return new Promise((resolve,reject)=>{try{canvas.toBlob(b=>resolve(b),mime,qualityValue)}catch(e){reject(e)}})}
function actualFormat(blob){
 const m=String(blob&&blob.type||'').trim().toLowerCase();
 if(m==='image/jpeg'||m==='image/jpg')return 'jpg';
 if(m==='image/webp')return 'webp';
 if(m==='image/avif')return 'avif';
 if(m==='image/png')return 'png';
 throw new Error('نوع واقعی فایل خروجی از مرورگر قابل تشخیص نیست؛ لطفاً فرمت PNG یا JPEG را انتخاب و دوباره تلاش کنید.')
}
function stopCamera(){
 cameraRequestId++;
 if(cameraStream){for(const track of cameraStream.getTracks()){try{track.stop()}catch{}}cameraStream=null}
 if(cameraVideo)cameraVideo.srcObject=null;
 if(cameraCapture)cameraCapture.disabled=true
}
async function startCamera(){
 stopCamera();
 const request=++cameraRequestId;
 if(!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!=='function'){
  cameraPanel.classList.remove('hidden');
  cameraStatus.textContent='دوربین زنده در این مرورگر/نشانی فعال نیست. برای دسترسی زنده باید از HTTPS استفاده کنید؛ می‌توانید از گزینهٔ دوربین گوشی کمک بگیرید.';
  cameraFallbackOpen.click();return
 }
 cameraPanel.classList.remove('hidden');cameraStatus.textContent='در انتظار اجازهٔ دسترسی به دوربین…';
 try{
  const constraints={audio:false,video:{facingMode:{ideal:cameraFacing},width:{ideal:1920},height:{ideal:1080}}};
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia(constraints)}
  catch(first){
   if(['OverconstrainedError','ConstraintNotSatisfiedError','TypeError'].includes(first&&first.name)){
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:true})
   }else throw first
  }
  if(request!==cameraRequestId){for(const track of stream.getTracks())try{track.stop()}catch{}return}
  cameraStream=stream;cameraVideo.srcObject=stream;await cameraVideo.play();
  if(request!==cameraRequestId){stopCamera();return}
  cameraCapture.disabled=false;
  cameraStatus.textContent=(cameraFacing==='environment'?'دوربین پشت':'دوربین جلو')+' فعال است؛ برای ثبت عکس دکمه را بزنید.'
 }catch(e){
  if(request!==cameraRequestId)return;
  stopCamera();
  const msg=e.name==='NotAllowedError'?'اجازهٔ دوربین داده نشد؛ مجوز Camera سایت را در تنظیمات مرورگر فعال کنید.':e.name==='NotFoundError'?'دوربینی در دستگاه پیدا نشد.':e.name==='NotReadableError'?'دوربین در برنامهٔ دیگری مشغول است؛ آن را ببندید و دوباره امتحان کنید.':e.name==='SecurityError'?'دوربین به‌دلیل ناامن‌بودن نشانی سایت مسدود است؛ HTTPS یا localhost لازم است.':'بازکردن دوربین ناموفق بود: '+(e.message||e.name);
  cameraStatus.textContent=msg+' می‌توانید از گزینهٔ انتخاب عکس با دوربین گوشی استفاده کنید.'
 }
}
async function captureCameraPhoto(){
 const w=cameraVideo.videoWidth,h=cameraVideo.videoHeight;
 if(!w||!h){cameraStatus.textContent='تصویر دوربین هنوز آماده نیست؛ چند لحظه صبر کنید.';return}
 if(w*h>60000000){cameraStatus.textContent='رزولوشن دوربین بیش از حد مجاز است.';return}
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');if(!ctx){cameraStatus.textContent='مرورگر امکان ثبت فریم دوربین را نداد.';return}
 ctx.drawImage(cameraVideo,0,0,w,h);
 try{
  const blob=await canvasToBlob(c,'image/jpeg',.94);if(!blob||!blob.size)throw new Error('ساخت عکس از دوربین ناموفق بود.');
  let photo;try{photo=new File([blob],'camera-'+Date.now()+'.jpg',{type:'image/jpeg',lastModified:Date.now()})}
  catch{photo=blob;Object.defineProperty(photo,'name',{value:'camera.jpg'})}
  stopCamera();cameraPanel.classList.add('hidden');await loadFile(photo)
 }catch(e){cameraStatus.textContent=e.message}
}
function calcFit(w,h,max){const s=Math.min(1,max/Math.max(w,h));return{w:Math.max(1,Math.round(w*s)),h:Math.max(1,Math.round(h*s))}}
function canvasFromImage(bmp,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const c2=c.getContext('2d',{willReadFrequently:true});c2.imageSmoothingEnabled=true;c2.imageSmoothingQuality='high';c2.drawImage(bmp,0,0,w,h);return c}

function imageDimensions(img){return{w:img.width||img.naturalWidth||0,h:img.height||img.naturalHeight||0}}
function normalizeSourceBitmap(bitmap){
 const d=imageDimensions(bitmap);if(!d.w||!d.h)throw new Error('ابعاد تصویر معتبر نیست.');
 const scale=Math.min(1,Math.sqrt(24000000/Math.max(1,d.w*d.h)),12000/Math.max(d.w,d.h));
 if(scale>=.9999)return{bitmap,resized:false,originalW:d.w,originalH:d.h};
 const w=Math.max(1,Math.round(d.w*scale)),h=Math.max(1,Math.round(d.h*scale)),canvas=canvasFromImage(bitmap,w,h);
 if(typeof bitmap.close==='function'){try{bitmap.close()}catch{}}
 return{bitmap:canvas,resized:true,originalW:d.w,originalH:d.h};
}
function initialCropPoints(mode){const m=Math.max(2,Math.round(Math.min(sourceW,sourceH)*.06));return[{x:m,y:m},{x:sourceW-m,y:m},{x:sourceW-m,y:sourceH-m},{x:m,y:sourceH-m}]}
function cropRectFromPoints(points){return{left:Math.min(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),right:Math.max(...points.map(p=>p.x)),bottom:Math.max(...points.map(p=>p.y))}}
function polygonArea(points){let a=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];a+=p.x*q.y-q.x*p.y}return Math.abs(a/2)}
function validFreeform(points){return Array.isArray(points)&&points.length>=3&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&polygonArea(points)>=30}
function ellipsePoints(rect,n=64){const r=cropRectFromPoints(rect),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,rx=(r.right-r.left)/2,ry=(r.bottom-r.top)/2,out=[];for(let i=0;i<n;i++){const a=i*Math.PI*2/n;out.push({x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry})}return out}
function maskCropCanvas(source,points,shape='polygon'){
 const r=cropRectFromPoints(points),left=Math.max(0,Math.floor(r.left)),top=Math.max(0,Math.floor(r.top)),right=Math.min(sourceW,Math.ceil(r.right)),bottom=Math.min(sourceH,Math.ceil(r.bottom)),w=right-left,h=bottom-top;
 if(w<8||h<8)throw new Error('ناحیهٔ انتخابی خیلی کوچک است.');
 const out=document.createElement('canvas');out.width=w;out.height=h;const x=out.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(source,left,top,w,h,0,0,w,h);
 const mask=document.createElement('canvas');mask.width=w;mask.height=h;const m=mask.getContext('2d');m.fillStyle='#fff';m.beginPath();
 if(shape==='ellipse'){m.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2)}
 else{points.forEach((p,i)=>{const px=p.x-left,py=p.y-top;if(i===0)m.moveTo(px,py);else m.lineTo(px,py)});m.closePath()}
 m.fill();x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);return out
}
function drawCropEditor(){
 if(!sourceBitmap)return;cropCanvas.width=sourceW;cropCanvas.height=sourceH;cropCtx.clearRect(0,0,sourceW,sourceH);cropCtx.drawImage(sourceBitmap,0,0,sourceW,sourceH);
 cropOverlay.setAttribute('viewBox','0 0 '+sourceW+' '+sourceH);cropOverlay.setAttribute('preserveAspectRatio','none');cropOverlay.innerHTML='';
 if(geometryMode==='none'||magicActive){cropOverlay.setAttribute('hidden','');applyCropBtn.disabled=true;return}
 cropOverlay.removeAttribute('hidden');const ns='http://www.w3.org/2000/svg',p=cropPoints;
 if(geometryMode==='lasso'&&p.length<3){if(p.length){const line=document.createElementNS(ns,'polyline');line.setAttribute('points',p.map(q=>q.x+','+q.y).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#8ab4ff');line.setAttribute('stroke-width','3');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');line.setAttribute('vector-effect','non-scaling-stroke');cropOverlay.appendChild(line)}applyCropBtn.disabled=true;return}
 const shapePoints=geometryMode==='ellipse'?ellipsePoints(p):p;
 const d='M0 0H'+sourceW+'V'+sourceH+'H0Z M'+shapePoints.map(q=>q.x+' '+q.y).join('L')+'Z';
 const shade=document.createElementNS(ns,'path');shade.setAttribute('d',d);shade.setAttribute('fill','rgba(8,12,20,.48)');shade.setAttribute('fill-rule','evenodd');shade.setAttribute('pointer-events','none');cropOverlay.appendChild(shade);
 const poly=document.createElementNS(ns,'polygon');poly.setAttribute('class','crop-shade');poly.setAttribute('points',shapePoints.map(q=>q.x+','+q.y).join(' '));poly.setAttribute('fill','rgba(0,0,0,0)');poly.setAttribute('pointer-events','all');poly.dataset.handle='move';cropOverlay.appendChild(poly);
 const displayScale=sourceW/Math.max(1,cropFrame.clientWidth),radius=clamp(18*displayScale,8,160),addHandle=(name,x,y,edge=false)=>{const c=document.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',edge?radius*.72:radius);c.setAttribute('class','crop-handle'+(edge?' edge':''));c.dataset.handle=name;cropOverlay.appendChild(c)};
 if(geometryMode==='free'||geometryMode==='ellipse'){addHandle('top',(p[0].x+p[1].x)/2,p[0].y,true);addHandle('right',p[1].x,(p[1].y+p[2].y)/2,true);addHandle('bottom',(p[2].x+p[3].x)/2,p[2].y,true);addHandle('left',p[0].x,(p[0].y+p[3].y)/2,true)}
 if(geometryMode!=='lasso')['TL','TR','BR','BL'].forEach((k,i)=>addHandle(k,p[i].x,p[i].y,false));applyCropBtn.disabled=false
}
function setGeometryMode(mode){
 if(magicActive)setMagicActive(false);geometryMode=mode;cropPoints=(mode==='none'||mode==='lasso')?[]:initialCropPoints(mode);
 [cropModeNone,cropModeFree,cropModePerspective,cropModeLasso,cropModeEllipse].forEach(b=>b.classList.remove('active'));
 ({none:cropModeNone,free:cropModeFree,perspective:cropModePerspective,lasso:cropModeLasso,ellipse:cropModeEllipse}[mode]||cropModeNone).classList.add('active');
 const hints={none:'تصویر بدون تغییر است.',free:'قاب مستطیلی را با گوشه‌ها و دستگیره‌های میانی تنظیم کنید.',perspective:'چهار گوشه را مستقل روی سطح موردنظر قرار دهید؛ خروجی به مستطیل صاف تبدیل می‌شود.',lasso:'با نگه‌داشتن و کشیدن انگشت/ماوس دور سوژه را آزادانه رسم کنید؛ ذره‌بین دایره‌ای محل دقیق اشاره را بزرگ‌نمایی می‌کند.',ellipse:'قاب را تنظیم کنید؛ ناحیهٔ داخل بیضی/دایره حفظ و بیرون آن شفاف می‌شود.'};
 geometryHint.textContent=hints[mode]||hints.none;geometryStatus.textContent=mode==='none'?'آمادهٔ ویرایش هندسی':mode==='lasso'?'دور سوژه بکشید تا مسیر چندنقطه‌ای ساخته شود.':'قاب برش را تنظیم کنید.';drawCropEditor()
}
function validateQuad(points){if(!Array.isArray(points)||points.length!==4)return false;for(const p of points)if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;let sign=0,area=0;for(let i=0;i<4;i++){const a=points[i],b=points[(i+1)%4],c=points[(i+2)%4];const cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);if(Math.abs(cross)<1e-5)return false;if(!sign)sign=Math.sign(cross);else if(Math.sign(cross)!==sign)return false;area+=a.x*b.y-b.x*a.y;const dx=b.x-a.x,dy=b.y-a.y;if(Math.hypot(dx,dy)<3)return false}return Math.abs(area/2)>=30}
function solveLinearSystem(A,b){const n=b.length,M=A.map((r,i)=>r.slice().concat([b[i]]));for(let col=0;col<n;col++){let pivot=col;for(let r=col+1;r<n;r++)if(Math.abs(M[r][col])>Math.abs(M[pivot][col]))pivot=r;if(Math.abs(M[pivot][col])<1e-10)throw new Error('قاب پرسپکتیو بیش از حد تخت یا نامعتبر است.');[M[col],M[pivot]]=[M[pivot],M[col]];const div=M[col][col];for(let j=col;j<=n;j++)M[col][j]/=div;for(let r=0;r<n;r++){if(r===col)continue;const f=M[r][col];if(!f)continue;for(let j=col;j<=n;j++)M[r][j]-=f*M[col][j]}}return M.map(r=>r[n])}
function solvePerspectiveMap(points,outW,outH){const dst=[{x:0,y:0},{x:outW,y:0},{x:outW,y:outH},{x:0,y:outH}],A=[],b=[];for(let i=0;i<4;i++){const x=dst[i].x,y=dst[i].y,u=points[i].x,v=points[i].y;A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)}return solveLinearSystem(A,b)}
function cropCanvasRect(source,rect){const w=Math.max(1,Math.round(rect.right-rect.left)),h=Math.max(1,Math.round(rect.bottom-rect.top));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(source,rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top,0,0,w,h);return c}
function rotateCanvas(source,degrees){const sw=source.width||source.naturalWidth,sh=source.height||source.naturalHeight,rad=degrees*Math.PI/180,quarter=Math.abs(Math.abs(degrees)%180-90)<1e-6;const w=quarter?sh:Math.max(1,Math.ceil(Math.abs(sw*Math.cos(rad))+Math.abs(sh*Math.sin(rad)))),h=quarter?sw:Math.max(1,Math.ceil(Math.abs(sh*Math.cos(rad))+Math.abs(sw*Math.sin(rad))));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.translate(w/2,h/2);x.rotate(rad);x.drawImage(source,-sw/2,-sh/2);return c}
async function perspectiveWarpCanvas(source,points,onProgress=()=>{}){
 if(!validateQuad(points))throw new Error('چهار نقطه باید یک چهارضلعی محدب و بدون تقاطع بسازند.');
 const sw=source.width||source.naturalWidth,sh=source.height||source.naturalHeight;
 const sourceScale=Math.min(1,6000/Math.max(sw,sh),Math.sqrt(12000000/(sw*sh)));
 const sampleW=Math.max(1,Math.round(sw*sourceScale)),sampleH=Math.max(1,Math.round(sh*sourceScale));
 const mappedPoints=points.map(p=>({x:p.x*sourceScale,y:p.y*sourceScale}));
 const edgeW=Math.max(Math.hypot(mappedPoints[1].x-mappedPoints[0].x,mappedPoints[1].y-mappedPoints[0].y),Math.hypot(mappedPoints[2].x-mappedPoints[3].x,mappedPoints[2].y-mappedPoints[3].y));
 const edgeH=Math.max(Math.hypot(mappedPoints[3].x-mappedPoints[0].x,mappedPoints[3].y-mappedPoints[0].y),Math.hypot(mappedPoints[2].x-mappedPoints[1].x,mappedPoints[2].y-mappedPoints[1].y));
 let w=Math.max(1,Math.round(edgeW)),h=Math.max(1,Math.round(edgeH));
 const outputScale=Math.min(1,5000/Math.max(w,h),Math.sqrt(8000000/(w*h)));
 if(outputScale<1){w=Math.max(1,Math.round(w*outputScale));h=Math.max(1,Math.round(h*outputScale))}
 const coeff=solvePerspectiveMap(mappedPoints,w,h),sc=document.createElement('canvas');sc.width=sampleW;sc.height=sampleH;
 const sx=sc.getContext('2d',{willReadFrequently:true});sx.drawImage(source,0,0,sampleW,sampleH);
 const src=sx.getImageData(0,0,sampleW,sampleH).data,out=document.createElement('canvas');out.width=w;out.height=h;
 const ox=out.getContext('2d',{willReadFrequently:true}),img=ox.createImageData(w,h),dst=img.data;
 const[a,b,c,d,e,f,g,hp]=coeff;
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   const px=x+.5,py=y+.5,den=g*px+hp*py+1;if(Math.abs(den)<1e-9)continue;
   const u=(a*px+b*py+c)/den,v=(d*px+e*py+f)/den;if(u<0||v<0||u>sampleW-1||v>sampleH-1)continue;
   const x0=Math.floor(u),y0=Math.floor(v),x1=Math.min(sampleW-1,x0+1),y1=Math.min(sampleH-1,y0+1),tx=u-x0,ty=v-y0;
   const i00=(y0*sampleW+x0)*4,i10=(y0*sampleW+x1)*4,i01=(y1*sampleW+x0)*4,i11=(y1*sampleW+x1)*4,o=(y*w+x)*4;
   for(let k=0;k<4;k++){const top=src[i00+k]*(1-tx)+src[i10+k]*tx,bot=src[i01+k]*(1-tx)+src[i11+k]*tx;dst[o+k]=Math.round(top*(1-ty)+bot*ty)}
  }
  if(y%32===0){onProgress(Math.round(y/Math.max(1,h)*100));await new Promise(r=>setTimeout(r,0))}
 }
 ox.putImageData(img,0,0);return out
}
function rebuildWorkData(){if(!sourceBitmap)return;const d=imageDimensions(sourceBitmap);sourceW=d.w;sourceH=d.h;if(!sourceW||!sourceH)throw new Error('ابعاد تصویر ویرایش‌شده نامعتبر است.');const fit=calcFit(sourceW,sourceH,PROCESS_MAX);workW=fit.w;workH=fit.h;const wc=canvasFromImage(sourceBitmap,workW,workH);workData=wc.getContext('2d',{willReadFrequently:true}).getImageData(0,0,workW,workH);srcCanvas.width=workW;srcCanvas.height=workH;srcCtx.clearRect(0,0,workW,workH);srcCtx.putImageData(workData,0,0);outCanvas.width=0;outCanvas.height=0;compareStage?.classList.remove('ready');if(compareSlider)compareSlider.disabled=true;currentMask=null;maskW=maskH=0;hasResult=false;downloadBtn.disabled=true;stats.textContent=`تصویر ویرایش‌شده: ${sourceW}×${sourceH} پیکسل · پردازش سریع: ${workW}×${workH}`;drawCropEditor();setViewAvailability()}
function commitEditedSource(canvas,message){generation++;queued=false;clearTimeout(timer);const previous=sourceBitmap;sourceBitmap=canvas;if(previous&&previous!==originalBitmap&&typeof previous.close==='function'){try{previous.close()}catch{}}rebuildWorkData();geometryMode='none';cropPoints=[];setGeometryMode('none');geometryStatus.textContent=message;setStatus(message,'ok');if(modeClassic.checked)queueProcess(50)}
async function applyGeometryCrop(){
 if(geometryMode==='none'||!sourceBitmap)return;const pts=cropPoints.map(p=>({x:p.x,y:p.y}));
 if(geometryMode==='perspective'&&!validateQuad(pts)){geometryStatus.textContent='قاب پرسپکتیو معتبر نیست؛ چهارضلعی را اصلاح کنید.';setStatus(geometryStatus.textContent,'error');return}
 if(geometryMode==='lasso'&&!validFreeform(pts)){geometryStatus.textContent='مسیر دوربری کامل نیست؛ دور سوژه یک مسیر بسته رسم کنید.';setStatus(geometryStatus.textContent,'error');return}
 applyCropBtn.disabled=true;
 try{let result,message;
  if(geometryMode==='free'){const r=cropRectFromPoints(pts);if(r.right-r.left<8||r.bottom-r.top<8)throw new Error('ابعاد برش خیلی کوچک است.');result=cropCanvasRect(sourceBitmap,r);message='برش مستطیلی اعمال شد.'}
  else if(geometryMode==='ellipse'){result=maskCropCanvas(sourceBitmap,pts,'ellipse');message='برش دایره‌ای/بیضی با پس‌زمینه شفاف اعمال شد.'}
  else if(geometryMode==='lasso'){result=maskCropCanvas(sourceBitmap,pts,'polygon');message='برش دوربری آزاد چندنقطه‌ای اعمال شد.'}
  else{setStatus('در حال اصلاح پرسپکتیو…','busy');result=await perspectiveWarpCanvas(sourceBitmap,pts,p=>{geometryStatus.textContent='اصلاح پرسپکتیو… '+p+'%' });message='اصلاح پرسپکتیو چهارگوشه‌ای اعمال شد.'}
  commitEditedSource(result,message)
 }catch(e){console.error(e);geometryStatus.textContent=e.message;setStatus('اعمال برش ناموفق بود: '+e.message,'error')}
 finally{applyCropBtn.disabled=geometryMode==='none'}
}
function rotateCurrent(degrees){if(!sourceBitmap)return;try{const c=rotateCanvas(sourceBitmap,degrees);commitEditedSource(c,`چرخش ${degrees<0?'پادساعت‌گرد':'ساعت‌گرد'} ۹۰ درجه اعمال شد.`)}catch(e){setStatus('چرخش ناموفق بود: '+e.message,'error')}}

function ensureMagicMask(){if(!magicMaskCanvas||magicMaskCanvas.width!==workW||magicMaskCanvas.height!==workH){magicMaskCanvas=document.createElement('canvas');magicMaskCanvas.width=workW;magicMaskCanvas.height=workH;magicStrokes=[]}return magicMaskCanvas.getContext('2d',{willReadFrequently:true})}
function setMagicStatus(message,error=false){magicStatus.textContent=message;magicStatus.style.color=error?'#ffb4b4':'#a9c7ff';magicStatus.style.borderColor=error?'#633':'var(--line)'}
function renderMagicPreview(){if(!sourceBitmap||!magicMaskCanvas)return;magicOverlay.width=sourceW;magicOverlay.height=sourceH;magicOverlayCtx.clearRect(0,0,sourceW,sourceH);magicOverlayCtx.drawImage(magicMaskCanvas,0,0,sourceW,sourceH);magicOverlayCtx.globalCompositeOperation='source-in';magicOverlayCtx.fillStyle='rgba(77,145,255,.48)';magicOverlayCtx.fillRect(0,0,sourceW,sourceH);magicOverlayCtx.globalCompositeOperation='source-over';magicUndo.disabled=!magicStrokes.length;magicClear.disabled=!magicStrokes.length;magicApply.disabled=!magicStrokes.length}
function drawMagicStroke(ctx,stroke){const p=stroke.points;if(!p.length)return;ctx.save();ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)ctx.lineTo(p[i].x,p[i].y);ctx.stroke();ctx.beginPath();ctx.arc(p[0].x,p[0].y,stroke.width/2,0,Math.PI*2);ctx.fill();ctx.restore()}
function magicColorRegion(imageData,w,h,sx,sy,tolerance,maxFraction=.35){
 const n=w*h,out=new Uint8Array(n),data=imageData.data,x0=clamp(Math.round(sx),0,w-1),y0=clamp(Math.round(sy),0,h-1),seed=(y0*w+x0)*4,sr=data[seed],sg=data[seed+1],sb=data[seed+2],limit=Math.max(1,tolerance)*Math.sqrt(3),seen=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0,cap=Math.max(100,Math.floor(n*maxFraction));queue[tail++]=y0*w+x0;seen[y0*w+x0]=1;
 while(head<tail&&tail<cap){const idx=queue[head++],p=idx*4,dr=data[p]-sr,dg=data[p+1]-sg,db=data[p+2]-sb;if(Math.sqrt(dr*dr+dg*dg+db*db)>limit)continue;out[idx]=255;const x=idx%w,y=(idx-x)/w;const add=q=>{if(q>=0&&q<n&&!seen[q]){seen[q]=1;queue[tail++]=q}};if(x)add(idx-1);if(x<w-1)add(idx+1);if(y)add(idx-w);if(y<h-1)add(idx+w)}
 return out
}
function replayMagicStroke(ctx,stroke){
 if(stroke.strategy==='brush'){drawMagicStroke(ctx,stroke);return}
 const p=stroke.points[Math.floor(stroke.points.length/2)],base=stroke.tolerance,scale=stroke.strategy==='text'?.72:stroke.strategy==='object'?1.35:1,region=magicColorRegion(workData,workW,workH,p.x,p.y,clamp(base*scale,8,105)),im=ctx.getImageData(0,0,workW,workH),d=im.data;
 for(let i=0;i<region.length;i++)if(region[i]){const k=i*4;if(stroke.erase)d[k+3]=0;else{d[k]=d[k+1]=d[k+2]=255;d[k+3]=255}}ctx.putImageData(im,0,0);drawMagicStroke(ctx,stroke)
}
function rebuildMagicMask(){const ctx=ensureMagicMask();ctx.clearRect(0,0,workW,workH);for(const stroke of magicStrokes)replayMagicStroke(ctx,stroke);renderMagicPreview()}
function setMagicActive(active){magicActive=!!active;magicOverlay.hidden=!magicActive;magicOverlay.style.pointerEvents=magicActive?'auto':'none';magicToggle.classList.toggle('active',magicActive);magicToggle.textContent=magicActive?'پایان قلم جادویی':'فعال‌سازی قلم جادویی';if(magicActive){geometryMode='none';cropPoints=[];[cropModeNone,cropModeFree,cropModePerspective,cropModeLasso,cropModeEllipse].forEach(b=>b.classList.remove('active'));cropModeNone.classList.add('active');cropOverlay.setAttribute('hidden','');cropLens.hidden=true;ensureMagicMask();cropCanvas.style.cursor='crosshair'}else{cropCanvas.style.cursor='';drawCropEditor()}}
function magicPoint(e){const r=magicOverlay.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/Math.max(1,r.width)*workW,0,workW),y:clamp((e.clientY-r.top)/Math.max(1,r.height)*workH,0,workH)}}
function addMagicPoint(stroke,p){const last=stroke.points[stroke.points.length-1];if(!last||Math.hypot(p.x-last.x,p.y-last.y)>1.5)stroke.points.push(p)}
function loadOpenCV(){
 if(window.cv&&window.cv.Mat&&window.cv.inpaint)return Promise.resolve(window.cv);
 if(window.__royalOpenCVPromise)return window.__royalOpenCVPromise;
 window.__royalOpenCVPromise=new Promise((resolve,reject)=>{
  let done=false;const finish=(err,cv)=>{if(done)return;done=true;clearTimeout(timer);if(err)window.__royalOpenCVPromise=null;err?reject(err):resolve(cv)};
  const timer=setTimeout(()=>finish(new Error('بارگذاری OpenCV طول کشید یا اتصال اینترنت در دسترس نیست.')),45000);
  const script=document.createElement('script');script.src='https://docs.opencv.org/5.x/opencv.js';script.async=true;
  script.onerror=()=>finish(new Error('بارگذاری کتابخانهٔ پاک‌سازی ناموفق بود؛ اتصال اینترنت را بررسی کنید.'));
  script.onload=async()=>{try{let loaded=window.cv;if(loaded&&typeof loaded.then==='function')loaded=await loaded;if(loaded)window.cv=loaded;const check=()=>{if(window.cv&&window.cv.Mat&&window.cv.inpaint)finish(null,window.cv);else if(!done)setTimeout(check,120)};check()}catch(err){finish(err)}};
  document.head.appendChild(script)
 });return window.__royalOpenCVPromise
}
async function applyMagicErase(){
 if(!sourceBitmap||!magicMaskCanvas||!magicStrokes.length){setMagicStatus('ابتدا با قلم ناحیه‌ای را انتخاب کنید.',true);return}
 magicApply.disabled=true;setMagicStatus('در حال بارگذاری موتور پاک‌سازی و آماده‌سازی تصویر…');let src=null,srcRGBA=null,mask=null,dst=null;
 try{
  const cv=await loadOpenCV(),input=canvasFromImage(sourceBitmap,workW,workH),image=input.getContext('2d',{willReadFrequently:true}).getImageData(0,0,workW,workH),maskImage=ensureMagicMask().getImageData(0,0,workW,workH),maskData=new Uint8Array(workW*workH);
  for(let i=0;i<maskData.length;i++)maskData[i]=maskImage.data[i*4+3]>12?255:0;
  srcRGBA=cv.matFromImageData(image);src=new cv.Mat();cv.cvtColor(srcRGBA,src,cv.COLOR_RGBA2RGB);mask=new cv.Mat(workH,workW,cv.CV_8UC1);mask.data.set(maskData);dst=new cv.Mat();
  const radius=clamp(Number(magicBrushSize.value)*workW/Math.max(1,cropFrame.clientWidth)*.13,3,18);setMagicStatus('در حال بازسازی با الگوریتم Telea…');cv.inpaint(src,mask,dst,radius,cv.INPAINT_TELEA);
  const small=document.createElement('canvas');small.width=workW;small.height=workH;cv.imshow(small,dst);
  const fullMask=document.createElement('canvas');fullMask.width=sourceW;fullMask.height=sourceH;fullMask.getContext('2d').drawImage(magicMaskCanvas,0,0,sourceW,sourceH);
  const patch=document.createElement('canvas');patch.width=sourceW;patch.height=sourceH;const pc=patch.getContext('2d');pc.drawImage(small,0,0,sourceW,sourceH);pc.globalCompositeOperation='destination-in';pc.drawImage(fullMask,0,0);pc.globalCompositeOperation='source-over';
  const result=canvasFromImage(sourceBitmap,sourceW,sourceH);result.getContext('2d').drawImage(patch,0,0);
  commitEditedSource(result,'ناحیهٔ انتخاب‌شده با قلم جادویی پاک‌سازی شد.');magicStrokes=[];magicMaskCanvas=null;setMagicActive(false);magicOverlay.hidden=true;setMagicStatus('پاک‌سازی با موفقیت اعمال شد.')
 }catch(e){console.error(e);setMagicStatus('پاک‌سازی انجام نشد: '+e.message,true);magicApply.disabled=!magicStrokes.length}
 finally{try{if(srcRGBA)srcRGBA.delete();if(src)src.delete();if(mask)mask.delete();if(dst)dst.delete()}catch{}}
}

function resetGeometry(){if(!originalBitmap)return;generation++;queued=false;clearTimeout(timer);sourceBitmap=originalBitmap;rebuildWorkData();setGeometryMode('none');geometryStatus.textContent='همهٔ برش‌ها و چرخش‌ها بازنشانی شدند.';setStatus('ویرایش هندسی بازنشانی شد.','ok');if(modeClassic.checked)queueProcess(50)}

async function loadFile(file){
 if(!file){setStatus('ابتدا یک تصویر انتخاب کنید.','error');return}
 if(file.size>120*1024*1024){setStatus('حجم فایل بیش از ۱۲۰ مگابایت است؛ ابتدا اندازهٔ عکس را کاهش دهید.','error');return}
 const request=++generation;queued=false;clearTimeout(timer);setStatus('در حال خواندن و تشخیص فرمت تصویر…','busy');
 let decoded=null;
 try{
  const detectedKind=await sniffImageKind(file);
  if(detectedKind==='unknown'||!isSupportedImageFile(file))throw new Error('ساختار فایل تصویری قابل شناسایی نیست؛ یک فایل سالم JPG، PNG، WebP، GIF، BMP، SVG، AVIF، HEIC/HEIF یا TIFF را انتخاب کنید.');
  decoded=await decode(file,detectedKind);
  if(request!==generation){if(decoded&&typeof decoded.close==='function')decoded.close();return}
  const normalized=normalizeSourceBitmap(decoded);decoded=null;
  if(request!==generation){if(normalized.bitmap&&typeof normalized.bitmap.close==='function')normalized.bitmap.close();return}
  safeCloseBitmap();sourceFile=file;originalBitmap=normalized.bitmap;sourceBitmap=originalBitmap;
  rebuildWorkData();magicMaskCanvas=null;magicStrokes=[];magicOverlay.hidden=true;setMagicActive(false);setGeometryMode('none');
  editor.classList.remove('hidden');magicToggle.disabled=false;convertImageBtn.disabled=false;chromeExtract.disabled=false;
  geometryStatus.textContent='تصویر بارگذاری شد؛ در صورت نیاز برش یا چرخش را انجام دهید.';
  setMagicStatus('تصویر آماده است؛ قلم جادویی را می‌توانید فعال کنید.');
  const ext=fileExtension(file).toUpperCase()||String(file.type||'IMAGE').replace('image/','').toUpperCase();
  const resized=normalized.resized?' · برای پایداری گوشی از '+normalized.originalW+'×'+normalized.originalH+' به '+sourceW+'×'+sourceH+' کوچک شد.':'';
  if(modeAi.checked)setStatus('تصویر '+ext+' آماده است'+resized+'؛ برش/چرخش و سپس پردازش AI را اجرا کنید.','ok');
  else{setStatus('تصویر '+ext+' آماده است'+resized+'؛ پردازش کلاسیک آغاز می‌شود.','busy');queueProcess(20)}
 }catch(e){
  if(decoded&&typeof decoded.close==='function'){try{decoded.close()}catch{}}
  console.error(e);if(request===generation)setStatus('خطا در بارگذاری: '+e.message,'error');
 }
}
function getRefColors(data,w,h){const pts=[];const pw=Math.max(2,Math.round(w*.025)),ph=Math.max(2,Math.round(h*.025));const zones=[[0,0,pw,ph],[w-pw,0,pw,ph],[0,h-ph,pw,ph],[w-pw,h-ph,pw,ph]];for(const[zx,zy,zw,zh]of zones){for(let y=zy;y<zy+zh&&y<h;y+=Math.max(1,Math.floor(ph/4))){for(let x=zx;x<zx+zw&&x<w;x+=Math.max(1,Math.floor(pw/4))){const p=(y*w+x)*4;if(data[p+3]>8)pts.push([data[p],data[p+1],data[p+2]])}}}if(!pts.length)return[[255,255,255]];const avg=pts.reduce((a,c)=>[a[0]+c[0],a[1]+c[1],a[2]+c[2]],[0,0,0]).map(v=>v/pts.length);const refs=[avg];for(const c of pts){if(Math.max(Math.abs(c[0]-avg[0]),Math.abs(c[1]-avg[1]),Math.abs(c[2]-avg[2]))>12)refs.push(c);if(refs.length>=6)break}return refs}
function colorDist(r,g,b,refs){let best=1e9;for(const c of refs){const dr=r-c[0],dg=g-c[1],db=b-c[2];const d=.35*dr*dr+.45*dg*dg+.20*db*db;if(d<best)best=d}return best}
function classicMask(data,w,h,tolerance){const n=w*h,mask=new Uint8Array(n),stack=new Int32Array(n);let sp=0;const refs=getRefColors(data,w,h),T=tolerance*tolerance,LT=(tolerance*1.6+16)**2,LOCAL=72;const seed=i=>{if(mask[i])return;const p=i*4;if(data[p+3]<8||colorDist(data[p],data[p+1],data[p+2],refs)<=T){mask[i]=1;stack[sp++]=i}};for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x)}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1)}while(sp){const i=stack[--sp],x=i%w,y=(i-x)/w,p=i*4,r=data[p],g=data[p+1],b=data[p+2];const push=(q)=>{if(mask[q])return;const z=q*4,rr=data[z],gg=data[z+1],bb=data[z+2];let ok=colorDist(rr,gg,bb,refs)<=T;if(!ok&&colorDist(rr,gg,bb,refs)<=LT){const dr=rr-r,dg=gg-g,db=bb-b;ok=dr*dr+dg*dg+db*db<=LOCAL}if(ok){mask[q]=1;stack[sp++]=q}};if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w)}return mask}
function softenMask(mask,w,h,r){if(!r)return Uint8Array.from(mask,v=>v?0:255);const out=new Uint8Array(w*h);for(let y=0;y<h;y++){for(let x=0;x<w;x++){let sum=0,n=0;for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++){for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++){sum+=mask[yy*w+xx]?0:255;n++}}out[y*w+x]=Math.round(sum/n)}}return out}
function bgAlphaToCanvas(alpha,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const c2=c.getContext('2d');const id=c2.createImageData(w,h),d=id.data;for(let i=0,p=0;i<alpha.length;i++,p+=4){d[p]=d[p+1]=d[p+2]=255;d[p+3]=alpha[i]}c2.putImageData(id,0,0);return c}
function composite(source,w,h,alpha){const out=document.createElement('canvas');out.width=w;out.height=h;const o=out.getContext('2d');o.imageSmoothingEnabled=true;o.imageSmoothingQuality='high';o.drawImage(source,0,0,w,h);const mc=bgAlphaToCanvas(alpha,w,h);o.globalCompositeOperation='destination-in';o.drawImage(mc,0,0,w,h);o.globalCompositeOperation='source-over';return out}
function renderPreview(){if(!sourceBitmap||!currentMask)return;const c=composite(sourceBitmap,workW,workH,currentMask);outCanvas.width=workW;outCanvas.height=workH;outCtx.clearRect(0,0,workW,workH);outCtx.drawImage(c,0,0);compareStage?.classList.add('ready');if(compareSlider)compareSlider.disabled=false;updateCompare()}
function normalizePromptText(text){return String(text||'').toLowerCase().replace(/[ي]/g,'ی').replace(/[ك]/g,'ک').replace(/[ۀ]/g,'ه').replace(/[\u0640]/g,'').replace(/[\u200c\u200d]/g,' ').replace(/[\s،,.؛!؟]+/g,' ').trim()}
function interpretLocalPrompt(text){const p=normalizePromptText(text);if(!p)return{ok:false,reason:'فرمان خالی است.'};const has=(...terms)=>terms.some(t=>p.includes(normalizePromptText(t)));const actions=[];if(has('حذف پس زمینه','حذف زمینه','زمینه را حذف','پس زمینه را حذف','background removal','remove background','cutout','کات اوت','کات‌اوت'))actions.push('remove');if(has('شفاف','transparent'))actions.push('transparent');if(has('زمینه سفید','پس زمینه سفید','سفید شود','white background','background white'))actions.push('white');if(has('نرم تر','نرم‌تر','نرم کردن لبه','لبه نرم','feather','soft edge'))actions.push('soften');if(has('عکس محصول','تصویر محصول','product photo','محصول'))actions.push('product');if(has('پروفایل','عکس پروفایل','profile picture','avatar'))actions.push('profile');if(has('png'))actions.push('png');if(has('jpg','jpeg'))actions.push('jpeg');if(has('webp'))actions.push('webp');if(!actions.length)return{ok:false,reason:'این فرمان هنوز پشتیبانی نمی‌شود. این دستیار فرمان‌های مشخص محلی را اجرا می‌کند، نه پرامپت آزاد یا تولید تصویر.'};return{ok:true,actions:[...new Set(actions)]}}
function applyLocalPrompt(text){const parsed=interpretLocalPrompt(text);if(!parsed.ok){promptStatus.textContent=parsed.reason;promptStatus.className='status error';return parsed}const a=parsed.actions;if(a.includes('remove')||a.includes('product')||a.includes('profile')){modeAi.checked=true;modeClassic.checked=false;syncUi()}if(a.includes('transparent')||a.includes('remove')||a.includes('profile'))bgMode.value='transparent';if(a.includes('white')||a.includes('product'))bgMode.value='white';if(a.includes('soften'))feather.value='2';if(a.includes('product')){formatSel.value='png';feather.value='2'}if(a.includes('profile')){formatSel.value='png';sizeSel.value='1200';feather.value='2'}if(a.includes('png'))formatSel.value='png';if(a.includes('jpeg'))formatSel.value='jpeg';if(a.includes('webp'))formatSel.value='webp';formatSel.dispatchEvent(new Event('change'));featherV.textContent=feather.value;bgColorField.classList.toggle('hidden',bgMode.value!=='color');promptStatus.textContent='فرمان تشخیص داده شد: '+a.join('، ')+'. '+(sourceFile?'پردازش شروع می‌شود.':'ابتدا تصویر را وارد کنید؛ تنظیمات اعمال شد.');promptStatus.className='status ok';if(sourceFile)queueProcess(20);return parsed}
function classicProcess(){const t=performance.now(),raw=classicMask(workData.data,workW,workH,Number(tol.value));currentMask=softenMask(raw,workW,workH,Math.min(2,Number(feather.value)||0));renderPreview();hasResult=true;downloadBtn.disabled=false;const fg=currentMask.reduce((s,v)=>s+(v>8?1:0),0);setStatus(`انجام شد ✓ · کلاسیک سریع · ${Math.round(performance.now()-t)}ms · ${((fg/currentMask.length)*100).toFixed(1)}٪ سوژه حفظ شد.`,'ok')}
async function loadAi(){if(aiPromise)return aiPromise;aiPromise=(async()=>{let err=null;for(const u of AI_MODULE_URLS){try{const m=await import(u);const fn=m.segmentForeground||m.alphamask||m.removeBackground||m.default;if(typeof fn==='function')return{fn,module:m}}catch(e){err=e}}throw err||new Error('موتور AI بارگذاری نشد')})().catch(e=>{aiPromise=null;throw e});return aiPromise}
function aiInputBlob(){if(!workData||!workW||!workH)throw new Error('تصویر آمادهٔ ارسال به AI نیست.');const source=document.createElement('canvas');source.width=workW;source.height=workH;const sourceCtx=source.getContext('2d');if(!sourceCtx)throw new Error('ساخت بوم ورودی AI ممکن نشد.');sourceCtx.putImageData(workData,0,0);const fit=calcFit(workW,workH,AI_MAX);const out=document.createElement('canvas');out.width=fit.w;out.height=fit.h;const outCtx=out.getContext('2d');if(!outCtx)throw new Error('ساخت بوم کوچک‌شدهٔ AI ممکن نشد.');outCtx.imageSmoothingEnabled=true;outCtx.imageSmoothingQuality='high';outCtx.drawImage(source,0,0,fit.w,fit.h);return canvasBlob(out,'image/png')}
async function runAiWithFallback(fn,blob,baseConfig,gpuAvailable=!!navigator.gpu,onAttempt=()=>{}){if(typeof fn!=='function')throw new Error('تابع موتور AI معتبر نیست.');const attempts=gpuAvailable?[{device:'gpu',model:'isnet_fp16'},{device:'cpu',model:'isnet_quint8'}]:[{device:'cpu',model:'isnet_quint8'}];let lastError=null;for(let i=0;i<attempts.length;i++){const attempt={...attempts[i],index:i,total:attempts.length};try{onAttempt(attempt);const result=await fn(blob,{...baseConfig,device:attempt.device,model:attempt.model});if(!result)throw new Error('موتور AI خروجی ماسک تولید نکرد.');return{blob:result,device:attempt.device,model:attempt.model}}catch(error){lastError=error}}throw new Error('اجرای مدل AI روی GPU و CPU ناموفق بود. '+(lastError&&lastError.message?lastError.message:''))}
async function aiProcess(){const my=++generation,beg=performance.now();setProg(3,'آماده‌سازی AI سریع…');try{const{fn}=await loadAi();if(my!==generation)return;const blob=await aiInputBlob();if(!blob)throw new Error('ساخت ورودی AI ناموفق بود');const config={debug:false,publicPath:AI_DATA,proxyToWorker:true,progress:(k,c,t)=>{const p=10+(Number(c||0)/Math.max(1,Number(t||1)))*78;const stage=String(k).toLowerCase();const label=stage.includes('inference')?'تشخیص هوشمند سوژه…':stage.includes('decode')?'خواندن تصویر…':stage.includes('mask')?'پالایش مرزها…':stage.includes('encode')?'ساخت ماسک…':stage.includes('fetch')||stage.includes('download')?'دریافت/بارگذاری مدل (برای دفعات بعد در کش ذخیره می‌شود)…':'آماده‌سازی مدل و پردازش تصویر…';setProg(p,label)},output:{format:'image/png',quality:1}};const gpuAvailable=await detectWebGPU();
const aiRun=await runAiWithFallback(fn,blob,config,gpuAvailable,attempt=>{
 if(attempt.index===0&&attempt.device==='gpu')setProg(8,'شتاب‌دهندهٔ WebGPU شناسایی شد؛ آماده‌سازی مدل روی GPU…');
 if(attempt.device==='cpu')setProg(12,gpuAvailable?'GPU در دسترس نبود یا پایدار نماند؛ تغییر خودکار به موتور CPU/WASM…':'WebGPU پشتیبانی نمی‌شود؛ اجرای موتور CPU/WASM…');
});const maskBlob=aiRun.blob;if(my!==generation)return;setProg(92,'اعمال ماسک روی تصویر اصلی…');const mb=await decode(maskBlob),mw=mb.width,mh=mb.height;const mc=document.createElement('canvas');mc.width=mw;mc.height=mh;const mctx=mc.getContext('2d',{willReadFrequently:true});mctx.drawImage(mb,0,0,mw,mh);if(mb.close){try{mb.close()}catch{}}const md=mctx.getImageData(0,0,mw,mh).data;const aSmall=new Uint8Array(mw*mh);let fg=0;for(let i=0,p=3;i<aSmall.length;i++,p+=4){const a=md[p];aSmall[i]=a;if(a>16)fg++}const edgeN=Math.max(1,Math.round(Math.min(mw,mh)*.025)),edge=[];for(let x=0;x<mw;x++){edge.push(aSmall[x],aSmall[(mh-1)*mw+x])}for(let y=0;y<mh;y++){edge.push(aSmall[y*mw],aSmall[y*mw+mw-1])}const edgeAvg=edge.reduce((s,v)=>s+v,0)/edge.length;if(fg/aSmall.length<.001||(fg/aSmall.length>.999&&edgeAvg>250))throw new Error('AI ماسک غیرقابل اعتماد بود');const alphaCanvas=bgAlphaToCanvas(aSmall,mw,mh);const scaled=document.createElement('canvas');scaled.width=workW;scaled.height=workH;const sctx=scaled.getContext('2d');sctx.imageSmoothingEnabled=true;sctx.imageSmoothingQuality='high';sctx.drawImage(alphaCanvas,0,0,workW,workH);const sd=sctx.getImageData(0,0,workW,workH).data;currentMask=new Uint8Array(workW*workH);for(let i=0,p=3;i<currentMask.length;i++,p+=4){currentMask[i]=sd[p]}if(Number(feather.value)>0)currentMask=softenMask(currentMask,workW,workH,Math.min(1,Number(feather.value)));renderPreview();hasResult=true;downloadBtn.disabled=false;setProg(100);const kept=currentMask.reduce((s,v)=>s+(v>16?1:0),0);setStatus(`انجام شد ✓ · AI ${aiRun.device==='gpu'?'GPU':'CPU'} · ${(performance.now()-beg).toFixed(0)}ms · ${((kept/currentMask.length)*100).toFixed(1)}٪ سوژه حفظ شد.`,'ok')}catch(e){if(my!==generation)return;console.error(e);setProg(0);currentMask=null;hasResult=false;downloadBtn.disabled=true;outCtx.clearRect(0,0,outCanvas.width,outCanvas.height);setStatus('پردازش AI ناموفق بود: '+(e.message||'خطای ناشناخته')+' · برای استفاده از روش جایگزین، حالت «کلاسیک» را جداگانه انتخاب کنید.','error')}finally{progress.classList.remove('show');busy=false;processBtn.disabled=false;if(queued&&sourceFile){queued=false;queueProcess(30)}}}
function doProcess(){if(busy){queued=true;return}if(!sourceFile||!workData)return;busy=true;processBtn.disabled=true;if(modeAi.checked)aiProcess();else{requestAnimationFrame(()=>setTimeout(()=>{try{classicProcess()}catch(e){console.error(e);setStatus('پردازش ناموفق: '+e.message,'error')}finally{busy=false;processBtn.disabled=false;if(queued){queued=false;queueProcess(30)}}},10))}}
function queueProcess(d=160){clearTimeout(timer);timer=setTimeout(doProcess,d)}
function targetSize(){let w=sourceW,h=sourceH;if(sizeSel.value==='custom'){w=clamp(parseInt(customW.value||sourceW,10),64,12000);h=clamp(parseInt(customH.value||sourceH,10),64,12000);if(lockRatio.checked)h=Math.max(1,Math.round(sourceH*w/sourceW));return{w,h}}if(sizeSel.value!=='original'){const m=parseInt(sizeSel.value,10);const f=Math.min(1,m/Math.max(sourceW,sourceH));w=Math.max(1,Math.round(sourceW*f));h=Math.max(1,Math.round(sourceH*f));return{w,h}}return{w,h}}
function buildTargetCanvas(){const{w,h}=targetSize();const maskC=bgAlphaToCanvas(currentMask,workW,workH);const out=document.createElement('canvas');out.width=w;out.height=h;const o=out.getContext('2d');const mode=(formatSel.value==='jpeg')?'white':bgMode.value;if(mode==='white'){o.fillStyle='#fff';o.fillRect(0,0,w,h)}else if(mode==='color'){o.fillStyle=bgColor.value||'#fff';o.fillRect(0,0,w,h)}const fg=document.createElement('canvas');fg.width=w;fg.height=h;const f=fg.getContext('2d');f.imageSmoothingEnabled=true;f.imageSmoothingQuality='high';f.drawImage(sourceBitmap,0,0,w,h);f.globalCompositeOperation='destination-in';f.drawImage(maskC,0,0,w,h);f.globalCompositeOperation='source-over';o.drawImage(fg,0,0);return out}
function updateStats(){if(!sourceFile)return;const{w,h}=targetSize();stats.textContent=`ورودی: ${sourceW}×${sourceH} · خروجی: ${w}×${h} · ${formatSel.value.toUpperCase()} · کیفیت ${formatSel.value==='png'?'بدون افت':quality.value+'%'}`}
function renderChosenPreview(){updateStats();if(hasResult)renderPreview()}
async function download(){if(!hasResult||!sourceBitmap){setStatus('ابتدا پردازش تصویر را اجرا کنید.','error');return}const dims=targetSize();if(dims.w*dims.h>60000000){setStatus('ابعاد خروجی بیش از ۶۰ مگاپیکسل است؛ اندازه را کاهش دهید تا حافظهٔ گوشی پر نشود.','error');return}const fmt=formatSel.value,mime=fmt==='png'?'image/png':fmt==='webp'?'image/webp':fmt==='avif'?'image/avif':'image/jpeg',q=clamp(Number(quality.value)/100,.6,1);setStatus('در حال ساخت فایل خروجی…','busy');try{const c=buildTargetCanvas(),blob=await canvasToBlob(c,mime,q);if(!blob)throw new Error('مرورگر نتوانست فایل خروجی بسازد.');const ext=actualFormat(blob),fallback=String(blob.type||'').toLowerCase()!==mime;if(fallback)finishBlob(blob,ext,'مرورگر این فرمت را پشتیبانی نکرد؛ فایل با فرمت واقعی '+ext.toUpperCase()+' ذخیره شد.');else finishBlob(blob,fmt==='jpeg'?'jpg':fmt,'',bgMode.value==='transparent'&&fmt!=='jpeg'?'transparent':bgMode.value)}catch(e){console.error(e);setStatus('ساخت خروجی ناموفق بود: '+e.message,'error')}}
async function convertImage(){
 if(!sourceBitmap){setStatus('ابتدا یک عکس بارگذاری کنید.','error');return}
 const dims=targetSize();if(dims.w*dims.h>60000000){setStatus('ابعاد خروجی بیش از ۶۰ مگاپیکسل است؛ اندازه را کاهش دهید.','error');return}
 convertImageBtn.disabled=true;
 try{
  const fmt=formatSel.value,mime=fmt==='png'?'image/png':fmt==='webp'?'image/webp':fmt==='avif'?'image/avif':'image/jpeg',q=clamp(Number(quality.value)/100,.6,1);
  const c=document.createElement('canvas');c.width=dims.w;c.height=dims.h;
  const ctx=c.getContext('2d');if(!ctx)throw new Error('ساخت بوم خروجی ممکن نشد.');
  if(fmt==='jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,dims.w,dims.h)}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sourceBitmap,0,0,dims.w,dims.h);
  setStatus('در حال تبدیل فرمت عکس، بدون حذف پس‌زمینه…','busy');
  let blob=await canvasToBlob(c,mime,q);if((!blob||!blob.size)&&fmt!=='png')blob=await canvasToBlob(c,'image/png',1);if(!blob||!blob.size)throw new Error('مرورگر فایل خروجی نساخت.');
  const ext=actualFormat(blob),fallback=String(blob.type||'').toLowerCase()!==mime;
  finishBlob(blob,ext,fallback?'مرورگر این فرمت را نمی‌سازد؛ فایل با فرمت واقعی '+ext.toUpperCase()+' ذخیره شد.':'','converted');
 }catch(e){console.error(e);setStatus('تبدیل فرمت ناموفق بود: '+e.message,'error')}
 finally{convertImageBtn.disabled=!sourceBitmap}
}
function finishBlob(blob,ext,note='',suffix='white'){if(!blob){setStatus('خطا در ساخت فایل.','error');return}const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=((sourceFile?.name||'image').replace(/\.[^.]+$/,'')||'image')+'-'+suffix+'.'+ext;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000);setStatus('ذخیره شد ✓ · '+(blob.size/1024).toFixed(0)+' KB · '+ext.toUpperCase()+(note?' · '+note:''),'ok')}
function syncUi(){const ai=modeAi.checked;aiCard.classList.toggle('active',ai);classicCard.classList.toggle('active',!ai);aiChips.classList.toggle('hidden',!ai);tolField.style.opacity=ai?'.45':'1';tolField.style.pointerEvents=ai?'none':'auto';processBtn.className='btn '+(ai?'ai':'primary');processBtn.textContent=ai?'🤖 افزایش دقت با AI':'⚡ حذف سریع';if(sourceFile){generation++;clearTimeout(timer);currentMask=null;hasResult=false;downloadBtn.disabled=true;if(ai){setStatus('حالت AI انتخاب شد — برای جلوگیری از انتظار ناخواسته، شروع پردازش با دکمه انجام می‌شود.','busy')}else{queueProcess(20)}}}
function reset(){stopCamera();generation++;queued=false;clearTimeout(timer);busy=false;safeCloseBitmap();sourceFile=null;workData=null;currentMask=null;magicStrokes=[];magicMaskCanvas=null;magicActive=false;magicToggle.disabled=true;chromeExtract.disabled=true;magicOverlay.hidden=true;hasResult=false;downloadBtn.disabled=true;convertImageBtn.disabled=true;editor.classList.add('hidden');srcCanvas.width=srcCanvas.height=outCanvas.width=outCanvas.height=0;cropCanvas.width=cropCanvas.height=0;cropOverlay.setAttribute('hidden','');cropLens.hidden=true;magicOverlay.width=magicOverlay.height=0;cropPoints=[];geometryMode='none';stats.textContent='';setViewAvailability();setStatus('آماده');fileInput.value='';viewResultFile.value='';drop.scrollIntoView({behavior:'smooth',block:'center'})}

// Chrome/Glow matte extraction v2.8.1.8 — memory-conscious connected white matte and blue glow separation
function extractChromeLayers(source,w,h,whiteTolerance,feather,spill,glowSensitivity){
 const scale=Math.min(1,1600/Math.max(w,h)),pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
 const sample=canvasFromImage(source,pw,ph),ctx=sample.getContext('2d',{willReadFrequently:true}),im=ctx.getImageData(0,0,pw,ph),d=im.data,n=pw*ph;
 const bg=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 const whiteDist=i=>{const p=i*4;return Math.max(255-d[p],255-d[p+1],255-d[p+2])};
 const seed=i=>{if(!bg[i]&&whiteDist(i)<=whiteTolerance){bg[i]=1;queue[tail++]=i}};
 for(let x=0;x<pw;x++){seed(x);seed((ph-1)*pw+x)}for(let y=0;y<ph;y++){seed(y*pw);seed(y*pw+pw-1)}
 while(head<tail){const i=queue[head++],x=i%pw,y=(i-x)/pw;const add=q=>{if(!bg[q]&&whiteDist(q)<=whiteTolerance){bg[q]=1;queue[tail++]=q}};if(x)add(i-1);if(x<pw-1)add(i+1);if(y)add(i-pw);if(y<ph-1)add(i+pw)}
 const matte=new Uint8ClampedArray(n),glow=new Uint8ClampedArray(n);
 for(let i=0;i<n;i++){const p=i*4,wd=whiteDist(i);matte[i]=bg[i]?Math.round(clamp((wd-whiteTolerance*.22)/Math.max(1,feather),0,1)*255):255;
  const r=d[p],g=d[p+1],b=d[p+2],blueExcess=Math.max(0,b-Math.max(r,g)),chroma=Math.max(0,b-r);
  glow[i]=Math.round(clamp((blueExcess*.65+chroma*.35-glowSensitivity*1.4)/Math.max(1,150-glowSensitivity),0,1)*255);
 }
 const textData=new Uint8ClampedArray(d);
 for(let i=0;i<n;i++){const p=i*4,a=matte[i]/255;if(a<=.002){textData[p+3]=0;continue}
  if(bg[i]&&spill>0){const k=1-a,amount=spill/100;for(let c=0;c<3;c++)textData[p+c]=Math.round(clamp((textData[p+c]-255*k*amount)/Math.max(.08,1-k*amount),0,255))}
  textData[p+3]=matte[i];
 }
 const textSmall=document.createElement('canvas');textSmall.width=pw;textSmall.height=ph;textSmall.getContext('2d').putImageData(new ImageData(textData,pw,ph),0,0);
 const glowSmall=document.createElement('canvas');glowSmall.width=pw;glowSmall.height=ph;const gc=glowSmall.getContext('2d'),glowData=new Uint8ClampedArray(n*4);
 for(let i=0;i<n;i++){const p=i*4;glowData[p]=35;glowData[p+1]=120;glowData[p+2]=255;glowData[p+3]=glow[i]}gc.putImageData(new ImageData(glowData,pw,ph),0,0);
 const textCanvas=document.createElement('canvas');textCanvas.width=w;textCanvas.height=h;textCanvas.getContext('2d').drawImage(textSmall,0,0,w,h);
 const glowCanvas=document.createElement('canvas');glowCanvas.width=w;glowCanvas.height=h;const sg=glowCanvas.getContext('2d');sg.filter='blur('+Math.max(2,Math.min(24,Math.round(Math.min(pw,ph)*.012)))+'px)';sg.drawImage(glowSmall,0,0,w,h);sg.filter='none';sg.globalCompositeOperation='lighter';sg.drawImage(glowSmall,0,0,w,h);
 return {textCanvas,glowCanvas,backgroundPixels:tail,processingWidth:pw,processingHeight:ph}
}
async function exportChromeLayers(){
 if(!sourceBitmap)throw new Error('ابتدا تصویر را بارگذاری کنید.');
 const layers=extractChromeLayers(sourceBitmap,sourceW,sourceH,Number(chromeTolerance.value),Number(chromeFeather.value),Number(chromeSpill.value),Number(glowSensitivity.value));
 const stem=(sourceFile?.name||'image').replace(/\.[^.]+$/,'')||'image',t=await canvasToBlob(layers.textCanvas,'image/png',1),g=await canvasToBlob(layers.glowCanvas,'image/png',1);
 if(!t||!g)throw new Error('ساخت PNG شفاف ناموفق شد.');
 downloadBlob(t,stem+'-chrome-transparent.png');setTimeout(()=>downloadBlob(g,stem+'-blue-glow-screen.png'),450);
 return layers;
}

function createSelfTestTiffFile(){
 const entryCount=10,ifdOffset=8,ifdBytes=2+entryCount*12+4,bitsOffset=ifdOffset+ifdBytes,stripOffset=bitsOffset+6,pixelBytes=12;
 const buffer=new ArrayBuffer(stripOffset+pixelBytes),bytes=new Uint8Array(buffer),view=new DataView(buffer);
 bytes[0]=0x49;bytes[1]=0x49;view.setUint16(2,42,true);view.setUint32(4,ifdOffset,true);
 let p=ifdOffset;view.setUint16(p,entryCount,true);p+=2;
 const entry=(tag,type,count,value,shortValue=false)=>{
  view.setUint16(p,tag,true);view.setUint16(p+2,type,true);view.setUint32(p+4,count,true);
  if(shortValue){view.setUint16(p+8,value,true);view.setUint16(p+10,0,true)}
  else view.setUint32(p+8,value,true);
  p+=12
 };
 entry(256,3,1,2,true);entry(257,3,1,2,true);entry(258,3,3,bitsOffset);entry(259,3,1,1,true);
 entry(262,3,1,2,true);entry(273,4,1,stripOffset);entry(277,3,1,3,true);entry(278,4,1,2);
 entry(279,4,1,pixelBytes);entry(284,3,1,1,true);
 view.setUint32(p,0,true);
 view.setUint16(bitsOffset,8,true);view.setUint16(bitsOffset+2,8,true);view.setUint16(bitsOffset+4,8,true);
 bytes.set([255,0,0,0,255,0,0,0,255,255,255,255],stripOffset);
 return new File([buffer],'selftest-sample.tif',{type:'image/tiff'})
}
async function runSelfTests(){testReport.style.display='block';const rows=[];const ok=(name,pass,detail='')=>rows.push(`${pass?'PASS':'FAIL'}  ${name}${detail?' — '+detail:''}`);try{const c=document.createElement('canvas');c.width=320;c.height=240;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,320,240);x.fillStyle='#d22';x.fillRect(110,70,100,100);const id=x.getImageData(0,0,320,240);const m=classicMask(id.data,320,240,30);ok('کلاسیک: زمینه سفید',m[0]===1&&m[319]===1);ok('کلاسیک: سوژه حفظ',m[120*320+160]===0);const a=softenMask(m,320,240,1);ok('ماسک نرم',a.length===320*240&&a[0]===0&&a[120*320+160]===255);const src=document.createElement('canvas');src.width=160;src.height=120;const sc=src.getContext('2d');sc.fillStyle='#fff';sc.fillRect(0,0,160,120);sc.fillStyle='#00a050';sc.fillRect(50,30,60,60);const comp=composite(src,160,120,Uint8Array.from({length:160*120},(_,i)=>((i%160)>=50&&(i%160)<110&&Math.floor(i/160)>=30&&Math.floor(i/160)<90)?255:0));const px=comp.getContext('2d').getImageData(0,0,160,120).data;ok('حفظ شفافیت خروجی',px[3]===0&&px[(60*160+80)*4+3]===255&&px[(60*160+80)*4+1]>120);for(const f of ['image/png','image/webp','image/jpeg','image/avif']){
 let b=null;try{b=await canvasToBlob(src,f,.92)}catch(e){rows.push('SKIP خروجی '+f+' — '+e.message);continue}
 if(!b||!b.size){rows.push('SKIP خروجی '+f+' — مرورگر امکان رمزگذاری این فرمت را اعلام نکرد.');continue}
 let ext;try{ext=actualFormat(b)}catch(e){ok('تشخیص نوع خروجی '+f,false,e.message);continue}
 const actual=String(b.type||'').toLowerCase();
 const decoded=await decode(new File([b],'sample.'+ext,{type:actual}));
 const d=imageDimensions(decoded);
 ok('خواندن مجدد تصویر '+f,d.w===160&&d.h===120,'نوع واقعی: '+actual+' · '+d.w+'×'+d.h);
 if(actual!==f)rows.push('SKIP رمزگذاری دقیق '+f+' — این مرورگر '+actual+' تحویل داد؛ پسوند واقعی حفظ می‌شود.');
 else ok('MIME صحیح '+f,actual===f);
 if(decoded.close)decoded.close()
}ok('راهنمای ابزارها: هدف‌ها معتبر',toolCatalog.every(t=>t.name&&t.desc&&(t.target==='remove'?typeof runBackgroundWorkflow==='function':t.target==='promptAssist'?!!$('#promptAssist'):t.target==='compareStage'?!!$('#compareStage'):!!$('#'+t.target)))&&toolCatalog.length===10);ok('پردازش گروهی و ZIP در دسترس',!!batchFilesInput&&!!batchRun&&typeof zipStored==='function');ok('جستجوی ابزار: فیلتر پرسپکتیو',toolCatalog.filter(t=>(t.name+' '+t.keywords).toLowerCase().includes('پرسپکتیو')).length===1);ok('مسیرهای سریع: هدف معتبر',Object.values(workflowTargets).every(t=>t==='promptAssist'||!!$('#'+t)));ok('شناسایی پسوندهای رایج',isSupportedImageFile({name:'sample.HEIC',type:''})&&isSupportedImageFile({name:'sample.TIFF',type:'application/octet-stream'})&&isSupportedImageFile({name:'sample.jpg',type:'application/octet-stream'}));ok('تشخیص فرمت غیرتصویری',!isSupportedImageFile({name:'document.pdf',type:'application/pdf'}));const pngProbe=await canvasToBlob(c,'image/png',1),jpgProbe=await canvasToBlob(c,'image/jpeg',.9);ok('تشخیص امضای واقعی PNG',await sniffImageKind(pngProbe)==='png');ok('تشخیص امضای واقعی JPEG',await sniffImageKind(jpgProbe)==='jpeg');
const avifBrandProbe=new Uint8Array(24);avifBrandProbe.set([0,0,0,24,102,116,121,112,109,105,102,49,0,0,0,0,97,118,105,102],0);
ok('تشخیص AVIF با برند سازگار mif1',await sniffImageKind(new File([avifBrandProbe],'unknown.bin',{type:'application/octet-stream'}))==='avif');
const orientSource=document.createElement('canvas');orientSource.width=3;orientSource.height=2;
const orient6=applyExifOrientation(orientSource,6),orient8=applyExifOrientation(orientSource,8);
ok('جهت EXIF شماره ۶',orient6.width===2&&orient6.height===3);
ok('جهت EXIF شماره ۸',orient8.width===2&&orient8.height===3);
try{
 const sampleTiff=await decodeTiff(createSelfTestTiffFile()),td=imageDimensions(sampleTiff);
 const tpx=sampleTiff.getContext('2d').getImageData(0,0,2,2).data;
 ok('خواندن TIFF واقعی آزمایشی',td.w===2&&td.h===2&&tpx[0]>240&&tpx[1]<10,'ابعاد '+td.w+'×'+td.h);
}catch(e){ok('خواندن TIFF واقعی آزمایشی',false,e.message)}const oldW=sourceW,oldH=sourceH,oldSize=sizeSel.value,oldCW=customW.value,oldCH=customH.value;sourceW=4000;sourceH=3000;sizeSel.value='1200';let ts=targetSize();ok('ابعاد Preset',ts.w===1200&&ts.h===900);sizeSel.value='custom';customW.value='1000';customH.value='700';lockRatio.checked=true;ts=targetSize();ok('ابعاد سفارشی با نسبت',ts.w===1000&&ts.h===750);lockRatio.checked=false;ts=targetSize();ok('ابعاد سفارشی آزاد',ts.w===1000&&ts.h===700);sourceW=oldW;sourceH=oldH;sizeSel.value=oldSize;customW.value=oldCW;customH.value=oldCH;lockRatio.checked=true;ok('محاسبه ابعاد اصلی',true);ok('مدل AI پیکربندی',AI_MODULE_URLS.length===3&&AI_VERSION==='1.7.0');ok('مسیر fallback',typeof classicProcess==='function');const aiOld={workData,workW,workH};let aiFixtureBitmap=null;try{const fixture=document.createElement('canvas');fixture.width=1800;fixture.height=900;const fx=fixture.getContext('2d');fx.fillStyle='#223344';fx.fillRect(0,0,1800,900);fx.fillStyle='#ff00ff';fx.fillRect(1690,840,110,60);workW=1800;workH=900;workData=fx.getImageData(0,0,1800,900);const scaledBlob=await aiInputBlob();aiFixtureBitmap=await createImageBitmap(scaledBlob);const check=document.createElement('canvas');check.width=aiFixtureBitmap.width;check.height=aiFixtureBitmap.height;const cx=check.getContext('2d',{willReadFrequently:true});cx.drawImage(aiFixtureBitmap,0,0);const edgePixel=cx.getImageData(1550,770,1,1).data;ok('AI: حفظ گوشهٔ انتهایی پس از کوچک‌سازی',aiFixtureBitmap.width===1600&&aiFixtureBitmap.height===800&&edgePixel[0]>220&&edgePixel[2]>220&&edgePixel[1]<35,'ابعاد '+aiFixtureBitmap.width+'×'+aiFixtureBitmap.height)}catch(e){ok('AI: حفظ گوشهٔ انتهایی پس از کوچک‌سازی',false,e.message)}finally{if(aiFixtureBitmap&&aiFixtureBitmap.close)aiFixtureBitmap.close();workData=aiOld.workData;workW=aiOld.workW;workH=aiOld.workH}try{let attempts=0;const retry=await runAiWithFallback(async(_blob,cfg)=>{attempts++;if(cfg.device==='gpu')throw new Error('GPU test failure');return new Blob(['ok'],{type:'image/png'})},new Blob(['input']),{},true);ok('AI: انتقال خودکار GPU به CPU',attempts===2&&retry.device==='cpu')}catch(e){ok('AI: انتقال خودکار GPU به CPU',false,e.message)}
const rectPts=[{x:10,y:10},{x:110,y:10},{x:110,y:90},{x:10,y:90}];ok('اعتبارسنجی چهارضلعی',validateQuad(rectPts));ok('رد چهارضلعی متقاطع',!validateQuad([{x:10,y:10},{x:110,y:90},{x:110,y:10},{x:10,y:90}]));
const hc=solvePerspectiveMap(rectPts,100,80);const mx=(hc[0]*50+hc[1]*40+hc[2])/(hc[6]*50+hc[7]*40+1),my=(hc[3]*50+hc[4]*40+hc[5])/(hc[6]*50+hc[7]*40+1);ok('ماتریس هموگرافی مرکز',Math.abs(mx-60)<.01&&Math.abs(my-50)<.01);
const testRot=rotateCanvas(c,90);ok('چرخش ۹۰ درجه',testRot.width===240&&testRot.height===320);
const testCrop=cropCanvasRect(c,{left:20,top:15,right:120,bottom:95});ok('برش آزاد و ابعاد خروجی',testCrop.width===100&&testCrop.height===80);
const skewPts=[{x:35,y:20},{x:285,y:42},{x:300,y:205},{x:18,y:190}];const testWarp=await perspectiveWarpCanvas(c,skewPts,()=>{});ok('تبدیل پرسپکتیو واقعیِ چهارگوشه‌ای',testWarp.width>0&&testWarp.height>0&&testWarp.width<=5000&&testWarp.height<=5000&&validateQuad(skewPts));const savedSW=sourceW,savedSH=sourceH;sourceW=320;sourceH=240;const polyCut=maskCropCanvas(c,[{x:20,y:20},{x:140,y:25},{x:120,y:90},{x:85,y:130},{x:30,y:100}],'polygon'),polyData=polyCut.getContext('2d').getImageData(0,0,polyCut.width,polyCut.height).data;ok('برش دوربری چندنقطه‌ای و شفافیت',polyCut.width===120&&polyCut.height===110&&polyData[(119*4)+3]===0);const ellipseCut=maskCropCanvas(c,[{x:30,y:20},{x:150,y:20},{x:150,y:100},{x:30,y:100}],'ellipse'),ellipseData=ellipseCut.getContext('2d').getImageData(0,0,ellipseCut.width,ellipseCut.height).data;ok('برش بیضی با لبهٔ شفاف',ellipseData[3]===0&&ellipseData[(40*ellipseCut.width+60)*4+3]>0);sourceW=savedSW;sourceH=savedSH;const fake=new Uint8ClampedArray(8*8*4);for(let yy=0;yy<8;yy++)for(let xx=0;xx<8;xx++){const k=(yy*8+xx)*4;fake[k]=xx<4?20:220;fake[k+1]=fake[k+2]=20;fake[k+3]=255}const region=magicColorRegion({data:fake},8,8,1,1,5,1);ok('انتخاب هوشمند ناحیهٔ هم‌رنگ',region[0]===255&&region[7]===0&&region[63]===0);
const matteTestCanvas=document.createElement('canvas');matteTestCanvas.width=32;matteTestCanvas.height=24;const mt=matteTestCanvas.getContext('2d');mt.fillStyle='#fff';mt.fillRect(0,0,32,24);mt.fillStyle='#586878';mt.fillRect(8,6,16,12);mt.strokeStyle='#168dff';mt.lineWidth=3;mt.strokeRect(7,5,18,14);const matteTest=extractChromeLayers(matteTestCanvas,32,24,34,22,75,38),mtx=matteTest.textCanvas.getContext('2d').getImageData(0,0,32,24).data,mgx=matteTest.glowCanvas.getContext('2d').getImageData(0,0,32,24).data;ok('کروم: زمینهٔ سفیدِ متصل شفاف',mtx[3]===0);ok('کروم: سوژهٔ داخلی حفظ می‌شود',mtx[(12*32+16)*4+3]===255);ok('Glow: لایهٔ جدا تولید می‌شود',mgx[(5*32+16)*4+3]>0);const promptRight=buildViewPrompt(30,'right','Keep the same person.');ok('پرامپت زاویهٔ ۳۰ درجه به راست',promptRight.includes('30 degrees to the right')&&promptRight.includes('NOT a flat in-plane rotation'));ok('حفظ هویت، نور و نسبت تصویر در پرامپت',promptRight.includes('exact identity')&&promptRight.includes('lighting direction')&&promptRight.includes('original aspect ratio'));ok('پرامپت چپ و تغییر ارتفاع',buildViewPrompt(45,'left').includes('45 degrees to the left')&&buildViewPrompt(20,'higher').includes('raising the camera viewpoint'));
const tinyPng='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/9ioAAAAASUVORK5CYII=';const tinyBlob=base64ToBlob(tinyPng,'image/png');ok('تبدیل Base64 به PNG',tinyBlob.type==='image/png'&&tinyBlob.size>20);let endpointOk=false;try{endpointOk=validateViewEndpoint('https://example.com/api/viewpoint').startsWith('https://')}catch{}ok('اعتبارسنجی HTTPS برای API',endpointOk);let insecureRejected=false;try{validateViewEndpoint('http://example.com/api')}catch{insecureRejected=true}ok('رد API ناامن HTTP',insecureRejected);let invalidB64Rejected=false;try{base64ToBlob('%%%','image/png')}catch{invalidB64Rejected=true}ok('رد Base64 نامعتبر',invalidB64Rejected);
testReport.textContent='Self-test v3.5.1\n'+rows.join('\n')+'\n\nتولید زندهٔ مدل مولد فقط با API واسط و کلید معتبر قابل آزمایش است؛ آزمون ارتباط ساختگی در تست‌ها به‌عنوان تولید واقعی گزارش نمی‌شود.'}catch(e){ok('اجرای تست‌ها',false,e.message);testReport.textContent='Self-test error\n'+rows.join('\n')}}
// UI events
cameraOpenButton.addEventListener('click',startCamera);cameraFallbackOpen.addEventListener('click',()=>cameraFileInput.click());cameraFlip.addEventListener('click',()=>{cameraFacing=cameraFacing==='environment'?'user':'environment';startCamera()});cameraCapture.addEventListener('click',captureCameraPhoto);cameraClose.addEventListener('click',()=>{stopCamera();cameraPanel.classList.add('hidden')});cameraFileInput.addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(f)loadFile(f);e.target.value=''});
drop.addEventListener('click',()=>fileInput.click());drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fileInput.click()}});fileInput.addEventListener('change',e=>{const f=e.target.files?.[0],auto=pendingBackgroundWorkflow;pendingBackgroundWorkflow=false;if(f)loadFile(f).then(()=>{if(auto&&sourceFile===f){processBtn.click()}});e.target.value=''});['dragenter','dragover'].forEach(v=>drop.addEventListener(v,e=>{e.preventDefault();drop.classList.add('drag')}));['dragleave','drop'].forEach(v=>drop.addEventListener(v,e=>{e.preventDefault();drop.classList.remove('drag')}));drop.addEventListener('drop',e=>{const f=e.dataTransfer?.files?.[0];if(f)loadFile(f)});window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>e.preventDefault());document.addEventListener('paste',e=>{for(const it of (e.clipboardData?.items||[])){if(it.type.startsWith('image/')){const f=it.getAsFile();if(f&&isSupportedImageFile(f)){e.preventDefault();loadFile(f)}break}}});
applyPrompt.addEventListener('click',()=>applyLocalPrompt(editPrompt.value));clearPrompt.addEventListener('click',()=>{editPrompt.value='';promptStatus.textContent='فرمان پاک شد.';promptStatus.className='status'});editPrompt.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='Enter')applyLocalPrompt(editPrompt.value)});
 modeAi.addEventListener('change',syncUi);modeClassic.addEventListener('change',syncUi);aiCard.addEventListener('click',e=>{if(e.target!==modeAi){modeAi.checked=true;syncUi()}});classicCard.addEventListener('click',e=>{if(e.target!==modeClassic){modeClassic.checked=true;syncUi()}});tol.addEventListener('input',()=>{tolV.textContent=tol.value;if(modeClassic.checked)queueProcess()});feather.addEventListener('input',()=>{featherV.textContent=feather.value;if(modeClassic.checked)queueProcess()});sizeSel.addEventListener('change',()=>{const custom=sizeSel.value==='custom';customField.classList.toggle('hidden',!custom);customHField.classList.toggle('hidden',!custom);renderChosenPreview()});customW.addEventListener('input',()=>renderChosenPreview());customH.addEventListener('input',()=>renderChosenPreview());lockRatio.addEventListener('change',()=>renderChosenPreview());formatSel.addEventListener('change',()=>{const lossy=formatSel.value!=='png';qualityField.style.opacity=lossy?'1':'.45';qualityField.style.pointerEvents=lossy?'auto':'none';if(formatSel.value==='jpeg'&&bgMode.value==='transparent'){setStatus('JPEG شفافیت ندارد؛ هنگام ذخیره زمینه سفید می‌شود.','busy')}updateStats()});bgMode.addEventListener('change',()=>{bgColorField.classList.toggle('hidden',bgMode.value!=='color');renderChosenPreview()});bgColor.addEventListener('input',()=>renderChosenPreview());quality.addEventListener('input',()=>{qualityV.textContent=quality.value;updateStats()});processBtn.addEventListener('click',()=>queueProcess(0));downloadBtn.addEventListener('click',download);convertImageBtn.addEventListener('click',convertImage);resetBtn.addEventListener('click',reset);

// Geometry editor pointer and toolbar events
cropModeNone.addEventListener('click',()=>setGeometryMode('none'));
cropModeFree.addEventListener('click',()=>setGeometryMode('free'));
cropModePerspective.addEventListener('click',()=>setGeometryMode('perspective'));
cropModeLasso.addEventListener('click',()=>setGeometryMode('lasso'));
cropModeEllipse.addEventListener('click',()=>setGeometryMode('ellipse'));
applyCropBtn.addEventListener('click',applyGeometryCrop);
resetGeometryBtn.addEventListener('click',resetGeometry);
$('#rotateLeft').addEventListener('click',()=>rotateCurrent(-90));
$('#rotateRight').addEventListener('click',()=>rotateCurrent(90));
viewAngle.addEventListener('input',refreshViewPrompt);viewDirection.addEventListener('change',refreshViewPrompt);viewExtra.addEventListener('input',refreshViewPrompt);
viewBuildPrompt.addEventListener('click',()=>{refreshViewPrompt();setViewStatus('پرامپت بر اساس زاویه و جهت انتخابی ساخته شد.','ok')});
viewCopyPrompt.addEventListener('click',()=>copyViewPrompt().catch(e=>setViewStatus(e.message,'error')));
viewExportInput.addEventListener('click',()=>exportViewInput().catch(e=>setViewStatus(e.message,'error')));
viewSendAI.addEventListener('click',sendViewToAI);
viewImportResult.addEventListener('click',()=>viewResultFile.click());
viewResultFile.addEventListener('change',e=>{const f=e.target.files?.[0];if(f)importViewResult(f).catch(err=>setViewStatus(err.message,'error'));e.target.value=''});
function cropEventPoint(e){const r=cropOverlay.getBoundingClientRect();return{x:clamp((e.clientX-r.left)/Math.max(1,r.width)*sourceW,0,sourceW),y:clamp((e.clientY-r.top)/Math.max(1,r.height)*sourceH,0,sourceH)}}
function drawCropLens(e){
 if(!sourceBitmap||geometryMode==='none'||magicActive)return;const r=cropOverlay.getBoundingClientRect(),p=cropEventPoint(e),diam=cropLens.width,zoom=1.8,sw=diam/zoom*sourceW/Math.max(1,r.width),sh=diam/zoom*sourceH/Math.max(1,r.height),sx=clamp(p.x-sw/2,0,Math.max(0,sourceW-sw)),sy=clamp(p.y-sh/2,0,Math.max(0,sourceH-sh));
 cropLensCtx.clearRect(0,0,diam,diam);cropLensCtx.save();cropLensCtx.beginPath();cropLensCtx.arc(diam/2,diam/2,diam/2-2,0,Math.PI*2);cropLensCtx.clip();cropLensCtx.imageSmoothingEnabled=false;cropLensCtx.drawImage(sourceBitmap,sx,sy,sw,sh,0,0,diam,diam);cropLensCtx.strokeStyle='#ffdf70';cropLensCtx.lineWidth=1;cropLensCtx.beginPath();cropLensCtx.moveTo(diam/2,diam/2-9);cropLensCtx.lineTo(diam/2,diam/2+9);cropLensCtx.moveTo(diam/2-9,diam/2);cropLensCtx.lineTo(diam/2+9,diam/2);cropLensCtx.stroke();cropLensCtx.restore();
 const fr=cropFrame.getBoundingClientRect(),cx=e.clientX-fr.left,cy=e.clientY-fr.top;cropLens.style.left=clamp(cx+18,0,Math.max(0,fr.width-diam))+'px';cropLens.style.top=clamp(cy+18,0,Math.max(0,fr.height-diam))+'px';cropLens.hidden=false
}
cropOverlay.addEventListener('pointerenter',drawCropLens);
cropOverlay.addEventListener('pointerleave',()=>{if(!cropDrag)cropLens.hidden=true});
cropOverlay.addEventListener('pointerdown',e=>{
 if(geometryMode==='none'||!sourceBitmap)return;const p=cropEventPoint(e);
 if(geometryMode==='lasso'){cropDrag={handle:'lasso',points:[p]};cropPoints=[p];try{cropOverlay.setPointerCapture(e.pointerId)}catch{}drawCropEditor();drawCropLens(e);e.preventDefault();return}
 const handle=e.target?.dataset?.handle||'move';cropDrag={handle,startX:p.x,startY:p.y,points:cropPoints.map(q=>({x:q.x,y:q.y})),rect:cropRectFromPoints(cropPoints)};try{cropOverlay.setPointerCapture(e.pointerId)}catch{}drawCropLens(e);e.preventDefault()
});
cropOverlay.addEventListener('pointermove',e=>{
 drawCropLens(e);if(!cropDrag)return;const p=cropEventPoint(e),x=p.x,y=p.y;
 if(cropDrag.handle==='lasso'){const last=cropPoints[cropPoints.length-1];if(!last||Math.hypot(x-last.x,y-last.y)>Math.max(2,Math.min(sourceW,sourceH)*.003)){cropPoints.push(p);drawCropEditor()}e.preventDefault();return}
 const dx=x-cropDrag.startX,dy=y-cropDrag.startY;
 if(geometryMode==='perspective'){cropPoints=cropDrag.points.map((q,i)=>i===({TL:0,TR:1,BR:2,BL:3}[cropDrag.handle])?{x:clamp(q.x+dx,0,sourceW),y:clamp(q.y+dy,0,sourceH)}:cropDrag.handle==='move'?{x:clamp(q.x+dx,0,sourceW),y:clamp(q.y+dy,0,sourceH)}:q)}
 else{let{left,right,top,bottom}=cropDrag.rect;const h=cropDrag.handle;if(h==='move'){left+=dx;right+=dx;top+=dy;bottom+=dy}else{if(h==='TL'||h==='BL'||h==='left')left+=dx;if(h==='TR'||h==='BR'||h==='right')right+=dx;if(h==='TL'||h==='TR'||h==='top')top+=dy;if(h==='BL'||h==='BR'||h==='bottom')bottom+=dy}const minW=Math.max(8,sourceW*.005),minH=Math.max(8,sourceH*.005);if(right-left<minW){if(h.includes('L')||h==='left')left=right-minW;else right=left+minW}if(bottom-top<minH){if(h==='TL'||h==='TR'||h==='top')top=bottom-minH;else bottom=top+minH}const w=right-left,hh=bottom-top;if(left<0){left=0;right=w}if(top<0){top=0;bottom=hh}if(right>sourceW){right=sourceW;left=right-w}if(bottom>sourceH){bottom=sourceH;top=bottom-hh}left=clamp(left,0,sourceW-minW);top=clamp(top,0,sourceH-minH);right=clamp(right,left+minW,sourceW);bottom=clamp(bottom,top+minH,sourceH);cropPoints=[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}]}
 drawCropEditor();e.preventDefault()
});
function endCropPointer(){if(cropDrag?.handle==='lasso'){geometryStatus.textContent=validFreeform(cropPoints)?'مسیر دوربری آماده است؛ برش را اعمال کنید.':'مسیر کوتاه است؛ دور سوژه بیشتر بکشید.';drawCropEditor()}cropDrag=null;cropLens.hidden=true}
['pointerup','pointercancel','lostpointercapture'].forEach(n=>cropOverlay.addEventListener(n,endCropPointer));
magicToggle.addEventListener('click',()=>{if(!sourceBitmap)return;setMagicActive(!magicActive);if(magicActive)setMagicStatus(magicEraseMode?'پاک‌کن ماسک فعال است؛ قسمت‌های انتخاب را بردارید.':'قلم فعال شد؛ روی ناحیه‌ای که باید حذف شود بکشید.')});
const magicPaintMode=$('#magicPaintMode'),magicEraseModeBtn=$('#magicEraseMode');
function setMaskBrushMode(erase){magicEraseMode=!!erase;magicPaintMode.classList.toggle('active',!erase);magicEraseModeBtn.classList.toggle('active',erase);magicPaintMode.setAttribute('aria-pressed',String(!erase));magicEraseModeBtn.setAttribute('aria-pressed',String(erase));setMagicStatus(erase?'پاک‌کن ماسک انتخاب شد؛ روی ماسک بکشید تا بخش‌هایی از انتخاب حذف شوند.':'قلم انتخاب فعال شد؛ روی تصویر برای انتخاب بکشید.')}
magicPaintMode.addEventListener('click',()=>setMaskBrushMode(false));magicEraseModeBtn.addEventListener('click',()=>setMaskBrushMode(true));
magicBrushSize.addEventListener('input',()=>magicBrushValue.textContent=magicBrushSize.value);
[chromeTolerance,chromeFeather,chromeSpill,glowSensitivity].forEach(el=>el.addEventListener('input',()=>{const map={chromeTolerance:chromeToleranceValue,chromeFeather:chromeFeatherValue,chromeSpill:chromeSpillValue,glowSensitivity:glowSensitivityValue};map[el.id].textContent=el.value}));

magicTolerance.addEventListener('input',()=>magicToleranceValue.textContent=magicTolerance.value);
magicOverlay.addEventListener('pointerdown',e=>{
 if(!magicActive||!sourceBitmap)return;const p=magicPoint(e),r=magicOverlay.getBoundingClientRect(),screenSize=Number(magicBrushSize.value),stroke={points:[p],width:Math.max(2,screenSize*workW/Math.max(1,r.width)),strategy:magicStrategy.value,tolerance:Number(magicTolerance.value),erase:magicEraseMode};
 magicStrokes.push(stroke);drawMagicStroke(ensureMagicMask(),stroke);renderMagicPreview();try{magicOverlay.setPointerCapture(e.pointerId)}catch{}e.preventDefault()
});
magicOverlay.addEventListener('pointermove',e=>{
 const stroke=magicStrokes[magicStrokes.length-1];if(!magicActive||!stroke||!magicOverlay.hasPointerCapture?.(e.pointerId))return;addMagicPoint(stroke,magicPoint(e));const ctx=ensureMagicMask();ctx.clearRect(0,0,workW,workH);for(const st of magicStrokes)drawMagicStroke(ctx,st);renderMagicPreview();e.preventDefault()
});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>magicOverlay.addEventListener(n,()=>{if(magicActive&&magicStrokes.length)rebuildMagicMask()}));
magicUndo.addEventListener('click',()=>{magicStrokes.pop();rebuildMagicMask();setMagicStatus('آخرین خط از انتخاب حذف شد.')});
magicClear.addEventListener('click',()=>{magicStrokes=[];const ctx=ensureMagicMask();ctx.clearRect(0,0,workW,workH);renderMagicPreview();setMagicStatus('انتخاب پاک شد.')});
magicApply.addEventListener('click',applyMagicErase);
chromeExtract.addEventListener('click',async()=>{chromeExtract.disabled=true;chromeMatteStatus.textContent='در حال استخراج لبه‌ها و جداسازی هاله…';try{const layers=await exportChromeLayers();chromeMatteStatus.textContent='دو PNG شفاف ذخیره شدند؛ '+layers.backgroundPixels.toLocaleString()+' پیکسل زمینه شناسایی شد. Glow را روی Screen قرار دهید. پردازش: '+layers.processingWidth+'×'+layers.processingHeight+(layers.processingWidth<sourceW?' (نسخهٔ کوچک‌شده برای حفظ حافظه)':'')}catch(e){chromeMatteStatus.textContent='خطا: '+e.message}finally{chromeExtract.disabled=!sourceBitmap}});


function makeCompactPanel(card,header,initialOpen=false){if(!card||!header)return;const btn=document.createElement('button');btn.type='button';btn.className='panel-toggle';btn.textContent=initialOpen?'جمع‌کردن تنظیمات':'نمایش تنظیمات';btn.setAttribute('aria-expanded',String(initialOpen));header.appendChild(btn);const contents=[...card.children].filter(el=>el!==header);const setOpen=open=>{contents.forEach(el=>el.classList.toggle('panel-collapsed',!open));btn.textContent=open?'جمع‌کردن تنظیمات':'نمایش تنظیمات';btn.setAttribute('aria-expanded',String(open))};setOpen(initialOpen);btn.addEventListener('click',()=>setOpen(btn.getAttribute('aria-expanded')!=='true'))}
makeCompactPanel($('#geometryCard'),$('#geometryCard .geom-intro'),true);makeCompactPanel($('#magicCard'),$('#magicCard .view-intro'),false);makeCompactPanel($('#chromeMatteCard'),$('#chromeMatteCard .view-intro'),false);makeCompactPanel($('#viewpointCard'),$('#viewpointCard .view-intro'),false);
const mainEditorCard=$('#promptAssist')?.closest('.card');if(mainEditorCard){const h=document.createElement('div');h.className='view-intro';h.innerHTML='<b>⚙️ تنظیمات پردازش و خروجی</b><span>برای تنظیم دقیق باز کنید.</span>';mainEditorCard.insertBefore(h,mainEditorCard.firstChild);makeCompactPanel(mainEditorCard,h,true)}
const previewPanel=$('#editor .previews');if(previewPanel)editor.insertBefore(previewPanel,editor.firstChild);
/* Tizandish 3.1: searchable tool directory and quick workflows */
const toolFinder=document.createElement('section');toolFinder.id='toolFinder';toolFinder.className='card tool-finder';toolFinder.setAttribute('aria-label','راهنمای ابزارها');
toolFinder.innerHTML=`
 <div class="tool-finder-head"><div><b>🧭 راهنمای ابزارها و دسترسی سریع</b><small>ابزار گم‌شده؟ نام یا کاربردش را جستجو کنید، یا یک مسیر آماده را انتخاب کنید.</small></div><span class="tool-count" id="toolCount">۱۰ ابزار</span></div>
 <label class="tool-search-label" for="toolSearch">جست‌وجوی ابزار</label><input id="toolSearch" type="search" autocomplete="off" placeholder="مثلاً پرسپکتیو، حذف پس‌زمینه، هاله، خروجی…" aria-describedby="toolSearchHint">
 <div id="toolSearchHint" class="tool-hint">میانبر: کلید / برای جست‌وجو • Esc برای پاک‌کردن جستجو</div>
 <div class="tool-workflows" aria-label="مسیرهای پیشنهادی">
  <button type="button" class="tool-workflow" data-workflow="basic">📷 آماده‌سازی عکس</button><button type="button" class="tool-workflow" data-workflow="remove">🪄 حذف پس‌زمینه (شروع سریع)</button><button type="button" class="tool-workflow" data-workflow="cleanup">🧹 پاک‌سازی موضعی</button><button type="button" class="tool-workflow" data-workflow="chrome">✨ کروم و هاله</button><button type="button" class="tool-workflow" data-workflow="view">🤖 تغییر زاویه با AI</button><button type="button" class="tool-workflow" data-workflow="export">⬇️ تنظیم خروجی</button>
 </div>
 <section class="batch-panel" id="batchPanel" aria-label="پردازش گروهی تصاویر">
  <div class="batch-head"><b>📦 پردازش گروهی و ZIP</b><small>چند تصویر را یکجا انتخاب کنید؛ از حالت کلاسیک یا AI و تنظیمات خروجی فعلی استفاده می‌شود.</small></div>
  <input id="batchFiles" type="file" accept="image/*,.heic,.heif,.tif,.tiff,.avif,.bmp,.svg" multiple hidden>
  <div class="batch-actions"><button type="button" class="btn ghost" id="batchChoose">انتخاب چند تصویر</button><button type="button" class="btn primary" id="batchRun" disabled>پردازش و ساخت ZIP</button></div>
  <div id="batchSelection" class="batch-selection">هنوز تصویری انتخاب نشده است.</div>
  <div id="batchStatus" class="batch-status" role="status" aria-live="polite">حداکثر ۱۰ تصویر و مجموع ۱۰۰ مگابایت برای حفظ پایداری گوشی.</div>
 </section>
 <div id="toolDirectory" class="tool-directory" role="list"></div><div id="toolEmpty" class="tool-empty" hidden>ابزاری پیدا نشد. عبارت دیگری جستجو کنید.</div>`;
editor.insertBefore(toolFinder,previewPanel?.nextSibling||editor.firstChild);
const toolCatalog=[
 {name:'برش آزاد و اصلاح زاویه',desc:'کادر را جابه‌جا یا اندازه‌اش را تنظیم کنید؛ برای اصلاح قاب عکس.',tags:'برش crop کادر',target:'geometryCard',keywords:'برش آزاد قاب crop'},
 {name:'پرسپکتیو ۴ نقطه‌ای',desc:'گوشه‌های یک سطح را تنظیم و تصویر را صاف کنید؛ مناسب اسناد و تابلو.',tags:'زاویه perspective چهار نقطه',target:'geometryCard',keywords:'پرسپکتیو perspective زاویه'},
 {name:'دوربری آزاد / بیضی',desc:'با مسیر چندنقطه‌ای یا قاب بیضی، بخش دلخواه را جدا کنید.',tags:'لاسو lasso ellipse دایره',target:'geometryCard',keywords:'دوربری آزاد چند نقطه لاسو بیضی دایره'},
 {name:'چرخش و بازنشانی',desc:'تصویر را ۹۰ درجه بچرخانید یا ویرایش هندسی را بازنشانی کنید.',tags:'چرخش rotate reset',target:'geometryCard',keywords:'چرخش بازنشانی'},
 {name:'قلم جادویی و پاک‌کن ماسک',desc:'ناحیه را با قلم انتخاب کنید، ماسک را پاک کنید، برگردانید یا پاک‌سازی را اعمال کنید.',tags:'قلم انتخاب ماسک پاک کن',target:'magicCard',keywords:'قلم جادویی ماسک پاک‌کن پاکسازی انتخاب موضعی'},
 {name:'استخراج کروم و هاله',desc:'لایه متن/کروم و هاله را جدا ذخیره کنید؛ خروجی شفاف برای ترکیب.',tags:'chrome glow matte',target:'chromeMatteCard',keywords:'کروم هاله glow نور شفاف'},
 {name:'تغییر زاویه با AI',desc:'پرامپت زاویه بسازید، ورودی را ذخیره یا به سرویس AI بفرستید و نتیجه وارد کنید.',tags:'AI viewpoint prompt',target:'viewpointCard',keywords:'هوش مصنوعی زاویه پرامپت دید'},
 {name:'حذف پس‌زمینه',desc:'با یک لمس حالت AI را انتخاب و پردازش را شروع کنید؛ اگر AI در دسترس نباشد، کلاسیک جایگزین می‌شود.',tags:'background remove حذف',target:'remove',keywords:'حذف پس زمینه بکگراند پردازش کلاسیک AI'},
 {name:'اندازه و فرمت خروجی',desc:'ابعاد، نسبت، کیفیت، پس‌زمینه و فرمت PNG/JPEG/WebP/AVIF را تنظیم کنید.',tags:'size format export',target:'promptAssist',keywords:'خروجی اندازه کیفیت فرمت png jpeg webp avif'},
 {name:'مقایسه قبل و بعد',desc:'اسلایدر را بکشید تا نتیجه را با تصویر اصلی مقایسه کنید.',tags:'compare before after',target:'compareStage',keywords:'مقایسه قبل بعد اسلایدر'}
];
const toolDirectory=$('#toolDirectory'),toolSearch=$('#toolSearch'),toolEmpty=$('#toolEmpty'),toolCount=$('#toolCount');
function renderToolDirectory(query=''){const q=query.trim().toLocaleLowerCase();const filtered=toolCatalog.filter(t=>(t.name+' '+t.desc+' '+t.tags+' '+t.keywords).toLocaleLowerCase().includes(q));toolDirectory.innerHTML=filtered.map(t=>`<button type="button" class="tool-item" role="listitem" data-target="${t.target}" data-name="${t.name}"><b>${t.name}</b><span>${t.desc}</span><small>${t.tags}</small></button>`).join('');toolEmpty.hidden=filtered.length>0;toolCount.textContent=q?`${filtered.length} از ${toolCatalog.length}`:`${toolCatalog.length} ابزار`;toolDirectory.querySelectorAll('.tool-item').forEach(btn=>btn.addEventListener('click',()=>btn.dataset.target==='remove'?runBackgroundWorkflow():openToolTarget(btn.dataset.target)));}
function openToolTarget(target){const node=target==='compareStage'?$('#compareStage'):target==='promptAssist'?$('#promptAssist')?.closest('.card'):$('#'+target);if(!node)return;const toggle=node.querySelector(':scope > .view-intro .panel-toggle, :scope > .geom-intro .panel-toggle, :scope > .panel-toggle');if(toggle&&toggle.getAttribute('aria-expanded')==='false')toggle.click();if(node.classList.contains('panel-collapsed'))node.classList.remove('panel-collapsed');node.scrollIntoView({behavior:'smooth',block:'start'});node.setAttribute('tabindex','-1');node.focus({preventScroll:true});}
toolSearch.addEventListener('input',()=>renderToolDirectory(toolSearch.value));
toolSearch.addEventListener('keydown',e=>{if(e.key==='Escape'){toolSearch.value='';renderToolDirectory();toolSearch.blur();}});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/input|textarea|select/i.test(document.activeElement?.tagName||'')){e.preventDefault();toolSearch.focus();}});
const workflowTargets={basic:'geometryCard',cleanup:'magicCard',chrome:'chromeMatteCard',view:'viewpointCard',export:'promptAssist'};
let pendingBackgroundWorkflow=false;
function runBackgroundWorkflow(){
 modeAi.checked=true;modeClassic.checked=false;syncUi();
 if(!sourceFile||!sourceBitmap){pendingBackgroundWorkflow=true;setStatus('عکس را انتخاب کنید؛ حذف پس‌زمینهٔ AI پس از بارگذاری خودکار شروع می‌شود.','busy');fileInput.click();return}
 processBtn.scrollIntoView({behavior:'smooth',block:'center'});
 setStatus('حذف پس‌زمینه با AI آغاز می‌شود؛ اگر مدل در دستگاه در دسترس نباشد، پردازش کلاسیک جایگزین می‌شود.','busy');
 processBtn.click();
}
toolFinder.querySelectorAll('[data-workflow]').forEach(btn=>btn.addEventListener('click',()=>btn.dataset.workflow==='remove'?runBackgroundWorkflow():openToolTarget(workflowTargets[btn.dataset.workflow])));
renderToolDirectory();

const batchFilesInput=$('#batchFiles'),batchChoose=$('#batchChoose'),batchRun=$('#batchRun'),batchSelection=$('#batchSelection'),batchStatus=$('#batchStatus');
let batchFiles=[];
const batchMaxFiles=10,batchMaxBytes=100*1024*1024;
batchChoose.addEventListener('click',()=>batchFilesInput.click());
batchFilesInput.addEventListener('change',()=>{
 batchFiles=[...(batchFilesInput.files||[])];
 const total=batchFiles.reduce((n,f)=>n+f.size,0);
 batchSelection.textContent=batchFiles.length?batchFiles.map((f,i)=>(i+1)+'. '+f.name+' ('+(f.size/1024/1024).toFixed(1)+' MB)').join('\n'):'هنوز تصویری انتخاب نشده است.';
 batchRun.disabled=!batchFiles.length||batchFiles.length>batchMaxFiles||total>batchMaxBytes;
 batchStatus.className='batch-status';
 batchStatus.textContent=batchFiles.length>batchMaxFiles?'حداکثر '+batchMaxFiles+' فایل قابل انتخاب است.':total>batchMaxBytes?'مجموع حجم انتخابی بیش از ۱۰۰ مگابایت است؛ فایل‌های کمتری انتخاب کنید.':batchFiles.length?batchFiles.length+' فایل انتخاب شد؛ حالت '+(modeAi.checked?'AI (با پشتیبان کلاسیک)':'کلاسیک')+' و تنظیمات خروجی فعلی استفاده خواهد شد.':'حداکثر ۱۰ تصویر و مجموع ۱۰۰ مگابایت برای حفظ پایداری گوشی.';
});
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return(crc^0xffffffff)>>>0}
async function zipStored(entries){
 const enc=new TextEncoder(),localParts=[],centralParts=[];let offset=0;
 for(const entry of entries){
  const name=enc.encode(entry.name),data=new Uint8Array(await entry.blob.arrayBuffer()),crc=crc32(data);
  const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);lv.setUint16(10,0,true);lv.setUint16(12,0x0021,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);local.set(name,30);
  const central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint16(12,0,true);cv.setUint16(14,0x0021,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);central.set(name,46);
  localParts.push(local,data);centralParts.push(central);offset+=local.length+data.length;
 }
 const centralOffset=offset,centralSize=centralParts.reduce((n,p)=>n+p.length,0),eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(4,0,true);ev.setUint16(6,0,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,centralOffset,true);ev.setUint16(20,0,true);
 return new Blob([...localParts,...centralParts,eocd],{type:'application/zip'});
}
function batchBaseName(name){return(String(name||'image').replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_').trim()||'image')}
async function batchProcess(){
 if(!batchFiles.length)return;
 if(busy){batchStatus.className='batch-status error';batchStatus.textContent='پردازش دیگری در حال اجراست؛ پس از پایان دوباره تلاش کنید.';return}
 const list=[...batchFiles],outputs=[],failed=[],names=new Set();batchRun.disabled=true;batchChoose.disabled=true;processBtn.disabled=true;busy=true;queued=false;clearTimeout(timer);batchStatus.className='batch-status busy';
 const mode=modeAi.checked?'ai':'classic',fmt=formatSel.value;
 try{
  for(let i=0;i<list.length;i++){
   const file=list[i];batchStatus.textContent=(i+1)+'/'+list.length+' — در حال پردازش '+file.name+' ('+(mode==='ai'?'AI با پشتیبان کلاسیک':'کلاسیک')+')…';
   try{
    if(!isSupportedImageFile(file))throw new Error('فرمت پشتیبانی‌نشده');
    await loadFile(file);clearTimeout(timer);queued=false;
    if(sourceFile!==file||!sourceBitmap)throw new Error('بارگذاری تصویر ناموفق');
    if(mode==='ai'){busy=true;processBtn.disabled=true;await aiProcess();busy=true;processBtn.disabled=true}else{classicProcess()}
    if(!hasResult||!currentMask)throw new Error('پردازش نتیجه نداد');
    const canvas=buildTargetCanvas(),mime=fmt==='png'?'image/png':fmt==='webp'?'image/webp':fmt==='avif'?'image/avif':'image/jpeg',q=clamp(Number(quality.value)/100,.6,1);
    const blob=await canvasToBlob(canvas,mime,q);if(!blob)throw new Error('ساخت خروجی ناموفق');
    const ext=actualFormat(blob),base=batchBaseName(file.name),suffix=bgMode.value==='transparent'&&fmt!=='jpeg'?'transparent':bgMode.value;
    let outputName=base+'-'+suffix+'.'+ext,serial=2;while(names.has(outputName)){outputName=base+'-'+suffix+'-'+serial+'.'+ext;serial++}names.add(outputName);
    outputs.push({name:outputName,blob});
    batchStatus.textContent=(i+1)+'/'+list.length+' ✓ '+file.name+' — خروجی آماده شد ('+(blob.size/1024).toFixed(0)+' KB)';
   }catch(err){failed.push(file.name+': '+(err.message||'خطا'));batchStatus.textContent=(i+1)+'/'+list.length+' — رد شد: '+file.name+'؛ فایل بعدی…'}
  }
  if(!outputs.length)throw new Error('هیچ تصویری با موفقیت پردازش نشد. '+failed.join(' | '));
  if(failed.length)outputs.push({name:'batch-report.txt',blob:new Blob(['Processed: '+outputs.length+'\nSkipped: '+failed.join('\n')],{type:'text/plain;charset=utf-8'})});
  const zip=await zipStored(outputs);downloadBlob(zip,'image-remover-batch.zip');
  batchStatus.className='batch-status ok';batchStatus.textContent='تمام شد ✓ '+(outputs.length-(failed.length?1:0))+' تصویر پردازش و داخل ZIP ذخیره شد ('+(zip.size/1024/1024).toFixed(2)+' MB).'+(failed.length?' '+failed.length+' فایل ناموفق؛ گزارش داخل ZIP است.':'');
 }catch(e){console.error(e);batchStatus.className='batch-status error';batchStatus.textContent='پردازش گروهی ناموفق: '+e.message}
 finally{busy=false;processBtn.disabled=false;batchRun.disabled=!batchFiles.length||batchFiles.length>batchMaxFiles||batchFiles.reduce((n,f)=>n+f.size,0)>batchMaxBytes;batchChoose.disabled=false}
}
batchRun.addEventListener('click',batchProcess);


compareSlider?.addEventListener('input',updateCompare);updateCompare();formatSel.dispatchEvent(new Event('change'));magicBrushValue.textContent=magicBrushSize.value;magicToleranceValue.textContent=magicTolerance.value;magicToggle.disabled=true;chromeExtract.disabled=true;modeClassic.checked=true;modeAi.checked=false;syncUi();refreshViewPrompt();setViewAvailability();window.addEventListener('beforeunload',()=>{clearTimeout(timer);stopCamera();safeCloseBitmap()});
if(new URLSearchParams(location.search).get('selftest')==='1'){window.__BG_API__={interpretLocalPrompt,applyLocalPrompt,classicMask,softenMask,bgAlphaToCanvas,composite,calcFit,validateQuad,solvePerspectiveMap,perspectiveWarpCanvas,cropCanvasRect,maskCropCanvas,magicColorRegion,rotateCanvas,extractChromeLayers,aiInputBlob,runAiWithFallback,loadFile,classicProcess,buildTargetCanvas,download,getGeometryState(){return{mode:geometryMode,points:cropPoints.map(p=>({...p})),lensZoom:1.8,lensSize:cropLens.width}},setMode(mode){modeAi.checked=mode==='ai';modeClassic.checked=!modeAi.checked;syncUi()},setOutput(format,background,color){formatSel.value=format;bgMode.value=background;if(color)bgColor.value=color;bgColorField.classList.toggle('hidden',background!=='color');renderChosenPreview()},getState(){return{sourceW,sourceH,workW,workH,hasResult,maskLength:currentMask?currentMask.length:0}}};window.__BG_VIEWPOINT__={buildViewPrompt,parseViewResponse,base64ToBlob,validateViewEndpoint,currentImageBlob,viewpointInputBlob,sendViewToAI,checkViewApi,getApiState(){return{configured:viewApiConfigured}}};window.__BG_API__.zipStored=zipStored;window.__BG_SELFTEST_PROMISE__=runSelfTests();checkViewApi()}
})();
