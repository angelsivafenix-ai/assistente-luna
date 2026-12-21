const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const verPath = path.join(__dirname, '..', 'version.json');
const appPath = path.join(__dirname, '..', 'src', 'main.js');
const swPath = path.join(__dirname, '..', 'sw.js');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const ver = JSON.parse(fs.readFileSync(verPath, 'utf8'));

// Incrementa versão patch (ex: 2.3.1 -> 2.3.2)
const parts = pkg.version.split('.').map(Number);
parts[2] += 1;
const newVersion = parts.join('.');

// Atualiza package.json
pkg.version = newVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

// Atualiza version.json
ver.version = newVersion;
ver.requiresApk = true;
fs.writeFileSync(verPath, JSON.stringify(ver, null, 2) + '\n');

// Atualiza APP_VERSION na fonte (src/main.js); o bundle app.js e gerado pelo build
let app = fs.readFileSync(appPath, 'utf8');
app = app.replace(/const APP_VERSION = '[^']+';/, `const APP_VERSION = '${newVersion}';`);
fs.writeFileSync(appPath, app);

// Atualiza APP_VERSION no service worker (cache offline)
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const APP_VERSION = '[^']+';/, `const APP_VERSION = '${newVersion}';`);
fs.writeFileSync(swPath, sw);

// Regenera o bundle app.js a partir de src/main.js (fonte e artefato em sincronia)
require('child_process').execSync('npm run build', { stdio: 'inherit', cwd: path.join(__dirname, '..') });

console.log(`Versão atualizada para ${newVersion}`);
