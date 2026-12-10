import './style.css'
import './entrada.css'
import './sala.css'

import { MAX_TRANSMISSORES, Sala } from './sala.js'
import { Diagnostico, formatarBitrate, formatarPercentual } from './diagnostico.js'
import {
  CONTEUDOS,
  CONTEUDO_PADRAO,
  PRESETS,
  PRESET_PADRAO,
  conteudoValido,
  presetValido
} from './captura.js'
import {
  ALFABETO_CODIGO,
  CHAVE_AUTO,
  CHAVE_CONTEUDO,
  CHAVE_NOME,
  CHAVE_PRESET,
  CHAVE_TERMOS,
  CODIGO_TAMANHO,
  MAX_PARTICIPANTES,
  MIN_PARTICIPANTES,
  PIX,
  PUBLIC_URL,
  VAGAS_PADRAO,
  VERSAO_TERMOS
} from './config.js'
import { montarPayloadPix, svgQrPix } from './pix.js'
import {
  TERMOS_USO,
  POLITICA_PRIVACIDADE,
  ACEITE_TEXTO,
  AVISO_IP_TEXTO
} from './termos.js'

const $ = (id) => document.getElementById(id)

const els = {
  telaEntrada: $('tela-entrada'),
  telaSala: $('tela-sala'),

  // Entrada
  nome: $('nome'),
  codigoNovaSala: $('codigo-nova-sala'),
  inputCodigo: $('input-codigo'),
  btnCriar: $('btn-criar'),
  btnEntrarCodigo: $('btn-entrar-codigo'),
  btnEntrarConvite: $('btn-entrar-convite'),
  linkCriarOutra: $('link-criar-outra'),
  modoNormal: $('modo-normal'),
  modoConvite: $('modo-convite'),
  codigoConvite: $('codigo-convite'),
  entradaTitulo: $('entrada-titulo'),
  entradaDescricao: $('entrada-descricao'),
  entradaStatus: $('entrada-status'),

  // Apoio / Pix
  btnApoiar: $('btn-apoiar'),
  entradaArea: $('entrada-area'),
  apoioEntrada: $('apoio'),
  cardApoio: $('card-apoio'),
  pixQrEntrada: $('pix-qr-entrada'),
  pixQrSala: $('pix-qr-sala'),
  pixQrGrande: $('pix-qr-grande'),
  pixCodigoEntrada: $('pix-codigo-entrada'),
  pixCodigoSala: $('pix-codigo-sala'),
  pixCodigoModal: $('pix-codigo-modal'),
  btnCopiarPixEntrada: $('btn-copiar-pix-entrada'),
  btnCopiarPixSala: $('btn-copiar-pix-sala'),
  btnCopiarPixModal: $('btn-copiar-pix-modal'),
  btnAmpliarPix: $('btn-ampliar-pix'),
  btnAmpliarPixSala: $('btn-ampliar-pix-sala'),
  modalPix: $('modal-pix'),
  btnFecharPix: $('btn-fechar-pix'),
  btnFecharPix2: $('btn-fechar-pix-2'),

  // Header da sala
  marcaSala: $('marca-sala'),
  contadorParticipantes: $('contador-participantes'),
  statusSinalizacao: $('status-sinalizacao'),
  btnSair: $('btn-sair'),
  btnConfigSala: $('btn-config-sala'),
  popoverConfigSala: $('popover-config-sala'),
  chkAutoSala: $('chk-auto-sala'),

  preset720: $('preset-720'),
  preset1080: $('preset-1080'),
  conteudoTexto: $('conteudo-texto'),
  conteudoJogo: $('conteudo-jogo'),
  btnTransmitirTela: $('btn-transmitir-tela'),
  btnTransmitirJanela: $('btn-transmitir-janela'),
  painelTransmitindo: $('painel-transmitindo'),
  transmitindoDetalhe: $('transmitindo-detalhe'),
  btnParar: $('btn-parar'),
  btnAlternarPrevia: $('btn-alternar-previa'),
  btnAlternarPreviaTexto: $('btn-alternar-previa-texto'),
  btnAudio: $('btn-audio'),
  btnAudioTexto: $('btn-audio-texto'),
  painelOcupado: $('painel-ocupado'),
  avisoCaptura: $('aviso-captura'),

  // Palco
  avisos: $('avisos'),
  galeria: $('galeria'),
  palcoStatsLabel: $('palco-stats-label'),
  btnDiagnostico: $('btn-diagnostico'),
  diagnosticoConteudo: $('diagnostico-conteudo'),
  diagResumoTopo: $('diag-resumo-topo'),

  // Diagnóstico
  diagSuaCaptura: $('diag-sua-captura'),
  diagConexoes: $('diag-conexoes'),
  diagSinalizacao: $('diag-sinalizacao'),
  diagRota: $('diag-rota'),
  diagTabelaCorpo: $('diag-tabela-corpo'),
  diagRelays: $('diag-relays'),
  diagAtualizado: $('diag-atualizado'),

  // Sidebar
  participantesContagem: $('participantes-contagem'),
  listaParticipantes: $('lista-participantes'),
  donoAviso: $('dono-aviso'),
  participantesVazio: $('participantes-vazio'),
  vagasDono: $('vagas-dono'),
  selVagas: $('sel-vagas'),
  chkAuto: $('chk-auto'),

  linkSala: $('link-sala'),
  avisoLinkLocal: $('aviso-link-local'),
  btnCopiarLink: $('btn-copiar-link'),
  btnCopiarCodigo: $('btn-copiar-codigo'),
  codigoRodape: $('codigo-rodape'),
  btnCompartilhar: $('btn-compartilhar'),

  // Modais
  modalSalaCheia: $('modal-sala-cheia'),
  btnVoltarCheia: $('btn-voltar-cheia'),
  modalTitulo: $('modal-titulo'),
  modalTexto: $('modal-texto'),

  modalTermos: $('modal-termos'),
  termosCorpo: $('termos-corpo'),
  termosErro: $('termos-erro'),
  chkTermos: $('chk-termos'),
  btnAceitarTermos: $('btn-aceitar-termos'),
  btnFecharTermos: $('btn-fechar-termos'),
  btnFecharTermos2: $('btn-fechar-termos-2'),
  linkTermosEntrada: $('link-termos-entrada'),
  linkPrivacidadeEntrada: $('link-privacidade-entrada'),
  linkTermosRodape: $('link-termos-rodape'),
  linkPrivacidadeRodape: $('link-privacidade-rodape'),

  modalIp: $('modal-ip'),
  modalIpCorpo: $('modal-ip-corpo'),
  btnEntendiIp: $('btn-entendi-ip'),
  btnFecharIp: $('btn-fechar-ip'),

  toasts: $('toasts')
}

let sala = null
let diagnostico = null
let codigoConvite = ''
let presetSelecionado = presetValido(lerStorage(CHAVE_PRESET) || PRESET_PADRAO)
let conteudoSelecionado = conteudoValido(lerStorage(CHAVE_CONTEUDO) || CONTEUDO_PADRAO)
let entradaOcupada = false
let verPropriaPrevia = false
let timerGaleria = null
let urlBasePublica = PUBLIC_URL || ''
let tunelIniciando = false

// Som de QUAL transmissão está tocando no meu navegador. Com mais de uma
// transmissão com áudio, tocar todas ao mesmo tempo viraria bagunça (e o
// áudio de uma transmissão voltaria em loop pelo som do sistema).
// null = nenhuma. Só quem assiste usa isso: na própria prévia nunca toca som.
let audioFoco = null

const tiles = new Map()
const streamsRemotos = new Map()
const avisosMostrados = new Set()

// O que o botão do modal faz: 'sair' = sai da sala; 'ok' = só fecha (o vídeo
// foi encerrado, mas a pessoa continua na sala).
let modalAcao = 'sair'

// Termos de uso: aceite obrigatório antes de criar/entrar numa sala.
let termosObrigatorio = false
let acaoPendenteTermos = null

const podeTransmitir = Boolean(
  window.isSecureContext && navigator.mediaDevices?.getDisplayMedia
)

/* ============================== utilidades ============================== */

function lerStorage(chave) {
  try {
    return localStorage.getItem(chave) || ''
  } catch {
    return ''
  }
}

function salvarStorage(chave, valor) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    /* modo privado ou armazenamento bloqueado */
  }
}

function toast(mensagem, tipo = '', duracao = 3800) {
  if (!els.toasts) return

  while (els.toasts.children.length >= 4) {
    els.toasts.firstElementChild?.remove()
  }

  const item = document.createElement('div')
  item.className = `toast${tipo ? ` toast-${tipo}` : ''}`
  item.textContent = mensagem
  els.toasts.append(item)

  setTimeout(() => {
    item.classList.add('saindo')
    setTimeout(() => item.remove(), 220)
  }, duracao)
}

async function copiar(texto, mensagem = 'Copiado.') {
  try {
    await navigator.clipboard.writeText(texto)
    toast(mensagem, 'sucesso')
    return
  } catch {
    /* tenta o fallback abaixo */
  }

  const area = document.createElement('textarea')
  area.value = texto
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-1000px'
  document.body.append(area)
  area.select()

  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()

  if (ok) toast(mensagem, 'sucesso')
  else toast('Não foi possível copiar. Selecione o texto e copie manualmente.', 'erro')
}

function formatarCodigo(codigo) {
  const limpo = String(codigo || '').replace(/[^A-Z0-9]/gi, '').toUpperCase()
  if (limpo.length === 8) return `${limpo.slice(0, 4)}-${limpo.slice(4)}`
  return limpo.replace(/(.{4})(?=.)/g, '$1-')
}

function extrairCodigo(texto) {
  let valor = String(texto || '').trim()
  if (!valor) return ''

  const pareceUrl =
    /^https?:\/\//i.test(valor) || /[?&]sala=/i.test(valor)

  if (pareceUrl) {
    try {
      const url = new URL(valor, location.href)
      let parametro = url.searchParams.get('sala')
      if (!parametro) {
        for (const [chave, valorParam] of url.searchParams) {
          if (chave.toLowerCase() === 'sala') {
            parametro = valorParam
            break
          }
        }
      }
      if (!parametro) return ''
      valor = parametro
    } catch {
      return ''
    }
  }

  return normalizarCodigoSala(valor)
}

