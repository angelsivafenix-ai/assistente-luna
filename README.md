# Luna — Assistente Virtual

Assistente virtual completa (em português) com painel do dia, conversa contextual, conselhos, check-in, hábitos, tarefas recorrentes, anotações, lembretes, humor e horóscopo. Funciona offline e guarda todos os dados localmente no aparelho (localStorage). Por padrão, nada dos seus dados é enviado para servidores; somente a lista de lembretes é enviada quando você ativa o push.

- **PWA (GitHub Pages)**: https://angelsivafenix-ai.github.io/assistente-luna/
- **APK e releases**: https://github.com/angelsivafenix-ai/assistente-luna/releases

## Recursos
- **Hoje**: painel inicial com tarefas de hoje, lembretes, música, horóscopo, conselho, meta do dia, adicionar rápido, check-in, hábitos e timer de foco.
- **Conversa contextual**: a Luna entende comandos em linguagem natural, continua o assunto ("e eu?", "continua"), diferencia conselhos de desabafos, usa o contexto anterior e oferece um próximo passo adequado ao tema.
- **Acolhimento e segurança**: mensagens que indicam crise, desespero existencial ou risco de autoagressão recebem orientação específica, checagem de segurança e caminhos de apoio, inclusive quando o relato é sobre outra pessoa — sem conselhos aleatórios ou sugestões de tarefas.
- **Busca global e comandos `/`**: lupa para encontrar tudo e menu de atalhos (`/hoje`, `/tarefas`, `/conselho`, `/timer`, `/buscar`...) dentro do chat.
- **Check-in e insights**: humor, energia, sono e gratidão por dia, com histórico e padrões detectados automaticamente.
- **Hábitos**: sequência de dias, calendário de 7 dias, lembrete opcional por horário e integração com alarmes nativos no APK.
- **Tarefas recorrentes**: todo dia, dias úteis, toda semana, todo mês ou dia da semana; a próxima ocorrência nasce ao concluir a atual.
- **Timer de foco (Pomodoro)**: 5, 10, 25 ou 45 minutos, contador no topo e alarme nativo no APK.
- **Diagnóstico e ajuda**: versão, tipo de instalação, permissões, estado do push, dados locais, cópia do diagnóstico, limpeza de cache e FAQ.
- **Conselhos**: conselhos por 12 temas (amor, ansiedade, motivação, relacionamentos, família, estudos, trabalho, finanças, saúde, vida, autoestima e organização), com reconhecimento de pedidos como “eu quero ser amada”, sem desviar a conversa para tarefas pendentes; também inclui favoritos, cópia e compartilhamento como imagem com a Luna e o nome dela.
- **Anotações**: fixar, tags (`#tag`), cores, busca, filtro por tag e por fixadas, editar, copiar e excluir.
- **Tarefas**: prioridade (alta/média/baixa), prazo, tags, busca, filtros (status, prioridade e tag), ordenação (recentes, prazo, prioridade) e limpeza das concluídas.
- **Lembretes**: vários lembretes com horário/data, ativação individual e aviso na tela (e notificação do navegador, se você permitir).
- **Meu humor**: registro do dia, mensagem de apoio, gráfico dos últimos 7 dias e histórico recente.
- **Horóscopo**: mensagem do dia por signo, cor/número/clima do dia e compatibilidade entre dois signos.
- **Música do dia e alto astral**: a Luna indica músicas alegres e de alto astral (MPB, soul, pagode, bossa nova, pop, forró...) e tem uma "música do dia" que muda todo dia.
- **Personalização**: nome, apelido, foto de perfil, aniversário (com descoberta automática do signo), bio, tom da assistente (amigável/direta/motivacional), tema claro/escuro, tamanho do texto, cor de destaque e voz (TTS).
- **Perfil e jornada**: aba *Perfil* com seus dados, foto (ou iniciais), interesses, metas com progresso, estatísticas de uso, gráfico dos últimos 7 dias, sequência de dias usando a Luna e uma seção "Sobre a Luna".
- **Luna usa seu perfil**: com o botão "Usar meu perfil nas respostas" ligado, ela usa seu apelido, signo, aniversário, interesses e metas nas respostas, nas sugestões de música e nos conselhos (você pode desligar quando quiser).
- **Piadas**: peça "me conta uma piada" ou use `/piada` para receber uma piada leve.
- **Onboarding**: primeiro uso com nome e signo, editável depois em Configurações.
- **Tags personalizadas**: crie, renome e exclua tags; elas valem para notas e tarefas e alimentam os filtros e as sugestões.
- **Backup automático local**: pontos de restauração automáticos (até 5) que você pode criar na hora, restaurar ou excluir; a Luna também lembra de exportar uma cópia.
- **Atualização sem APK**: novas versões da interface são aplicadas dentro do próprio app; um diálogo mostra o que foi adicionado, melhorado e corrigido antes da atualização.
- **Notificações push (reais)**: os lembretes chegam no celular **mesmo com o app fechado**, via Web Push (VAPID). Ative em *Configurações > Notificações push*.
- **Seus dados**: exportar/importar backup em JSON, verificar atualizações e apagar tudo.
- **Ícone novo**: lua crescent dourada sobre fundo roxo na PWA e no Android, mantendo o avatar ilustrado atual no chat, menu e perfil.
- **PWA**: instalável, funciona offline (service worker) e com avatar próprio em SVG.

