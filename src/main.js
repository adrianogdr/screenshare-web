import './style.css'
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

  btnApoiar: $('btn-apoiar'),
  entradaArea: $('entrada-area'),
  apoioEntrada: $('apoio'),
  cardApoio: $('card-apoio'),
  pixQrEntrada: $('pix-qr-entrada'),
  pixQrSala: $('pix-qr-sala'),
  pixQrGrande: $('pix-qr-grande'),
  pixCodigoEntrada: $('pix-codigo-entrada'),
  pixCodigoModal: $('pix-codigo-modal'),
  btnCopiarPixEntrada: $('btn-copiar-pix-entrada'),
  btnCopiarPixSala: $('btn-copiar-pix-sala'),
  btnCopiarPixModal: $('btn-copiar-pix-modal'),
  btnAmpliarPix: $('btn-ampliar-pix'),
  btnAmpliarPixSala: $('btn-ampliar-pix-sala'),
  modalPix: $('modal-pix'),
  btnFecharPix: $('btn-fechar-pix'),
  btnFecharPix2: $('btn-fechar-pix-2'),

  marcaSala: $('marca-sala'),
  contadorParticipantes: $('contador-participantes'),
  statusSinalizacao: $('status-sinalizacao'),
  btnSair: $('btn-sair'),

  chkAuto: $('chk-auto'),

  galeria: $('galeria'),
  galeriaVazia: $('galeria-vazia'),
  placeholderTitulo: $('placeholder-titulo'),
  placeholderTexto: $('placeholder-texto'),
  palcoStats: $('palco-stats'),

  avisos: $('avisos'),

  preset720: $('preset-720'),
  preset1080: $('preset-1080'),
  presetDetalhe: $('preset-detalhe'),
  conteudoTexto: $('conteudo-texto'),
  conteudoJogo: $('conteudo-jogo'),
  conteudoDetalhe: $('conteudo-detalhe'),
  transmitirControles: $('transmitir-controles'),
  btnTransmitirTela: $('btn-transmitir-tela'),
  btnTransmitirJanela: $('btn-transmitir-janela'),
  painelTransmitindo: $('painel-transmitindo'),
  transmitindoDetalhe: $('transmitindo-detalhe'),
  btnParar: $('btn-parar'),
  painelOcupado: $('painel-ocupado'),
  avisoCaptura: $('aviso-captura'),

  participantesContagem: $('participantes-contagem'),
  listaParticipantes: $('lista-participantes'),
  donoAviso: $('dono-aviso'),
  participantesVazio: $('participantes-vazio'),
  vagasDono: $('vagas-dono'),
  selVagas: $('sel-vagas'),

  linkSala: $('link-sala'),
  avisoLinkLocal: $('aviso-link-local'),
  btnCopiarLink: $('btn-copiar-link'),
  btnCopiarCodigo: $('btn-copiar-codigo'),
  codigoRodape: $('codigo-rodape'),
  btnCompartilhar: $('btn-compartilhar'),

  modalSalaCheia: $('modal-sala-cheia'),
  btnVoltarCheia: $('btn-voltar-cheia'),
  modalIcone: $('modal-icone'),
  modalTitulo: $('modal-titulo'),
  modalTexto: $('modal-texto'),

  modalTermos: $('modal-termos'),
  termosCorpo: $('termos-corpo'),
  termosAceite: $('termos-aceite'),
  termosErro: $('termos-erro'),
  chkTermos: $('chk-termos'),
  btnAceitarTermos: $('btn-aceitar-termos'),
  btnFecharTermos: $('btn-fechar-termos'),
  btnFecharTermos2: $('btn-fechar-termos-2'),
  linkTermosEntrada: $('link-termos-entrada'),
  linkPrivacidadeEntrada: $('link-privacidade-entrada'),
  linkTermosRodape: $('link-termos-rodape'),
  linkPrivacidadeRodape: $('link-privacidade-rodape'),

  // Modal de aviso de IP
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
let tileMaximizado = null
let timerGaleria = null
let urlBasePublica = PUBLIC_URL || ''
let tunelIniciando = false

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
  tileMaximizado = null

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
    await nova.entrar()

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
    sala = null
    try {
      await nova.sair()
    } catch {
      /* ignore */
    }

    mostrarEntrada()
    els.entradaStatus.textContent =
      'Não foi possível entrar na sala. Verifique a internet e tente de novo.'
    els.entradaStatus.classList.add('erro')
    toast('Não foi possível entrar na sala.', 'erro')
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

  nova.addEventListener('erro', (evento) => {
    console.warn('[app] erro da sala', evento.detail)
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
  els.palcoStats.textContent = 'Sem vídeo'
  els.palcoStats.classList.remove('perda')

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
  tileMaximizado = null
  limparAvisos()
  codigoConvite = ''
  atualizarUrl(null)
  fecharModalSalaCheia()
  mostrarEntrada()

  if (!silencioso) toast('Você saiu da sala.')
}

function renderParticipantes(lista, total, max) {
  if (!sala) return

  els.contadorParticipantes.textContent = `${total}/${max}`
  els.participantesContagem.textContent = String(total)
  els.participantesVazio.hidden = total > 1
  els.donoAviso.hidden = !sala.souDono

  // Limite de pessoas (só o dono vê e altera)
  if (els.vagasDono && els.selVagas) {
    els.vagasDono.hidden = !sala.souDono
    els.selVagas.value = String(sala.limite)
  }

  els.listaParticipantes.replaceChildren()

  // Quem está assistindo o quê (o nome vem do estado de perfil sincronizado).
  const meuId = sala.eu?.userId
  const assistindoPor = new Map()
  for (const p of lista) assistindoPor.set(p.id, sala.assistindo(p.id))
  const nomeCurto = (id) => (id === meuId ? 'você' : sala.nomeDoUsuario(id))

  for (const participante of lista) {
    const item = document.createElement('li')
    item.className = 'participante'

    const avatar = document.createElement('span')
    avatar.className = 'avatar'
    avatar.style.background = corDoId(participante.id)
    avatar.textContent = iniciais(participante.nome)
    avatar.setAttribute('aria-hidden', 'true')

    const info = document.createElement('div')
    info.className = 'participante-info'

    const nome = document.createElement('span')
    nome.className = 'participante-nome'
    nome.textContent = participante.nome

    const meta = document.createElement('div')
    meta.className = 'participante-meta'

    if (participante.eu) {
      const badge = document.createElement('span')
      badge.className = 'badge-voce'
      badge.textContent = 'você'
      nome.append(' ', badge)
    }

    if (participante.dono) {
      const badge = document.createElement('span')
      badge.className = 'badge-dono'
      badge.textContent = 'dono'
      nome.append(' ', badge)
    }

    if (participante.transmitindo) {
      const badge = document.createElement('span')
      badge.className = 'badge-live'
      const ponto = document.createElement('span')
      ponto.className = 'ponto-vivo'
      badge.append(ponto, document.createTextNode('transmitindo'))
      meta.append(badge)

      // Quantas pessoas estão assistindo essa transmissão agora.
      const espectadores = lista.filter(
        (p) => p.id !== participante.id && (assistindoPor.get(p.id) || []).includes(participante.id)
      )
      if (espectadores.length) {
        const ver = document.createElement('span')
        ver.className = 'participante-assistindo'
        ver.textContent = `${espectadores.length} assistindo`
        ver.title = `Assistindo: ${espectadores.map((p) => p.nome).join(', ')}`
        meta.append(ver)
      }
    } else {
      const vendo = assistindoPor.get(participante.id) || []
      const texto = document.createElement('span')
      if (vendo.length) {
        const nomes = vendo.map(nomeCurto)
        texto.className = 'participante-assistindo'
        texto.textContent = `assistindo ${nomes[0]}${nomes.length > 1 ? ` +${nomes.length - 1}` : ''}`
        texto.title = `Assistindo: ${nomes.join(', ')}`
      } else {
        texto.textContent = 'na sala'
      }
      meta.append(texto)
    }

    info.append(nome, meta)
    item.append(avatar, info)

    const transmissor = sala.transmissores.find(({ userId }) => userId === participante.id)
    const podeExpulsar = sala.souDono && !participante.eu && !participante.dono

    // O seletor de qualidade fica à direita do nome (linha de cima), no lugar
    // onde antes ficava o botão Expulsar.
    if (transmissor && sala.souDono && !transmissor.souEu) {
      const selQualidade = document.createElement('select')
      selQualidade.className = 'participante-qualidade'
      selQualidade.title = 'Alterar qualidade da transmissão'
      for (const [id, preset] of Object.entries(PRESETS)) {
        const opt = document.createElement('option')
        opt.value = id
        opt.textContent = preset.rotulo
        selQualidade.append(opt)
      }
      selQualidade.value = transmissor.qualidade
      selQualidade.addEventListener('change', () => {
        sala?.mudarQualidadeDe(transmissor.userId, selQualidade.value)
      })
      item.append(selQualidade)
    }

    // Ações do dono: expulsar participante (exceto ele mesmo)
    let btnExpulsar = null
    if (podeExpulsar) {
      btnExpulsar = document.createElement('button')
      btnExpulsar.type = 'button'
      btnExpulsar.className = 'btn btn-perigo participante-btn btn-expulsar'
      btnExpulsar.textContent = 'Expulsar'
      btnExpulsar.title = 'Remover esta pessoa da sala'
      btnExpulsar.addEventListener('click', () => {
        if (!confirm(`Remover ${participante.nome} da sala?`)) return
        sala.comando.send({ tipo: 'expulsar', alvo: participante.id, limite: sala.limite })
      })
    }

    if (transmissor) {
      const acoes = document.createElement('div')
      acoes.className = 'participante-acoes'

      const btnVer = document.createElement('button')
      btnVer.type = 'button'
      btnVer.className = 'btn btn-secundario participante-btn'
      const aberto = estaAbertoNaTela(transmissor)
      btnVer.textContent = transmissor.souEu
        ? (aberto ? 'Ocultar prévia' : 'Ver prévia')
        : (aberto ? 'Fechar vídeo' : 'Assistir')
      btnVer.setAttribute('aria-pressed', String(aberto))
      btnVer.addEventListener('click', () => alternarTransmissor(transmissor))
      acoes.append(btnVer)

      if (transmissor.souEu || sala.souDono) {
        const btnParar = document.createElement('button')
        btnParar.type = 'button'
        // "Parar" (minha transmissão) continua vermelho. "Encerrar" (transmissão
        // de outra pessoa, ação do dono) fica amarelo para não confundir com
        // "Expulsar", que é vermelho.
        btnParar.className = `btn participante-btn ${transmissor.souEu ? 'btn-perigo' : 'btn-aviso'}`
        btnParar.textContent = transmissor.souEu ? 'Parar' : 'Encerrar'
        btnParar.addEventListener('click', () => {
          if (transmissor.souEu) return pararTransmissao()
          sala?.encerrarTransmissaoDe(transmissor.userId)
          toast(`Você encerrou a transmissão de ${transmissor.nome}.`, 'sucesso')
          return undefined
        })
        acoes.append(btnParar)
      }

      // Expulsar ao lado de Encerrar, no fim da linha de ações.
      if (btnExpulsar) acoes.append(btnExpulsar)

      item.append(acoes)
    } else if (btnExpulsar) {
      // Quem não está transmitindo não tem linha de ações: Expulsar fica à
      // direita, como antes.
      item.append(btnExpulsar)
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
    botao.setAttribute('aria-pressed', String(ativo))
  }

  const preset = PRESETS[presetSelecionado] || PRESETS[PRESET_PADRAO]
  els.presetDetalhe.textContent = preset.detalhe

  for (const botao of [els.conteudoTexto, els.conteudoJogo]) {
    if (!botao) continue
    const id = botao.dataset.conteudo
    const ativo = id === conteudoSelecionado
    botao.classList.toggle('ativo', ativo)
    botao.disabled = bloqueado
    botao.setAttribute('aria-pressed', String(ativo))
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

function renderTransmissores() {
  if (!sala) return

  const lista = sala.transmissores
  const souTransmissor = sala.souTransmissor
  const lotado = !souTransmissor && lista.length >= MAX_TRANSMISSORES

  // Painel de captura na lateral
  els.painelTransmitindo.hidden = !souTransmissor
  els.painelOcupado.hidden = !lotado
  els.transmitirControles.hidden = souTransmissor || lotado || !podeTransmitir
  els.avisoCaptura.hidden = podeTransmitir

  if (souTransmissor) {
    const rotulo = PRESETS[sala.presetAtual]?.rotulo || sala.presetAtual || '—'
    const modo = CONTEUDOS[sala.conteudoAtual]?.rotulo || ''
    els.transmitindoDetalhe.textContent = [rotulo, '30 fps', modo].filter(Boolean).join(' · ')
  }

  renderPresets()

  // Checkbox de modo automático
  if (els.chkAuto) {
    els.chkAuto.checked = Boolean(sala.meuPerfil.auto)
  }

  renderParticipantes(sala.listaParticipantes(), sala.totalParticipantes, sala.limite)
}

/* ============================== galeria ============================== */

function rotuloTransmissao(qualidade, conteudo) {
  const preset = PRESETS[qualidade]?.rotulo || qualidade || ''
  const modo = CONTEUDOS[conteudo]?.rotulo || ''
  return [preset, modo].filter(Boolean).join(' · ')
}

function criarTile({ userId, nome, qualidade, conteudo, souEu, desde }) {
  const el = document.createElement('article')
  el.className = 'tile'
  el.dataset.userId = userId

  const cabecalho = document.createElement('header')
  cabecalho.className = 'tile-cabecalho'

  const titulo = document.createElement('div')
  titulo.className = 'tile-nome'

  const ponto = document.createElement('span')
  ponto.className = 'ponto-vivo'

  const nomeEl = document.createElement('span')
  nomeEl.textContent = souEu ? 'Você (prévia)' : nome

  const qualEl = document.createElement('span')
  qualEl.className = 'tile-qualidade'
  qualEl.textContent = rotuloTransmissao(qualidade, conteudo)

  titulo.append(ponto, nomeEl, qualEl)

  const tempoEl = document.createElement('span')
  tempoEl.className = 'tile-tempo'
  tempoEl.textContent = formatarDuracao(desde)

  const acoes = document.createElement('div')
  acoes.className = 'tile-acoes'

  const maxBtn = document.createElement('button')
  maxBtn.type = 'button'
  maxBtn.title = 'Expandir / Restaurar'
  maxBtn.setAttribute('aria-label', 'Expandir ou restaurar vídeo')
  maxBtn.innerHTML = svgIcone('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke-linecap="round" stroke-linejoin="round"/>')
  maxBtn.addEventListener('click', () => {
    tileMaximizado = tileMaximizado === userId ? null : userId
    aplicarLayoutTiles()
  })
  acoes.append(maxBtn)

  let pipBtn = null
  if (document.pictureInPictureEnabled) {
    pipBtn = document.createElement('button')
    pipBtn.type = 'button'
    pipBtn.title = 'Janela flutuante (PiP)'
    pipBtn.setAttribute('aria-label', 'Abrir em janela flutuante')
    pipBtn.innerHTML = svgIcone('<rect x="3" y="4" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="5" rx="1" fill="currentColor"/>')
    acoes.append(pipBtn)
  }

  const fsBtn = document.createElement('button')
  fsBtn.type = 'button'
  fsBtn.title = 'Tela cheia'
  fsBtn.setAttribute('aria-label', 'Abrir em tela cheia')
  fsBtn.innerHTML = svgIcone('<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" stroke-linecap="round" stroke-linejoin="round"/>')
  acoes.append(fsBtn)

  const fecharBtn = document.createElement('button')
  fecharBtn.type = 'button'
  fecharBtn.className = 'btn-fechar-tile'
  fecharBtn.title = souEu ? 'Ocultar prévia' : 'Fechar vídeo'
  fecharBtn.setAttribute('aria-label', souEu ? 'Ocultar prévia' : 'Fechar vídeo')
  fecharBtn.innerHTML = svgIcone('<path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/>')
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
  acoes.append(fecharBtn)

  cabecalho.append(titulo, tempoEl, acoes)

  const corpo = document.createElement('div')
  corpo.className = 'tile-corpo'

  const video = document.createElement('video')
  video.autoplay = true
  video.playsInline = true
  video.muted = true

  const aguardando = document.createElement('div')
  aguardando.className = 'tile-aguardando'
  const spinner = document.createElement('span')
  spinner.className = 'spinner'
  spinner.setAttribute('aria-hidden', 'true')
  const msgAguardando = document.createElement('span')
  msgAguardando.textContent = `Conectando ao vídeo de ${nome}…`
  aguardando.append(spinner, msgAguardando)

  const playOverlay = document.createElement('button')
  playOverlay.type = 'button'
  playOverlay.className = 'tile-play-overlay'
  playOverlay.hidden = true
  playOverlay.textContent = 'Toque para reproduzir'

  const tile = {
    userId,
    el,
    video,
    nomeEl,
    qualEl,
    tempoEl,
    maxBtn,
    aguardando,
    playOverlay,
    stream: null,
    timerReanexo: null,
    timerPlay: null,
    limparUnmute: null,
    souEu,
    desde: desde || Date.now()
  }

  // Sempre que o navegador tiver um quadro pronto, tenta tocar de novo. Isso
  // cobre o caso em que o primeiro play() foi interrompido durante a conexão.
  const aoFicarPronto = () => {
    if (tile.stream) tentarPlayTile(tile)
  }
  video.addEventListener('loadedmetadata', aoFicarPronto)
  video.addEventListener('canplay', aoFicarPronto)
  video.addEventListener('playing', () => {
    tile.playOverlay.hidden = true
  })

  playOverlay.addEventListener('click', () => tentarPlayTile(tile))

  if (pipBtn) {
    pipBtn.addEventListener('click', async () => {
      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture()
        } else if (video.requestPictureInPicture) {
          await video.requestPictureInPicture()
        }
      } catch {
        toast('Janela flutuante não está disponível agora.', 'aviso')
      }
    })
  }

  fsBtn.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (el.requestFullscreen) {
        await el.requestFullscreen()
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen()
      } else {
        toast('Tela cheia não é suportada neste navegador.', 'aviso')
      }
    } catch {
      toast('Não foi possível entrar em tela cheia.', 'erro')
    }
  })

  corpo.append(video, aguardando, playOverlay)
  el.append(cabecalho, corpo)

  return tile
}