function normalizarCodigoSala(valor) {
  return String(valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
}

function criarChaveDono() {
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function chaveDonoDaSala(codigo) {
  return `tela-p2p:dono:${codigo}`
}

function gerarCodigo() {
  const bytes = new Uint8Array(CODIGO_TAMANHO)
  if (globalThis.crypto?.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }

  let codigo = ''
  for (const byte of bytes) codigo += ALFABETO_CODIGO[byte % ALFABETO_CODIGO.length]
  return codigo
}

function ehHostLocal(hostname = location.hostname) {
  const host = String(hostname || '').toLowerCase()
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host === '::1' ||
    host.endsWith('.local')
  ) {
    return true
  }
  if (/^10\./.test(host) || /^192\.168\./.test(host)) return true
  const m172 = host.match(/^172\.(\d{1,3})\./)
  if (m172) {
    const octeto = Number(m172[1])
    if (octeto >= 16 && octeto <= 31) return true
  }
  return false
}

function linkDaSala(codigo) {
  const base = urlBasePublica || location.href
  const url = new URL(base)
  url.search = ''
  url.hash = ''
  url.searchParams.set('sala', codigo)
  // Nada de chave de dono no link: quem recebe o convite não deve poder
  // reivindicar a sala. A chave fica só no localStorage de quem criou.
  return url.toString()
}

function atualizarUrl(codigo) {
  const url = new URL(location.href)
  url.search = ''
  if (codigo) url.searchParams.set('sala', codigo)
  history.replaceState(null, '', url)
}

function obterNome() {
  const nome = els.nome.value.trim().replace(/\s+/g, ' ').slice(0, 24)
  if (!nome) {
    toast('Digite seu nome para entrar.', 'aviso')
    els.nome.focus()
    return ''
  }
  els.nome.value = nome
  return nome
}

function corDoId(id) {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return `hsl(${hash % 360} 62% 64%)`
}

function iniciais(nome) {
  const partes = String(nome || '').trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}

function formatarDuracao(desde) {
  if (!desde) return '00:00'
  const segundos = Math.max(0, Math.floor((Date.now() - desde) / 1000))
  const minutos = Math.floor(segundos / 60)
  return `${String(minutos).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`
}

function svgIcone(pathD, extra = '') {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${pathD}${extra}</svg>`
}

/* ============================== entrada ============================== */

function aplicarModoEntrada() {
  const convite = Boolean(codigoConvite)

  els.modoNormal.hidden = convite
  els.modoConvite.hidden = !convite

  if (convite) {
    els.codigoConvite.textContent = formatarCodigo(codigoConvite)
    els.entradaTitulo.textContent = 'Você foi convidado'
    els.entradaDescricao.textContent =
      'Digite seu nome e entre na sala. Você escolhe qual tela abrir.'

    // Com o nome já salvo, entrar é um clique só.
    const nomeSalvo = lerStorage(CHAVE_NOME)
    els.btnEntrarConvite.textContent = nomeSalvo ? `Entrar na sala como ${nomeSalvo}` : 'Entrar na sala'

    setTimeout(() => {
      if (nomeSalvo) els.btnEntrarConvite.focus()
      else els.nome.focus()
    }, 0)
  } else {
    els.entradaTitulo.textContent = 'Entrar em uma sala'
    els.entradaDescricao.textContent =
      'Crie uma sala e mande o link. Quem abrir entra direto, sem instalar nada.'
    els.btnEntrarConvite.textContent = 'Entrar na sala'

    // Default: 5 pessoas selecionado
    for (const b of document.querySelectorAll('.vagas-opcoes .vaga')) b.classList.remove('ativo')
    const padrao = document.querySelector('.vagas-opcoes .vaga[data-vagas="5"]')
    if (padrao) padrao.classList.add('ativo')
  }
}

function setEntradaCarregando(ativo, texto = '') {
  entradaOcupada = ativo

  for (const elemento of [
    els.btnCriar,
    els.btnEntrarCodigo,
    els.btnEntrarConvite,
    els.inputCodigo,
    els.codigoNovaSala,
    els.nome,
    els.linkCriarOutra
  ]) {
    if (elemento) elemento.disabled = ativo
  }

  if (texto) {
    els.entradaStatus.textContent = texto
    els.entradaStatus.classList.remove('erro')
  }
}

function mostrarEntrada() {
  els.telaSala.hidden = true
  els.telaEntrada.hidden = false
  document.body.classList.remove('em-sala', 'sem-captura')

  entradaOcupada = false
  for (const elemento of [
    els.btnCriar,
    els.btnEntrarCodigo,
    els.btnEntrarConvite,
    els.inputCodigo,
    els.codigoNovaSala,
    els.nome,
    els.linkCriarOutra
  ]) {
    if (elemento) elemento.disabled = false
  }

  els.entradaStatus.textContent = ''
  els.entradaStatus.classList.remove('erro')
  aplicarModoEntrada()
  window.scrollTo(0, 0)
}

function criarSala() {
  if (entradaOcupada || sala) return
  if (!exigirAceite(() => exigirAvisoIp(criarSala))) return
  const nome = obterNome()
  if (!nome) return
  const codigoEscolhido = normalizarCodigoSala(els.codigoNovaSala.value)
  if (els.codigoNovaSala.value.trim() && codigoEscolhido.length < 4) {
    toast('O código ou nome da sala precisa ter pelo menos 4 letras ou números.', 'aviso')
    els.codigoNovaSala.focus()
    return
  }

  // Limite de pessoas selecionado
  let limite = VAGAS_PADRAO
  const vagaSelecionada = document.querySelector('.vagas-opcoes .vaga.ativo')
  if (vagaSelecionada) limite = parseInt(vagaSelecionada.dataset.vagas, 10)

  const codigo = codigoEscolhido || gerarCodigo()
  const chaveDono = criarChaveDono()
  salvarStorage(chaveDonoDaSala(codigo), chaveDono)
  entrarNaSala({ codigo, nome, chaveDono, limite })
}

function entrarComCodigo(codigoForcado) {
  if (entradaOcupada || sala) return
  if (!exigirAceite(() => exigirAvisoIp(() => entrarComCodigo(codigoForcado)))) return
  const nome = obterNome()
  if (!nome) return

  const codigo = codigoForcado || extrairCodigo(els.inputCodigo.value)
  if (codigo.length < 4) {
    toast('Digite um código válido (pelo menos 4 caracteres).', 'aviso')
    els.inputCodigo.focus()
    return
  }

  entrarNaSala({ codigo, nome })
}

async function entrarNaSala({ codigo, nome, chaveDono = '', limite = VAGAS_PADRAO }) {
  if (sala) return

  limparGaleria()
  streamsRemotos.clear()
  verPropriaPrevia = false

  salvarStorage(CHAVE_NOME, nome)
  setEntradaCarregando(true, 'Conectando à sala…')

  // Detecta mobile: touch + tela pequena ou user agent mobile
  const isMobile = ('ontouchstart' in window) &&
    (window.innerWidth <= 768 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent))

  // Default: desktop = auto true (abre vídeo), mobile = auto false (botão Assistir)
  const autoDefault = isMobile ? false : true
  const autoSalvo = lerStorage(CHAVE_AUTO) === '1' ? true : lerStorage(CHAVE_AUTO) === '0' ? false : autoDefault

  // Salva o default detectado se não tinha preferência
  if (lerStorage(CHAVE_AUTO) === '') {
    salvarStorage(CHAVE_AUTO, autoDefault ? '1' : '0')
  }
  // A chave do dono fica só neste navegador. O link de convite nunca carrega
  // a chave (antes vinha em ?dono=), então quem recebe o link não vira dono.
  const chaveArmazenada = lerStorage(chaveDonoDaSala(codigo))
  const chavePossivel = chaveDono || chaveArmazenada
  const souCriador = Boolean(
    chaveArmazenada && chavePossivel && chavePossivel === chaveArmazenada
  )
  const nova = new Sala({
    codigo,
    nome,
    auto: autoSalvo,
    souCriador,
    limite
  })
  ligarEventosSala(nova)
  sala = nova

  try {
    // A sinalização pode ficar muda (relay público bloqueado na rede, VPN,
    // proxy). Sem esse limite a tela ficaria "Conectando…" para sempre.
    let timerEntrada = null
    const estourouTempo = new Promise((resolve, rejeitar) => {
      timerEntrada = setTimeout(() => rejeitar(new Error('TEMPO_ESGOTADO')), 20000)
    })

    await Promise.race([nova.entrar(), estourouTempo])
    clearTimeout(timerEntrada)

    codigoConvite = codigo
    atualizarUrl(codigo)
    mostrarSala()
    renderParticipantes(nova.listaParticipantes(), nova.totalParticipantes, nova.limite)
    renderTransmissores()
    sincronizarGaleria()
    iniciarDiagnostico(nova)
    toast('Você entrou na sala.', 'sucesso')
  } catch (erro) {
    console.error('[app] não entrou na sala', erro)
    clearTimeout(timerEntrada)
    sala = null
    try {
      await nova.sair()
    } catch {
      /* ignore */
    }

    mostrarEntrada()
    const relays = nova.relays?.length ?? 0
    const semSinalizacao = relays === 0

    els.entradaStatus.textContent = erro?.message === 'TEMPO_ESGOTADO'
      ? semSinalizacao
        ? 'A sinalização não conectou (nenhum relay público respondeu). Isso costuma ser rede restritiva, VPN ou proxy. Tente outra rede ou desative a VPN.'
        : 'A sinalização respondeu, mas a sala não abriu a tempo. Recarregue a página e tente de novo.'
      : semSinalizacao
        ? 'Não foi possível entrar: os relays de sinalização não responderam. Verifique a internet, VPN ou proxy.'
        : 'Não foi possível entrar na sala. Verifique a internet e tente de novo. Se persistir, abra o Diagnóstico na sala.'
    els.entradaStatus.classList.add('erro')
    toast(
      semSinalizacao ? 'Sinalização não conectou (0 relays).' : 'Não foi possível entrar na sala.',
      'erro'
    )
  } finally {
    setEntradaCarregando(false)
  }
}

/* ============================== sala ============================== */

function ligarEventosSala(nova) {
  const ativa = () => sala === nova

  nova.addEventListener('participantes', (evento) => {
    if (!ativa()) return
    const { lista, total, max } = evento.detail
    renderParticipantes(lista, total, max)
    renderTransmissores()
  })

  nova.addEventListener('transmissores', () => {
    if (!ativa()) return
    renderTransmissores()
    sincronizarGaleria()
  })

  nova.addEventListener('captura-iniciada', (evento) => {
    if (!ativa()) return
    const { stream, preset: presetId } = evento.detail
    if (stream) {
      const track = stream.getVideoTracks()[0]
      const settings = track?.getSettings?.()
      const preset = PRESETS[presetId]
      if (settings?.width && settings?.height && preset) {
        // Só avisa quando a fonte é realmente menor que o preset. Uma tela
        // ultrawide limitada a 1080p vira 1920×810 e isso é esperado.
        const menorLargura = settings.width < preset.largura * 0.9
        const menorAltura = settings.height < preset.altura * 0.9
        if (menorLargura && menorAltura) {
          toast(
            `⚠ Resolução capturada (${settings.width}×${settings.height}) abaixo do ${preset.rotulo} (${preset.largura}×${preset.altura}). ` +
            'Compartilhe a tela inteira ou uma janela maior.',
            'aviso',
            8000
          )
        }
      }
    }
    renderTransmissores()
    sincronizarGaleria()
  })

  nova.addEventListener('captura-encerrada', () => {
    if (!ativa()) return
    verPropriaPrevia = false
    renderTransmissores()
    sincronizarGaleria()
  })

  // A faixa de áudio terminou no meio da transmissão (a pessoa desmarcou o som
  // no Chrome ou trocou o que estava compartilhando). O vídeo continua: só o
  // botão de som sai de cena e o foco de áudio é limpo.
  nova.addEventListener('audio-mudou', () => {
    if (!ativa()) return
    renderTransmissores()
    sincronizarGaleria()
  })

  nova.addEventListener('transmissao-encerrada-pelo-dono', (evento) => {
    if (!ativa()) return
    const { souAlvo, nomeAlvo, nomeDono } = evento.detail || {}
    if (souAlvo) {
      mostrarModalVideoEncerrado(nomeDono)
    } else if (nomeAlvo) {
      toast(`O dono da sala (${nomeDono}) encerrou a transmissão de ${nomeAlvo}.`, 'aviso', 5000)
    }
  })

  nova.addEventListener('stream-remoto', (evento) => {
    if (!ativa()) return
    const { dono, stream, nome, qualidade, conteudo } = evento.detail
    if (!dono || !stream) return
    streamsRemotos.set(dono, { stream, nome, qualidade, conteudo })
    renderTransmissores()
    sincronizarGaleria()
  })

  nova.addEventListener('stream-removido', (evento) => {
    if (!ativa()) return
    const dono = evento.detail?.dono
    if (dono) streamsRemotos.delete(dono)
    renderTransmissores()
    sincronizarGaleria()
  })

  nova.addEventListener('sala-cheia', (evento) => {
    if (!ativa()) return
    const { limite, motivo } = evento.detail || {}
    mostrarModalSalaCheia(limite, motivo)
  })

  nova.addEventListener('limite-aplicado', (evento) => {
    if (!ativa()) return
    const { nomes } = evento.detail || {}
    if (nomes?.length) toast(`${nomes.join(', ')} saiu${nomes.length > 1 ? 'ram' : ''} da sala (limite).`, 'aviso')
  })

  nova.addEventListener('falha-conexao', (evento) => {
    if (!ativa()) return
    mostrarAvisoConexao(evento.detail)
  })

  nova.addEventListener('relay-falhou', () => {
    if (!ativa()) return
    mostrarAvisoRelay()
  })

  // Nada de falha silenciosa: qualquer erro da sala aparece na tela. Os casos
  // com aviso próprio (sala cheia, conexão, relay) são tratados nos handlers
  // acima; os demais caem aqui e viram aviso curto.
  const errosComAvisoProprio = ['room-full', 'peer-connect-failed', 'relay-failed']
  nova.addEventListener('erro', (evento) => {
    const erro = evento.detail || {}
    console.warn('[app] erro da sala', erro)
    if (errosComAvisoProprio.includes(erro.code)) return

    const mensagem = {
      'handshake-failed': 'A negociação com um participante falhou (handshake). Tente recarregar a página.',
      'decrypt-failed': 'Um participante envião dados que não deram para decriptar. Tente recarregar a página.',
      'identity-failed': 'Não foi possível criar a identidade deste navegador. Tente em uma janela normal (sem anônimo).',
      'banned': 'Você foi impedido de entrar nesta sala.'
    }[erro.code] ?? `Erro na sala (${erro.code || 'desconhecido'}). Tente recarregar a página.`

    toast(mensagem, 'erro')
  })
}

function mostrarSala() {
  if (!sala) return

  els.telaEntrada.hidden = true
  els.telaSala.hidden = false
  document.body.classList.add('em-sala')
  document.body.classList.toggle('sem-captura', !podeTransmitir)

  const codigo = sala.codigo
  codigoConvite = codigo

  els.codigoRodape.textContent = formatarCodigo(codigo)
  atualizarConvite()
  if (ehHostLocal() && !urlBasePublica) {
    detectarTunelExistente()
  }
  els.statusSinalizacao.textContent = 'sinalizando…'
  els.statusSinalizacao.classList.remove('ok', 'ruim')

  limparAvisos()
  els.palcoStatsLabel.textContent = 'Sem vídeo'
  els.palcoStatsLabel.classList.remove('perda')

  if (!podeTransmitir) {
    els.avisoCaptura.hidden = false
    els.avisoCaptura.textContent = window.isSecureContext
      ? 'Este navegador não transmite tela. Use Chrome ou Edge no computador para transmitir; aqui você pode assistir.'
      : 'Para transmitir, abra a página em HTTPS. Aqui você consegue assistir normalmente.'
  } else {
    els.avisoCaptura.hidden = true
    els.avisoCaptura.textContent = ''
  }

  renderPresets()
  renderTransmissores()
  sincronizarGaleria()
  window.scrollTo(0, 0)
}

function iniciarDiagnostico(nova) {
  diagnostico?.parar()
  diagnostico = new Diagnostico({ sala: nova, onResumo: atualizarStatsPalco })
  diagnostico.iniciar()
}

async function sairDaSala({ silencioso = false } = {}) {
  if (!sala) {
    mostrarEntrada()
    return
  }

  if (!silencioso && sala.streamLocal) {
    const confirmar = window.confirm('Você está transmitindo. Sair da sala e encerrar a transmissão?')
    if (!confirmar) return
  }

  const antiga = sala
  sala = null

  diagnostico?.parar()
  diagnostico = null

  try {
    await antiga.sair()
  } catch (erro) {
    console.warn('[app] erro ao sair', erro)
  }

  limparGaleria()
  streamsRemotos.clear()
  verPropriaPrevia = false
  limparAvisos()
  codigoConvite = ''
  atualizarUrl(null)
  fecharModalSalaCheia()
  mostrarEntrada()

  if (!silencioso) toast('Você saiu da sala.')
}

function renderParticipantes(lista, total, max) {
  if (!sala) return

  if (els.contadorParticipantes) {
    els.contadorParticipantes.textContent = `${total}/${max}`
  }
  if (els.participantesContagem) {
    els.participantesContagem.textContent = `${total}/${max}`
  }
  if (els.participantesVazio) {
    els.participantesVazio.hidden = total > 1
  }
  if (els.donoAviso) {
    els.donoAviso.hidden = !sala.souDono
  }

  // Limite de pessoas (só o dono vê e altera)
  if (els.vagasDono && els.selVagas) {
    els.vagasDono.hidden = !sala.souDono
    els.selVagas.value = String(sala.limite)
  }

  if (!els.listaParticipantes) return
  els.listaParticipantes.replaceChildren()

  // Quem está assistindo o quê (o nome vem do estado de perfil sincronizado).
  const meuId = sala.eu?.userId
  const assistindoPor = new Map()
  for (const p of lista) assistindoPor.set(p.id, sala.assistindo(p.id))
  const nomeCurto = (id) => (id === meuId ? 'você' : sala.nomeDoUsuario(id))

  for (const participante of lista) {
    const item = document.createElement('li')
    item.className = 'participant-item'

    // Avatar
    const avatar = document.createElement('span')
    avatar.className = 'participant-avatar'
    avatar.style.background = corDoId(participante.id)
    avatar.textContent = iniciais(participante.nome)
    avatar.setAttribute('aria-hidden', 'true')

    // Info
    const info = document.createElement('div')
    info.className = 'participant-info'

    const nomeRow = document.createElement('div')
    nomeRow.className = 'participant-name-row'

    const nome = document.createElement('span')
    nome.className = 'participant-name'
    nome.textContent = participante.nome

    const badges = document.createElement('div')
    badges.className = 'participant-badges'
    badges.style.display = 'flex'
    badges.style.gap = '4px'
    badges.style.alignItems = 'center'
    badges.style.flexWrap = 'wrap'

    if (participante.eu) {
      const badge = document.createElement('span')
      badge.className = 'badge badge-you'
      badge.textContent = 'você'
      badges.append(badge)
    }

    if (participante.dono) {
      const badge = document.createElement('span')
      badge.className = 'badge badge-owner'
      badge.textContent = 'dono'
      badges.append(badge)
    }

    if (participante.transmitindo) {
      const badge = document.createElement('span')
      badge.className = 'badge badge-live'
      const ponto = document.createElement('span')
      ponto.className = 'ponto-vivo'
      ponto.style.width = '5px'
      ponto.style.height = '5px'
      badge.append(ponto, document.createTextNode('transmitindo'))
      badges.append(badge)

      // Quantas pessoas estão assistindo essa transmissão agora.
      const espectadores = lista.filter(
        (p) => p.id !== participante.id && (assistindoPor.get(p.id) || []).includes(participante.id)
      )
      if (espectadores.length) {
        const ver = document.createElement('span')
        ver.className = 'participant-watching'
        ver.textContent = `${espectadores.length} assistindo`
        ver.title = `Assistindo: ${espectadores.map((p) => p.nome).join(', ')}`
        badges.append(ver)
      }
    } else {
      const vendo = assistindoPor.get(participante.id) || []
      if (vendo.length) {
        const nomes = vendo.map(nomeCurto)
        const texto = document.createElement('span')
        texto.className = 'participant-watching'
        texto.textContent = `assistindo ${nomes[0]}${nomes.length > 1 ? ` +${nomes.length - 1}` : ''}`
        texto.title = `Assistindo: ${nomes.join(', ')}`
        badges.append(texto)
      } else {
        const texto = document.createElement('span')
        texto.textContent = 'na sala'
        texto.style.color = 'var(--color-on-surface-variant)'
        texto.style.fontSize = 'var(--text-body-sm)'
        badges.append(texto)
      }
    }

    // Nome + badges
    const nameWrapper = document.createElement('div')
    nameWrapper.style.display = 'flex'
    nameWrapper.style.alignItems = 'center'
    nameWrapper.style.gap = '8px'
    nameWrapper.style.flexWrap = 'wrap'
    nameWrapper.append(nome, badges)

    // Transmissor deste participante (usado pelos botões abaixo)
    const transmissor = sala.transmissores.find(({ userId }) => userId === participante.id)

    info.append(nameWrapper)
    item.append(avatar, info)

    // Actions (dono da sala)
    const podeExpulsar = sala.souDono && !participante.eu && !participante.dono

    const actions = document.createElement('div')
    actions.className = 'participant-actions'
    actions.style.display = 'flex'
    actions.style.gap = '4px'
    actions.style.flexWrap = 'wrap'
    actions.style.marginLeft = 'auto'

    if (transmissor) {
      // Stop/Encerrar button
      if (transmissor.souEu || sala.souDono) {
        const btnStop = document.createElement('button')
        btnStop.type = 'button'
        btnStop.className = `btn participant-btn btn-sm ${transmissor.souEu ? 'btn-danger' : 'btn-warning'}`
        btnStop.textContent = transmissor.souEu ? 'Parar' : 'Encerrar'
        btnStop.title = transmissor.souEu ? 'Parar transmissão' : 'Encerrar transmissão'
        btnStop.addEventListener('click', () => {
          if (transmissor.souEu) return pararTransmissao()
          sala?.encerrarTransmissaoDe(transmissor.userId)
          toast(`Você encerrou a transmissão de ${transmissor.nome}.`, 'sucesso')
        })
        actions.append(btnStop)
      }
    }

    // Expulsar (dono da sala)
    if (podeExpulsar) {
      const btnExpulsar = document.createElement('button')
      btnExpulsar.type = 'button'
      btnExpulsar.className = 'btn btn-danger btn-sm participant-btn'
      btnExpulsar.textContent = 'Expulsar'
      btnExpulsar.title = 'Remover esta pessoa da sala'
      btnExpulsar.addEventListener('click', () => {
        if (!confirm(`Remover ${participante.nome} da sala?`)) return
        sala.comando.send({ tipo: 'expulsar', alvo: participante.id, limite: sala.limite })
      })
      actions.append(btnExpulsar)
    }

    if (actions.children.length > 0) {
      item.append(actions)
    }

    els.listaParticipantes.append(item)
  }
}

function renderPresets() {
  const bloqueado = Boolean(sala?.souTransmissor) || !podeTransmitir

  for (const botao of [els.preset720, els.preset1080]) {
    const id = botao.dataset.preset
    const ativo = id === presetSelecionado
    botao.classList.toggle('ativo', ativo)
    botao.disabled = bloqueado
    botao.setAttribute('aria-checked', String(ativo))
  }

  const preset = PRESETS[presetSelecionado] || PRESETS[PRESET_PADRAO]
  if (els.presetDetalhe) els.presetDetalhe.textContent = preset.detalhe

  for (const botao of [els.conteudoTexto, els.conteudoJogo]) {
    if (!botao) continue
    const id = botao.dataset.conteudo
    const ativo = id === conteudoSelecionado
    botao.classList.toggle('ativo', ativo)
    botao.disabled = bloqueado
    botao.setAttribute('aria-checked', String(ativo))
  }

  const modo = CONTEUDOS[conteudoSelecionado] || CONTEUDOS[CONTEUDO_PADRAO]
  if (els.conteudoDetalhe) {
    els.conteudoDetalhe.textContent = `${modo.rotulo} · ${modo.detalhe}`
  }
}

function selecionarConteudo(id) {
  if (sala?.souTransmissor) {
    toast('Pare a transmissão para trocar o tipo de conteúdo.', 'aviso')
    return
  }
  conteudoSelecionado = conteudoValido(id)
  salvarStorage(CHAVE_CONTEUDO, conteudoSelecionado)
  renderPresets()
}

function selecionarPreset(id) {
  if (sala?.souTransmissor) {
    toast('Pare a transmissão para trocar a qualidade.', 'aviso')
    return
  }
  presetSelecionado = presetValido(id)
  salvarStorage(CHAVE_PRESET, presetSelecionado)
  renderPresets()
}

/* ==================== transmissores + assinatura seletiva ==================== */

function estaAbertoNaTela(transmissor) {
  if (!sala) return false
  if (transmissor.souEu) return verPropriaPrevia
  return sala.devoVer(transmissor.userId)
}

async function alternarTransmissor(transmissor) {
  if (!sala) return

  if (transmissor.souEu) {
    verPropriaPrevia = !verPropriaPrevia
    renderTransmissores()
    sincronizarGaleria()
    return
  }

  const abrir = !sala.devoVer(transmissor.userId)
  try {
    await sala.alternarVista(transmissor.userId, abrir)
  } catch (erro) {
    console.warn('[app] alternarVista falhou', erro)
    toast('Não foi possível atualizar a transmissão selecionada.', 'erro')
  }
  renderTransmissores()
  sincronizarGaleria()
}

/**
 * Liga/desliga o som da transmissão. Usado pelo botão do painel de cima e
 * pelo ícone no cabeçalho do card da própria prévia.
 */
async function alternarSomTransmissao() {
  if (!sala?.souTransmissor) return

  if (sala.audioLigado) {
    sala.desligarSom()
    renderTransmissores()
    toast('Som desligado. A transmissão continua só com imagem.', 'aviso')
    return
  }

  if (!sala.temSomDisponivel) {
    // A captura veio sem áudio: o Chrome não ofereceu som para essa escolha.
    toast(
      'O Chrome não capturou o som desta tela. Para transmitir som, comece a transmissão de novo e marque "Compartilhar áudio".',
      'erro',
      6000
    )
    return
  }

  if (els.btnAudio) els.btnAudio.disabled = true
  const resultado = await sala.ligarSom()
  if (els.btnAudio) els.btnAudio.disabled = false
  renderTransmissores()

  if (!resultado?.ok) {
    toast('Não foi possível ligar o som.', 'erro')
    return
  }

  toast('Som do que está sendo compartilhado ligado na transmissão.', 'sucesso')
}

/** Mantém o ícone de som dos cards em sincronia com o estado da sala. */
function atualizarBotoesAudioCards() {
  for (const tile of tiles.values()) {
    if (!tile?.audioCardBtn) continue

    // Mesmo critério do botão do painel: só aparece quando a captura tem
    // áudio disponível. A transmissão começa muda, então ele nasce apagado.
    const mostrar = Boolean(sala?.souTransmissor && sala.temSomDisponivel)
    tile.audioCardBtn.hidden = !mostrar
    if (!mostrar) continue

    const ligado = Boolean(sala?.audioLigado)
    tile.audioCardBtn.classList.toggle('ativo', ligado)
    tile.audioCardBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${ligado ? 'volume_off' : 'volume_up'}</span>`
    const rotulo = ligado ? 'Desligar som' : 'Transmitir som'
    tile.audioCardBtn.title = rotulo
    tile.audioCardBtn.setAttribute('aria-label', rotulo)
  }
}

