const select=document.getElementById('firmware');
const firmwareResult=document.getElementById('firmware-result');
const firmwareDetails=document.getElementById('firmware-details');
const offlineResult=document.getElementById('offline-result');
const catalogPath='./data/firmware.json';
const toolsPath='./data/tools.json';
const coreFiles=['./','./index.html','./style.css','./app.js','./sw.js','./manifest.webmanifest',catalogPath,toolsPath];
let firmwareCatalog=null;
let toolsCatalog=null;
let activeToolFilter='all';

function renderFirmwareDetails(item){
  if(!item){firmwareDetails.textContent='';return;}
  firmwareDetails.replaceChildren();
  const rows=[['حالة التحقق',item.status==='verified'?'تم التحقق':item.status==='unsupported'?'غير مدعوم':'بانتظار التحقق من المصدر والجهاز'],['ملف الاستغلال',item.exploit?'مسجل في بيانات المشروع':'غير مضاف'],['الحمولات',item.payloads?.length?item.payloads.length+' ملف/ملفات مسجلة':'لا توجد حمولات مسجلة'],['العمل دون إنترنت',item.offline_ready?'مسجل كجاهز — يحتاج اختباراً فعلياً':'غير جاهز']];
  for(const [label,value] of rows){const row=document.createElement('div');row.className='detail-row';const name=document.createElement('span');const result=document.createElement('strong');name.textContent=label;result.textContent=value;row.append(name,result);firmwareDetails.append(row);}
  const note=document.createElement('p');note.className='detail-note';note.textContent=item.notes||'لا توجد ملاحظات.';firmwareDetails.append(note);
}
async function loadFirmwareCatalog(){
 try{
  const response=await fetch(catalogPath);if(!response.ok)throw new Error('catalog unavailable');
  firmwareCatalog=await response.json();if(!Array.isArray(firmwareCatalog.firmware_versions))throw new Error('invalid catalog');
  select.replaceChildren(new Option('اختر إصدار النظام',''));
  for(const item of firmwareCatalog.firmware_versions)select.add(new Option(item.version,item.version));
  select.disabled=false;document.getElementById('check-button').disabled=false;
  const saved=localStorage.getItem('amdps4-firmware');
  if(saved&&firmwareCatalog.firmware_versions.some(item=>item.version===saved))select.value=saved;
  if(select.value)showSelectedFirmware();else firmwareResult.textContent='تم تحميل سجل الإصدارات. اختر إصدار جهازك.';
 }catch(error){select.replaceChildren(new Option('تعذر تحميل سجل الإصدارات',''));firmwareResult.textContent='تعذر تحميل سجل الإصدارات. تحقق من اتصال الإنترنت ثم أعد التحميل.';}
}
function showSelectedFirmware(){
 const version=select.value;if(!version||!firmwareCatalog){firmwareResult.textContent='يرجى اختيار إصدار النظام أولاً.';renderFirmwareDetails(null);return;}
 const item=firmwareCatalog.firmware_versions.find(entry=>entry.version===version);if(!item)return;
 localStorage.setItem('amdps4-firmware',version);
 firmwareResult.textContent='الإصدار '+version+' موجود في سجل المشروع، لكن التوافق لم يتم التحقق منه ولا توجد ملفات تشغيل معتمدة له حالياً.';
 renderFirmwareDetails(item);
 renderTools(activeToolFilter);
}
document.getElementById('check-button').addEventListener('click',showSelectedFirmware);
select.addEventListener('change',showSelectedFirmware);

