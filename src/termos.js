/**
 * Termos de Uso e Política de Privacidade — Tela P2P
 * Textos em português, versão 1.0 (2026-12-04)
 */

export const TERMOS_VERSAO = '1.0'
export const TERMOS_DATA = '2026-12-04'

export const TERMOS_USO = `
<h2>Termos de Uso — Tela P2P</h2>
<p><strong>Versão ${TERMOS_VERSAO} — ${TERMOS_DATA}</strong></p>

<h3>1. O que é este serviço</h3>
<p>O <strong>Tela P2P</strong> é uma aplicação web gratuita, de código aberto, para compartilhamento de tela em tempo real entre até 25 pessoas. A conexão é feita diretamente entre os navegadores (WebRTC mesh via Trystero/Nostr), sem servidor central que grave, armazene ou processe o conteúdo das transmissões.</p>

<h3>2. Aceite e idade mínima</h3>
<p>Ao entrar em uma sala, você confirma que:</p>
<ul>
  <li>Tem <strong>18 anos ou mais</strong>; <strong>OU</strong> tem entre <strong>13 e 17 anos</strong> e está acompanhado por um responsável legal que supervisiona o uso.</li>
  <li>Leu e concorda com estes Termos e com a <a href="#privacidade">Política de Privacidade</a>.</li>
  <li>Entende que <strong>o app é beta, sem garantias</strong>, e pode ficar indisponível a qualquer momento.</li>
</ul>

<h3>3. Conduta permitida</h3>
<ul>
  <li>Compartilhar a própria tela (monitor, janela ou aba) para fins legítimos: trabalho, estudo, suporte, lazer entre conhecidos.</li>
  <li>Respeitar o limite de participantes e de transmissões simultâneas definidos pelo dono da sala.</li>
  <li>Obedecer às instruções do dono da sala (ele define o limite, pode expulsar e encerrar transmissões).</li>
</ul>

<h3>4. Conduta proibida</h3>
<p>É vedado transmitir, exibir ou facilitar:</p>
<ul>
  <li>Conteúdo ilegal no Brasil (apologia a crimes, drogas ilícitas, terrorismo, etc.).</li>
  <li>Material de abuso sexual infantil, exploração sexual, pornografia não consentida.</li>
  <li>Discurso de ódio, assédio, ameaças, doxxing, intimidação.</li>
  <li>Conteúdo protegido por direitos autorais sem autorização (filmes, séries, músicas, jogos pagos, eventos pay-per-view, etc.).</li>
  <li>Malware, phishing, golpes, engenharia social.</li>
</ul>
<p>Quem violar estas regras pode ser expulso da sala pelo dono. O serviço não tem moderação central: a responsabilidade pelo conteúdo é de quem transmite e de quem convida.</p>

<h3>5. Gravação e consentimento</h3>
<p><strong>O Tela P2P não grava nem armazena nenhuma transmissão.</strong> Porém, qualquer participante pode gravar a própria tela (ferramentas do sistema, OBS, celular filmando o monitor, etc.).</p>
<ul>
  <li><strong>Não grave a tela de outra pessoa sem consentimento livre, prévio e informado.</strong></li>
  <li>Em jurisdições brasileiras, gravar sem consentimento pode configurar crime (Art. 216-B do CP) e ilícito civil (LGPD, Art. 7º, IX).</li>
  <li>Se você for o transmissor, avise os participantes antes de permitir gravações.</li>
</ul>

<h3>6. Segurança e exposição de IP</h3>
<p>A conexão é <strong>ponto a ponto (P2P)</strong>: seu navegador conecta-se diretamente aos navegadores dos outros participantes.</p>
<ul>
  <li>Isso significa que <strong>os outros participantes podem ver seu endereço IP público</strong> (e você, o deles), da mesma forma que em torrents ou chamadas WebRTC diretas.</li>
  <li>O app tenta conexão direta primeiro; se falhar, usa um relay TURN público (TLS 443) como reserva. Nesse caso o IP fica oculto, mas a qualidade cai.</li>
  <li>Não há como esconder o IP na conexão direta sem degradar a qualidade ou usar um relay pago/próprio — o que este projeto gratuito não oferece.</li>
  <li>Se isso for um problema para você, <strong>não use o serviço</strong> ou use uma VPN/Proxy de sua confiança antes de entrar.</li>
</ul>

<h3>7. Identidade e convite</h3>
<ul>
  <li>Não há cadastro, senha, e-mail ou telefone. A entrada é apenas pelo <strong>código da sala</strong> (ou link de convite).</li>
  <li>Quem cria a sala vira o <strong>dono</strong> e define o limite (2 a 25 pessoas). A chave do dono <strong>não é exposta no link público</strong>.</li>
  <li>O código da sala é a única "senha". Não compartilhe fora do grupo combinado.</li>
</ul>

<h3>8. Apoio via Pix (opcional)</h3>
<p>O app mostra um QR Code Pix voluntário. <strong>Não há cobrança, assinatura, publicidade ou vantagem para quem doa.</strong> A chave Pix é aleatória (EVP), o nome do recebedor aparece no QR, e o valor é livre.</p>

<h3>9. Limitação de responsabilidade</h3>
<ul>
  <li>O serviço é fornecido "como está" (<em>as is</em>), sem garantias de disponibilidade, qualidade, segurança ou adequação a qualquer fim.</li>
  <li>Os mantenedores não respondem por danos diretos, indiretos, incidentais ou consequentes decorrentes do uso ou da impossibilidade de uso.</li>
  <li>O código é aberto (MIT). Qualquer pessoa pode auditar, forkear e hospedar a própria instância.</li>
</ul>

<h3>10. Alterações e lei aplicável</h3>
<p>Estes termos podem ser atualizados. A versão vigente é a publicada no app. Regem-se pela lei brasileira (LGPD, Marco Civil da Internet, Código Civil, ECA). Foro: Belo Horizonte – MG.</p>

<h3>11. Contato</h3>
<p>Dúvidas, denúncias, solicitações LGPD (acesso, retificação, exclusão, portabilidade, oposição):<br>
<strong>adrianogdr@proton.me</strong></p>
`

