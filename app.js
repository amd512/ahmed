'use strict';
const CACHE_NAME='amd-ps4-shell-v14';
const select=document.getElementById('firmware');
const firmwareSearch=document.getElementById('firmware-search');
const firmwareCount=document.getElementById('firmware-count');
const firmwareResult=document.getElementById('firmware-result');
const firmwareDetails=document.getElementById('firmware-details');
const offlineResult=document.getElementById('offline-result');
const siteStatus=document.getElementById('site-status');
const catalogPath='./data/firmware.json';
const toolsPath='./data/tools.json';
const coreFiles=['./','./index.html','./style.css','./app.js','./sw.js','./manifest.webmanifest','./guide-11.00.html','./404.html',catalogPath,toolsPath];
let firmwareCatalog=null;
let toolsCatalog=null;
let activeToolFilter='all';

const firmwareLabels={
 verified:'تم التحقق من المصدر',
 unsupported:'غير مدعوم وفق البيانات الحالية',
 pending_verification:'بانتظار التحقق'
};
function setSiteStatus(message,kind='pending'){
 siteStatus.replaceChildren();
 const dot=document.createElement('i');
 dot.className=kind==='ok'?'dot-ok':kind==='error'?'dot-error':'';
 siteStatus.append(dot,document.createTextNode(message));
}
function getGoldhenCompatibility(version){
 const official=toolsCatalog?.tools?.find(item=>item.id==='goldhen');
 if(!official)return 'بيانات GoldHEN لم تُحمّل بعد';
 return Array.isArray(official.firmware)&&official.firmware.includes(version)
  ?'الإصدار مدرج ضمن قائمة التوافق المنشورة لـ GoldHEN الرسمي'
  :'الإصدار غير مدرج في قائمة التوافق المنشورة لـ GoldHEN الرسمي؛ هذا لا يثبت استحالة وجود دعم آخر';
}
function renderFirmwareDetails(item){
 firmwareDetails.replaceChildren();
 if(!item)return;
 const rows=[
  ['حالة التحقق',firmwareLabels[item.status]||'غير مصنف'],
  ['توافق GoldHEN الرسمي',getGoldhenCompatibility(item.version)],
  ['سلسلة الهوست الخارجي',item.host_chain||'لا توجد سلسلة مدرجة'],
  ['مرجع السلسلة',item.host_source||'لا توجد سلسلة موثقة لهذا الإصدار'],
  ['ملاحظة الاختبار',item.host_test_claim||'لا توجد نتيجة اختبار محلي'],
  ['مسار استغلال مسجل',item.exploit?'نعم':'لا'],
  ['حمولات مسجلة',Array.isArray(item.payloads)&&item.payloads.length?String(item.payloads.length):'لا توجد'],
  ['تخزين محلي جاهز',item.offline_ready?'مذكور في السجل — يحتاج اختباراً فعلياً':'غير جاهز']
 ];
 for(const [label,value] of rows){
  const row=document.createElement('div');row.className='detail-row';
  const name=document.createElement('span');name.textContent=label;
  const result=document.createElement('strong');result.textContent=value;
  row.append(name,result);firmwareDetails.append(row);
 }
 const note=document.createElement('p');note.className='detail-note';
 note.textContent=item.notes||'لا توجد ملاحظات إضافية.';firmwareDetails.append(note);
 if(item.host_source_url){const source=document.createElement('a');source.className='source-link';source.href=item.host_source_url;source.target='_blank';source.rel='noopener noreferrer';source.textContent='مراجعة جدول التوافق في المصدر الأصلي';firmwareDetails.append(source);}
}
async function loadFirmwareCatalog(){
 try{
  const response=await fetch(catalogPath,{cache:'no-cache'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data.firmware_versions))throw new Error('invalid firmware catalog');
  firmwareCatalog=data;
  populateFirmwareOptions();
  select.disabled=false;firmwareSearch.disabled=false;document.getElementById('check-button').disabled=false;
  const linked=new URLSearchParams(location.search).get('fw');
  let saved=linked;
  if(!saved){try{saved=localStorage.getItem('amdps4-firmware');}catch(error){}}
  if(saved&&data.firmware_versions.some(item=>item.version===saved))select.value=saved;
  if(select.value)showSelectedFirmware();
  else firmwareResult.textContent='تم تحميل '+data.firmware_versions.length+' إصداراً في السجل. اختر إصدار جهازك.';
  setSiteStatus('السجل جاهز','ok');
 }catch(error){
  select.replaceChildren(new Option('تعذر تحميل سجل الإصدارات',''));
  firmwareResult.textContent='تعذر تحميل سجل الإصدارات. تحقق من اتصالك أو أعد تحديث الصفحة.';
  setSiteStatus('تعذر تحميل البيانات','error');
 }
}
function populateFirmwareOptions(){
 const query=firmwareSearch.value.trim().toLocaleLowerCase();
 const current=select.value;
 const items=firmwareCatalog.firmware_versions.filter(item=>item.version.toLocaleLowerCase().includes(query));
 select.replaceChildren(new Option(items.length?'اختر إصدار النظام':'لا توجد نتائج مطابقة',''));
 for(const item of items)select.add(new Option(item.version,item.version));
 if(current&&items.some(item=>item.version===current))select.value=current;
 firmwareCount.textContent='عرض '+items.length+' من أصل '+firmwareCatalog.firmware_versions.length+' إصداراً';
}
function updateHostLaunch(item){
 const anchor=document.getElementById('open-host');
 const info=document.getElementById('host-launch-info');
 if(!anchor||!info)return;
 anchor.href='https://webkitty.arabpixel.net/';
 if(!item){
  anchor.textContent='فتح WebKitty على PS4';
  info.textContent='اختر إصدار النظام أولاً لعرض السلسلة المسجلة في دليل Amd.Ps4.';
  return;
 }
 anchor.textContent='فتح WebKitty — Firmware '+item.version;
 const chain=item.host_chain||'لا توجد سلسلة موثقة لهذا الإصدار في سجل Amd.Ps4.';
 info.textContent='Firmware '+item.version+' · '+chain+' · التوافق منقول من جدول WebKitty الأصلي، ولم يجرِ اختبار مستقل على جهازك.';
}
function showSelectedFirmware(){
 const version=select.value;
 if(!version||!firmwareCatalog){firmwareResult.textContent='يرجى اختيار إصدار النظام أولاً.';renderFirmwareDetails(null);return;}
 const item=firmwareCatalog.firmware_versions.find(entry=>entry.version===version);
 if(!item)return;
 try{localStorage.setItem('amdps4-firmware',version);}catch(error){}
 const url=new URL(location.href);url.searchParams.set('fw',version);history.replaceState(null,'',url);
 const label=firmwareLabels[item.status]||'حالة غير مصنفة';
 firmwareResult.textContent='النظام '+version+': '+label+'. هذه حالة السجل وليست اختباراً مباشراً لجهازك.';
 renderFirmwareDetails(item);
 updateHostLaunch(item);
 renderTools(activeToolFilter);
}
firmwareSearch.addEventListener('input',populateFirmwareOptions);
document.getElementById('check-button').addEventListener('click',showSelectedFirmware);
select.addEventListener('change',showSelectedFirmware);