function statusLabel(status){
 const labels={official_source:'مصدر رسمي — يلزم مطابقة الإصدار',integrated_goldhen:'ميزة مدمجة في GoldHEN',legacy_verify:'مشروع قديم/تطويري — تحقق مطلوب',external_project:'مشروع خارجي — تحقق من ملفات جهازك',source_pending:'المصدر والنسخة قيد التحقق'};
 return labels[status]||'قيد التحقق';
}
function renderTools(filter='all'){
 activeToolFilter=filter;
 const list=document.getElementById('tools-list');list.replaceChildren();
 if(!toolsCatalog){list.textContent='تعذر تحميل دليل الأدوات.';return;}
 const selected=select.value;
 const compatibleOnly=document.getElementById('compatible-only')?.checked===true;
 const items=toolsCatalog.tools.filter(item=>(filter==='all'||item.category===filter)&&(!compatibleOnly||(selected&&item.firmware?.includes(selected))));
 if(items.length===0){list.textContent=compatibleOnly?'لا توجد أداة في السجل تذكر هذا الإصدار صراحةً. هذا لا يعني عدم وجود دعم؛ راجع المصادر الأصلية.':'لا توجد عناصر في هذا التصنيف.';return;}
 for(const item of items){
  const card=document.createElement('article');card.className='tool-card';
  const head=document.createElement('div');head.className='tool-head';
  const title=document.createElement('h3');title.textContent=item.name;
  const badge=document.createElement('span');badge.className='tool-status';badge.textContent=statusLabel(item.status);
  head.append(title,badge);
  const category=document.createElement('p');category.className='tool-category';category.textContent=item.category;
  const description=document.createElement('p');description.textContent=item.description;
  const note=document.createElement('p');note.className='detail-note';note.textContent=item.note;
  card.append(head,category,description,note);
  if(item.firmware?.length){const versions=document.createElement('p');versions.className='tool-versions';versions.textContent='إصدارات مذكورة في المصدر: '+item.firmware.join('، ');card.append(versions);}
  if(item.release_url){const rel=document.createElement('a');rel.className='source-link';rel.href=item.release_url;rel.target='_blank';rel.rel='noopener noreferrer';rel.textContent='إصدار GoldHEN التجريبي 2.4b18.14';card.append(rel);}\n  if(item.official_releases){const official=document.createElement('a');official.className='source-link';official.href=item.official_releases;official.target='_blank';official.rel='noopener noreferrer';official.textContent='صفحة إصدارات GitHub';card.append(official);}\n  if(item.url){const link=document.createElement('a');link.className='source-link';link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح مصدر المطور';card.append(link);}
  else{const pending=document.createElement('span');pending.className='source-pending';pending.textContent='لم يعتمد رابط المصدر بعد';card.append(pending);}
  list.append(card);
 }
}
async function loadToolsCatalog(){
 const notice=document.getElementById('tools-notice');
 try{
  const response=await fetch(toolsPath);if(!response.ok)throw new Error('tools unavailable');
  toolsCatalog=await response.json();renderTools();
  notice.textContent=toolsCatalog.notice||'تحقق من التوافق قبل الاستخدام.';
 }catch(error){document.getElementById('tools-list').textContent='تعذر تحميل دليل الأدوات. أعد تحميل الصفحة مع الإنترنت.';}
}
document.getElementById('compatible-only').addEventListener('change',()=>renderTools(activeToolFilter));
document.getElementById('tool-filters').addEventListener('click',event=>{
 const button=event.target.closest('button[data-filter]');if(!button)return;
 document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item===button));
 renderTools(button.dataset.filter);
});
async function checkLocalFiles(){
 if(!('caches'in window)){offlineResult.textContent='المتصفح لا يدعم فحص التخزين المحلي عبر Cache API.';return;}
 try{
  const cache=await caches.open('amd-ps4-shell-v5');const missing=[];
  for(const file of coreFiles)if(!await cache.match(new URL(file,document.baseURI).href))missing.push(file);
  offlineResult.textContent=missing.length===0?'ملفات الواجهة وسجلات الأدوات موجودة في التخزين المحلي. افصل الإنترنت واختبر فتح الصفحة للتأكد عملياً.':'لم يكتمل التخزين المحلي. الملفات الناقصة: '+missing.join('، ');
 }catch(error){offlineResult.textContent='تعذر فحص التخزين المحلي. أعد تحميل الصفحة وحاول مرة أخرى.';}
}
document.getElementById('check-offline').addEventListener('click',checkLocalFiles);
loadFirmwareCatalog();
loadToolsCatalog();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{offlineResult.textContent='تعذر تسجيل خدمة التخزين المحلي في هذا المتصفح.';}));