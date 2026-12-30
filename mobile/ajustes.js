// Ajustes nos projetos gerados pelo Capacitor: tela deitada, microfone (chat de voz) e versão.
const fs = require('fs'), path = require('path');
const VERSAO = require('./package.json').version, NUM = process.env.NUMERO || '1';
const plist = path.join(__dirname, 'ios/App/App/Info.plist');
if (fs.existsSync(plist)) {
  let s = fs.readFileSync(plist, 'utf8');
  s = s.replace(/\s*<key>UISupportedInterfaceOrientations(~ipad)?<\/key>\s*<array>[\s\S]*?<\/array>/g, '');
  const por = (k, v) => { if (!s.includes('<key>' + k + '</key>')) s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${k}</key>\n\t${v}\n</dict>\n</plist>\n`); };
  por('UISupportedInterfaceOrientations', '<array>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>');
  por('NSMicrophoneUsageDescription', '<string>O microfone é usado só no chat de voz da praça e do clã, quando você liga.</string>');
  por('ITSAppUsesNonExemptEncryption', '<false/>');
  por('UIStatusBarHidden', '<true/>');
  por('LSApplicationCategoryType', '<string>public.app-category.games</string>');
  // Volta do login Google para o app
  const cfg = fs.readFileSync(path.join(__dirname, '../public/config.js'), 'utf8'), gid = (cfg.match(/GOOGLE_IOS_CLIENT_ID:\s*["']([^"']+)\.apps\.googleusercontent\.com["']/) || [])[1];
  if (gid) por('CFBundleURLTypes', `<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array><string>com.googleusercontent.apps.${gid}</string></array>\n\t\t</dict>\n\t</array>`);
  fs.writeFileSync(plist, s);
  // Permissão de "Entrar com a Apple"
  fs.writeFileSync(path.join(__dirname, 'ios/App/App/App.entitlements'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>com.apple.developer.applesignin</key>
\t<array><string>Default</string></array>
</dict>
</plist>
`);
  console.log('iOS ajustado');
}
const man = path.join(__dirname, 'android/app/src/main/AndroidManifest.xml'), gr = path.join(__dirname, 'android/app/build.gradle');
if (fs.existsSync(man)) {
  let m = fs.readFileSync(man, 'utf8');
  if (!m.includes('android:screenOrientation')) m = m.replace('android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"');
  // Marca o app como jogo no Android
  if (!m.includes('android:appCategory')) m = m.replace('<application', '<application\n        android:appCategory="game"');
  for (const p of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) if (!m.includes('permission.' + p)) m = m.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
  fs.writeFileSync(man, m);
  let g = fs.readFileSync(gr, 'utf8');
  g = g.replace(/versionCode\s*=?\s*\d+/, x => x.replace(/\d+$/, NUM)).replace(/versionName\s*=?\s*"[^"]*"/, x => x.replace(/"[^"]*"/, `"${VERSAO}"`));
  fs.writeFileSync(gr, g); console.log('Android ajustado');
}