function statusLabel(status){
 const labels={
  official_source:'مصدر رسمي — تحقق من النسخة',
  integrated_goldhen:'ميزة ضمن GoldHEN',
  legacy_verify:'مشروع قديم/تطويري',
  external_project:'مشروع خارجي',
  source_pending:'المصدر قيد التحقق'
 };
 return labels[status]||'قيد التحقق';
}
function renderTools(filter='all'){
 activeToolFilter=filter;
 const list=document.getElementById('tools-list');list.replaceChildren();
 if(!toolsCatalog){list.textContent='تعذر تحميل دليل الأدوات.';return;}
 const selected=select.value;
 const compatibleOnly=document.getElementById('compatible-only').checked;
 const query=document.getElementById('tools-search').value.trim().toLocaleLowerCase();
 const items=toolsCatalog.tools.filter(item=>{
  const text=[item.name,item.category,item.description,item.note].join(' ').toLocaleLowerCase();
  return (filter==='all'||item.category===filter)
   &&(!compatibleOnly||(selected&&Array.isArray(item.firmware)&&item.firmware.includes(selected)))
   &&(!query||text.includes(query));
 });
 document.getElementById('tools-count').textContent=items.length+' أداة';
 if(items.length===0){
  list.textContent=compatibleOnly?'لا توجد أداة في السجل تذكر هذا الإصدار صراحةً؛ لا تستنتج من ذلك عدم وجود دعم.':'لا توجد نتائج مطابقة.';
  return;
 }
 for(const item of items){
  const card=document.createElement('article');card.className='tool-card';
  const head=document.createElement('div');head.className='tool-head';
  const title=document.createElement('h3');title.textContent=item.name;
  const badge=document.createElement('span');badge.className='tool-status';badge.textContent=statusLabel(item.status);
  head.append(title,badge);
  const category=document.createElement('p');category.className='tool-category';category.textContent=item.category;
  const description=document.createElement('p');description.textContent=item.description;
  const note=document.createElement('p');note.className='detail-note';note.textContent=item.note||'راجع المصدر الأصلي قبل الاستخدام.';
  card.append(head,category,description,note);
  if(Array.isArray(item.firmware)&&item.firmware.length){
   const versions=document.createElement('p');versions.className='tool-versions';
   versions.textContent='إصدارات مذكورة في بيانات المصدر: '+item.firmware.join('، ');card.append(versions);
  }
  if(item.release_url){
   const rel=document.createElement('a');rel.className='source-link';rel.href=item.release_url;rel.target='_blank';rel.rel='noopener noreferrer';
   rel.textContent='إصدارات المشروع المجتمعي';card.append(rel);
  }
  if(item.official_releases){
   const official=document.createElement('a');official.className='source-link';official.href=item.official_releases;official.target='_blank';official.rel='noopener noreferrer';
   official.textContent='إصدارات المصدر الرسمي';card.append(official);
  }
  if(item.url){
   const link=document.createElement('a');link.className='source-link';link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
   link.textContent='فتح مستودع المطور';card.append(link);
  }else{
   const pending=document.createElement('span');pending.className='source-pending';pending.textContent='لم يعتمد رابط مصدر موثوق بعد';card.append(pending);
  }
  list.append(card);
 }
}
async function loadToolsCatalog(){
 const notice=document.getElementById('tools-notice');
 try{
  const response=await fetch(toolsPath,{cache:'no-cache'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  toolsCatalog=await response.json();
  if(!Array.isArray(toolsCatalog.tools))throw new Error('invalid tools catalog');
  renderTools();
  if(select.value)showSelectedFirmware();
  notice.textContent=toolsCatalog.notice||'تحقق من التوافق قبل الاستخدام.';
 }catch(error){
  document.getElementById('tools-list').textContent='تعذر تحميل دليل الأدوات. أعد تحميل الصفحة مع الإنترنت.';
  notice.textContent='تعذر قراءة ملف البيانات.';
 }
}
document.getElementById('compatible-only').addEventListener('change',()=>renderTools(activeToolFilter));
document.getElementById('tools-search').addEventListener('input',()=>renderTools(activeToolFilter));
document.getElementById('tool-filters').addEventListener('click',event=>{
 const button=event.target.closest('button[data-filter]');if(!button)return;
 document.querySelectorAll('.filter').forEach(item=>item.classList.toggle('active',item===button));
 renderTools(button.dataset.filter);
});
async function checkLocalFiles(){
 if(!('caches'in window)){offlineResult.textContent='هذا المتصفح لا يتيح Cache API؛ لا يمكن تأكيد التخزين المحلي من هنا.';return;}
 try{
  const cache=await caches.open(CACHE_NAME);const missing=[];
  for(const file of coreFiles){
   const url=new URL(file,document.baseURI).href;
   const response=await cache.match(url);
   if(!response||!response.ok)missing.push(file);
  }
  const controlled='serviceWorker'in navigator&&Boolean(navigator.serviceWorker.controller);
  if(missing.length){
   offlineResult.textContent='التخزين غير مكتمل. الملفات غير الموجودة أو غير الصالحة: '+missing.join('، ');
  }else if(!controlled){
   offlineResult.textContent='الملفات موجودة في التخزين، لكن هذه الصفحة ليست تحت تحكم Service Worker بعد. أعد تحميل الموقع مع الإنترنت ثم أعد الفحص قبل فصل الاتصال.';
  }else{
   offlineResult.textContent='نجح فحص ملفات الواجهة والسجلات، والصفحة تحت تحكم Service Worker. افصل الإنترنت وأعد فتح الموقع لإجراء اختبار Offline فعلي؛ هذا الفحص لا يختبر هوست WebKitty أو الحمولات.';
  }
 }catch(error){offlineResult.textContent='تعذر فحص التخزين المحلي. أعد تحميل الصفحة وحاول مرة أخرى.';}
}
document.getElementById('check-offline').addEventListener('click',checkLocalFiles);
document.getElementById('update-cache').addEventListener('click',async()=>{
 offlineResult.textContent='جارٍ طلب تحديث ملفات الموقع...';
 if(!('serviceWorker'in navigator)){offlineResult.textContent='هذا المتصفح لا يدعم تحديث Service Worker.';return;}
 try{
  const registration=await navigator.serviceWorker.register('./sw.js');
  await registration.update();
  offlineResult.textContent='تم طلب التحديث. أعد تحميل الصفحة بعد لحظات، ثم افحص الملفات المخزنة.';
 }catch(error){offlineResult.textContent='تعذر تحديث التخزين. تحقق من الاتصال ثم أعد المحاولة.';}
});
document.getElementById('start-button').addEventListener('click',()=>{
 const target=document.getElementById('firmware-search');
 target.scrollIntoView({behavior:'smooth',block:'center'});
 if(!target.disabled)target.focus();
 firmwareResult.textContent='افتح PS4: الإعدادات ← النظام ← معلومات النظام، ثم اختر رقم إصدار البرنامج نفسه من القائمة.';
});
loadFirmwareCatalog();
loadToolsCatalog();
if('serviceWorker'in navigator){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(registration=>{
  const active=Boolean(navigator.serviceWorker.controller);
  setSiteStatus(active?'التخزين المحلي يتحكم بالصفحة':'تم تسجيل التخزين — أعد تحميل الصفحة لتفعيله',active?'ok':'pending');
  navigator.serviceWorker.addEventListener('controllerchange',()=>setSiteStatus('التخزين المحلي يتحكم بالصفحة','ok'),{once:true});
 }).catch(()=>setSiteStatus('التخزين المحلي غير متاح','error')));
}else{
 setSiteStatus('التصفح متاح — التخزين غير مدعوم','pending');
}