## Comandos do chat
| Comando | Exemplo |
| --- | --- |
| Conselho | "me dê um conselho sobre amor" |
| Piada | "me conta uma piada" / "/piada" |
| Anotar | "anotar comprar leite #casa" |
| Tarefa | "tarefa pagar conta amanhã alta prioridade" |
| Tarefa recorrente | "tarefa revisar anotações toda segunda" |
| Lembrete | "lembrar amanhã às 8h de beber água" |
| Listar | "mostrar minhas tarefas" / "mostrar minhas anotações" |
| Tags | "minhas tags" / "criar tag trabalho" / "excluir tag trabalho" |
| Backup | "exportar backup" / "meus backups" |
| Concluir/remover | "concluir tarefa pagar" / "apagar tarefa pagar" |
| Salvar conselho | "salvar esse conselho" |
| Horóscopo | "horóscopo de áries" / "meu horóscopo" |
| Música | "indique uma música de alto astral" / "música do dia" |
| Seu nome / tom | "meu nome é Ana" / "tom direto" |
| Perfil / metas | "meu perfil" / "minhas metas" / "adicionar meta dormir cedo" / "concluir meta dormir" |
| Interesses | "meus interesses" / "meu aniversário" |
| Respiração | "fazer exercício de respiração" |
| Conversa | "limpar conversa" |
| Hora/data | "que horas são?" / "que dia é hoje?" |

Digite **"ajuda"** no chat para ver a lista atualizada ou **"/"** para abrir os atalhos rápidos.

## Como executar localmente
Dentro da pasta do projeto:

```bash
python3 -m http.server 8765
```

Depois abra no navegador: `http://localhost:8765`

> Abrir o `index.html` direto pelo `file://` funciona, mas o service worker (offline) e a instalação do app exigem um servidor HTTP.

## Como instalar no celular (sem APK)
1. Hospede a pasta em um servidor com **HTTPS** (ex.: GitHub Pages, Netlify, Vercel).
2. Abra o link no Chrome do Android.
3. Toque em **⋮ (menu)** > **"Adicionar à tela inicial"** / **"Instalar app"**.
4. A Luna será instalada como um app (PWA), com ícone e funcionamento offline.
5. Daqui em diante as atualizações chegam sozinhas: ao abrir o app aparece **"Nova versão disponível — toque aqui para atualizar"** e basta tocar no aviso.

## APK oficial (GitHub Releases)
O arquivo `luna-debug.apk` é anexado a **toda release** (cada versão da interface tem um APK correspondente). O APK é uma casca simples (WebView) que carrega a PWA publicada, então:
- **Sempre junto da interface**: a cada nova versão, a release inclui APK + atualização da PWA.
- **Atualiza junto com a PWA**: quando possível, o conteúdo web também atualiza dentro do app.
- **Offline**: usa a cópia embutida no APK quando não há internet.
- Assinatura: chave de debug mantida em `~/.config/.android/luna-debug.keystore` (fora do repositório) — **todas** as versões do APK usam a mesma chave, então atualizam por cima sem conflito.

### Atualizar o APK sem encher a pasta Downloads
Nos APKs mais novos, a atualização do pacote é feita **por dentro do app**: ao tocar em **Atualizar APK**, o Android baixa o arquivo para o **cache do próprio app** (nunca para a pasta Downloads) e abre o instalador do sistema. Antes de cada novo download as atualizações antigas são apagadas automaticamente, então não ficam APKs obsoletos acumulado no aparelho.
- O Android sempre pede **uma confirmação final** ("Instalar") por segurança — não dá para pular esse toque.
- Na primeira atualização, o Android pode pedir permissão para **instalar apps desconhecidos**; a Luna abre a tela certa para autorizar.
- APKs antigos (v2.6.16 ou anteriores) ainda usam o download para a pasta Downloads; instale o APK mais novo uma vez para passar a atualizar por dentro do app.