/**
 * Cria um card leve de "transmitindo" para quando auto=off e a pessoa
 * não clicou em Assistir ainda. Mostra nome, qualidade e botão Assistir,
 * sem elemento <video> nem stream.
 */
function criarTileIndicador({ userId, nome, qualidade, conteudo, desde }) {
  const el = document.createElement('article')
  el.className = 'tile tile-indicador'
  el.dataset.userId = userId

  const cabecalho = document.createElement('header')
  cabecalho.className = 'tile-cabecalho'

  const titulo = document.createElement('div')
  titulo.className = 'tile-nome'

  const ponto = document.createElement('span')
  ponto.className = 'ponto-vivo pulsando'

  const nomeEl = document.createElement('span')
  nomeEl.textContent = nome

  const qualEl = document.createElement('span')
  qualEl.className = 'tile-qualidade'
  qualEl.textContent = rotuloTransmissao(qualidade, conteudo)

  titulo.append(ponto, nomeEl, qualEl)

  const tempoEl = document.createElement('span')
  tempoEl.className = 'tile-tempo'
  tempoEl.textContent = formatarDuracao(desde)

  const acoes = document.createElement('div')
  acoes.className = 'tile-acoes'

  // Botão Assistir principal no card indicador
  const assistirBtn = document.createElement('button')
  assistirBtn.type = 'button'
  assistirBtn.className = 'btn btn-primario btn-assistir-indicador'
  assistirBtn.textContent = 'Assistir'
  assistirBtn.addEventListener('click', () => {
    const transmissor = sala?.transmissores.find((t) => t.userId === userId)
    if (transmissor) alternarTransmissor(transmissor)
  })
  acoes.append(assistirBtn)

  cabecalho.append(titulo, tempoEl, acoes)

  // Corpo vazio com mensagem
  const corpo = document.createElement('div')
  corpo.className = 'tile-corpo tile-indicador-corpo'
  const msg = document.createElement('div')
  msg.className = 'tile-indicador-msg'
  msg.textContent = 'Transmissão disponível — toque em Assistir para abrir'
  corpo.append(msg)

  el.append(cabecalho, corpo)

  const tile = {
    userId,
    el,
    nomeEl,
    qualEl,
    tempoEl,
    maxBtn: { disabled: false }, // dummy para compatibilidade
    pipBtn: null,
    fsBtn: { disabled: false },
    fecharBtn: { disabled: false },
    video: { hidden: true },
    aguardando: { hidden: true },
    playOverlay: { hidden: true },
    stream: null,
    timerReanexo: null,
    timerPlay: null,
    limparUnmute: null,
    souEu: false,
    desde: desde || Date.now()
  }

  return tile
}

