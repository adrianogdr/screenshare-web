# Tela P2P

Compartilhamento de tela pelo navegador para até **25 pessoas** na mesma sala, com até
**5 transmissões simultâneas**, sem conta, sem instalação e sem servidor próprio.

- Vídeo **P2P** (WebRTC). O vídeo sai de um navegador e vai direto para o outro; quando a
  rede bloqueia a conexão direta, o app tenta um TURN público de reserva.
- A página é **estática**: pode ficar no Netlify, Cloudflare Pages ou GitHub Pages.
- A sinalização usa **relays públicos Nostr** via [Trystero](https://github.com/dmotz/trystero).
- **Somente tela**: sem áudio, sem microfone, sem chat.
- **720p30** ou **1080p30**, com 30 fps travado. Sem 60 fps.
- Qualquer participante pode transmitir, até **5 ao mesmo tempo**. Quem criou a sala define
  o limite de pessoas, pode encerrar a transmissão de alguém e trocar a qualidade.

## Como rodar

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`).

> **Não abra o `index.html` com duplo clique.** Esse arquivo é o fonte do projeto: em
> desenvolvimento o CSS e o app entram pelo JavaScript. Aberto direto do disco (`file://`)
> o navegador bloqueia o módulo por segurança e a página aparece como HTML puro, sem estilo
> e sem funcionar. Sempre use o servidor (`npm run dev` ou `npm run preview`).
>
> No Windows, dê duplo clique em `tela-p2p.bat` e escolha a opção 1 (desenvolvimento): ele
> inicia o servidor e abre o navegador no monitor secundário. Para encerrar, use a opção 6
> do launcher ou feche a janela minimizada do servidor.

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

O resultado fica em `dist/`. Publique essa pasta inteira.

### Testar com outra pessoa na mesma rede

O servidor de desenvolvimento já escuta na rede (`server.host: true`). O endereço
`http://SEU-IP:5173` pode funcionar para abrir a página, mas navegadores restringem as APIs
de mídia a **contextos seguros** (HTTPS ou `localhost`). Na prática:

- no mesmo computador, use `http://localhost:5173` para testar transmissão;
- no celular/outro computador, o mais confiável é publicar o `dist/` em HTTPS ou usar um
  túnel HTTPS (Cloudflare Tunnel, ngrok, etc.);
- em HTTP na LAN, o app abre e pode até conectar, mas o picker de tela e o WebRTC podem
  ser bloqueados pelo navegador. Não use esse modo para o teste final.

### Testar pelo celular no 4G (ou qualquer rede)

`localhost` só funciona no próprio computador, e o IP da LAN só funciona na mesma Wi-Fi.
Para o celular no 4G, use um túnel HTTPS.

No Windows, dê duplo clique em **`tela-p2p.bat`** e escolha a **opção 3** (túnel HTTPS):

1. Ele inicia o Vite (se ainda não estiver rodando).
2. Ele descobre sozinho o endereço público `https://........trycloudflare.com`, copia esse
   endereço para a área de transferência e **abre o navegador já nele**.
3. Crie a sala por essa janela: o link de convite e o botão “Compartilhar” já saem com o
   endereço público, prontos para mandar no celular pelo 4G.

Enquanto você estiver pelo endereço público, o card de convite não mostra aviso nenhum.
Se estiver em `localhost`, o app avisa que aquele link só funciona no computador.

Observações:

- o link muda cada vez que o túnel é reiniciado;
- o túnel expõe **esta máquina** na internet enquanto estiver ligado — feche a janela do
  túnel quando terminar o teste;
- o `vite.config.js` tem `server.allowedHosts: true` só para permitir esse acesso no dev;
  em produção o app é build estático e essa opção não se aplica;
- no celular o app serve para **assistir** (transmitir tela pelo celular não é suportado
  pela maioria dos navegadores);
- como o celular está em outra rede, essa também é a melhor forma de testar NAT/TURN.

## Deploy

O build usa `base: './'`, então funciona tanto na raiz do domínio quanto em subpastas
(por exemplo, `usuario.github.io/repositorio/`).

- **Netlify / Cloudflare Pages**: comando `npm run build`, pasta de publicação `dist`.
- **GitHub Pages**: o workflow em `.github/workflows/deploy.yml` roda `npm ci` e
  `npm run build` e publica `dist/` a cada push na `main`.
- **Qualquer hospedagem estática**: copie `dist/` para o servidor.

Não há backend, banco, variável secreta obrigatória nem função serverless.

O projeto inclui um `manifest.webmanifest` básico (ícone SVG) para quem quiser adicionar à
tela inicial. Alguns navegadores só oferecem instalação completa com ícones PNG 192×192 e
512×512 e service worker; o atalho continua funcionando como uma página normal.

## Como funciona

1. Ao criar uma sala, o app gera um código de 8 caracteres e um link `?sala=CODIGO`.
2. Quem abre o link entra na mesma sala. O código é o único segredo: quem tem o link entra.
3. Cada pessoa anuncia a própria transmissão em um estado por usuário (`transmissao`) via
   Trystero; o estado da sala (`sala`) guarda apenas dono e limite. A disputa é resolvida
   por última-escrita-vence.
4. Quem vai transmitir escolhe a tela/janela no picker do navegador. A captura acontece
   **antes** de assumir a sala; se a pessoa cancelar, ninguém fica travado.
5. O stream é anunciado aos peers e o vídeo aparece no palco de todos.
6. Ao parar, o stream é removido e o estado volta para “livre”.

Cada aba é um participante independente, mesmo no mesmo navegador. Isso facilita testar
com duas abas.

## Limites e avisos

- **Vários transmissores.** Qualquer participante pode transmitir, e a sala aceita até 5
  ao mesmo tempo. Quem assiste escolhe o que receber (ou liga o modo automático), então o
  download não multiplica sem controle.
- **Tipo de conteúdo**: “Texto” prioriza nitidez (`detail` + `maintain-resolution`), “Jogo”
  prioriza fluidez (`motion` + `maintain-framerate`). Dá para trocar antes de transmitir.
- **Bitrate é teto por preset**: 720p = até 3 Mbps e 1080p = até 6 Mbps por espectador. Não
  é calculado pela resolução real; o navegador envia menos se a rede ou a CPU apertarem.
  A captura também é forçada a dimensões pares (H.264/hardware recusam ímpar).
- **Upload do transmissor**: o navegador codifica e envia uma cópia para cada espectador.
  Com 4 espectadores, 720p pode chegar a ~12 Mbps e 1080p a ~24 Mbps de upload. Com 25 na
  sala o teto teórico passa de 70 Mbps — na prática a rede e a CPU limitam bem antes. O
  diagnóstico mostra `CPU`/`Banda` quando o navegador reduz a qualidade.
- **TURN público de reserva.** O app já traz um TURN gratuito (openrelay) para redes com
  CGNAT ou NAT simétrico. Se esse relay estiver fora do ar, essas redes não conectam —
  nesse caso, configure um TURN próprio (veja abaixo).
- **Relays públicos** podem ficar lentos ou fora do ar. O diagnóstico mostra quantos
  relays de sinalização estão conectados. Se ficar em “sem sinalização”, troque de rede
  ou tente novamente mais tarde.
- **Jogo em tela cheia exclusiva** pode aparecer preto na captura. Use o modo janela ou
  borderless, ou capture a janela específica em vez do monitor inteiro.
- **Celular**: assistir funciona nos navegadores modernos. Transmitir tela pelo celular
  não é suportado pela maioria dos navegadores móveis (o `getDisplayMedia` pode não
  existir ou ter limitações). O app detecta e deixa a pessoa apenas assistir.
- **Sem áudio** e sem gravação. O projeto é somente compartilhamento de tela.
- O vídeo WebRTC é criptografado em trânsito (DTLS-SRTP). Os relays de sinalização veem
  os tópicos da sala, mas não o vídeo. O código da sala deve ser compartilhado em canal
  privado.

## TURN próprio (opcional)

O app já inclui um TURN público gratuito (openrelay) como reserva. Para redes muito
restritivas, ou se esse relay estiver fora do ar, crie um TURN seu (por exemplo, coturn,
Metered, Twilio) e configure antes do build — ele **substitui** o TURN padrão:

```bash
# .env.local
VITE_TURN_URLS=turn:turn.exemplo.com:3478?transport=udp,turns:turn.exemplo.com:5349?transport=tcp
VITE_TURN_USERNAME=usuario
VITE_TURN_CREDENTIAL=senha
```

```bash
npm run build
```

As variáveis `VITE_*` ficam **públicas no bundle**. Use credenciais efêmeras/curtas em
produção, nunca uma credencial permanente com acesso amplo. Se o TURN também falhar, o
aviso na tela indica isso.

## Apoio via Pix (opcional)

O card “Apoie via Pix” (tela de entrada e lateral da sala) é gerado no próprio navegador:
o BR Code estático é montado em `src/pix.js` e o QR vira um SVG local. Nada é enviado para
servidor nenhum.

Os dados ficam em `src/config.js` (ou em variáveis de ambiente):

```bash
# .env.local
VITE_PIX_CHAVE=11987654321        # CPF/CNPJ só números, celular +5511..., e-mail ou aleatória
VITE_PIX_NOME=Seu Nome            # até 25 caracteres
VITE_PIX_CIDADE=Sao Paulo         # até 15 caracteres
VITE_PIX_DESCRICAO=Apoio ao Tela P2P
```

Sem chave, o card não aparece. Os dados atuais já estão configurados em `src/config.js`;
para trocar (chave, nome ou cidade), edite lá ou use as variáveis acima e refaça o build.

## Diagnóstico

Abra “Diagnóstico da conexão” na sala. Ele mostra, por peer:

- direção (envio/recebimento), resolução, fps e bitrate;
- codec negociado e, quando o navegador informa, se o encode está em `hardware` ou
  `software` (passe o mouse na célula para ver o nome do encoder);
- perda de pacotes, jitter e RTT;
- rota escolhida (direta P2P ou TURN);
- motivo de limitação de encode (CPU/banda);
- relays de sinalização conectados.

Use isso para diferenciar problema de rede (perda/jitter/RTT), de CPU (limitação de encode)
e de conectividade (rota TURN ou falha de conexão).

## Estrutura

```
index.html            landing + sala + diagnóstico
src/main.js           liga a UI aos eventos da sala
src/sala.js           Trystero: presença, transmissores, streams
src/captura.js        getDisplayMedia, presets e limites de encode
src/diagnostico.js    coleta de stats WebRTC e tabela
src/config.js         appId, limite de 5, código e TURN
src/style.css         estilos da landing e componentes
src/sala.css          estilos da sala, palco e responsivo
```

## Próximos passos

1. Testar a versão web com 4 espectadores reais, incluindo um celular no 4G.
2. Verificar no diagnóstico se as conexões fecharam diretas ou se precisam de TURN.
3. Se o TURN for necessário, configurar credenciais efêmeras e republicar.
4. Só depois avaliar a versão **Electron portable** para transmitir sem depender do
   picker do navegador.

## Licença

Uso pessoal/projeto privado. O Trystero é MIT; consulte a licença da dependência.