> **Sobre "conflito de pacote":** o Android só aceita substituir um app instalado quando o APK novo tem **a mesma chave de assinatura**. Se aparecer o erro *"não pode ser instalado, o pacote já existe com assinatura diferente"*, é porque o APK foi assinado com outra chave. A solução é gerar o APK com a chave original (abaixo). Se o app antigo for de uma assinatura diferente mesmo assim, é preciso desinstalar antes — exporte o backup em **Configurações > Exportar backup** e importe depois.

#### Chave de assinatura nas releases automáticas
O workflow `Release e build do APK` **não gera mais uma chave nova**. Ele exige o segredo de repositório `LUNA_KEYSTORE_BASE64`, contendo o arquivo `luna-debug.keystore` em base64. Configure uma vez:

```bash
base64 -w0 ~/.config/.android/luna-debug.keystore | gh secret set LUNA_KEYSTORE_BASE64 --repo angelsivafenix-ai/assistente-luna
```

Sem esse segredo o workflow falha de propósito (em vez de publicar um APK que o celular recusa instalar). O log da etapa de assinatura imprime a fingerprint SHA-256 do certificado usado — confirme que é a mesma das versões anteriores.

### Notificações no APK (alarmes nativos)
Dentro do APK, os lembretes usam **alarmes nativos do Android** (`AlarmManager`), e não Web Push:

- funcionam com o app **fechado**, **sem internet** e **sem Firebase**;
- respeitam o fuso e a hora do aparelho;
- são **reagendados após reiniciar** o celular ou atualizar o app (`BootReceiver`);
- o app web envia os horários para o Android pela ponte `window.LunaNative` (`app.js`), e o Android agenda os alarmes (`ReminderScheduler.java`, `ReminderReceiver.java`).

> A PWA instalada pelo Chrome continua usando **Web Push** na nuvem (`worker/`). Cada versão usa o mecanismo mais confiável para o seu ambiente.

### Gerar o APK oficial
O projeto `luna-shell/` (nesta pasta) contém a casca WebView e o script de build:

```bash
cd luna-shell
./build-apk.sh 200 2.0.0   # versionCode, versionName
```

O script:
1. copia a PWA para `assets/` (fallback offline);
2. compila o Java + recursos com o Android SDK;
3. assina com `~/.config/.android/luna-debug.keystore` (a mesma chave do app já instalado);
4. gera `/home/terrinhavilson01/luna-debug.apk`.

Se a chave ainda não existir no seu ambiente, crie **uma vez** e nunca mais troque:
```bash
keytool -genkeypair -v -keystore ~/.config/.android/luna-debug.keystore \
  -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass android -keypass android \
  -dname 'C=US, O=Android, CN=Android Debug'
```

## Como gerar um APK (Android)
Você também pode gerar um APK por outros caminhos:

### Opção A — PWABuilder (mais fácil, sem programar)
1. Hospede esta pasta em uma URL com HTTPS (ex.: GitHub Pages).
2. Acesse https://www.pwabuilder.com e cole a URL do app.
3. Clique em **Package for stores** > **Android** e gere o pacote/APK.
4. Assine e instale o APK no seu celular.

### Opção B — Bubblewrap (CLI, requer Node + Android SDK)
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest=https://SEU-DOMINIO/manifest.json
bubblewrap build
```

### Opção C — Capacitor (projeto Android completo)
Requer Node.js e Android Studio/SDK. Envolve embrulhar os arquivos web em um projeto Android nativo.

## Notificações push (Web Push / VAPID)

Os lembretes podem chegar no celular **mesmo com o app fechado**. Isso usa o padrão **Web Push (VAPID)**: o navegador cria uma *subscription* e o servidor envia a notificação diretamente para o aparelho — não passa pelo Google/Firebase.

### Como funciona
1. A PWA lê `push-config.json` (publicado no repositório) para saber o endereço do servidor e a chave pública VAPID.
2. Ao ativar o push em *Configurações > Notificações push*, a Luna registra a subscription no servidor e envia os lembretes criados.
3. O servidor agenda os lembretes (respeitando o fuso horário do aparelho) e dispara a notificação na hora — mesmo com o app fechado.
4. Quando o app está aberto e já avisou o lembrete, ele marca o disparo no servidor para não duplicar.

### Servidor na Cloudflare Workers (produção)

O servidor de push roda como uma **Cloudflare Worker** em `https://luna-push.cleberleonheart.workers.dev`:

- **endereço fixo** — não expira nem muda (os *quick tunnels* mudavam a cada hora);
- **sem servidor em casa** — os lembretes disparam mesmo com o computador desligado;
- **assinaturas e lembretes** ficam no KV (`LUNA_DATA`);
- **agendador** por Cron Trigger, a cada minuto, respeitando o fuso de cada aparelho.

