const express = require("express");
const cors = require("cors");
const multer = require("multer");
const AdmZip = require("adm-zip");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const app = express();
app.use(cors());

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 150 * 1024 * 1024 },
});

const TEMPLATE_DIR = path.resolve(__dirname, "android-template");
const ASSETS_WWW = path.join(TEMPLATE_DIR, "app/src/main/assets/www");
const STRINGS_XML = path.join(TEMPLATE_DIR, "app/src/main/res/values/strings.xml");
const ICON_PATH = path.join(TEMPLATE_DIR, "app/src/main/res/drawable/app_icon.png");

function safeExtractZip(zipPath, targetDir) {
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  for (const entry of entries) {
    const resolvedPath = path.resolve(targetDir, entry.entryName);
    if (!resolvedPath.startsWith(targetDir + path.sep)) {
      throw new Error("مسار غير آمن داخل ملف ZIP.");
    }
    if (entry.isDirectory) {
      fs.mkdirSync(resolvedPath, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
      fs.writeFileSync(resolvedPath, entry.getData());
    }
  }

  const topItems = fs.readdirSync(targetDir);
  if (!fs.existsSync(path.join(targetDir, "index.html")) && topItems.length === 1) {
    const innerFolder = path.join(targetDir, topItems[0]);
    if (
      fs.statSync(innerFolder).isDirectory() &&
      fs.existsSync(path.join(innerFolder, "index.html"))
    ) {
      for (const item of fs.readdirSync(innerFolder)) {
        fs.renameSync(path.join(innerFolder, item), path.join(targetDir, item));
      }
      fs.rmdirSync(innerFolder);
    }
  }

  if (!fs.existsSync(path.join(targetDir, "index.html"))) {
    throw new Error("ملف ZIP لا يحتوي على index.html.");
  }
}

function escapeXml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

app.post(
  "/build-apk",
  upload.fields([
    { name: "projectZip", maxCount: 1 },
    { name: "appIcon", maxCount: 1 },
  ]),
  (req, res) => {
    const zipFile = req.files?.projectZip?.[0];
    const iconFile = req.files?.appIcon?.[0];

    try {
      if (!zipFile) {
        return res.status(400).json({ error: "لم يتم إرسال ملف ZIP." });
      }

      const appName = String(req.body.appName || "Web Game").slice(0, 40);
      const packageName = String(req.body.packageName || "com.shadowgrid.webgame");
      if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(packageName)) {
        throw new Error("معرّف التطبيق غير صحيح.");
      }

      safeExtractZip(zipFile.path, ASSETS_WWW);

      fs.mkdirSync(path.dirname(STRINGS_XML), { recursive: true });
      fs.writeFileSync(
        STRINGS_XML,
        `<resources>\n    <string name="app_name">${escapeXml(appName)}</string>\n</resources>\n`
      );

      if (iconFile) {
        fs.mkdirSync(path.dirname(ICON_PATH), { recursive: true });
        fs.copyFileSync(iconFile.path, ICON_PATH);
      }

      execFileSync("gradle", ["assembleDebug", `-PappId=${packageName}`], {
        cwd: TEMPLATE_DIR,
        stdio: "inherit",
      });

      const apkOutput = path.join(
        TEMPLATE_DIR,
        "app/build/outputs/apk/debug/app-debug.apk"
      );

      if (!fs.existsSync(apkOutput)) {
        throw new Error("فشل إنتاج ملف APK.");
      }

      res.download(apkOutput, `${appName}.apk`);
    } catch (err) {
      res.status(400).json({ error: err.message });
    } finally {
      if (zipFile && fs.existsSync(zipFile.path)) fs.unlinkSync(zipFile.path);
      if (iconFile && fs.existsSync(iconFile.path)) fs.unlinkSync(iconFile.path);
    }
  }
);

app.listen(3000, () => {
  console.log("APK Builder running on port 3000");
});
