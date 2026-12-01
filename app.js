const select = document.getElementById('firmware');
const firmwareResult = document.getElementById('firmware-result');
const offlineResult = document.getElementById('offline-result');

const coreFiles = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest'
];

if (select) {
  const savedFirmware = localStorage.getItem('amdps4-firmware');
  if (savedFirmware && [...select.options].some(option => option.value === savedFirmware || option.textContent === savedFirmware)) {
    select.value = savedFirmware;
  }

  document.getElementById('check-button').addEventListener('click', () => {
    if (!select.value) {
      firmwareResult.textContent = 'يرجى اختيار إصدار النظام أولاً.';
      return;
    }
    localStorage.setItem('amdps4-firmware', select.value);
    firmwareResult.textContent =
      'الإصدار ' + select.value +
      ' محفوظ ضمن قائمة المشروع فقط. حالة التوافق: غير متحقق منها. لا توجد حالياً ملفات تشغيل معتمدة لهذا الإصدار.';
  });
}

async function checkLocalFiles() {
  if (!('caches' in window)) {
    offlineResult.textContent = 'المتصفح لا يدعم فحص التخزين المحلي عبر Cache API.';
    return;
  }

  try {
    const cacheNames = await caches.keys();
    const cache = await caches.open('amd-ps4-shell-v1');
    const missing = [];

    for (const file of coreFiles) {
      const response = await cache.match(new URL(file, document.baseURI).href);
      if (!response) missing.push(file);
    }

    if (missing.length === 0) {
      offlineResult.textContent = navigator.onLine
        ? 'ملفات الواجهة الأساسية موجودة في التخزين المحلي. افصل الإنترنت واختبر فتح الصفحة للتأكد عملياً.'
        : 'ملفات الواجهة الأساسية موجودة محلياً، والاتصال بالإنترنت غير متاح حالياً.';
    } else {
      offlineResult.textContent = 'لم يكتمل تخزين ملفات الواجهة بعد. الملفات الناقصة: ' + missing.join('، ');
    }

    if (cacheNames.length === 0) {
      offlineResult.textContent = 'لم يتم إنشاء تخزين محلي بعد. افتح الصفحة مع الإنترنت وانتظر اكتمال التحميل ثم أعد الفحص.';
    }
  } catch (error) {
    offlineResult.textContent = 'تعذر فحص التخزين المحلي. أعد تحميل الصفحة وحاول مرة أخرى.';
  }
}

const offlineButton = document.getElementById('check-offline');
if (offlineButton) offlineButton.addEventListener('click', checkLocalFiles);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      if (offlineResult) offlineResult.textContent = 'تعذر تسجيل خدمة التخزين المحلي في هذا المتصفح.';
    });
  });
}