```bash
cd worker
npm install
npx wrangler login          # ou CLOUDFLARE_API_TOKEN
npx wrangler kv namespace create LUNA_DATA
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY   # PKCS#8 (scripts/convert-vapid.mjs converte do formato raw)
npx wrangler secret put VAPID_SUBJECT
npx wrangler secret put ADMIN_TOKEN
npm test                    # testes locais
npx wrangler deploy
```

A criptografia Web Push (`aes128gcm`, RFC 8188 + RFC 8291) é implementada em `worker/src/crypto.js` usando apenas a Web Crypto API — sem dependências. O payload gerado é validado nos testes decifrando-o com a biblioteca de referência do Node (`http_ece`), a mesma que conversa com o FCM.

### Servidor Node local (alternativa / referência)

A pasta `server/` traz a mesma API em Node, útil para desenvolvimento local:

```bash
cd server
npm install
./run-push.sh
```

O script:
- sobe o servidor Node na porta `8787`;
- publica o endereço público via **Cloudflare Tunnel** (temporário `trycloudflare.com`);
- grava o endereço + a chave VAPID em `push-config.json` e publica no GitHub, para a PWA encontrar o servidor;
- reinicia o tunnel sozinho se ele cair, e republica a configuração se a URL mudar.

Para rodar como serviço no boot (systemd):
```bash
sudo cp server/luna-push.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now luna-push.service
sudo systemctl status luna-push.service
```

> O endereço do tunnel muda a cada reinício. Por isso o `push-config.json` é atualizado e publicado automaticamente — a Luna recarrega a configuração e se reinscreve sozinha.

### Endpoints
| Método | Rota | Para quê |
| --- | --- | --- |
| GET | `/api/health` | status do servidor + chave VAPID pública |
| POST | `/api/subscribe` | registra a subscription do aparelho |
| POST | `/api/unsubscribe` | remove a subscription |
| POST | `/api/reminders` | envia a lista de lembretes + fuso horário |
| POST | `/api/self-test` | envia uma notificação de teste para o próprio aparelho |
| POST | `/api/mark-fired` | evita notificação duplicada quando o app já avisou |
| POST | `/api/notify` | envia push para todos (exige `x-luna-token`) |

### Testes
```bash
cd worker && npm test    # Worker (criptografia, endpoints, agendador)
cd server && npm test    # servidor Node (fuso horário + fluxo ponta a ponta)
```
O teste do Worker decifra a notificação gerada com a biblioteca de referência (`http_ece`) e confere o conteúdo — é a mesma verificação usada contra o FCM.

## Estrutura
- `index.html` — interface
- `style.css` — estilos
- `app.js` — **bundle gerado** por `npm run build` (a partir de `src/`; não edite diretamente)
- `src/` — código-fonte da assistente
  - `main.js` — núcleo do app (estado, chat, lembretes, UI)
  - `utils.js` — utilitários puros (datas, texto, sanitização, formatação)
  - `classify.js` — classificação de texto (crise, desespero, categorias, intenções)
  - `storage.js` — carga/migração do `localStorage`
  - `horoscope.js` — lógica do horóscopo (funções puras)
  - `data/` — dados puros (piadas, músicas, horóscopo, traduções, conquistas, etc.)
- `manifest.json` — manifesto PWA
- `sw.js` — service worker (offline + push)
- `version.json` — versão publicada e notas de release
- `push-config.json` — endereço do servidor de push + chave VAPID pública
- `avatar-luna.svg` — avatar da Luna
- `icon-192.png` / `icon-512.png` — ícones do app (gerados por `tools/gerar-icone.py`)
- `tests/luna.test.js` — testes automatizados da PWA (`npm test` na raiz; rodam no CI)
- `luna-shell/` — casca WebView do APK oficial + script de build
- `worker/` — servidor de push na Cloudflare Workers (produção)
- `server/` — servidor de push em Node (alternativa local / referência)

> Para modificar a lógica da assistente, edite os arquivos em `src/` e rode `npm run build` para regenerar o `app.js`. Os testes (`npm test`) validam o bundle gerado.

## Privacidade
Todos os dados (conversas, anotações, tarefas, humor, check-ins, hábitos, favoritos, lembretes, tags e backups) ficam no `localStorage` do navegador. Sem push, a única requisição externa é a verificação de atualizações no GitHub (e as fontes do Google, se a internet estiver disponível).

Quando você **ativa o push**, a Luna envia ao servidor apenas o identificador do aparelho, o endereço da subscription (do serviço de push do navegador) e a lista de lembretes — nunca o conteúdo das conversas, notas ou tarefas. O servidor guarda isso no KV da Cloudflare (`LUNA_DATA`).
