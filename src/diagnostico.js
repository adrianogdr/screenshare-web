import { getRelaySockets } from 'trystero'
import { CONTEUDOS, PRESETS, conteudoValido, presetValido, settingsDoTrack } from './captura.js'

const INTERVALO_MS = 2000

// Nomes de encoder que indicam caminho de hardware (GPU) ou software (CPU).
const ENCODER_HARDWARE = /external|videotoolbox|mediafoundation|nvenc|vaapi|quicksync|accelerat|amf|\bvce\b/i
const ENCODER_SOFTWARE = /libvpx|openh264|vp8|vp9|av1|simulcast|software|ffmpeg/i

function classificarEncoder(nome) {
  if (!nome) return null
  if (ENCODER_HARDWARE.test(nome)) return 'hardware'
  if (ENCODER_SOFTWARE.test(nome)) return 'software'
  return null
}

function nomeCodec(stat, porId) {
  const codec = stat?.codecId ? porId.get(stat.codecId) : null
  const mime = codec?.mimeType || codec?.mime_type || ''
  if (!mime) return null
  return mime.replace(/^video\//i, '').split(';')[0].toUpperCase()
}

function rotuloCodec(linha) {
  const base = linha.codec || '—'
  if (!linha.encoder) return base
  const classe = classificarEncoder(linha.encoder)
  if (classe) return `${base} · ${classe}`
  return `${base} · ${linha.encoder.slice(0, 18)}`
}

function numero(valor, casas = 0) {
  if (valor == null || Number.isNaN(valor)) return '—'
  return valor.toFixed(casas)
}

export function formatarBitrate(kbps) {
  if (kbps == null || !Number.isFinite(kbps)) return '—'
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(1)} Mbps`
  return `${Math.round(kbps)} kbps`
}

export function formatarPercentual(valor) {
  if (valor == null || !Number.isFinite(valor)) return '—'
  return `${valor.toFixed(1).replace('.', ',')}%`
}

function formatarMs(valor) {
  if (valor == null || !Number.isFinite(valor)) return '—'
  return `${Math.round(valor)} ms`
}

function classePerda(perda) {
  if (perda == null) return ''
  if (perda >= 5) return 'diag-ruim'
  if (perda >= 1) return 'diag-medio'
  return 'diag-bom'
}

function traduzirLimitacao(motivo) {
  switch (motivo) {
    case 'cpu':
      return 'CPU'
    case 'bandwidth':
      return 'Banda'
    case 'other':
      return 'Outro'
    case 'none':
    case undefined:
    case null:
      return '—'
    default:
      return String(motivo)
  }
}

export class Diagnostico {
  constructor({ sala, onResumo }) {
    this.sala = sala
    this.onResumo = onResumo
    this.anterior = new Map()
    this.timer = null
    this.atualizando = false
    this.atualizandoDesde = 0
    this.ultimasLinhas = []

    this.el = {
      corpo: document.getElementById('diag-tabela-corpo'),
      suaCaptura: document.getElementById('diag-sua-captura'),
      conexoes: document.getElementById('diag-conexoes'),
      sinalizacao: document.getElementById('diag-sinalizacao'),
      rota: document.getElementById('diag-rota'),
      relays: document.getElementById('diag-relays'),
      atualizado: document.getElementById('diag-atualizado'),
      resumoTopo: document.getElementById('diag-resumo-topo'),
      statusTopo: document.getElementById('status-sinalizacao')
    }
  }

  iniciar() {
    this.parar()
    this.atualizar()
    this.timer = setInterval(() => this.atualizar(), INTERVALO_MS)
  }

  parar() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  async atualizar() {
    if (this.atualizando) {
      // Se um getStats nunca respondeu, destrava depois de 8s para o
      // diagnóstico não ficar congelado para sempre.
      if (Date.now() - this.atualizandoDesde < 8000) return
      this.atualizando = false
    }
    if (document.hidden) return
    if (!this.sala?.room) return

    this.atualizando = true
    this.atualizandoDesde = Date.now()
    try {
      const peers = this.sala.peers
      const nomes = this.sala.mapaNomes()
      const linhas = []

      for (const [peerId, info] of Object.entries(peers)) {
        const linha = await this.#coletar(peerId, info, nomes)
        if (linha) linhas.push(linha)
      }

      this.ultimasLinhas = linhas
      this.#limparAnteriores(linhas)
      this.#render(linhas)
      this.onResumo?.(this.#resumo(linhas))
    } catch (erro) {
      console.warn('[diagnostico] falhou', erro)
    } finally {
      this.atualizando = false
    }
  }

  #limparAnteriores(linhas) {
    const ativos = new Set(
      linhas
        .filter((linha) => linha.direcao !== '—')
        .map((linha) => `${linha.peerId}:${linha.direcao}`)
    )
    for (const chave of this.anterior.keys()) {
      if (!ativos.has(chave)) this.anterior.delete(chave)
    }
  }

  async #coletar(peerId, info, nomes) {
    const connection = info.connection
    if (!connection) return null

    let report
    try {
      report = await Promise.race([
        connection.getStats(),
        new Promise((_, rejeitar) =>
          setTimeout(() => rejeitar(new Error('getStats timeout')), 3000)
        )
      ])
    } catch {
      return null
    }

    const porId = new Map()
    let outbound = null
    let inbound = null
    let remoteInbound = null
    let selectedPairId = null
    const pares = []

    report.forEach((stat) => {
      porId.set(stat.id, stat)

      if (stat.type === 'outbound-rtp' && (stat.kind === 'video' || stat.mediaType === 'video') && !stat.isRemote) {
        outbound = stat
      } else if (stat.type === 'inbound-rtp' && (stat.kind === 'video' || stat.mediaType === 'video')) {
        inbound = stat
      } else if (
        stat.type === 'remote-inbound-rtp' &&
        (stat.kind === 'video' || stat.mediaType === 'video')
      ) {
        remoteInbound = stat
      } else if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
        pares.push(stat)
      } else if (stat.type === 'transport' && stat.selectedCandidatePairId) {
        selectedPairId = stat.selectedCandidatePairId
      }
    })

    const par =
      (selectedPairId && porId.get(selectedPairId)) ||
      pares.find((candidato) => candidato.nominated || candidato.selected) ||
      pares[0] ||
      null

    const candidatoLocal = par ? porId.get(par.localCandidateId) : null
    const candidatoRemoto = par ? porId.get(par.remoteCandidateId) : null
    const tipos = [candidatoLocal?.candidateType, candidatoRemoto?.candidateType].filter(Boolean)
    const rota = tipos.includes('relay') ? 'TURN (relay)' : tipos.length ? 'Direta (P2P)' : '—'

    const linha = {
      peerId,
      userId: info.userId,
      nome: nomes[info.userId] || 'Convidado',
      direcao: outbound ? 'envio' : inbound ? 'recebimento' : '—',
      resolucao: '—',
      fps: null,
      bitrate: null,
      perda: null,
      jitter: null,
      rtt: par?.currentRoundTripTime != null ? par.currentRoundTripTime * 1000 : null,
      rota,
      tipos,
      limitacao: null,
      codec: null,
      encoder: null,
      ice: connection.iceConnectionState
    }

    const agora = performance.now()

    if (outbound) {
      const chave = `${peerId}:envio`
      const anterior = this.anterior.get(chave)
      if (anterior && typeof outbound.bytesSent === 'number') {
        const deltaSegundos = (agora - anterior.ts) / 1000
        const deltaBytes = outbound.bytesSent - anterior.bytes
        if (deltaSegundos > 0.2 && deltaBytes >= 0) {
          linha.bitrate = (deltaBytes * 8) / deltaSegundos / 1000
        }
      }
      this.anterior.set(chave, { bytes: outbound.bytesSent ?? 0, ts: agora })

      linha.fps = outbound.framesPerSecond ?? null
      linha.limitacao = outbound.qualityLimitationReason ?? null
      linha.codec = nomeCodec(outbound, porId)
      linha.encoder = outbound.encoderImplementation || null

      // Resolução REAL que sai do encoder (pode ser menor que a capturada se o
      // navegador reduzir sozinho).
      if (outbound.frameWidth && outbound.frameHeight) {
        linha.resolucao = `${outbound.frameWidth}×${outbound.frameHeight}`
      }

      const settings = settingsDoTrack(this.sala.streamLocal?.getVideoTracks()[0])
      linha.captura =
        settings?.width && settings?.height ? `${settings.width}×${settings.height}` : null
      if ((!linha.resolucao || linha.resolucao === '—') && linha.captura) {
        linha.resolucao = linha.captura
      }
      if (linha.captura && linha.resolucao !== linha.captura) {
        linha.reduzido = true
      }

      if (remoteInbound) {
        if (typeof remoteInbound.fractionLost === 'number') {
          linha.perda = remoteInbound.fractionLost * 100
        } else if (typeof remoteInbound.packetsLost === 'number') {
          const total = (outbound.packetsSent ?? 0) + remoteInbound.packetsLost
          if (total > 0) linha.perda = (remoteInbound.packetsLost / total) * 100
        }
        if (typeof remoteInbound.jitter === 'number') linha.jitter = remoteInbound.jitter * 1000
        if (typeof remoteInbound.roundTripTime === 'number') {
          linha.rtt = remoteInbound.roundTripTime * 1000
        }
      }
    } else if (inbound) {
      const chave = `${peerId}:recebimento`
      const anterior = this.anterior.get(chave)
      if (anterior && typeof inbound.bytesReceived === 'number') {
        const deltaSegundos = (agora - anterior.ts) / 1000
        const deltaBytes = inbound.bytesReceived - anterior.bytes
        if (deltaSegundos > 0.2 && deltaBytes >= 0) {
          linha.bitrate = (deltaBytes * 8) / deltaSegundos / 1000
        }
      }
      this.anterior.set(chave, { bytes: inbound.bytesReceived ?? 0, ts: agora })

      if (inbound.frameWidth && inbound.frameHeight) {
        linha.resolucao = `${inbound.frameWidth}×${inbound.frameHeight}`
      }
      linha.fps = inbound.framesPerSecond ?? null
      linha.codec = nomeCodec(inbound, porId)

      const perdidos = Math.max(0, inbound.packetsLost ?? 0)
      const recebidos = inbound.packetsReceived ?? 0
      if (perdidos + recebidos > 0) {
        linha.perda = (perdidos / (perdidos + recebidos)) * 100
      }
      if (typeof inbound.jitter === 'number') linha.jitter = inbound.jitter * 1000
    }

    return linha
  }

  #resumo(linhas) {
    const settings = settingsDoTrack(this.sala.streamLocal?.getVideoTracks()[0])
    const enviando = Boolean(this.sala.streamLocal)

    if (enviando) {
      const envios = linhas.filter((linha) => linha.direcao === 'envio')
      // Pega a limitação mais severa entre todos os envios
      const limitacoes = envios.map((l) => l.limitacao).filter(Boolean)
      let limitacaoPrincipal = null
      if (limitacoes.includes('bandwidth')) limitacaoPrincipal = 'bandwidth'
      else if (limitacoes.includes('cpu')) limitacaoPrincipal = 'cpu'
      else if (limitacoes.includes('other')) limitacaoPrincipal = 'other'

      return {
        direcao: 'envio',
        resolucao: envios[0]?.resolucao ?? (settings?.width && settings?.height ? `${settings.width}×${settings.height}` : '—'),
        captura: settings?.width && settings?.height ? `${settings.width}×${settings.height}` : null,
        fps: envios[0]?.fps ?? settings?.frameRate ?? null,
        bitrate: envios.reduce((soma, linha) => soma + (linha.bitrate ?? 0), 0),
        perda: envios.length ? Math.max(...envios.map((linha) => linha.perda ?? 0)) : null,
        conexoes: envios.length,
        limitacao: limitacaoPrincipal,
        rota: envios[0]?.rota ?? null,
        reduzido: Boolean(envios[0]?.reduzido)
      }
    }

    const recebimentos = linhas.filter((linha) => linha.direcao === 'recebimento')
    if (!recebimentos.length) return null

    const principal = recebimentos[0]

    // Compara o que chega com o preset anunciado pelo transmissor. Se chega
    // bem menor (ex.: 320×180 de um 1080p), é o upload dele que está limitado.
    const transmissor = this.sala.transmissores?.find((item) => item.userId === principal.userId)
    const preset = transmissor ? PRESETS[presetValido(transmissor.qualidade)] : null
    let reduzido = false
    if (preset && principal.resolucao && principal.resolucao !== '—') {
      const largura = Number(principal.resolucao.split('×')[0])
      if (largura && largura < preset.largura * 0.6) reduzido = true
    }

    return {
      direcao: 'recebimento',
      resolucao: principal.resolucao,
      fps: principal.fps,
      bitrate: recebimentos.reduce((soma, linha) => soma + (linha.bitrate ?? 0), 0),
      perda: Math.max(...recebimentos.map((linha) => linha.perda ?? 0)),
      conexoes: recebimentos.length,
      rota: principal.rota,
      reduzido
    }
  }

  #render(linhas) {
    this.#renderTabela(linhas)
    this.#renderCartoes(linhas)
  }

  #renderTabela(linhas) {
    const corpo = this.el.corpo
    if (!corpo) return

    corpo.replaceChildren()

    if (!linhas.length) {
      const tr = document.createElement('tr')
      const td = document.createElement('td')
      td.colSpan = 11
      td.className = 'diag-vazio'
      td.textContent = 'Nenhuma conexão ainda.'
      tr.append(td)
      corpo.append(tr)
      return
    }

    for (const linha of linhas) {
      const tr = document.createElement('tr')

      const nome = document.createElement('td')
      nome.textContent = linha.nome
      nome.title = `ICE: ${linha.ice}`
      tr.append(nome)

      tr.append(this.#celula(linha.direcao === 'envio' ? 'Envio' : linha.direcao === 'recebimento' ? 'Recebimento' : '—'))
      const resolucao = this.#celula(linha.resolucao, linha.reduzido ? 'diag-medio' : '')
      if (linha.captura && linha.captura !== linha.resolucao) {
        resolucao.title = `Encoder reduzindo: captura ${linha.captura} → envio ${linha.resolucao}`
      }
      tr.append(resolucao)
      tr.append(this.#celula(linha.fps != null ? `${Math.round(linha.fps)}` : '—'))
      tr.append(this.#celula(formatarBitrate(linha.bitrate)))

      const codec = this.#celula(rotuloCodec(linha))
      if (linha.encoder) {
        codec.title = `${linha.codec || 'codec desconhecido'} — encoder: ${linha.encoder}`
        if (classificarEncoder(linha.encoder) === 'hardware') codec.classList.add('diag-bom')
        if (classificarEncoder(linha.encoder) === 'software') codec.classList.add('diag-medio')
      }
      tr.append(codec)

      tr.append(this.#celula(formatarPercentual(linha.perda), classePerda(linha.perda)))
      tr.append(this.#celula(formatarMs(linha.jitter)))
      tr.append(this.#celula(formatarMs(linha.rtt)))

      const rota = this.#celula(linha.rota === 'TURN (relay)' ? 'TURN' : linha.rota === 'Direta (P2P)' ? 'Direta' : '—')
      if (linha.rota === 'TURN (relay)') rota.classList.add('diag-rota-turn')
      if (linha.rota === 'Direta (P2P)') rota.classList.add('diag-bom')
      rota.title = linha.tipos.length ? `Candidatos: ${linha.tipos.join(' / ')}` : 'Sem candidato selecionado'
      tr.append(rota)

      const limitacao = this.#celula(traduzirLimitacao(linha.limitacao))
      if (linha.limitacao === 'cpu' || linha.limitacao === 'bandwidth') limitacao.classList.add('diag-medio')
      tr.append(limitacao)

      corpo.append(tr)
    }
  }

  #celula(texto, classe = '') {
    const td = document.createElement('td')
    td.textContent = texto
    if (classe) td.classList.add(classe)
    return td
  }

  #renderCartoes(linhas) {
    const settings = settingsDoTrack(this.sala.streamLocal?.getVideoTracks()[0])
    if (this.el.suaCaptura) {
      if (settings?.width && settings?.height) {
        const partes = [
          `${settings.width}×${settings.height}`,
          `${Math.round(settings.frameRate || 30)} fps`
        ]
        if (this.sala.bitrateAtual) {
          partes.push(`teto ${formatarBitrate(this.sala.bitrateAtual / 1000)}`)
        }
        const modo = CONTEUDOS[conteudoValido(this.sala.conteudoAtual)]
        if (modo) partes.push(modo.rotulo)

        this.el.suaCaptura.textContent = partes.join(' · ')
        this.el.suaCaptura.title =
          settings.width % 2 || settings.height % 2
            ? 'Resolução ímpar: alguns encoders de hardware recusam. Use 720p ou uma janela com tamanho par.'
            : 'Resolução real capturada e teto de bitrate calculado a partir dela.'
      } else {
        this.el.suaCaptura.textContent = '—'
        this.el.suaCaptura.title = ''
      }
    }

    if (this.el.conexoes) this.el.conexoes.textContent = String(linhas.length)

    let relays = []
    try {
      relays = Object.keys(getRelaySockets())
    } catch {
      relays = []
    }

    if (this.el.sinalizacao) {
      this.el.sinalizacao.textContent = relays.length ? `${relays.length} relay${relays.length > 1 ? 's' : ''}` : 'nenhum'
    }

    if (this.el.relays) {
      this.el.relays.textContent = relays.length
        ? `Relays: ${relays.map((url) => url.replace(/^wss?:\/\//, '')).join(' · ')}`
        : 'Relays: nenhum conectado'
    }

    const turn = linhas.filter((linha) => linha.rota === 'TURN (relay)').length
    const diretas = linhas.filter((linha) => linha.rota === 'Direta (P2P)').length
    if (this.el.rota) {
      this.el.rota.textContent = turn ? `TURN (${turn})` : diretas ? `Direta (${diretas})` : '—'
    }

    if (this.el.resumoTopo) {
      this.el.resumoTopo.textContent = linhas.length
        ? `${linhas.length} conex${linhas.length > 1 ? 'ões' : 'ão'} · ${turn ? 'TURN' : 'P2P'}`
        : 'aguardando'
    }

    if (this.el.statusTopo) {
      if (relays.length) {
        this.el.statusTopo.textContent = `${relays.length} relay${relays.length > 1 ? 's' : ''}`
        this.el.statusTopo.classList.add('ok')
        this.el.statusTopo.classList.remove('ruim')
        this.el.statusTopo.title = `Sinalização: ${relays.join(', ')}`
      } else {
        this.el.statusTopo.textContent = 'sem sinalização'
        this.el.statusTopo.classList.add('ruim')
        this.el.statusTopo.classList.remove('ok')
        this.el.statusTopo.title = 'Nenhum relay de sinalização conectado'
      }
    }

    if (this.el.atualizado) {
      this.el.atualizado.textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })}`
    }
  }
}
