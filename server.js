// Servidor do Ilha Wars para o Render: entrega o jogo (PWA) e um health check.
const express = require('express');
const path = require('path');
const app = express();
app.disable('x-powered-by');
app.get('/health', (_, res) => res.json({ ok: true }));
app.use((req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); });
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, file) {
    if (/\.(html|webmanifest|js)$/.test(file) && !/three|supabase/.test(file)) res.setHeader('Cache-Control', 'no-cache');
    if (file.endsWith('sw.js')) res.setHeader('Service-Worker-Allowed', '/');
  }
}));
app.get('*', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Ilha Wars rodando na porta ' + port));