async function tentarPlayTile(tile, tentativa = 0) {
  if (!tile.stream) return
  const stream = tile.stream

  if (tile.timerPlay) {
    clearTimeout(tile.timerPlay)
    tile.timerPlay = null
  }

  try {
    await tile.video.play()
    tile.playOverlay.hidden = true
  } catch (erro) {
    if (tile.stream !== stream) return

    // Autoplay bloqueado de verdade: só um toque resolve.
    if (erro?.name === 'NotAllowedError') {
      tile.playOverlay.hidden = false
      return
    }

    // AbortError/NotSupportedError costumam ser passageiros (o stream acabou
    // de ser anexado ou o navegador pausou o elemento). Tenta de novo antes
    // de pedir um toque, para o card não ficar com "Toque para reproduzir"
    // sem motivo quando a pessoa volta a transmitir.
    if (tentativa < 4) {
      tile.timerPlay = setTimeout(() => {
        tile.timerPlay = null
        if (tile.stream === stream) tentarPlayTile(tile, tentativa + 1)
      }, 600)
      return
    }

    tile.playOverlay.hidden = false
  }
}

function atualizarStreamTile(tile, stream) {
  if (tile.stream === stream && tile.video.srcObject === stream) {
    // Mesmo stream, mas o elemento pode ter sido pausado pelo navegador
    // (troca de aba, conexão lenta). Retoma sem reanexar.
    if (stream && tile.video.paused) tentarPlayTile(tile)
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
      // Se o vídeo foi fechado e reaberto, o decoder pode ficar esperando um
      // keyframe. Reanexar o stream depois de um tempo força o navegador a
      // pedir um quadro novo em vez de ficar na tela preta.
      agendarReanexoSePreto(tile, stream)
    }
    const track = stream.getVideoTracks?.()[0]
    if (track) {
      // O envio pode estar pausado no transmissor (track "muda"). Quando ele
      // volta, garante que o elemento continue tocando.
      const aoVoltar = () => tentarPlayTile(tile)
      track.addEventListener('unmute', aoVoltar)
      tile.limparUnmute = () => track.removeEventListener('unmute', aoVoltar)
    }
    tile.video.muted = true
    tile.video.hidden = false
    tile.aguardando.hidden = true
    tentarPlayTile(tile)
  } else {
    tile.video.srcObject = null
    tile.video.hidden = true
    tile.aguardando.hidden = false
    tile.playOverlay.hidden = true
  }
}

