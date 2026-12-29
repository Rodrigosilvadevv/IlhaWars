// Preencha com os dados do seu projeto Supabase (Project Settings > API)
window.REINOS_CONFIG = {
  SUPABASE_URL: "https://diqdswqwlemeekricsdb.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpcWRzd3F3bGVtZWVrcmljc2RiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDUyODQsImV4cCI6MjExMTcyMTI4NH0.Wh2WtA0e64suKPvfg29lpQ-A5CvvRtwT4987N7aV42A",
  // Login com Google no app (Google Cloud > Credenciais). No site, basta ligar o Google e a Apple no Supabase.
  GOOGLE_WEB_CLIENT_ID: "",
  GOOGLE_IOS_CLIENT_ID: "",
  // IDs (UUID) dos administradores. Pegue o seu em Supabase > Authentication > Users depois de abrir o jogo uma vez.
  ADMIN_IDS: [],
  // Máximo de jogadores por sala da Praça Central
  LOBBY_MAX: 20,
  STORAGE_BUCKET: "banners",
  // Exigir confirmação de 18+ para o microfone (deixe false durante os testes)
  VOICE_AGE_GATE: false
};
