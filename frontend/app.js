const zipInput = document.getElementById("gameZip");
const fileInfo = document.getElementById("fileInfo");
const downloadBtn = document.getElementById("downloadBtn");
const statusBox = document.getElementById("status");

let selectedZip = null;

zipInput.addEventListener("change", () => {
  selectedZip = zipInput.files && zipInput.files[0] ? zipInput.files[0] : null;
  fileInfo.textContent = selectedZip
    ? `${selectedZip.name} (${(selectedZip.size / 1024 / 1024).toFixed(2)} MB)`
    : "لم يتم اختيار ملف بعد";
  downloadBtn.disabled = !selectedZip;
  statusBox.textContent = "";
  statusBox.className = "status";
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

downloadBtn.addEventListener("click", () => {
  if (!selectedZip) return;

  const appName = document.getElementById("appName").value.trim();
  const applicationId = document.getElementById("appId").value.trim();
  const versionName = document.getElementById("version").value.trim();

  if (!appName) {
    statusBox.textContent = "اكتب اسم التطبيق.";
    statusBox.className = "status error";
    return;
  }

  if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(applicationId)) {
    statusBox.textContent = "معرّف التطبيق غير صالح. مثال: com.example.mygame";
    statusBox.className = "status error";
    return;
  }

  if (!/^[0-9A-Za-z._-]{1,30}$/.test(versionName)) {
    statusBox.textContent = "صيغة الإصدار غير صالحة.";
    statusBox.className = "status error";
    return;
  }

  const config = {
    appName,
    applicationId,
    versionName
  };

  downloadBlob(selectedZip, "project.zip");
  downloadBlob(
    new Blob([JSON.stringify(config, null, 2)], { type: "application/json" }),
    "build-config.json"
  );

  statusBox.textContent = "تم تنزيل الملفين. ارفعهما إلى builder-server/input في GitHub.";
  statusBox.className = "status success";
});