function agendarReanexoSePreto(tile, stream) {
  if (tile.timerReanexo) clearTimeout(tile.timerReanexo)
  tile.timerReanexo = setTimeout(() => {
    tile.timerReanexo = null
    if (tile.stream !== stream) return
    if (!tile.video.srcObject) return
    if (tile.video.readyState >= 2) return

    tile.video.srcObject = null
    setTimeout(() => {
      if (tile.stream !== stream) return
      tile.video.srcObject = stream
      tentarPlayTile(tile)
    }, 150)
  }, 3000)
}

function aplicarLayoutTiles() {
  if (tileMaximizado && !tiles.has(tileMaximizado)) {
    tileMaximizado = null
  }

  for (const [id, tile] of tiles) {
    const max = tileMaximizado === id
    const min = Boolean(tileMaximizado && !max)
    tile.el.classList.toggle('tile-max', max)
    tile.el.classList.toggle('tile-min', min)
    tile.maxBtn.classList.toggle('ativo', max)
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
    tile.video.pause()
  } catch {
    /* ignore */
  }
  tile.video.srcObject = null
  tile.el.remove()
  tiles.delete(userId)

  if (tileMaximizado === userId) tileMaximizado = null
}

function limparGaleria() {
  for (const userId of [...tiles.keys()]) {
    removerTile(userId)
  }
  if (timerGaleria) {
    clearInterval(timerGaleria)
    timerGaleria = null
  }
  if (els.galeria) els.galeria.classList.add('vazia')
  if (els.galeriaVazia) els.galeriaVazia.hidden = false
}

