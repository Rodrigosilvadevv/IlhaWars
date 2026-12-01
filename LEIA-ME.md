# Ilha Wars: como colocar no ar (Supabase + Render)

São 4 passos e levam cerca de 20 minutos.

## 1. Supabase (banco de dados, login e tempo real)
1. Crie um projeto em supabase.com.
2. Vá em **SQL Editor**, cole todo o arquivo `supabase/schema.sql` e clique em **Run**.
3. Vá em **Authentication → Sign In / Providers** e ligue **Allow anonymous sign-ins**. Assim cada aparelho ganha uma conta na hora, sem senha, e o login fica salvo.
4. Vá em **Project Settings → API** e copie a **Project URL** e a **anon public key**.

## 2. Configurar o jogo
Abra `public/config.js` e cole a URL e a chave. Salve o arquivo.

## 3. Render (hospedagem)
1. Suba esta pasta para um repositório no GitHub.
2. No render.com, clique em **New → Blueprint** e escolha o repositório. O `render.yaml` já configura tudo: Node, `npm install`, `npm start` e o health check.
3. Quando terminar, o Render mostra o link do jogo, algo como `https://ilhawars.onrender.com`.

## 4. Virar administrador
1. Abra o jogo pelo link e crie seu comandante.
2. No Supabase, vá em **Authentication → Users** e copie o seu UUID.
3. No SQL Editor, rode: `insert into public.admins values ('SEU-UUID');`
4. Coloque o mesmo UUID em `ADMIN_IDS` no `public/config.js` e suba de novo para o GitHub. O Render publica sozinho.
5. Para abrir o painel, coloque `#admin` no fim do link. Lá ficam a tabela de jogadores e os eventos de época, com banners.

## Instalar como app (PWA)
Mande o link para os amigos:
- **Android (Chrome):** menu ⋮ → *Instalar app*.
- **iPhone (Safari):** Compartilhar → *Adicionar à Tela de Início*.

O jogo abre em tela cheia, na horizontal, com ícone próprio.

## O que já funciona online neste pacote
Contas com login salvo, progresso na nuvem, vilas, PvP com saque, vingança, amigos e ID, mensagens diretas (só remetente e destinatário conseguem ler), clãs com pontes e chat do clã, presentes, ranking de jogadores e de clãs, Praça Central em salas de até 20 pessoas (a 21ª pessoa vai para a sala 2) e eventos de época com banners.

## Ainda não incluído (próximas etapas)
- **Pagamentos reais:** Google Play Billing e Apple In-App Purchase. Isso exige empacotar com Capacitor e contas de desenvolvedor. Hoje as compras são simuladas.
- **Chat de voz:** precisa de um serviço de áudio em tempo real, como LiveKit ou Agora, e verificação de idade para bloquear o microfone para menores de idade.
- **Ataque em grupo ao vivo:** precisa de um servidor de jogo em tempo real.
- **Anti-trapaça completa:** hoje o saque do defensor é limitado a 25% por ataque e o servidor só confia em quem é dono de cada dado. Para valer dinheiro de verdade, a economia (moedas e gemas) deve ser calculada no servidor, com funções do Supabase.

## Tabela de preços sugerida
| Compra | Preço | Recebe |
|---|---|---|
| Pacote Aventureiro | R$ 9,90 | 1.000 💎 |
| Pacote Conquistador | R$ 29,90 | 3.500 💎 (+17%) |
| Assinatura Imperial | R$ 19,90/mês | vantagens leves + 30 💎/dia (até 900/mês) |

Referência: 100 💎 ≈ R$ 1. Os itens custam de 120 💎 (um chapéu, cerca de R$ 1,20) até 900 💎 (o Dragãozinho, cerca de R$ 9). O Passe Real custa 800 💎. Encher a energia custa 60 💎. Ouro e mana são ganhos jogando e não se compram com dinheiro direto.