function renderTransmissores() {
  if (!sala) return

  const lista = sala.transmissores
  const souTransmissor = sala.souTransmissor
  const lotado = !souTransmissor && lista.length >= MAX_TRANSMISSORES

  // Painel de transmissão ativa / limite atingido
  if (els.painelTransmitindo) {
    els.painelTransmitindo.hidden = !souTransmissor
  }
  if (els.painelOcupado) {
    els.painelOcupado.hidden = !lotado
  }
  const esconderBotoes = souTransmissor || lotado || !podeTransmitir
  if (els.btnTransmitirTela) els.btnTransmitirTela.hidden = esconderBotoes
  if (els.btnTransmitirJanela) els.btnTransmitirJanela.hidden = esconderBotoes
  if (els.avisoCaptura) {
    els.avisoCaptura.hidden = podeTransmitir
  }

  if (souTransmissor && els.transmitindoDetalhe) {
    const rotulo = PRESETS[sala.presetAtual]?.rotulo || sala.presetAtual || '—'
    const modo = CONTEUDOS[sala.conteudoAtual]?.rotulo || ''
    els.transmitindoDetalhe.textContent = [rotulo, '30 fps', modo].filter(Boolean).join(' · ')
  }

  // Botão de mostrar/ocultar a própria prévia
  if (els.btnAlternarPrevia && els.btnAlternarPreviaTexto) {
    const ligado = souTransmissor && verPropriaPrevia
    els.btnAlternarPreviaTexto.textContent = ligado ? 'Ocultar prévia' : 'Mostrar prévia'
    els.btnAlternarPrevia.title = ligado ? 'Ocultar a sua prévia' : 'Mostrar a sua prévia'
    els.btnAlternarPrevia.setAttribute('aria-label', ligado ? 'Ocultar a sua prévia' : 'Mostrar a sua prévia')
  }

  // Botão de som: só quando a captura TEM áudio (aba do Chrome, janela ou tela
  // inteira com "Compartilhar áudio do sistema" marcado). Não depende mais da
  // superfície escolhida: quem transmite é que decide se manda o som ou não,
  // e a transmissão começa sempre muda.
  if (els.btnAudio && els.btnAudioTexto) {
    const mostrar = souTransmissor && sala.temSomDisponivel
    els.btnAudio.hidden = !mostrar
    els.btnAudio.disabled = !souTransmissor
    if (mostrar) {
      const ligado = Boolean(sala.audioLigado)
      els.btnAudioTexto.textContent = ligado ? 'Desligar som' : 'Transmitir som'
      els.btnAudio.title = ligado
        ? 'Parar de enviar o som (o vídeo continua)'
        : 'Enviar o som do que está sendo compartilhado'
      els.btnAudio.setAttribute('aria-label', els.btnAudio.title)
      els.btnAudio.classList.toggle('ativo', ligado)
    }
  }

  // Ícone de som dentro do card da própria prévia
  atualizarBotoesAudioCards()

  // Segmented controls: refletem a ESCOLHA da pessoa (o que será usado na
  // próxima transmissão). O estado da sala nunca sobrescreve esses botões,
  // senão clicar em "Jogo" também mudava a qualidade aparente.
  renderPresets()

  // Checkbox de modo automático (sidebar)
  if (els.chkAuto) {
    els.chkAuto.checked = Boolean(sala.meuPerfil.auto)
  }
  if (els.chkAutoSala) {
    els.chkAutoSala.checked = Boolean(sala.meuPerfil.auto)
  }

  if (els.transmitirControles) {
    els.transmitirControles.hidden = souTransmissor || lotado || !podeTransmitir
  }

  renderParticipantes(sala.listaParticipantes(), sala.totalParticipantes, sala.limite)
}