function atualizarTimersGaleria() {
  for (const tile of tiles.values()) {
    tile.tempoEl.textContent = formatarDuracao(tile.desde)
  }
}

function sincronizarGaleria() {
  if (!sala) return

  const transmissores = sala.transmissores
  const auto = sala.meuPerfil.auto
  const desejados = new Map() // tiles de vídeo ativo (com stream)
  const indicadores = new Map() // tiles de "transmitindo" (sem stream, só botão Assistir)

  for (const t of transmissores) {
    const aberto = estaAbertoNaTela(t)
    const stream = t.souEu ? sala.streamLocal : streamsRemotos.get(t.userId)?.stream ?? null

    if (aberto) {
      // Usuário quer ver: cria tile com vídeo
      desejados.set(t.userId, { ...t, stream })
    } else if (!auto && !t.souEu) {
      // Auto desligado: cria card de "transmitindo" para todos os outros
      // transmissores, mesmo que o stream ainda não tenha chegado.
      // O card mostra "transmitindo" e ao clicar "Assistir" requisita o stream.
      indicadores.set(t.userId, { ...t, stream: null })
    }
  }

  // Caso um stream remoto tenha chegado antes do estado transmissao sincronizar
  for (const [dono, info] of streamsRemotos) {
    if (desejados.has(dono) || indicadores.has(dono)) continue
    // Se auto ligado: abre automaticamente (precisa devoVer para respeitar ocultos)
    if (auto) {
      if (!sala.devoVer(dono)) continue
      desejados.set(dono, {
        userId: dono,
        souEu: false,
        nome: info.nome || sala.nomeDoUsuario(dono),
        qualidade: info.qualidade || PRESET_PADRAO,
        conteudo: info.conteudo || CONTEUDO_PADRAO,
        desde: Date.now(),
        stream: info.stream
      })
    } else if (!info.souEu) {
      // Auto desligado: mostra card de "transmitindo" para TODOS os transmissores
      // (exceto você), independentemente de devoVer. O card serve para a pessoa
      // escolher assistir clicando no botão.
      indicadores.set(dono, {
        userId: dono,
        souEu: false,
        nome: info.nome || sala.nomeDoUsuario(dono),
        qualidade: info.qualidade || PRESET_PADRAO,
        conteudo: info.conteudo || CONTEUDO_PADRAO,
        desde: Date.now(),
        stream: null
      })
    }
  }

  // Remove tiles que não são mais desejados nem indicadores
  const todosIds = new Set([...desejados.keys(), ...indicadores.keys()])
  for (const userId of [...tiles.keys()]) {
    if (!todosIds.has(userId)) removerTile(userId)
  }

  // Cria/atualiza tiles de vídeo ativo
  for (const [userId, dados] of desejados) {
    let tile = tiles.get(userId)
    if (!tile) {
      tile = criarTile(dados)
      tiles.set(userId, tile)
      els.galeria.append(tile.el)
    } else {
      tile.nomeEl.textContent = dados.souEu ? 'Você (prévia)' : dados.nome
      tile.qualEl.textContent = rotuloTransmissao(dados.qualidade, dados.conteudo)
      if (dados.desde) tile.desde = dados.desde
      // Se era um indicador, vira tile de vídeo: limpa classe
      tile.el.classList.remove('tile-indicador')
      tile.video.hidden = false
      tile.aguardando.hidden = true
      tile.playOverlay.hidden = true
      // Reativa botões de ação do tile (expandir, PiP, fullscreen, fechar)
      tile.maxBtn.disabled = false
      if (tile.pipBtn) tile.pipBtn.disabled = false
      tile.fsBtn.disabled = false
      tile.fecharBtn.disabled = false
    }
    atualizarStreamTile(tile, dados.stream)
  }

  // Cria/atualiza cards de "transmitindo" (indicadores)
  for (const [userId, dados] of indicadores) {
    let tile = tiles.get(userId)
    if (!tile) {
      tile = criarTileIndicador(dados)
      tiles.set(userId, tile)
      els.galeria.append(tile.el)
    } else {
      // Atualiza se era tile de vídeo e virou indicador
      tile.nomeEl.textContent = dados.nome
      tile.qualEl.textContent = rotuloTransmissao(dados.qualidade, dados.conteudo)
      if (dados.desde) tile.desde = dados.desde
      tile.el.classList.add('tile-indicador')
      tile.video.hidden = true
      tile.aguardando.hidden = true
      tile.playOverlay.hidden = true
      // Desativa botões de ação do tile (só o botão Assistir do indicador funciona)
      tile.maxBtn.disabled = true
      if (tile.pipBtn) tile.pipBtn.disabled = true
      tile.fsBtn.disabled = true
      tile.fecharBtn.disabled = true
    }
  }

  aplicarLayoutTiles()

  const temTiles = tiles.size > 0
  els.galeria.classList.toggle('vazia', !temTiles)
  els.galeria.classList.toggle('unico', tiles.size === 1)
  els.galeriaVazia.hidden = temTiles

  if (!temTiles) {
    if (transmissores.length > 0) {
      els.placeholderTitulo.textContent = 'Escolha quem você quer assistir'
      els.placeholderTexto.textContent =
        'Clique em um dos botões acima para abrir o vídeo. Assim você economiza banda e 4G.'
    } else {
      els.placeholderTitulo.textContent = 'Ninguém está transmitindo'
      els.placeholderTexto.textContent =
        'Até 5 pessoas podem transmitir ao mesmo tempo. Quando alguém começar, aparece aqui para você clicar e assistir.'
    }
  }

  if (temTiles && !timerGaleria) {
    timerGaleria = setInterval(atualizarTimersGaleria, 1000)
  } else if (!temTiles && timerGaleria) {
    clearInterval(timerGaleria)
    timerGaleria = null
  }
}