export const POLITICA_PRIVACIDADE = `
<h2>Política de Privacidade — Tela P2P</h2>
<p><strong>Versão ${TERMOS_VERSAO} — ${TERMOS_DATA}</strong></p>

<h3>1. Dados que NÃO coletamos</h3>
<ul>
  <li>Nome real, CPF, e-mail, telefone, endereço.</li>
  <li>Senhas, credenciais, chaves criptográficas suas.</li>
  <li>Conteúdo das transmissões (vídeo e, se você ligar, o som do que está sendo compartilhado).</li>
  <li>Histórico de salas, participantes, mensagens (não há chat).</li>
  <li>Cookies de rastreamento, analytics, pixels, fingerprinting.</li>
</ul>

<h3>2. Dados processados localmente no seu navegador (nunca saem do dispositivo)</h3>
<ul>
  <li><strong>Nome de exibição</strong> (digitado ao entrar) — salvo no <code>localStorage</code> só para preencher da próxima vez.</li>
  <li><strong>Preferências</strong>: qualidade (720p/1080p), modo automático, conteúdo (monitor/janela/aba) — em <code>localStorage</code>.</li>
  <li><strong>Chave do dono da sala</strong> (se você criou a sala) — em <code>localStorage</code> com sufixo do código da sala.</li>
  <li><strong>Estado da UI</strong>: se o modal de apoio está aberto, etc.</li>
</ul>
<p>Você pode apagar tudo limpando os dados do site no navegador.</p>

<h3>3. Dados que transitam na rede (estritamente para a conexão P2P funcionar)</h3>
<table>
  <thead><tr><th>Dado</th><th>Para onde vai</th><th>Finalidade</th><th>Retenção</th></tr></thead>
  <tbody>
    <tr><td>Endereço IP público</td><td>Outros participantes da mesma sala (via WebRTC/ICE) e relays Nostr/TURN</td><td>Estabelecer conexão direta ou via relay</td><td>Só durante a sessão; não armazenado</td></tr>
    <tr><td>UserId efêmero (22 chars base62)</td><td>Relays Nostr e peers da sala</td><td>Identificar quem é quem na sinalização</td><td>Gera novo a cada entrada (<code>identity: 'none'</code>)</td></tr>
    <tr><td>Nome de exibição</td><td>Outros participantes (estado de perfil sincronizado)</td><td>Mostrar "Fulano está transmitindo"</td><td>Só durante a sessão</td></tr>
    <tr><td>Preferências de vídeo (auto/vendo/ocultos)</td><td>Outros participantes (estado de perfil)</td><td>Saber quem deve receber qual stream</td><td>Só durante a sessão</td></tr>
    <tr><td>Estado da transmissão (qualidade, desde quando)</td><td>Outros participantes (user state)</td><td>Listar transmissões ativas</td><td>Só durante a sessão</td></tr>
    <tr><td>SDP/ICE candidates</td><td>Pares diretos e relays</td><td>Negociação WebRTC</td><td>Só durante a sessão</td></tr>
    <tr><td>Vídeo (tracks de tela)</td><td>Pares diretos (ou relay TURN se necessário)</td><td>Compartilhar a tela</td><td>Nunca armazenado; flui em memória</td></tr>
  </tbody>
</table>

<h3>4. Relays Nostr (sinalização)</h3>
<p>O app usa relays públicos do protocolo Nostr para a descoberta inicial e sinalização WebRTC (oferta/resposta/ICE). Os relays padrão são:</p>
<ul>
  <li><code>wss://relay.damus.io</code></li>
  <li><code>wss://nos.lol</code></li>
  <li><code>wss://relay.nostr.band</code></li>
</ul>
<p>Esses relays são operados por terceiros. Eles veem: IP de origem, UserId, metadados da sala (código), e o tráfego de sinalização criptografado. <strong>O conteúdo do vídeo NÃO passa pelos relays Nostr</strong> (só a sinalização). Consulte a política de cada relay se precisar.</p>

<h3>5. TURN público de reserva</h3>
<p>Se a conexão direta falhar (NAT simétrico, firewall, VPN), o app tenta um servidor TURN público sobre TLS 443 (ex.: <code>turn:openrelay.metered.ca:443</code>). O vídeo então passa por esse relay. O operador do relay vê IP e tráfego criptografado (DTLS/SRTP). Não há logs acessíveis a nós.</p>

<h3>6. GitHub Pages (hospedagem)</h3>
<p>Os arquivos estáticos (HTML, JS, CSS, manifest, favicon) são servidos pelo GitHub Pages. O GitHub pode coletar logs de acesso padrão (IP, User-Agent, path, timestamp) para segurança e abuse. Não controlamos isso; veja a <a href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement" target="_blank" rel="noopener">Privacidade do GitHub</a>.</p>

<h3>7. Compartilhamento com terceiros</h3>
<p><strong>Não vendemos, alugamos, trocamos ou doamos dados a terceiros.</strong> Os únicos "terceiros" que recebem dados são os relays Nostr e o TURN público (itens 4 e 5 acima), estritamente para a conexão funcionar.</p>

<h3>8. Retenção e exclusão</h3>
<ul>
  <li>Dados de sessão (IP, UserId, nome, streams): <strong>excluídos ao sair da sala</strong> (memória do navegador liberada).</li>
  <li>Dados no <code>localStorage</code> (nome, preferências, chave do dono): <strong>permanecem até você limpar</strong> (Configurações do site → Limpar dados).</li>
  <li>Não há banco de dados, backup ou exportação nossos.</li>
</ul>

<h3>9. Direitos do titular (LGPD)</h3>
<p>Como não armazenamos dados pessoais identificáveis em servidor, a maioria dos direitos se exerce localmente:</p>
<ul>
  <li><strong>Acesso/Retificação/Exclusão/Portabilidade:</strong> abra o DevTools → Application → Local Storage → <code>tela-p2p:*</code> e apague/edite.</li>
  <li><strong>Oposição ao processamento:</strong> feche a aba / saia da sala / limpe os dados do site.</li>
  <li><strong>Revogação de consentimento:</strong> mesmo procedimento.</li>
  <li>Para solicitações formais ou dúvidas: <strong>adrianogdr@proton.me</strong> (resposta em até 15 dias úteis).</li>
</ul>

<h3>10. Menores de idade</h3>
<p>O serviço não é dirigido a menores de 13 anos. Entre 13 e 17 anos, exige supervisão de responsável (ver Termos, item 2). Não coletamos dados de menores intencionalmente; se soubermos, excluiremos o que estiver no <code>localStorage</code> mediante solicitação do responsável.</p>

<h3>11. Segurança</h3>
<ul>
  <li>HTTPS obrigatório (GitHub Pages + HSTS).</li>
  <li>WebRTC usa DTLS/SRTP (criptografia ponta a ponta no transporte de mídia).</li>
  <li>Sinalização Nostr via WebSocket seguro (WSS).</li>
  <li><strong>O conteúdo do vídeo NÃO é criptografado de ponta a ponta entre remetente e destinatário final</strong> (o relay TURN, se usado, descriptografa para encaminhar). A conexão direta é criptografada hop a hop.</li>
</ul>

<h3>12. Alterações</h3>
<p>Esta política pode ser atualizada. A versão vigente é a publicada no app. Mudanças materiais serão notificadas no rodapé do app.</p>

<h3>13. Contato (DPO / Encarregado)</h3>
<p><strong>Adriano G. de Resende</strong><br>
E-mail: <strong>adrianogdr@proton.me</strong></p>
`