/* ============================== galeria ============================== */

function rotuloTransmissao(qualidade, conteudo) {
  const preset = PRESETS[qualidade]?.rotulo || qualidade || ''
  const modo = CONTEUDOS[conteudo]?.rotulo || ''
  return [preset, modo].filter(Boolean).join(' · ')
}

function criarTile({ userId, nome, qualidade, conteudo, souEu, desde, assistindo = false, stream = null }) {
  const el = document.createElement('article')
  el.className = 'transmission-card'
  el.dataset.userId = userId
  if (souEu) el.classList.add('previa')

  const rotulo = rotuloTransmissao(qualidade, conteudo)

  /* ---------------- Cabeçalho ---------------- */
  const cabecalho = document.createElement('header')

  const broadcasterInfo = document.createElement('div')
  broadcasterInfo.className = 'broadcaster-info'

  const avatar = document.createElement('span')
  avatar.className = 'broadcaster-avatar'
  avatar.textContent = (nome || '?').charAt(0).toUpperCase()
  avatar.style.background = corDoId(userId)
  avatar.style.color = '#0b1017'

  const broadcasterName = document.createElement('div')
  broadcasterName.className = 'broadcaster-name'

  const nomeEl = document.createElement('span')
  nomeEl.className = 'name'
  nomeEl.textContent = souEu ? 'Você (prévia)' : nome

  const meta = document.createElement('div')
  meta.className = 'meta'
  const liveBadge = document.createElement('span')
  liveBadge.className = 'live-badge'
  liveBadge.textContent = 'AO VIVO'
  const metaTextEl = document.createElement('span')
  metaTextEl.className = 'meta-text'
  metaTextEl.textContent = `${rotulo} · 30 fps`
  meta.append(liveBadge, metaTextEl)
  broadcasterName.append(nomeEl, meta)
  broadcasterInfo.append(avatar, broadcasterName)

  const acoes = document.createElement('div')
  acoes.className = 'card-actions'

  const routeBadge = document.createElement('span')
  routeBadge.className = 'route-badge'
  routeBadge.textContent = 'P2P direto'

  const maxBtn = document.createElement('button')
  maxBtn.type = 'button'
  maxBtn.className = 'card-action-btn'
  maxBtn.title = 'Expandir em tela cheia'
  maxBtn.setAttribute('aria-label', 'Expandir em tela cheia')
  maxBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">fullscreen</span>'
  maxBtn.addEventListener('click', () => alternarTelaCheiaCard(tile))

  const fecharBtn = document.createElement('button')
  fecharBtn.type = 'button'
  fecharBtn.className = 'card-action-btn'
  fecharBtn.title = souEu ? 'Ocultar prévia' : 'Fechar vídeo'
  fecharBtn.setAttribute('aria-label', souEu ? 'Ocultar prévia' : 'Fechar vídeo')
  fecharBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">close</span>'
  fecharBtn.addEventListener('click', () => {
    const atual = sala?.transmissores.find((t) => t.userId === userId)
    if (atual) {
      alternarTransmissor(atual)
    } else if (souEu) {
      verPropriaPrevia = false
      renderTransmissores()
      sincronizarGaleria()
    } else {
      sala?.alternarVista(userId, false)
    }
  })

  // Botão de som no cabeçalho do card (só na própria prévia de quem transmite):
  // mesmo estilo do maximizar, mesma função do botão do painel de cima.
  let audioCardBtn = null
  if (souEu) {
    audioCardBtn = document.createElement('button')
    audioCardBtn.type = 'button'
    audioCardBtn.className = 'card-action-btn'
    audioCardBtn.hidden = true
    audioCardBtn.title = 'Transmitir som'
    audioCardBtn.setAttribute('aria-label', 'Transmitir som')
    audioCardBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">volume_up</span>'
    audioCardBtn.addEventListener('click', () => alternarSomTransmissao())
    acoes.append(routeBadge, audioCardBtn, maxBtn, fecharBtn)
  } else {
    acoes.append(routeBadge, maxBtn, fecharBtn)
  }
  cabecalho.append(broadcasterInfo, acoes)

  /* ---------------- Corpo ---------------- */
  const corpo = document.createElement('div')
  corpo.className = 'card-body'

  // Estado: clique para assistir
  const watchBtn = document.createElement('button')
  watchBtn.type = 'button'
  watchBtn.className = 'watch-btn'
  watchBtn.hidden = assistindo
  watchBtn.innerHTML = `
    <span class="play-circle">
      <span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>
    </span>
    <div class="watch-btn-content">
      <h2>Clique para assistir a tela de ${nome}</h2>
      <p>${rotulo} · 30 fps. Clique aqui para iniciar o vídeo quando quiser.</p>
    </div>
    <span class="watch-btn-footer">
      <span class="material-symbols-outlined" aria-hidden="true">touch_app</span>
      <span>Começar a assistir</span>
    </span>
  `
  watchBtn.addEventListener('click', () => {
    const transmissor = sala?.transmissores.find((t) => t.userId === userId)
    if (transmissor) alternarTransmissor(transmissor)
  })

  // Estado: assistindo
  const watchingView = document.createElement('div')
  watchingView.className = 'watching-view'
  watchingView.hidden = !assistindo

  const videoWrapper = document.createElement('div')
  videoWrapper.className = 'video-wrapper'

  const video = document.createElement('video')
  video.autoplay = true
  video.muted = true
  video.playsInline = true
  video.setAttribute('playsinline', '')
  video.setAttribute('disablepictureinpicture', '')
  // A moldura passa a seguir a proporção real do vídeo (nunca estica).
  const aoMetadata = () => ajustarProporcaoVideo(tileRef)
  video.addEventListener('loadedmetadata', aoMetadata)
  video.addEventListener('resize', aoMetadata)

  // Nada é desenhado por cima do vídeo: nome, AO VIVO, qualidade e rota ficam
  // no cabeçalho e na barra abaixo do card.

  // A informação de qualidade/fps já aparece no cabeçalho do card (AO VIVO +
  // "1080p · 30 fps"), então nada é desenhado por cima do vídeo.

  videoWrapper.append(video)

  const controlsBar = document.createElement('div')
  controlsBar.className = 'controls-bar'

  const routeInfo = document.createElement('span')
  routeInfo.className = 'route-info'
  routeInfo.textContent = 'P2P direto'

  // Só quem ASSISTE outra pessoa tem botão aqui. A própria prévia não leva
  // "ocultar prévia" no card: esse controle já existe no painel de transmissão.
  let pauseBtn = null
  let audioBtn = null
  if (!souEu) {
    pauseBtn = document.createElement('button')
    pauseBtn.type = 'button'
    pauseBtn.className = 'pause-btn'
    pauseBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">stop_circle</span><span>Parar de assistir</span>'
    pauseBtn.title = 'Parar de assistir'
    pauseBtn.setAttribute('aria-label', 'Parar de assistir')
    pauseBtn.addEventListener('click', () => {
      const transmissor = sala?.transmissores.find((t) => t.userId === userId)
      if (transmissor) {
        alternarTransmissor(transmissor)
      } else {
        sala?.alternarVista(userId, false)
      }
    })

    // Botão de som: só para quem assiste outra pessoa (na própria prévia o som
    // tocando seria eco).
    audioBtn = document.createElement('button')
    audioBtn.type = 'button'
    audioBtn.className = 'audio-btn'
    audioBtn.hidden = true
    audioBtn.innerHTML =
      '<span class="material-symbols-outlined" aria-hidden="true">volume_up</span><span>Ativar som</span>'
    audioBtn.title = 'Ouvir o som desta transmissão'
    audioBtn.setAttribute('aria-label', 'Ouvir o som desta transmissão')
    audioBtn.addEventListener('click', () => {
      // Um só card toca por vez: clicar no que já está tocando desliga tudo,
      // clicar em outro passa o som para ele (e o anterior silencia sozinho).
      definirAudioFoco(tile.userId)
    })

    controlsBar.append(audioBtn, routeInfo, pauseBtn)
  } else {
    controlsBar.append(routeInfo)
  }

  watchingView.append(videoWrapper, controlsBar)

  corpo.append(watchBtn, watchingView)
  el.append(cabecalho, corpo)

  // Referência usada pelos listeners do vídeo (o objeto tile nasce abaixo).
  const tileRef = {
    video,
    videoWrapper
  }

  const tile = {
    userId,
    el,
    video,
    videoWrapper,
    watchBtn,
    watchingView,
    nomeEl,
    metaTextEl,
    routeBadge,
    routeInfo,
    pauseBtn,
    audioBtn,
    audioCardBtn,
    maxBtn,
    fecharBtn,
    stream: null,
    timerReanexo: null,
    timerPlay: null,
    limparUnmute: null,
    souEu,
    desde: desde || Date.now()
  }

  if (stream) atualizarStreamTile(tile, stream)

  return tile
}

