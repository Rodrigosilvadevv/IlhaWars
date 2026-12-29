# Ilha Wars: app de iPhone e Android

O app leva o jogo em HTML (pasta `public`) dentro dele. Você não precisa de Mac: o GitHub gera tudo.
Sempre que mudar o jogo, suba para o GitHub e rode os roteiros de novo.

Código do app nas duas lojas: `com.rodrigosilva.ilhawars` (para trocar, mude em `mobile/capacitor.config.json` **antes** de criar o app nas lojas).

## iPhone (TestFlight)
1. No repositório IlhaWars: **Settings → Secrets and variables → Actions**. Crie `ASC_KEY_P8` e `APPLE_TEAM_ID` com os mesmos valores do Salaodigital.
2. Em developer.apple.com, registre o identificador `com.rodrigosilva.ilhawars`. No App Store Connect, crie o app com ele.
3. No GitHub: **Actions → iOS TestFlight → Run workflow**. A versão chega no TestFlight.

Cada geração ganha um número maior sozinha e substitui a anterior no TestFlight. Não cria certificado novo: a assinatura usa o certificado de distribuição que a Apple guarda na conta (a chave do App Store Connect precisa ter função Admin).

## Login com Google e Apple
Os botões aparecem no jogo sozinhos quando você liga cada um no Supabase (**Authentication → Sign In / Providers**). Em **URL Configuration**, ponha `https://ilhawars.onrender.com` como Site URL e em Redirect URLs. Para o visitante virar conta sem perder o reino, ligue **Allow manual linking**.
- **Google:** no Google Cloud, crie um ID de cliente "Aplicativo da Web" com o endereço de retorno `https://diqdswqwlemeekricsdb.supabase.co/auth/v1/callback` e cole ID e chave secreta no Supabase. Para o app, crie também um ID "iOS" e um "Android" com o código `com.rodrigosilva.ilhawars`, ponha os IDs Web e iOS em `public/config.js`, acrescente os dois em Client IDs no Supabase e ligue "Skip nonce checks".
- **Apple:** ligue "Sign in with Apple" no identificador do app, crie um Services ID para o site com o mesmo endereço de retorno e gere a chave. No Supabase, em Client IDs, ponha o Services ID e `com.rodrigosilva.ilhawars`. A chave secreta da Apple vence a cada 6 meses.

## Compras no App Store Connect
Assine o contrato **Apps pagos** (com banco e impostos) e crie os produtos com estes códigos exatos:

| Código | Tipo | Preço usado no jogo |
|---|---|---|
| `ilhawars.gemas1000` | Consumível | R$ 9,90 |
| `ilhawars.gemas3500` | Consumível | R$ 29,90 |
| `ilhawars.imperial.mensal` | Assinatura renovável, 1 mês | R$ 19,90 |

O jogo mostra o preço que estiver na loja. Teste com uma conta Sandbox antes de publicar.
Na Play Store use os mesmos códigos; na assinatura, crie o plano básico com o código `mensal`.

## Android (APK e AAB)
**Actions → Android APK e AAB → Run workflow**. No fim da página, baixe `IlhaWars-Android`.
- Sem chave: sai só o `IlhaWars-teste.apk`, para instalar e testar.
- Para a Play Store, crie a chave **uma vez** no PowerShell e guarde uma cópia em lugar seguro, fora desta pasta:

```
keytool -genkeypair -v -keystore $HOME\ilhawars.jks -alias ilhawars -keyalg RSA -keysize 2048 -validity 10000
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\ilhawars.jks")) | Set-Clipboard
```
(Se o `keytool` não for encontrado, ele fica em `C:\Program Files\Android\Android Studio\jbr\bin`.)

Crie os segredos `ANDROID_KEYSTORE_BASE64` (cole o que foi copiado), `ANDROID_KEYSTORE_PASSWORD` (a senha) e `ANDROID_KEY_ALIAS` (`ilhawars`).

## Falta antes de mandar para a revisão da Apple
- **Excluir conta dentro do jogo**: a Apple exige, porque o jogo cria contas. Ainda não existe.
- **Política de privacidade e termos de uso**: links na loja e na tela da assinatura (campo `links` em `public/nativo.js`).
- **Denunciar e bloquear jogadores**: exigido para jogos com chat.
- **Conferir as compras no servidor**: hoje o aparelho entrega as gemas depois que a loja confirma. Para dificultar fraude, o ideal é validar no Supabase.
- **Compra simulada no site**: na versão web, "Pagar" dá gemas de graça e a mesma conta entra no app. Desligue antes de vender.
- Os anúncios simulados já ficam escondidos no app.

## Avisos
No app: minas cheias, energia cheia, prêmio diário e "3 dias sem jogar", agendados no próprio aparelho.
Aviso de "sua ilha foi atacada" com o jogo fechado precisa de um servidor de push e ainda não foi feito.
