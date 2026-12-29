// Copia o jogo (../public) para dentro do app e troca os links da internet por arquivos locais.
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public'), www = path.join(__dirname, 'www'), nm = path.join(__dirname, 'node_modules');
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(pub, www, { recursive: true });
fs.rmSync(path.join(www, 'sw.js'), { force: true });
fs.mkdirSync(path.join(www, 'vendor'));
const cp = (de, para) => fs.copyFileSync(path.join(nm, de), path.join(www, 'vendor', para));
cp('three/build/three.min.js', 'three.min.js');
cp('@supabase/supabase-js/dist/umd/supabase.js', 'supabase.js');
cp('@capacitor/core/dist/capacitor.js', 'capacitor.js');
let h = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
const troca = (de, para) => { if (!de.test(h)) throw new Error('Não achei no index.html: ' + de); h = h.replace(de, para); };
troca(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, 'vendor/three.min.js');
troca(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[\d.]+\/dist\/umd\/supabase\.min\.js/, 'vendor/supabase.js');
troca(/<script src="config\.js"><\/script>/, '<script src="vendor/capacitor.js"></script>\n<script src="config.js"></script>');
troca(/<script>if\("serviceWorker" in navigator\)[^\n]*<\/script>/, '');
fs.writeFileSync(path.join(www, 'index.html'), h);
console.log('Jogo copiado para mobile/www');