async function tentarPlayTile(tile, tentativa = 0) {
  if (!tile?.stream || !tile.video) return
  const stream = tile.stream

  if (tile.timerPlay) {
    clearTimeout(tile.timerPlay)
    tile.timerPlay = null
  }

  try {
    await tile.video.play()
  } catch (erro) {
    if (tile.stream !== stream) return
    // Autoplay bloqueado: o próprio controle nativo do vídeo resolve.
    if (erro?.name === 'NotAllowedError') return
    // AbortError/NotSupportedError costumam ser passageiros.
    if (tentativa < 4) {
      tile.timerPlay = setTimeout(() => {
        tile.timerPlay = null
        if (tile.stream === stream) tentarPlayTile(tile, tentativa + 1)
      }, 600)
    }
  }
}

/**
 * Configura o som de um card.
 *
 * A própria prévia NUNCA toca som (eco). Quem assiste ganha o som de uma
 * transmissão por vez — a que está no `audioFoco`. Se o áudio só chegou agora
 * (a pessoa clicou em "Transmitir som" no meio da transmissão) e ninguém tem
 * foco ainda, essa passa a ser a que toca.
 */
function configurarAudioTile(tile, stream) {
  const video = tile?.video
  if (!video) return

  const temAudio = Boolean(stream?.getAudioTracks?.().length)
  const ganhouAudio = temAudio && !tile.temAudio
  tile.temAudio = temAudio

  if (!temAudio || tile.souEu) {
    // Perdeu o áudio no meio (transmissor desligou ou parou): se era o foco,
    // ele morre para não sobrar um card que diz "Silenciar" sem som nenhum.
    if (audioFoco === tile.userId) audioFoco = null
    video.muted = true
    atualizarBotaoAudioTile(tile)
    return
  }

  // Primeiro card com áudio da galeria: vira o foco automaticamente, porque
  // ninguém clica em "Ouvir este" quando só tem uma transmissão.
  if (ganhouAudio && !audioFoco && !tile.souEu) {
    audioFoco = tile.userId
  }
  if (audioFoco === tile.userId && tile.souEu) audioFoco = null

  aplicarAudioNoTile(tile)
}

/** Atualiza o rótulo/estado do botão de som do card. */
function atualizarBotaoAudioTile(tile) {
  if (!tile?.audioBtn) return

  const temAudio = Boolean(tile.temAudio)
  const tocando = Boolean(taTocando(tile))
  tile.audioBtn.hidden = !temAudio
  if (temAudio) {
    tile.audioBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${tocando ? 'volume_off' : 'volume_up'}</span><span>${tocando ? 'Silenciar' : 'Ouvir este'}</span>`
    const rotulo = tocando ? 'Silenciar o som desta transmissão' : 'Ouvir o som desta transmissão'
    tile.audioBtn.title = rotulo
    tile.audioBtn.setAttribute('aria-label', rotulo)
    tile.audioBtn.classList.toggle('ativo', tocando)
  }
}

/**
 * O som da transmissão está tocando no meu navegador agora?
 *
 * Só um card toca por vez (`audioFoco`); os outros ficam mudos. Quando duas
 * transmissões com áudio existem, quem escolhe qual ouvir é quem assiste.
 */
function taTocando(tile) {
  if (!tile || tile.souEu) return false
  if (!tile.temAudio) return false
  return audioFoco === tile.userId
}

/** Troca (ou limpa) qual transmissão tem som e refaz os cards. */
function definirAudioFoco(userId) {
  if (audioFoco === userId) {
    audioFoco = null
  } else {
    audioFoco = userId
    // Se a transmissão escolhida não tiver áudio, o foco morre na hora e os
    // cards voltam ao normal — ninguém fica com um botão "Silenciar" inútil.
    if (audioFoco && !tiles.get(audioFoco)?.temAudio) audioFoco = null
  }

  for (const tile of tiles.values()) aplicarAudioNoTile(tile)
}

/** Aplica o estado de som em um card: mudo em tudo, menos no foco. */
function aplicarAudioNoTile(tile) {
  const video = tile?.video
  if (!video) return

  const deveTocar = taTocando(tile)
  video.muted = !deveTocar
  if (deveTocar) video.play().catch(() => {})
  atualizarBotaoAudioTile(tile)
}

/**
 * Faz a moldura do vídeo seguir a proporção real da tela compartilhada
 * (ex.: 1920×1080 → 16:9). A imagem nunca estica: ela só ganha ou perde
 * tamanho conforme o espaço disponível no card.
 */
function ajustarProporcaoVideo(tile) {
  const video = tile?.video
  const wrapper = tile?.videoWrapper
  if (!video || !wrapper) return

  const largura = video.videoWidth || 0
  const altura = video.videoHeight || 0
  // Só fontes largas (tela inteira, 16:9, ultrawide) definem a proporção da
  // moldura. Fonte mais alta que larga (janela vertical) mantém a moldura
  // retangular e o vídeo é encaixado dentro dela, sem esticar nem estufar.
  if (largura && altura && largura >= altura) {
    wrapper.style.setProperty('--video-ratio', `${largura} / ${altura}`)
  } else {
    wrapper.style.removeProperty('--video-ratio')
  }
}

function atualizarStreamTile(tile, stream) {
  if (!tile?.video) return

  if (tile.stream === stream && tile.video.srcObject === stream) {
    if (stream && tile.video.paused) tentarPlayTile(tile)
    // O som pode ter sido ligado no meio da transmissão: reavalia aqui.
    configurarAudioTile(tile, stream)
    return
  }

  if (tile.limparUnmute) {
    tile.limparUnmute()
    tile.limparUnmute = null
  }
  if (tile.timerPlay) {
    clearTimeout(tile.timerPlay)
    tile.timerPlay = null
  }

  tile.stream = stream

  if (stream) {
    if (tile.video.srcObject !== stream) {
      tile.video.srcObject = stream
      // Se o decoder ficar esperando keyframe, reanexar força um quadro novo.
      agendarReanexoSePreto(tile, stream)
    }

    const track = stream.getVideoTracks?.()[0]
    if (track) {
      const aoVoltar = () => tentarPlayTile(tile)
      track.addEventListener('unmute', aoVoltar)
      tile.limparUnmute = () => track.removeEventListener('unmute', aoVoltar)
    }

    tentarPlayTile(tile)
    configurarAudioTile(tile, stream)
  } else {
    try {
      tile.video.pause()
    } catch {
      /* ignore */
    }
    tile.video.srcObject = null
  }
}

function agendarReanexoSePreto(tile, stream) {
  if (tile.timerReanexo) clearTimeout(tile.timerReanexo)
  tile.timerReanexo = setTimeout(() => {
    tile.timerReanexo = null
    if (tile.stream !== stream) return
    if (!tile.video?.srcObject) return
    if (tile.video.readyState >= 2) return

    tile.video.srcObject = null
    setTimeout(() => {
      if (tile.stream !== stream) return
      tile.video.srcObject = stream
      tentarPlayTile(tile)
    }, 150)
  }, 3000)
}

/**
 * Expande/restaura o card em tela cheia do navegador (não mexe no layout da sala).
 * Esc ou o mesmo botão voltam ao tamanho normal.
 */
async function alternarTelaCheiaCard(tile) {
  if (!tile?.el) return

  try {
    if (document.fullscreenElement === tile.el) {
      await document.exitFullscreen()
    } else if (document.fullscreenElement) {
      // Outro card está em tela cheia: troca direto para este.
      await document.exitFullscreen()
      await tile.el.requestFullscreen()
    } else {
      await tile.el.requestFullscreen()
    }
  } catch (erro) {
    console.warn('[app] tela cheia falhou', erro)
    toast('Não foi possível entrar em tela cheia neste vídeo.', 'erro')
  }
}

function atualizarBotoesTelaCheia() {
  const cheio = document.fullscreenElement
  for (const tile of tiles.values()) {
    const ativo = Boolean(cheio && tile.el === cheio)
    tile.maxBtn?.classList.toggle('ativo', ativo)
    if (!tile.maxBtn) continue
    const rotulo = ativo ? 'Restaurar tamanho' : 'Expandir em tela cheia'
    tile.maxBtn.title = rotulo
    tile.maxBtn.setAttribute('aria-label', rotulo)
    tile.maxBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">${ativo ? 'fullscreen_exit' : 'fullscreen'}</span>`
  }
}

