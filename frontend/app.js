const $ = (id) => document.getElementById(id);
const zipInput = $('zipInput');
const iconInput = $('iconInput');
const appNameInput = $('appName');
const packageNameInput = $('packageName');
const projectTypeInput = $('projectType');
const engineVersionInput = $('engineVersion');
const buildBtn = $('buildBtn');
const zipStats = $('zipStats');
const statusBox = $('statusBox');
const dropzone = $('dropzone');
let selectedZip = null;

function setStatus(message, type = '') {
  statusBox.className = `notice ${type}`.trim();
  statusBox.innerHTML = `<span class="notice-icon">${type === 'error' ? '!' : type === 'success' ? '✓' : 'i'}</span><span>${message}</span>`;
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function updateProjectHelp() {
  const type = projectTypeInput.value;
  $('engineField').classList.toggle('hidden', type !== 'godot');
  $('projectHelp').textContent = type === 'web' ? 'يجب أن يحتوي ZIP على index.html.' : type === 'godot' ? 'يجب أن يحتوي ZIP على project.godot.' : 'يجب أن يحتوي ZIP على Assets و ProjectSettings/ProjectVersion.txt.';
  if (selectedZip) inspectZip(selectedZip);
}
projectTypeInput.addEventListener('change', updateProjectHelp);

async function inspectZip(file) {
  selectedZip = null;
  buildBtn.disabled = true;
  zipStats.classList.add('hidden');
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.zip')) {
    setStatus('اختر ملفاً بامتداد ZIP.', 'error');
    return;
  }
  if (file.size > 100 * 1024 * 1024) {
    setStatus('حجم الملف أكبر من 100 MB. قلّل حجم المشروع قبل المتابعة.', 'error');
    return;
  }
  setStatus('يجري فحص ملفات المشروع محلياً...');
  try {
    if (!window.JSZip) throw new Error('تعذّر تحميل مكتبة فحص ZIP. تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.');
    const archive = await JSZip.loadAsync(file, {checkCRC32: true});
    const names = Object.keys(archive.files).filter(n => !archive.files[n].dir);
    const normalized = names.map(n => n.replace(/^\.\//, '').toLowerCase());
    const type = projectTypeInput.value;
    const topFolders = [...new Set(names.map(n => n.split('/')[0]).filter(Boolean))];
    const hasAtRootOrOneFolder = (fileName) => normalized.includes(fileName) || (topFolders.length === 1 && normalized.includes(`${topFolders[0].toLowerCase()}/${fileName}`));
    if (type === 'web' && !hasAtRootOrOneFolder('index.html')) throw new Error('لم نجد index.html داخل ZIP.');
    if (type === 'godot' && !hasAtRootOrOneFolder('project.godot')) throw new Error('لم نجد project.godot داخل ZIP.');
    if (type === 'unity' && (!normalized.some(n => n.endsWith('/projectsettings/projectversion.txt') || n === 'projectsettings/projectversion.txt') || !normalized.some(n => n === 'assets/' || n.startsWith('assets/')))) throw new Error('مشروع Unity يجب أن يحتوي Assets/ و ProjectSettings/ProjectVersion.txt.');
    const assetCount = names.filter(n => /\.(png|jpe?g|webp|svg|glb|gltf|obj|mp3|ogg|wav|js|css|wasm|json)$/i.test(n)).length;
    selectedZip = file;
    $('dropTitle').textContent = file.name;
    $('dropHint').textContent = 'تم فحص الملف بنجاح وهو جاهز لإعداد البناء';
    zipStats.innerHTML = `<b>✓ المشروع صالح</b><br>عدد الملفات: ${names.length} · ملفات الأصول والبرمجة: ${assetCount} · الحجم: ${(file.size / 1048576).toFixed(2)} MB`;
    zipStats.classList.remove('hidden');
    buildBtn.disabled = false;
    setStatus('تم الفحص. جهّز ملف الإعدادات للخطوة التالية.', 'success');
  } catch (error) {
    setStatus(safeText(error.message || 'ملف ZIP غير صالح أو تالف.'), 'error');
  }
}

zipInput.addEventListener('change', e => inspectZip(e.target.files[0]));
iconInput.addEventListener('change', () => {
  const file = iconInput.files[0];
  $('iconName').textContent = file ? file.name : 'اختيار صورة';
  if (file && file.type !== 'image/png') {
    iconInput.value = '';
    $('iconName').textContent = 'اختيار صورة';
    setStatus('صيغة الأيقونة يجب أن تكون PNG.', 'error');
  }
});

['dragenter','dragover'].forEach(event => dropzone.addEventListener(event, e => {
  e.preventDefault(); dropzone.classList.add('dragover');
}));
['dragleave','drop'].forEach(event => dropzone.addEventListener(event, e => {
  e.preventDefault(); dropzone.classList.remove('dragover');
}));
dropzone.addEventListener('drop', e => {
  const file = [...e.dataTransfer.files].find(f => f.name.toLowerCase().endsWith('.zip'));
  if (!file) return setStatus('اسحب ملف ZIP فقط.', 'error');
  const transfer = new DataTransfer(); transfer.items.add(file); zipInput.files = transfer.files;
  inspectZip(file);
});

buildBtn.addEventListener('click', () => {
  if (!selectedZip) return;
  const appName = appNameInput.value.trim();
  const packageName = packageNameInput.value.trim();
  if (!appName) return setStatus('اكتب اسم اللعبة أولاً.', 'error');
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(packageName)) {
    return setStatus('معرّف التطبيق غير صحيح. مثال: com.hasanza.mygame', 'error');
  }
  const config = {
    projectType: projectTypeInput.value,
    engineVersion: engineVersionInput.value,
    appName,
    packageName,
    versionName: $('versionName').value.trim() || '1.0',
    versionCode: 1,
    iconFileName: iconInput.files[0] ? 'app-icon.png' : '',
    buildType: 'debug',
    createdAt: new Date().toISOString()
  };
  const projectUrl = URL.createObjectURL(selectedZip);
  const projectLink = document.createElement('a'); projectLink.href = projectUrl; projectLink.download = 'project.zip'; projectLink.click();
  setTimeout(() => URL.revokeObjectURL(projectUrl), 1500);
  const blob = new Blob([JSON.stringify(config, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'build-config.json'; a.click();
  URL.revokeObjectURL(url);
  if (iconInput.files[0]) {
    const iconUrl = URL.createObjectURL(iconInput.files[0]);
    const iconLink = document.createElement('a'); iconLink.href = iconUrl; iconLink.download = 'app-icon.png'; iconLink.click();
    URL.revokeObjectURL(iconUrl);
  }
  setStatus('تم تنزيل project.zip وملف الإعدادات. ارفعهما إلى builder-server/input في مستودع GitHub.' + (iconInput.files[0] ? ' وارفع app-icon.png أيضاً.' : '') + ' سيبدأ البناء تلقائياً.', 'success');
});

updateProjectHelp();
