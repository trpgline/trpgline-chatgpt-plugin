import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { createInstallUrl } from './install-link.mjs';
import { root } from './validate.mjs';
import { createPackage } from './package-targets.mjs';

const args = process.argv.slice(2);
let target = 'desktop';
let appReference = process.env.TRPGLINE_APP_ID;
for (let i = 0; i < args.length; i++) {
  const flag = args[i];
  if (!['--target', '--app-id'].includes(flag) || !args[i + 1] || args[i + 1].startsWith('--')) {
    throw new Error('Usage: npm run build -- [--target desktop|web-desktop] [--app-id <app ID or detail URL>]');
  }
  if (flag === '--target') target = args[++i];
  else appReference = args[++i];
}
if (target === 'desktop' && appReference) {
  throw new Error('An app ID is only used by --target web-desktop. Use npm run build:web -- --app-id <ID>.');
}
let prepared;
try {
  prepared = await createPackage(target, appReference);
} catch (error) {
  console.error(`Cannot build TRPGLine: ${error.message}`);
  process.exit(1);
}
const { plugin, entries } = prepared;
const zipOptions = { mtime: new Date(1980, 0, 1) };
const files = {};
for (const [name, bytes] of Object.entries(entries)) files[name] = [bytes, zipOptions];
await mkdir(resolve(root, 'dist'), { recursive: true });
async function writeArchive(filename, entries) {
  const archive = zipSync(entries, { level: 9 });
  await writeFile(resolve(root, 'dist', filename), archive);
  const checksum = createHash('sha256').update(archive).digest('hex');
  await writeFile(resolve(root, 'dist', `${filename}.sha256`), `${checksum}  ${filename}\n`);
  console.log(`Built dist/${filename} (${Object.keys(entries).length} allowlisted files).`);
  console.log(`SHA-256 ${checksum}`);
}
await writeArchive(`${plugin.name}-${target}-${plugin.version}.zip`, files);

if (target === 'desktop') {
const catalog = {
  name: `trpgline-hello-test-${plugin.version.replaceAll('.', '-')}`,
  interface: { displayName: 'TRPGLine Test' },
  plugins: [{
    name: plugin.name, source: { source: 'local', path: './plugin' },
    policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' }, category: 'Productivity',
  }],
};
const installPage = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Install TRPGLine</title>
<style>
[hidden]{display:none!important}
body{font:17px/1.65 system-ui,sans-serif;margin:48px auto;padding:0 24px;max-width:650px;color:#17212b;background:#fafafa}
a{display:inline-block;padding:12px 20px;border-radius:8px;background:#176b53;color:white;text-decoration:none;font-weight:600}
small{display:block;color:#555;margin-top:24px}#error{color:#a52222}
</style>
</head>
<body>
<h1>TRPGLine</h1>
<p>Open this page after extracting the <strong>entire ZIP</strong> to a local folder.</p>
<p>完整解壓縮 ZIP 後，按下方按鈕，允許瀏覽器開啟 ChatGPT，再於程式中安裝。</p>
<a id="install" hidden>Install TRPGLine / 安裝</a>
<p id="error" role="alert"></p>
<ol>
<li>Allow the browser to open ChatGPT. Select Install or Update if offered; if you see Try now, select it.</li>
<li>If asked, select Connect or Authenticate and sign in to TRPGLine. An existing authorization may be reused.</li>
<li>Start a new conversation, select TRPGLine, and send:<br><strong>請使用 TRPGLine 連線到我的房間並確認權限。</strong><br>When asked, enter your room number. 詢問時，請提供你的房間號碼。</li>
</ol>
<small>This page opens a documented local-plugin link. It does not run commands, edit config files, read credentials, or contact a server.
If ChatGPT opens Settings without showing TRPGLine, stop and send a screenshot to the developer.</small>
<script>
${createInstallUrl.toString()}
try {
  const link = document.getElementById('install');
  link.href = createInstallUrl(window.location.href, ${JSON.stringify(plugin.name)});
  link.hidden = false;
} catch (error) {
  document.getElementById('error').textContent = error.message;
}
</script>
</body>
</html>
`;
const windowsFiles = {};
for (const [name, entry] of Object.entries(files)) windowsFiles[`plugin/${name}`] = entry;
windowsFiles['.agents/plugins/marketplace.json'] = [strToU8(`${JSON.stringify(catalog, null, 2)}\n`), zipOptions];
windowsFiles['INSTALL.html'] = [strToU8(installPage), zipOptions];
windowsFiles['START-HERE.txt'] = [strToU8(`TRPGLine desktop test\n\n1. Right-click the ZIP and choose Extract All.\n2. Open INSTALL.html inside the extracted folder.\n3. Click Install TRPGLine and allow the browser to open ChatGPT.\n4. Select Install/Update if offered, or Try now if already available. Complete Connect/Authenticate when prompted.\n5. Start a new conversation with this plugin selected and send: Connect to my TRPGLine room. Enter your room number when asked.\n\nKeep the extracted folder in place until testing is complete.\nDo not open INSTALL.html from inside the ZIP.\nIf the install button opens only Settings or Plugins without showing TRPGLine, stop and send a screenshot to the developer.\nThis is an unpublished local test package, not a public plugin-directory listing.\n`), zipOptions];
await writeArchive(`${plugin.name}-windows-test-${plugin.version}.zip`, windowsFiles);
console.log('Desktop artifacts only. Build the web/desktop artifact with npm run build:web -- --app-id <registered app ID>.');
}
