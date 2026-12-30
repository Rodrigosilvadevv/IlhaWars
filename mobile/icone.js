// Gera o ícone e a tela de abertura do app a partir do ícone do site.
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const de = path.join(__dirname, '../loja/icone-1024.png'), fundo = { r: 11, g: 18, b: 32, alpha: 1 }, dir = path.join(__dirname, 'assets');
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  await sharp(de).resize(1024, 1024).flatten({ background: fundo }).removeAlpha().png().toFile(path.join(dir, 'icon.png'));
  const logo = await sharp(de).resize(640, 640).toBuffer();
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: fundo } }).composite([{ input: logo }]).png().toFile(path.join(dir, 'splash.png'));
  console.log('Ícone pronto');
})();
