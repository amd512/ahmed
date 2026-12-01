const select = document.getElementById('firmware');
const firmwareResult = document.getElementById('firmware-result');
const firmwareDetails = document.getElementById('firmware-details');
const offlineResult = document.getElementById('offline-result');
const catalogPath = './data/firmware.json';
const coreFiles = ['./','./index.html','./style.css','./app.js','./sw.js','./manifest.webmanifest',catalogPath];
let firmwareCatalog = null;

function renderFirmwareDetails(item) {
  if (!item) {
    firmwareDetails.textContent = '';
    return;
  }
  firmwareDetails.innerHTML = '';
  const rows = [
    ['حالة التحقق', 'بانتظار التحقق'],
    ['ملف الاستغلال', item.exploit ? 'مسجل في بيانات المشروع' : 'غير مضاف'],
    ['الحمولات', item.payloads && item.payloads.length ? item.payloads.length + ' ملف/ملفات مسجلة' : 'لا توجد حمـولات مسجلة'],
    ['جاهزية العمل دون إنترنت', item.offline_ready ? 'مسجل كجاهز — يحتاج اختباراً فعلياً' : 'غير جاهز']
  ];
  for (const [label,value] of rows) {
    const row=document.createElement('div');
    row.className='detail-row';
    const name=document.createElement('span');
    const result=document.createElement('strong');
    name.textContent=label;
    result.textContent=value;
    row.append(name,result);
    firmwareDetails.append(row);
  }
  const note=document.createElement('p');
  note.className='detail-note';
  note.textContent=item.notes || 'لا توجد ملاحظات.';
  firmwareDetails.append(note);
}

async function loadFirmwareCatalog() {
  try {
    const response=await fetch(catalogPath,{cache:'no-store'});
    if(!response.ok) throw new Error('catalog unavailable');
    firmwareCatalog=await response.json();
    if(!Array.isArray(firmwareCatalog.firmware_versions)) throw new Error('invalid catalog');
    select.replaceChildren(new Option('اختر إصدار النظام',''));
    for(const item of firmwareCatalog.firmware_versions) {
      select.add(new Option(item.version,item.version));
    }
    select.disabled=false;
    document.getElementById('check-button').disabled=false;
    const saved=localStorage.getItem('amdps4-firmware');
    if(saved && firmwareCatalog.firmware_versions.some(item=>item.version===saved)) select.value=saved;
    if(select.value) showSelectedFirmware();
    else firmwareResult.textContent='تم تحميل سجل الإصدارات. اختر إصدار جهازك لعرض بياناته.';
  } catch(error) {
    select.replaceChildren(new Option('تعذر تحميل سجل الإصدارات',''));
    firmwareResult.textContent='تعذر تحميل سجل الإصدارات. تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.';
  }
}

function showSelectedFirmware() {
  const version=select.value;
  if(!version || !firmwareCatalog) {
    firmwareResult.textContent='يرجى اختيار إصدار النظام أولاً.';
    renderFirmwareDetails(null);
    return;
  }
  const item=firmwareCatalog.firmware_versions.find(entry=>entry.version===version);
  if(!item) return;
  localStorage.setItem('amdps4-firmware',version);
  firmwareResult.textContent='الإصدار '+version+' موجود في سجل المشروع، لكن التوافق لم يتم التحقق منه ولا توجد ملفات تشغيل معتمدة له حالياً.';
  renderFirmwareDetails(item);
}

document.getElementById('check-button').addEventListener('click',showSelectedFirmware);
select.addEventListener('change',showSelectedFirmware);

async function checkLocalFiles() {
  if(!('caches' in window)) {
    offlineResult.textContent='المتصفح لا يدعم فحص التخزين المحلي عبر Cache API.';
    return;
  }
  try {
    const cache=await caches.open('amd-ps4-shell-v2');
    const missing=[];
    for(const file of coreFiles) {
      const response=await cache.match(new URL(file,document.baseURI).href);
      if(!response) missing.push(file);
    }
    offlineResult.textContent=missing.length===0
      ? 'ملفات الواجهة وسجل الإصدارات موجودة في التخزين المحلي. افصل الإنترنت واختبر فتح الصفحة للتأكد عملياً.'
      : 'لم يكتمل التخزين المحلي. الملفات الناقصة: '+missing.join('، ');
  } catch(error) {
    offlineResult.textContent='تعذر فحص التخزين المحلي. أعد تحميل الصفحة وحاول مرة أخرى.';
  }
}

document.getElementById('check-offline').addEventListener('click',checkLocalFiles);
loadFirmwareCatalog();

if('serviceWorker' in navigator) {
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{
    offlineResult.textContent='تعذر تسجيل خدمة التخزين المحلي في هذا المتصفح.';
  }));
}