function atualizarStatsPalco(resumo) {
  if (!resumo) {
    els.palcoStats.textContent = tiles.size > 0 ? 'aguardando estatísticas…' : 'Sem vídeo'
    els.palcoStats.classList.remove('perda')
    els.palcoStats.classList.remove('banda-baixa')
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

  els.palcoStats.textContent = partes.length ? partes.join(' · ') : 'Sem vídeo'
  els.palcoStats.classList.toggle('perda', (resumo.perda ?? 0) >= 5)
  els.palcoStats.classList.toggle('banda-baixa', resumo.limitacao === 'bandwidth' || Boolean(resumo.reduzido))
  els.palcoStats.title = resumo.reduzido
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

function criarAviso(chave, titulo, texto, tipo = '') {
  if (avisosMostrados.has(chave)) return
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
  fechar.className = 'aviso-fechar'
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

  criarAviso(
    `conexao:${peerId || nome || 'peer'}`,
    `Não foi possível conectar com ${quem}`,
    turnConfigurado
      ? 'O TURN configurado também falhou. Confira a URL e as credenciais. Se um dos lados usa VPN (Cloudflare One Client, por exemplo), desative-a ou deixe só o modo DNS.'
      : 'A rede pode ser restritiva (CGNAT, NAT simétrico ou VPN). Se alguém usa Cloudflare One Client, desative ou use o modo DNS apenas; senão é preciso configurar um TURN.'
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

  if (els.selVagas) {
    els.selVagas.addEventListener('change', async () => {
      if (!sala || !sala.souDono) return
      const limite = parseInt(els.selVagas.value, 10)
      await sala.definirLimite(limite)
    })
  }

  els.chkAuto.addEventListener('change', async () => {
    const ligado = els.chkAuto.checked
    salvarStorage(CHAVE_AUTO, ligado ? '1' : '0')
    if (!sala) return
    try {
      await sala.definirAuto(ligado, ligado ? null : [...streamsRemotos.keys()])
      renderTransmissores()
      sincronizarGaleria()
    } catch (erro) {
      console.warn('[app] definirAuto falhou', erro)
    }
  })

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