export const ACEITE_TEXTO = `
<h3>Bem-vindo ao Tela P2P</h3>
<p>Antes de entrar, confirme:</p>
<ul>
  <li>Li e concordo com os <button type="button" id="abre-termos" class="link-botao">Termos de Uso</button> e a <button type="button" id="abre-privacidade" class="link-botao">Política de Privacidade</button>.</li>
  <li>Tenho <strong>18 anos ou mais</strong> <strong>OU</strong> tenho 13–17 anos e estou com responsável legal supervisionando.</li>
  <li>Entendo que <strong>minha conexão é ponto a ponto</strong>: os outros participantes podem ver meu IP público (e eu, o deles). Se isso for um problema, use uma VPN ou não use o serviço.</li>
  <li>Não gravarei a tela de ninguém sem consentimento.</li>
</ul>
<label class="checkbox-linha">
  <input type="checkbox" id="chk-aceite" required />
  <span>Confirmo tudo acima e quero entrar</span>
</label>
<p class="dica">O aceite fica salvo no seu navegador. Para revogar, limpe os dados do site.</p>
`

export const AVISO_IP_TEXTO = `
<h3>⚠ Conexão direta — seu IP fica visível</h3>
<p>O Tela P2P conecta seu navegador <strong>diretamente</strong> aos dos outros participantes (WebRTC mesh).</p>
<ul>
  <li>Isso permite qualidade alta e latência baixa sem servidor.</li>
  <li>Mas <strong>cada participante pode ver o IP público dos outros</strong> (assim como em torrents ou chamadas P2P).</li>
  <li>Se a conexão direta falhar, o app usa um <strong>relay TURN público (TLS 443)</strong> como reserva — aí o IP fica oculto, mas a qualidade cai.</li>
</ul>
<p>Não há como esconder o IP na conexão direta sem degradar a qualidade ou pagar um relay próprio (o projeto é gratuito).</p>
<p>Se isso for um problema para você, <strong>ative uma VPN/Proxy de confiança antes de entrar</strong> ou não use o serviço.</p>
<button type="button" id="btn-entendi-ip" class="btn btn-primario">Entendi, continuar</button>
`