document.addEventListener('fullscreenchange', atualizarBotoesTelaCheia)

/**
 * Alterna o card entre "clique para assistir" e "assistindo".
 */
function atualizarEstadoTile(tile, assistindo, stream) {
  if (!tile) return

  tile.watchBtn.hidden = assistindo
  tile.watchingView.hidden = !assistindo

  if (assistindo) {
    atualizarStreamTile(tile, stream)
  } else {
    atualizarStreamTile(tile, null)
  }
}

function removerTile(userId) {
  const tile = tiles.get(userId)
  if (!tile) return

  if (tile.timerReanexo) {
    clearTimeout(tile.timerReanexo)
    tile.timerReanexo = null
  }
  if (tile.limparUnmute) {
    tile.limparUnmute()
    tile.limparUnmute = null
  }
  if (tile.timerPlay) {
    clearTimeout(tile.timerPlay)
    tile.timerPlay = null
  }
  try {
    tile.video?.pause()
  } catch {
    /* ignore */
  }
  if (tile.video) tile.video.srcObject = null
  tile.el.remove()
  // Se o card estava em tela cheia, sai antes de removê-lo.
  if (document.fullscreenElement === tile.el) {
    document.exitFullscreen().catch(() => {})
  }

  tiles.delete(userId)
}

function limparGaleria() {
  for (const userId of [...tiles.keys()]) {
    removerTile(userId)
  }
  if (timerGaleria) {
    clearInterval(timerGaleria)
    timerGaleria = null
  }
  if (els.galeria) {
    els.galeria.classList.add('vazia')
    els.galeria.classList.remove('single')
  }
}

function atualizarTimersGaleria() {
  for (const tile of tiles.values()) {
    if (tile.tempoEl) tile.tempoEl.textContent = formatarDuracao(tile.desde)
  }
}

function sincronizarGaleria() {
  if (!sala) return

  const transmissores = sala.transmissores
  const auto = sala.meuPerfil.auto

  // Cria/atualiza cards para TODOS os transmissores (exceto própria prévia)
  // O estado 'assistindo' determina se mostra vídeo ou click-to-watch
  for (const t of transmissores) {
    if (t.souEu) continue // Própria prévia é controlada separadamente

    const assistindo = estaAbertoNaTela(t)
    const stream = assistindo ? streamsRemotos.get(t.userId)?.stream ?? null : null

    let tile = tiles.get(t.userId)
    if (!tile) {
      // Cria novo card
      const tile = criarTile({
        userId: t.userId,
        nome: t.nome,
        qualidade: t.qualidade,
        conteudo: t.conteudo,
        souEu: false,
        desde: t.desde,
        assistindo,
        stream
      })
      tiles.set(t.userId, tile)
      els.galeria.append(tile.el)
    } else {
      // Atualiza estado de assistindo
      atualizarEstadoTile(tile, assistindo, streamsRemotos.get(t.userId)?.stream ?? null)
      // Atualiza metadados
      const rotulo = rotuloTransmissao(t.qualidade, t.conteudo)
      tile.nomeEl.textContent = t.nome
      tile.metaTextEl.textContent = `${rotulo} · 30 fps`
      if (t.desde) tile.desde = t.desde
    }
  }

  // Própria prévia (se estiver ativa)
  if (verPropriaPrevia && sala.souTransmissor) {
    const meuId = sala.eu?.userId
    if (meuId) {
      let tile = tiles.get(meuId)
      if (!tile) {
        const tile = criarTile({
          userId: meuId,
          nome: sala.nome,
          qualidade: sala.presetAtual,
          conteudo: sala.conteudoAtual,
          souEu: true,
          desde: Date.now(),
          assistindo: true,
          stream: sala.streamLocal
        })
        tiles.set(meuId, tile)
        els.galeria.append(tile.el)
      } else {
        tile.nomeEl.textContent = 'Você (prévia)'
        const rotulo = rotuloTransmissao(sala.presetAtual, sala.conteudoAtual)
        tile.metaTextEl.textContent = `${rotulo} · 30 fps`
        atualizarEstadoTile(tile, true, sala.streamLocal)
      }
    }
  }

  // Remove tiles de transmissores que saíram.
  // A própria prévia NUNCA entra aqui: ela é controlada só por verPropriaPrevia,
  // senão o card continuaria na tela depois de "ocultar prévia".
  const transmissorIds = new Set(
    transmissores.filter(t => !t.souEu).map(t => t.userId)
  )
  if (verPropriaPrevia && sala.souTransmissor) {
    transmissorIds.add(sala.eu?.userId)
  }
  for (const userId of [...tiles.keys()]) {
    if (!transmissorIds.has(userId)) {
      removerTile(userId)
    }
  }

  const temTiles = tiles.size > 0
  if (els.galeria) {
    els.galeria.classList.toggle('vazia', !temTiles)
    els.galeria.classList.toggle('single', tiles.size === 1)
  }

  if (temTiles && !timerGaleria) {
    timerGaleria = setInterval(atualizarTimersGaleria, 1000)
  } else if (!temTiles && timerGaleria) {
    clearInterval(timerGaleria)
    timerGaleria = null
  }

  // Cards recém-criados já entram com o ícone de som no estado certo.
  atualizarBotoesAudioCards()
}

function atualizarStatsPalco(resumo) {
  if (!resumo) {
    els.palcoStatsLabel.textContent = tiles.size > 0 ? 'aguardando estatísticas…' : 'Sem vídeo'
    els.palcoStatsLabel.classList.remove('perda')
    els.palcoStatsLabel.classList.remove('banda-baixa')
    return
  }

  const partes = []
  if (resumo.resolucao && resumo.resolucao !== '—') partes.push(resumo.resolucao)
  if (resumo.fps != null) partes.push(`${Math.round(resumo.fps)} fps`)
  if (resumo.bitrate != null) {
    partes.push(`${resumo.direcao === 'envio' ? '↑' : '↓'} ${formatarBitrate(resumo.bitrate)}`)
  }
  if (resumo.perda != null) partes.push(`perda ${formatarPercentual(resumo.perda)}`)

  if (resumo.direcao === 'envio') {
    if (resumo.conexoes === 0) partes.push('sem viewers')
    else partes.push(`${resumo.conexoes} conex${resumo.conexoes > 1 ? 'ões' : 'ão'}`)
  }

  if (resumo.reduzido) {
    partes.push(resumo.direcao === 'envio' ? 'enviando reduzido' : 'recebendo reduzido')
  }

  els.palcoStatsLabel.textContent = partes.length ? partes.join(' · ') : 'Sem vídeo'
  els.palcoStatsLabel.classList.toggle('perda', (resumo.perda ?? 0) >= 5)
  els.palcoStatsLabel.classList.toggle('banda-baixa', resumo.limitacao === 'bandwidth' || Boolean(resumo.reduzido))
  els.palcoStatsLabel.title = resumo.reduzido
    ? resumo.direcao === 'envio'
      ? `O encoder está enviando ${resumo.resolucao} em vez de ${resumo.captura || 'capturar a resolução do preset'}.`
      : 'O transmissor está enviando em resolução menor: o upload dele está limitado. Peça 720p ou menos viewers.'
    : resumo.rota === 'TURN (relay)'
      ? 'Conexão via relay TURN: a banda é menor que numa conexão direta.'
      : ''

  // Aviso no painel de transmissão se banda está limitando
  if (resumo.direcao === 'envio' && resumo.limitacao === 'bandwidth') {
    if (!els.transmitindoDetalhe.dataset.bandaAviso) {
      els.transmitindoDetalhe.dataset.bandaAviso = '1'
      toast('⚠ Upload limitado: a qualidade caiu para não travar. Tente 720p ou menos viewers.', 'aviso', 6000)
    }
  } else {
    delete els.transmitindoDetalhe.dataset.bandaAviso
  }
}

/* ============================== transmissão ============================== */

async function iniciarTransmissao(superficie) {
  if (!sala) return

  if (!podeTransmitir) {
    toast(
      window.isSecureContext
        ? 'Este navegador não permite compartilhar tela. Use Chrome ou Edge no computador.'
        : 'Para transmitir, a página precisa estar em HTTPS.',
      'erro'
    )
    return
  }

  els.btnTransmitirTela.disabled = true
  els.btnTransmitirJanela.disabled = true

  try {
    await sala.iniciarTransmissao({ preset: presetSelecionado, superficie, conteudo: conteudoSelecionado })
    verPropriaPrevia = true
  } catch (erro) {
    if (erro.name === 'NotAllowedError' || erro.name === 'AbortError') {
      toast('Você cancelou a escolha da tela.', 'aviso')
    } else if (erro.name === 'NotReadableError') {
      toast('Não foi possível capturar essa tela. Tente outra janela ou o monitor inteiro.', 'erro')
    } else if (erro.name === 'OverconstrainedError') {
      toast('Essa resolução não é suportada pela tela. Tente 720p.', 'erro')
    } else if (erro.code === 'LIMITE_TRANSMISSOES') {
      toast('Limite de transmissões simultâneas atingido.', 'aviso')
    } else if (erro.code === 'SEM_SUPORTE') {
      toast('Este navegador não permite compartilhar tela.', 'erro')
    } else {
      console.error('[app] falha ao transmitir', erro)
      toast('Não foi possível iniciar a transmissão.', 'erro')
    }
  } finally {
    els.btnTransmitirTela.disabled = false
    els.btnTransmitirJanela.disabled = false
    if (sala) {
      renderTransmissores()
      sincronizarGaleria()
    }
  }
}

async function pararTransmissao() {
  if (!sala) return
  try {
    await sala.pararTransmissao()
  } catch (erro) {
    console.warn('[app] falha ao parar', erro)
    toast('Não foi possível parar a transmissão.', 'erro')
  }
}

/* ============================== avisos ============================== */

function criarAviso(chave, titulo, texto, tipo = '') {  if (avisosMostrados.has(chave)) return
  avisosMostrados.add(chave)

  const caixa = document.createElement('div')
  caixa.className = `aviso${tipo ? ` aviso-${tipo}` : ''}`

  const conteudo = document.createElement('div')
  conteudo.className = 'aviso-texto'

  const forte = document.createElement('strong')
  forte.textContent = titulo
  const paragrafo = document.createElement('span')
  paragrafo.textContent = texto

  conteudo.append(forte, paragrafo)

  const fechar = document.createElement('button')
  fechar.type = 'button'
  fechar.className = 'aviso-close'
  fechar.setAttribute('aria-label', 'Fechar aviso')
  fechar.textContent = '×'
  fechar.addEventListener('click', () => caixa.remove())

  caixa.append(conteudo, fechar)
  els.avisos.append(caixa)
}

function mostrarAvisoConexao({ nome, codigo, peerId, turnConfigurado }) {
  const conhecido = nome && !nome.startsWith('Convidado')
  const quem = conhecido
    ? `${nome}${codigo ? ` (${codigo})` : ''}`
    : `o participante ${codigo || '—'}`

  const relays = sala?.relays?.length ?? 0
  const detalheSinalizacao = relays
    ? `Sinalização OK (${relays} relay${relays > 1 ? 's' : ''}).`
    : 'A sinalização também está sem relays: a internet de um dos lados pode estar bloqueando os relays públicos.'

  criarAviso(
    `conexao:${peerId || nome || 'peer'}`,
    `Não foi possível conectar com ${quem}`,
    [
      turnConfigurado
        ? 'O TURN configurado também falhou. Confira a URL e as credenciais.'
        : 'A rede de um dos lados pode ser restritiva (CGNAT, NAT simétrico ou VPN) e não há TURN sobrando para religar.',
      detalheSinalizacao,
      'Abra o Diagnóstico para ver a rota (Direta ou TURN). Em VPN (Cloudflare One Client, por exemplo), desative ou use só o modo DNS.'
    ].join(' ')
  )
}

function mostrarAvisoRelay() {
  criarAviso(
    'relay',
    'Sinalização indisponível',
    'Os relays públicos não responderam. Verifique sua internet e recarregue a página.',
    'erro'
  )
}

function limparAvisos() {
  els.avisos.replaceChildren()
  avisosMostrados.clear()
}

const ICONE_MODAL_SALA = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke-linecap="round" />
    <path d="M17 8h5M19.5 5.5v5" stroke-linecap="round" />
  </svg>`

const ICONE_MODAL_VIDEO = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
    <rect x="3" y="4" width="18" height="13" rx="2" />
    <path d="M8 21h8M12 17v4" stroke-linecap="round" />
    <path d="M9.5 8.5l5 5M14.5 8.5l-5 5" stroke-linecap="round" />
  </svg>`

function abrirModal({ titulo, texto, html = false, icone, acao, rotulo }) {
  modalAcao = acao
  els.modalTitulo.textContent = titulo
  if (html) els.modalTexto.innerHTML = texto
  else els.modalTexto.textContent = texto
  if (els.modalIcone) els.modalIcone.innerHTML = icone || ICONE_MODAL_SALA
  els.btnVoltarCheia.textContent = rotulo
  els.modalSalaCheia.hidden = false
  document.body.classList.add('modal-aberto')
  setTimeout(() => els.btnVoltarCheia.focus(), 0)
}

function mostrarModalSalaCheia(limite = 5, motivo = 'limite') {
  if (motivo === 'expulso') {
    abrirModal({
      titulo: 'Você foi removido da sala',
      texto: 'O dono da sala removeu você da sala.',
      icone: ICONE_MODAL_SALA,
      acao: 'sair',
      rotulo: 'Voltar ao início'
    })
    // Sai automaticamente após 2s sem precisar clicar
    setTimeout(() => {
      if (modalAcao === 'sair' && !els.modalSalaCheia.hidden) voltarDaSalaCheia()
    }, 2000)
    return
  }

  abrirModal({
    titulo: 'Sala cheia',
    texto: `O limite é de <strong>${limite} pessoas</strong> na sala. Peça para alguém sair ou crie outra sala.`,
    html: true,
    icone: ICONE_MODAL_SALA,
    acao: 'sair',
    rotulo: 'Voltar ao início'
  })
}

function mostrarModalVideoEncerrado(nomeDono) {
  abrirModal({
    titulo: 'Seu vídeo foi encerrado',
    texto: nomeDono
      ? `O dono da sala (${nomeDono}) encerrou a sua transmissão. Você continua na sala.`
      : 'O dono da sala encerrou a sua transmissão. Você continua na sala.',
    icone: ICONE_MODAL_VIDEO,
    acao: 'ok',
    rotulo: 'Entendi'
  })
}

function fecharModalSalaCheia() {
  els.modalSalaCheia.hidden = true
  document.body.classList.remove('modal-aberto')
}

async function voltarDaSalaCheia() {
  fecharModalSalaCheia()
  await sairDaSala({ silencioso: true })
}

function atualizarConvite() {
  if (!sala) return

  els.linkSala.value = linkDaSala(sala.codigo)

  const local = ehHostLocal()
  const temPublico = Boolean(urlBasePublica)

  els.btnCompartilhar.disabled = tunelIniciando
  els.btnCopiarLink.disabled = tunelIniciando

  if (local && !temPublico) {
    els.btnCompartilhar.textContent = tunelIniciando
      ? 'Gerando link público (4G)…'
      : 'Compartilhar link (4G / externo)'
    els.avisoLinkLocal.hidden = false
    els.avisoLinkLocal.classList.remove('dica-sucesso')
    els.avisoLinkLocal.classList.add('dica-aviso')
    els.avisoLinkLocal.textContent =
      'Você está no endereço local. Clique em "Compartilhar link (4G / externo)" para gerar e copiar o link público com o código da sala.'
  } else if (local && temPublico) {
    els.btnCompartilhar.textContent = 'Compartilhar link da sala'
    els.avisoLinkLocal.hidden = false
    els.avisoLinkLocal.classList.remove('dica-aviso')
    els.avisoLinkLocal.classList.add('dica-sucesso')
    els.avisoLinkLocal.textContent =
      'Link público pronto! Quem abrir pelo 4G ou fora da sua rede já entra direto na sala.'
  } else {
    els.btnCompartilhar.textContent = 'Compartilhar link da sala'
    els.avisoLinkLocal.hidden = true
    els.avisoLinkLocal.textContent = ''
  }
}

async function detectarTunelExistente() {
  try {
    const resp = await fetch('/__tunel')
    if (!resp.ok) return
    const dados = await resp.json()
    if (dados?.ativo && dados.url) {
      urlBasePublica = dados.url
      atualizarConvite()
    }
  } catch {
    /* build estático sem middleware dev */
  }
}

async function garantirLinkExterno() {
  if (!sala) return null
  if (!ehHostLocal() || urlBasePublica) {
    return linkDaSala(sala.codigo)
  }

  tunelIniciando = true
  atualizarConvite()
  toast('Gerando link público (4G)… aguarde alguns segundos.')

  try {
    const resp = await fetch('/__tunel', { method: 'POST' })
    const dados = await resp.json().catch(() => null)
    if (!resp.ok || !dados?.url) {
      throw new Error(dados?.erro || 'Túnel indisponível')
    }
    urlBasePublica = dados.url
    atualizarConvite()
    return linkDaSala(sala.codigo)
  } catch (erro) {
    console.warn('[app] falha ao iniciar túnel público', erro)
    toast(
      'Não foi possível gerar o link público automaticamente. Use a opção 3 do tela-p2p.bat ou publique a pasta dist/.',
      'erro',
      5500
    )
    return null
  } finally {
    tunelIniciando = false
    atualizarConvite()
  }
}

async function compartilharSala() {
  if (!sala) return

  const precisouGerar = ehHostLocal() && !urlBasePublica
  const url = await garantirLinkExterno()
  if (!url) return

  if (!precisouGerar && navigator.share) {
    try {
      await navigator.share({
        title: 'Tela P2P',
        text: `Entra na minha sala (${formatarCodigo(sala.codigo)}) para compartilhar tela:`,
        url
      })
      return
    } catch (erro) {
      if (erro.name === 'AbortError') return
      console.warn('[app] share falhou, copiando link', erro)
    }
  }

  await copiar(
    url,
    'Link da sala pronto e copiado! Envie para quem vai entrar (inclusive no 4G).'
  )
}

/* ======================= termos de uso / privacidade ====================== */

function termosAceitos() {
  return lerStorage(CHAVE_TERMOS) === VERSAO_TERMOS
}

/**
 * Abre o modal de termos. `obrigatorio` = aceite antes de usar (sem fechar);
 * sem ele, é só leitura (links do rodapé/entrada).
 */
function abrirTermos({ obrigatorio = false, aoAceitar = null } = {}) {
  if (!els.modalTermos) return

  // Injeta o conteúdo completo (termos + privacidade + checkbox de aceite)
  if (els.termosCorpo) {
    els.termosCorpo.innerHTML = TERMOS_USO + POLITICA_PRIVACIDADE
  }

  termosObrigatorio = Boolean(obrigatorio)
  acaoPendenteTermos = typeof aoAceitar === 'function' ? aoAceitar : null

  els.modalTermos.hidden = false
  document.body.classList.add('modal-aberto')

  const leitura = !termosObrigatorio
  if (els.termosAceite) els.termosAceite.hidden = leitura
  if (els.btnAceitarTermos) els.btnAceitarTermos.hidden = leitura
  if (els.btnFecharTermos) els.btnFecharTermos.hidden = leitura ? false : true
  if (els.btnFecharTermos2) els.btnFecharTermos2.hidden = !leitura
  if (els.termosErro) els.termosErro.hidden = true

  if (termosObrigatorio) {
    if (els.chkTermos) els.chkTermos.checked = false
    if (els.btnAceitarTermos) els.btnAceitarTermos.disabled = true
  }

  if (els.termosCorpo) {
    els.termosCorpo.scrollTop = 0
    setTimeout(() => els.termosCorpo.focus(), 0)
  }
}

function fecharTermos() {
  // Enquanto o aceite é obrigatório, o modal não fecha por X, clique fora
  // ou Esc: só aceitando.
  if (termosObrigatorio || !els.modalTermos || els.modalTermos.hidden) return
  els.modalTermos.hidden = true
  document.body.classList.remove('modal-aberto')
  acaoPendenteTermos = null
}

function aceitarTermos() {
  if (!els.chkTermos?.checked) {
    if (els.termosErro) els.termosErro.hidden = false
    return
  }

  salvarStorage(CHAVE_TERMOS, VERSAO_TERMOS)
  const acao = acaoPendenteTermos
  acaoPendenteTermos = null
  termosObrigatorio = false
  if (els.modalTermos) els.modalTermos.hidden = true
  document.body.classList.remove('modal-aberto')

  // Continua o que a pessoa estava tentando fazer (criar ou entrar).
  if (acao) setTimeout(acao, 0)
}

/** Devolve true se já pode seguir; senão abre o aceite e retorna false. */
function exigirAceite(acao) {
  if (termosAceitos()) return true
  abrirTermos({ obrigatorio: true, aoAceitar: acao })
  return false
}

/* ========================= aviso de IP (conexão P2P) ======================= */

function ipAvisoVisto() {
  return lerStorage('tela-p2p:ip-aviso') === '1'
}

function marcarIpAvisoVisto() {
  salvarStorage('tela-p2p:ip-aviso', '1')
}

function abrirAvisoIp({ aoContinuar = null } = {}) {
  if (!els.modalIp) return

  if (els.modalIpCorpo) {
    els.modalIpCorpo.innerHTML = AVISO_IP_TEXTO
  }

  els.modalIp.hidden = false
  document.body.classList.add('modal-aberto')

  // Guarda o callback para depois de clicar "Entendi"
  window._ipAvisoContinuar = typeof aoContinuar === 'function' ? aoContinuar : null
}

function fecharAvisoIp() {
  if (!els.modalIp || els.modalIp.hidden) return
  els.modalIp.hidden = true
  document.body.classList.remove('modal-aberto')
  const fn = window._ipAvisoContinuar
  window._ipAvisoContinuar = null
  if (fn) setTimeout(fn, 0)
}

function exigirAvisoIp(acao) {
  // Só mostra se ainda não viu
  if (ipAvisoVisto()) return true
  abrirAvisoIp({ aoContinuar: acao })
  return false
}

/* ============================== apoio via pix ============================== */

let pixPayload = ''

function abrirModalPix() {
  if (!pixPayload || !els.modalPix) return
  els.modalPix.hidden = false
  document.body.classList.add('modal-aberto')
  setTimeout(() => els.btnFecharPix2?.focus(), 0)
}

function fecharModalPix() {
  if (!els.modalPix || els.modalPix.hidden) return
  els.modalPix.hidden = true
  document.body.classList.remove('modal-aberto')
}

/** Monta o BR Code uma única vez e distribui QR/código nos pontos de apoio. */
function configurarApoioPix() {
  if (!PIX.chave) return

  try {
    pixPayload = montarPayloadPix(PIX)
  } catch (erro) {
    console.warn('Apoio via Pix desativado:', erro)
    return
  }

  const svg = svgQrPix(pixPayload)
  for (const alvo of [els.pixQrEntrada, els.pixQrSala, els.pixQrGrande]) {
    if (alvo) alvo.innerHTML = svg
  }
  if (els.pixCodigoEntrada) els.pixCodigoEntrada.value = pixPayload
  if (els.pixCodigoSala) els.pixCodigoSala.value = pixPayload
  if (els.pixCodigoModal) els.pixCodigoModal.value = pixPayload
  for (const bloco of [els.btnApoiar, els.apoioEntrada, els.cardApoio]) {
    if (bloco) bloco.hidden = false
  }
  els.entradaArea?.classList.add('com-apoio')

  const copiarPix = () => copiar(pixPayload, 'Código Pix copiado.')
  els.btnCopiarPixEntrada?.addEventListener('click', copiarPix)
  els.btnCopiarPixSala?.addEventListener('click', copiarPix)
  els.btnCopiarPixModal?.addEventListener('click', copiarPix)

  els.btnApoiar?.addEventListener('click', abrirModalPix)
  els.btnAmpliarPix?.addEventListener('click', abrirModalPix)
  els.btnAmpliarPixSala?.addEventListener('click', abrirModalPix)
  els.btnFecharPix?.addEventListener('click', fecharModalPix)
  els.btnFecharPix2?.addEventListener('click', fecharModalPix)
  els.modalPix?.addEventListener('click', (evento) => {
    if (evento.target === els.modalPix) fecharModalPix()
  })
}

/* ============================== eventos ============================== */

function configurarEventos() {
  configurarApoioPix()

  // Termos de uso / privacidade (leitura) e aceite obrigatório.
  for (const link of [
    els.linkTermosEntrada,
    els.linkPrivacidadeEntrada,
    els.linkTermosRodape,
    els.linkPrivacidadeRodape
  ]) {
    link?.addEventListener('click', () => abrirTermos())
  }
  els.chkTermos?.addEventListener('change', () => {
    if (els.btnAceitarTermos) els.btnAceitarTermos.disabled = !els.chkTermos.checked
    if (els.chkTermos.checked && els.termosErro) els.termosErro.hidden = true
  })
  els.btnAceitarTermos?.addEventListener('click', aceitarTermos)
  els.btnFecharTermos?.addEventListener('click', fecharTermos)
  els.btnFecharTermos2?.addEventListener('click', fecharTermos)
  els.modalTermos?.addEventListener('click', (evento) => {
    if (evento.target === els.modalTermos) fecharTermos()
  })

  // Modal de aviso de IP
  els.btnEntendiIp?.addEventListener('click', () => {
    marcarIpAvisoVisto()
    fecharAvisoIp()
  })
  els.btnFecharIp?.addEventListener('click', fecharAvisoIp)
  els.modalIp?.addEventListener('click', (evento) => {
    if (evento.target === els.modalIp) fecharAvisoIp()
  })

  els.btnCriar.addEventListener('click', criarSala)
  els.btnEntrarCodigo.addEventListener('click', () => entrarComCodigo())
  els.btnEntrarConvite.addEventListener('click', () => entrarComCodigo(codigoConvite))

  els.linkCriarOutra.addEventListener('click', () => {
    codigoConvite = ''
    atualizarUrl(null)
    els.inputCodigo.value = ''
    aplicarModoEntrada()
    els.nome.focus()
  })

  els.nome.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter') return
    evento.preventDefault()
    if (codigoConvite) entrarComCodigo(codigoConvite)
    else if (els.inputCodigo.value.trim()) entrarComCodigo()
    else criarSala()
  })

  els.inputCodigo.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault()
      entrarComCodigo()
    }
  })

  // Limite de pessoas na criação da sala
  for (const btn of document.querySelectorAll('.vagas-opcoes .vaga')) {
    btn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('.vagas-opcoes .vaga')) b.classList.remove('ativo')
      btn.classList.add('ativo')
    })
  }

  els.preset720.addEventListener('click', () => selecionarPreset('720p30'))
  els.preset1080.addEventListener('click', () => selecionarPreset('1080p30'))
  els.conteudoTexto?.addEventListener('click', () => selecionarConteudo('texto'))
  els.conteudoJogo?.addEventListener('click', () => selecionarConteudo('jogo'))

  els.btnTransmitirTela.addEventListener('click', () => iniciarTransmissao('monitor'))
  els.btnTransmitirJanela.addEventListener('click', () => iniciarTransmissao('window'))
  els.btnParar.addEventListener('click', pararTransmissao)

  // Mostrar/ocultar a própria prévia enquanto transmite.
  if (els.btnAlternarPrevia) {
    els.btnAlternarPrevia.addEventListener('click', () => {
      if (!sala?.souTransmissor) return
      verPropriaPrevia = !verPropriaPrevia
      renderTransmissores()
      sincronizarGaleria()
    })
  }

  // Ligar/desligar o som da transmissão (botão do painel e o ícone no card).
  if (els.btnAudio) {
    els.btnAudio.addEventListener('click', () => alternarSomTransmissao())
  }

  if (els.selVagas) {
    els.selVagas.addEventListener('change', async () => {
      if (!sala || !sala.souDono) return
      const limite = parseInt(els.selVagas.value, 10)
      await sala.definirLimite(limite)
    })
  }

  // Config popover
  if (els.btnConfigSala && els.popoverConfigSala) {
    const fecharPopover = () => {
      els.popoverConfigSala.hidden = true
      els.btnConfigSala.setAttribute('aria-expanded', 'false')
    }
    els.btnConfigSala.addEventListener('click', (e) => {
      e.stopPropagation()
      const abrir = els.popoverConfigSala.hidden
      els.popoverConfigSala.hidden = !abrir
      els.btnConfigSala.setAttribute('aria-expanded', String(abrir))
    })
    document.addEventListener('click', (e) => {
      if (els.popoverConfigSala.hidden) return
      if (els.popoverConfigSala.contains(e.target)) return
      if (els.btnConfigSala.contains(e.target)) return
      fecharPopover()
    })
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || els.popoverConfigSala.hidden) return
      fecharPopover()
      els.btnConfigSala.focus()
    })
  }

  // Checkbox auto na popover
  if (els.chkAutoSala) {
    els.chkAutoSala.addEventListener('change', async () => {
      const ligado = els.chkAutoSala.checked
      salvarStorage(CHAVE_AUTO, ligado ? '1' : '0')
      if (els.chkAuto) els.chkAuto.checked = ligado
      if (!sala) return
      try {
        await sala.definirAuto(ligado, ligado ? null : [...streamsRemotos.keys()])
        renderTransmissores()
        sincronizarGaleria()
      } catch (erro) {
        console.warn('[app] definirAuto falhou', erro)
      }
    })
  }

  // Diagnostic accordion
  if (els.btnDiagnostico && els.diagnosticoConteudo) {
    els.btnDiagnostico.addEventListener('click', () => {
      const aberto = els.btnDiagnostico.getAttribute('aria-expanded') === 'true'
      els.btnDiagnostico.setAttribute('aria-expanded', String(!aberto))
      els.diagnosticoConteudo.hidden = aberto
    })
  }

  els.btnCopiarCodigo.addEventListener('click', () => {
    if (sala) copiar(formatarCodigo(sala.codigo), 'Código copiado.')
  })
  els.btnCopiarLink.addEventListener('click', () => {
    if (sala) copiar(linkDaSala(sala.codigo), 'Link copiado.')
  })
  els.btnCompartilhar.addEventListener('click', compartilharSala)

  els.btnSair.addEventListener('click', () => sairDaSala())
  els.marcaSala.addEventListener('click', (evento) => {
    evento.preventDefault()
    sairDaSala()
  })

  els.btnVoltarCheia.addEventListener('click', () => {
    if (modalAcao === 'ok') {
      fecharModalSalaCheia()
      return
    }
    voltarDaSalaCheia()
  })

  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return
    if (els.modalTermos && !els.modalTermos.hidden) {
      evento.preventDefault()
      fecharTermos()
      return
    }
    if (els.modalPix && !els.modalPix.hidden) {
      evento.preventDefault()
      fecharModalPix()
      return
    }
    if (!els.modalSalaCheia.hidden) {
      evento.preventDefault()
      if (modalAcao === 'ok') fecharModalSalaCheia()
      else voltarDaSalaCheia()
    }
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    diagnostico?.atualizar()
    // Ao voltar de outra janela/aba, o navegador pode ter pausado ou
    // desacelerado os <video>. Retoma a reprodução e reanexa se ficou preto.
    for (const tile of tiles.values()) {
      tentarPlayTile(tile)
      if (tile.stream) agendarReanexoSePreto(tile, tile.stream)
    }
  })

  window.addEventListener('beforeunload', (evento) => {
    if (sala?.streamLocal) {
      evento.preventDefault()
      evento.returnValue = ''
    }
  })

  window.addEventListener('pagehide', (evento) => {
    if (evento.persisted) return
    if (sala?.streamLocal) {
      sala.streamLocal.getTracks().forEach((track) => track.stop())
    }
    sala?.room?.leave?.()
  })
}

/* ============================== início ============================== */

/** Monta as opções de limite de pessoas (2 a MAX_PARTICIPANTES) do dono. */
function preencherLimiteVagas() {
  if (!els.selVagas) return
  els.selVagas.replaceChildren()
  for (let n = MIN_PARTICIPANTES; n <= MAX_PARTICIPANTES; n += 1) {
    const opcao = document.createElement('option')
    opcao.value = String(n)
    opcao.textContent = String(n)
    els.selVagas.append(opcao)
  }
}

function iniciar() {
  document.body.classList.add('app-pronto')
  preencherLimiteVagas()
  const nomeSalvo = lerStorage(CHAVE_NOME)
  if (nomeSalvo) els.nome.value = nomeSalvo

  const parametros = new URLSearchParams(location.search)
  const parametro = parametros.get('sala') || ''
  codigoConvite = extrairCodigo(parametro)

  if (codigoConvite) {
    // Normaliza o link e limpa parâmetros antigos (inclusive ?dono=).
    atualizarUrl(codigoConvite)
  }

  aplicarModoEntrada()
  renderPresets()
  configurarEventos()
  mostrarEntrada()

  // Primeiro acesso (ou texto novo): pede o aceite antes de deixar entrar.
  if (!termosAceitos()) {
    setTimeout(() => {
      if (!sala) abrirTermos({ obrigatorio: true })
    }, 300)
  }
}

iniciar()
