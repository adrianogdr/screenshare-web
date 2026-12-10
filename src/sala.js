import { getRelaySockets, joinRoom } from 'trystero'
import { APP_ID, MAX_PARTICIPANTES, RELAY_CONFIG, TURN_CONFIG, VAGAS_PADRAO, vagasValidas } from './config.js'
import {
  CONTEUDO_PADRAO,
  PRESET_PADRAO,
  PRESETS,
  aplicarLimitesDeEncode,
  bitrateParaResolucao,
  capturarTela,
  conteudoValido,
  pararStream,
  presetValido,
  settingsDoTrack
} from './captura.js'

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Preferências de cada participante (user state, então cada um escreve só a sua).
// auto = false por padrão: ninguém abre vídeo de cara (economiza banda e 4G).
const PERFIL_INICIAL = Object.freeze({
  nome: '',
  auto: false,
  vendo: [],
  ocultos: []
})

// Quantas transmissões simultâneas a sala permite. Fica travado em 5 mesmo com
// salas maiores: o upload de quem transmite é bitrate × viewers, então liberar
// mais que isso travaria a rede de quem está enviando.
export const MAX_TRANSMISSORES = 5

/**
 * Envolve a sala Trystero: presença, vários transmissores ao mesmo tempo,
 * assinatura seletiva (cada um escolhe o que assistir) e controle do dono.
 *
 * Eventos: participantes, transmissores, captura-iniciada, captura-encerrada,
 * stream-remoto, stream-removido, sala-cheia, falha-conexao, relay-falhou,
 * transmissao-encerrada-pelo-dono, erro, saiu.
 */
export class Sala extends EventTarget {
  constructor({ codigo, nome, auto = false, souCriador = false, chaveDono = '', limite = VAGAS_PADRAO }) {
    super()
    this.codigo = codigo
    this.nome = nome
    this.autoInicial = Boolean(auto)
    this.souCriadorInicial = Boolean(souCriador)
    this.chaveDono = chaveDono
    this.limiteInicial = vagasValidas(limite)
    this.chegadas = new Map()
    this.expulsos = new Set()
    this.room = null
    this.self = null
    this.perfil = null
    this.transmissao = null
    this.comando = null
    this.salaInfo = null
    this.streamLocal = null
    this.superficie = null
    // Faixa de áudio do conteúdo (som do jogo/aba). Ela EXISTE desde a captura,
    // mas só é colocada na conexão quando a pessoa clicar em "Transmitir som":
    // a transmissão começa sempre neste projeto como só imagem.
    this.audioTrack = null
    // O som está ligado agora? (false = ninguém na sala está ouvindo nada)
    this.somLigado = false
    this.presetAtual = PRESET_PADRAO
    this.conteudoAtual = CONTEUDO_PADRAO
    this.bitrateAtual = PRESETS[PRESET_PADRAO].bitrate
    this.metadata = null
    this.timers = new Set()
    this.tracksObservadas = new WeakSet()
    this.recebidos = new Map()
    this.alvos = new Set()
    this.saindo = false
  }

  get eu() {
    return this.self
  }

  /** Lista de quem está transmitindo agora. */
  get transmissores() {
    const todos = this.transmissao?.getAll() ?? {}
    const online = this.room?.getUsers() ?? {}
    const meuId = this.self?.userId

    return Object.entries(todos)
      .filter(([userId, valor]) => valor && valor.desde && (userId === meuId || online[userId]))
      .map(([userId, valor]) => ({
        userId,
        souEu: userId === meuId,
        nome: userId === meuId ? this.nome : this.nomeDoUsuario(userId),
        qualidade: valor.qualidade || PRESET_PADRAO,
        conteudo: valor.conteudo || CONTEUDO_PADRAO,
        desde: valor.desde
      }))
      .sort((a, b) => a.desde - b.desde)
  }

  get souTransmissor() {
    const valor = this.transmissao?.get()
    return Boolean(valor && valor.desde)
  }

  get dono() {
    return this.salaInfo?.get()?.dono ?? null
  }

  get souDono() {
    return Boolean(this.self && this.dono === this.self.userId)
  }

  get relays() {
    try {
      return Object.keys(getRelaySockets())
    } catch {
      return []
    }
  }

  get peers() {
    return this.room?.getPeers() ?? {}
  }

  get totalParticipantes() {
    if (!this.room) return 0
    return 1 + Object.keys(this.room.getUsers()).length
  }

  /** Limite de pessoas definido pelo dono (inclui o dono). */
  get limite() {
    return vagasValidas(this.salaInfo?.get()?.limite ?? VAGAS_PADRAO)
  }

  /* ----------------------------- preferências ----------------------------- */

  get meuPerfil() {
    return { ...PERFIL_INICIAL, ...(this.perfil?.get() ?? {}) }
  }

  /** Eu quero ver o vídeo deste usuário? */
  devoVer(userId) {
    const meu = this.meuPerfil
    if (userId === this.self?.userId) return true
    if (meu.auto) return !(meu.ocultos || []).includes(userId)
    return (meu.vendo || []).includes(userId)
  }

  /** Este peer deve receber a minha transmissão? (lado de quem envia) */
  #deveReceberDe(perfilDoPeer) {
    const base = { ...PERFIL_INICIAL, ...(perfilDoPeer ?? {}) }
    if (base.auto) return !(base.ocultos || []).includes(this.self.userId)
    return (base.vendo || []).includes(this.self.userId)
  }

  /** Transmissões que um participante está assistindo agora (userId dos donos). */
  assistindo(userId) {
    if (!userId) return []
    const transmissores = this.transmissores
      .map((item) => item.userId)
      .filter((id) => id !== userId)
    if (!transmissores.length) return []

    const perfil =
      userId === this.self?.userId ? this.meuPerfil : this.perfil?.get(userId)
    const base = { ...PERFIL_INICIAL, ...(perfil ?? {}) }
    if (base.auto) {
      return transmissores.filter((id) => !(base.ocultos || []).includes(id))
    }
    return (base.vendo || []).filter((id) => transmissores.includes(id))
  }

  /* -------------------------------- eventos ------------------------------- */

  #emitir(tipo, detalhe) {
    this.dispatchEvent(new CustomEvent(tipo, { detail: detalhe }))
  }

  #agendar(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id)
      if (!this.saindo) fn()
    }, ms)
    this.timers.add(id)
    return id
  }

  /* -------------------------------- entrar -------------------------------- */

  async entrar() {
    this.room = joinRoom(
      {
        appId: APP_ID,
        maxUsers: MAX_PARTICIPANTES,
        identity: 'none',
        ...(RELAY_CONFIG ? { relayConfig: RELAY_CONFIG } : {}),
        ...(TURN_CONFIG.length ? { turnConfig: TURN_CONFIG } : {})
      },
      this.codigo
    )

    this.room.onError((erro) => this.#tratarErro(erro))

    // Namespaces criados cedo para não perder estado de quem já está na sala.
    this.perfil = this.room.makeUserState('perfil', { ...PERFIL_INICIAL })
    this.transmissao = this.room.makeUserState('transmissao')
    this.salaInfo = this.room.makeState('sala', { dono: null, limite: VAGAS_PADRAO })
    this.comando = this.room.makeAction('controle')

    await this.room.ready
    this.self = await this.room.getSelf()

    // Ordem de chegada vista por mim: o dono usa isso para escolher quem sai
    // quando a sala passa do limite (o último que entrou sai primeiro).
    this.chegadas.set(this.self.userId, Date.now())
    Object.keys(this.room.getUsers()).forEach((userId, indice) => {
      this.chegadas.set(userId, Date.now() - 60_000 + indice)
    })

    await this.perfil.set({ ...this.meuPerfil, nome: this.nome, auto: this.autoInicial })
    // Só o criador registra o dono e o limite; participantes nunca disputam essa função.
    if (this.souCriadorInicial && !this.dono) {
      try {
        await this.salaInfo.set({ dono: this.self.userId, limite: this.limiteInicial })
      } catch {
        /* outro criador pode ter ganho a corrida */
      }
    }

    this.#ligarEventos()
    this.#emitirParticipantes()
    this.#emitirTransmissores()
    this.#aplicarLimite()
    // Rede de segurança: se ninguém me tirar, eu mesma saio de uma sala acima do limite.
    this.#agendar(() => this.#conferirLimiteAoEntrar(), 5000)
  }

  #ligarEventos() {
    this.salaInfo.onChange(() => {
      this.#emitirParticipantes()
      this.#aplicarLimite()
    }, { replay: true })
    this.room.onPeerJoin(
      () => {
        this.#emitirParticipantes()
        this.#sincronizarAlvos()
        this.#aplicarLimite()
      },
      { replay: true }
    )

    this.room.onPeerLeave(() => {
      this.#emitirParticipantes()
      this.#sincronizarAlvos()
    })

    this.room.onUserJoin(({ userId }) => {
      if (userId) this.chegadas.set(userId, Date.now())
      this.#emitirParticipantes()
      this.#sincronizarAlvos()
      this.#aplicarLimite()
    }, { replay: true })

    this.room.onUserLeave(({ userId }) => {
      if (userId) {
        this.chegadas.delete(userId)
        this.expulsos.delete(userId)
      }
      this.#emitirParticipantes()
      this.#emitirTransmissores()

      if (this.recebidos.has(userId)) {
        this.#emitir('stream-removido', { dono: userId })
        this.recebidos.delete(userId)
      }
      this.#sincronizarAlvos()
    })

    // Qualquer mudança de perfil (meu ou de outro) recalcula destinos e tela.
    this.perfil.onChange(() => {
      this.#emitirParticipantes()
      this.#sincronizarAlvos()
      this.#reavaliarRecebimento()
    })

    this.transmissao.onChange(
      (valor, contexto) => {
        const userId = contexto?.userId
        const ativo = Boolean(valor && valor.desde)

        if (!ativo && userId && this.recebidos.has(userId)) {
          const info = this.recebidos.get(userId)
          this.recebidos.delete(userId)
          if (!info || info.mostrando) this.#emitir('stream-removido', { dono: userId })
        }

        if (!ativo && userId && userId !== this.self?.userId) {
          // A transmissão acabou (parou ou a pessoa saiu). As preferências
          // valem só para aquela transmissão: se a mesma pessoa transmitir de
          // novo (mesmo userId ao sair e voltar sem recarregar a página), o
          // vídeo abre automaticamente outra vez em vez de ficar escondido.
          const meu = this.meuPerfil
          const vendo = (meu.vendo || []).filter((id) => id !== userId)
          const ocultos = (meu.ocultos || []).filter((id) => id !== userId)
          const mudouVendo = vendo.length !== (meu.vendo || []).length
          const mudouOcultos = ocultos.length !== (meu.ocultos || []).length
          if (mudouVendo || mudouOcultos) {
            this.perfil
              .set({ ...meu, vendo, ocultos })
              .catch((erro) => console.warn('[sala] limpar preferências falhou', erro))
          }
        }

        this.#emitirTransmissores()
        this.#emitirParticipantes()
      },
      { replay: true }
    )

    // Dono pode encerrar a transmissão de alguém, mudar qualidade e tirar quem passou do limite.
    this.comando.onMessage((dados, contexto) => {
      if (!dados) return
      if (this.dono !== contexto.peerId && this.dono !== contexto.userId) return

      if (dados.tipo === 'parar') {
        const souAlvo = dados.alvo === this.self?.userId
        // Avisa todo mundo (inclusive quem foi alvo): o vídeo sumiu porque o
        // dono encerrou, não porque caiu a conexão.
        this.#emitir('transmissao-encerrada-pelo-dono', {
          alvo: dados.alvo,
          souAlvo,
          nomeAlvo: souAlvo ? this.nome : this.nomeDoUsuario(dados.alvo),
          nomeDono: this.nomeDoUsuario(this.dono)
        })
        if (!souAlvo) return
        this.pararTransmissao().catch((erro) => {
          console.warn('[sala] parar por comando do dono falhou', erro)
        })
        return
      }

      if (dados.tipo === 'mudar-qualidade') {
        if (dados.alvo !== this.self?.userId) return
        this.#trocarQualidade(dados.qualidade).catch((erro) => {
          console.warn('[sala] mudar qualidade falhou', erro)
        })
        return
      }

      if (dados.tipo === 'expulsar') {
        if (dados.alvo !== this.self?.userId || this.souDono) return
        this.#emitir('sala-cheia', { limite: this.limite, motivo: 'expulso' })
      }
    })

    this.room.onPeerStream(
      (stream, contexto) => this.#aoReceberStream(stream, contexto),
      { replay: true }
    )
  }

  #aoReceberStream(stream, { peerId, userId, metadata }) {
    const dono = metadata?.dono || userId
    const track = stream.getVideoTracks()[0]
    const anterior = this.recebidos.get(dono)

    // Faixa nova chegando depois do vídeo (o transmissor ligou o som no meio
    // da transmissão): junta na mesma stream para não perder o vídeo.
    if (anterior && !track) {
      for (const nova of stream.getTracks()) {
        if (!anterior.stream.getTracks().includes(nova)) anterior.stream.addTrack(nova)
      }
      if (anterior.mostrando) this.#emitirStreamRemoto(dono, anterior)
      return
    }

    if (!track) return

    // Guarda sempre, mesmo se a pessoa não está assistindo agora: o track
    // continua válido e pode ser reaberto sem renegociar de novo.
    this.recebidos.set(dono, { stream, peerId, userId, metadata, mostrando: false })

    if (!this.tracksObservadas.has(track)) {
      this.tracksObservadas.add(track)
      track.addEventListener(
        'ended',
        () => {
          // Um track antigo pode terminar DEPOIS de a pessoa voltar e abrir
          // uma transmissão nova com o mesmo userId (sair e entrar sem
          // recarregar a página). Só apaga se ainda for este mesmo stream;
          // senão a transmissão nova seria removida junto e o card ficaria
          // preso em "conectando".
          const atual = this.recebidos.get(dono)
          if (!atual || atual.stream !== stream) return
          this.recebidos.delete(dono)
          this.#emitir('stream-removido', { dono })
        },
        { once: true }
      )
    }

    if (this.devoVer(dono)) {
      const info = this.recebidos.get(dono)
      info.mostrando = true
      this.#emitirStreamRemoto(dono, info)
    }
  }

  #emitirStreamRemoto(dono, info) {
    const metadata = info.metadata || {}
    const valor = this.transmissao?.get(dono)
    this.#emitir('stream-remoto', {
      stream: info.stream,
      peerId: info.peerId,
      userId: info.userId,
      dono,
      nome: metadata.nome || this.nomeDoUsuario(dono),
      qualidade: valor?.qualidade || metadata.qualidade || PRESET_PADRAO,
      conteudo: valor?.conteudo || metadata.conteudo || CONTEUDO_PADRAO
    })
  }

  #reavaliarRecebimento() {
    for (const [dono, info] of this.recebidos) {
      const ver = this.devoVer(dono)
      if (!ver && info.mostrando) {
        info.mostrando = false
        this.#emitir('stream-removido', { dono })
      } else if (ver && !info.mostrando) {
        // Voltou a assistir: reusa o stream que já estava aberto.
        info.mostrando = true
        this.#emitirStreamRemoto(dono, info)
      }
    }
  }

  #tratarErro(erro) {
    console.warn('[sala] erro', erro)
    this.#emitir('erro', erro)

    if (erro.code === 'room-full') {
      this.#emitir('sala-cheia')
      return
    }

    if (erro.code === 'peer-connect-failed') {
      const peer = this.room?.getPeers()?.[erro.peerId]
      const userId = peer?.userId || null
      this.#emitir('falha-conexao', {
        peerId: erro.peerId,
        userId,
        nome: userId ? this.nomeDoUsuario(userId) : '',
        // Se a conexão nem subiu, o nome pode não ter chegado (vem pelo mesmo
        // canal). Um código curto ajuda a identificar quem é.
        codigo: String(userId || erro.peerId || '').slice(-4).toUpperCase(),
        turnConfigurado: Boolean(erro.turnConfigured)
      })
      return
    }

    if (erro.code === 'relay-failed') {
      this.#emitir('relay-falhou')
    }
  }

  nomeDoUsuario(userId) {
    if (!userId) return 'Convidado'
    if (userId === this.self?.userId) return this.nome
    const perfil = this.perfil?.get(userId)
    const nome = perfil?.nome?.trim()
    if (nome) return nome
    // Nome vem pelo canal de dados; se ainda não chegou (conexão falhou), um
    // código curto permite diferenciar as pessoas na lista.
    return `Convidado ${String(userId).slice(-4).toUpperCase()}`
  }

  /** Só o dono: muda o limite de pessoas da sala (2 a 25, incluindo o dono). */
  async definirLimite(valor) {
    if (!this.souDono || !this.salaInfo) return this.limite
    const limite = vagasValidas(valor)
    const atual = this.salaInfo.get() ?? {}
    if (atual.limite === limite) return limite

    await this.salaInfo.set({ ...atual, dono: this.self.userId, limite })
    this.#emitirParticipantes()
    this.#aplicarLimite()
    return limite
  }

  /** Dono: manda sair quem passou do limite, sempre do mais recente para o mais antigo. */
  #aplicarLimite() {
    if (!this.room || !this.self || this.saindo) return

    const limite = this.limite
    if (this.totalParticipantes <= limite) {
      this.expulsos.clear()
      return
    }
    if (!this.souDono) return

    const extras = this.totalParticipantes - limite
    const alvos = Object.keys(this.room.getUsers())
      .filter((userId) => userId !== this.dono)
      .sort((a, b) => (this.chegadas.get(b) ?? 0) - (this.chegadas.get(a) ?? 0))
      .slice(0, extras)

    const novos = []
    for (const alvo of alvos) {
      if (this.expulsos.has(alvo)) continue
      this.expulsos.add(alvo)
      novos.push(alvo)
      this.comando
        .send({ tipo: 'expulsar', alvo, limite })
        .catch((erro) => console.warn('[sala] comando de expulsar falhou', erro))
    }

    if (novos.length) {
      this.#emitir('limite-aplicado', {
        limite,
        nomes: novos.map((userId) => this.nomeDoUsuario(userId))
      })
    }
  }

  #conferirLimiteAoEntrar() {
    if (this.saindo || this.souDono || !this.room) return
    if (this.totalParticipantes <= this.limite) return
    this.#emitir('sala-cheia', { limite: this.limite, motivo: 'limite' })
  }

  #emitirParticipantes() {
    this.#emitir('participantes', {
      lista: this.listaParticipantes(),
      total: this.totalParticipantes,
      max: this.limite
    })
  }

  #emitirTransmissores() {
    this.#emitir('transmissores', { lista: this.transmissores })
  }

  listaParticipantes() {
    if (!this.room || !this.self) return []

    const ativos = new Set(this.transmissores.map((item) => item.userId))
    const dono = this.dono
    const eu = {
      id: this.self.userId,
      nome: this.nome,
      eu: true,
      dono: dono === this.self.userId,
      transmitindo: ativos.has(this.self.userId)
    }

    const outros = Object.keys(this.room.getUsers()).map((userId) => ({
      id: userId,
      nome: this.nomeDoUsuario(userId),
      eu: false,
      dono: dono === userId,
      transmitindo: ativos.has(userId)
    }))

    return [eu, ...outros].sort((a, b) => {
      if (a.eu !== b.eu) return a.eu ? -1 : 1
      return a.nome.localeCompare(b.nome, 'pt-BR')
    })
  }

  mapaNomes() {
    const mapa = {}
    if (!this.room || !this.self) return mapa
    mapa[this.self.userId] = this.nome
    for (const userId of Object.keys(this.room.getUsers())) {
      mapa[userId] = this.nomeDoUsuario(userId)
    }
    return mapa
  }

  /* ----------------------------- transmissão ------------------------------ */

  async iniciarTransmissao({ preset, superficie = 'monitor', conteudo = CONTEUDO_PADRAO }) {
    if (!this.room || !this.self) {
      const erro = new Error('Sala não conectada.')
      erro.code = 'SEM_SALA'
      throw erro
    }

    if (this.streamLocal) {
      return { stream: this.streamLocal, preset: this.presetAtual, conteudo: this.conteudoAtual }
    }

    if (this.transmissores.length >= MAX_TRANSMISSORES) {
      const erro = new Error('Limite de transmissões simultâneas atingido.')
      erro.code = 'LIMITE_TRANSMISSOES'
      throw erro
    }

    const presetId = presetValido(preset)
    const conteudoId = conteudoValido(conteudo)

    // A escolha da tela acontece antes de publicar o estado: se a pessoa
    // cancelar o picker, ninguém fica travado como transmissor.
    const stream = await capturarTela(presetId, superficie, conteudoId)

    this.streamLocal = stream
    // Superfície REAL da captura: o picker do Chrome tem abas de "tela inteira"
    // e "janela" e ainda deixa trocar no meio. Usar o que foi clicado aqui
    // fazia o botão de som aparecer na tela inteira (ou sumir na janela).
    const superficieReal = stream.getVideoTracks()?.[0]?.getSettings?.().displaySurface
    this.superficie = superficieReal === 'window' || superficieReal === 'monitor'
      ? superficieReal
      : superficie
    // Áudio disponível nesta captura? 'browser' (aba do Chrome) e, no Windows,
    // 'monitor' (som do sistema) e 'window' (Chrome 141+, também som do sistema)
    // entregam uma faixa de áudio quando o Chrome oferece a opção.
    const audioDaCaptura = stream.getAudioTracks()[0] || null
    if (audioDaCaptura) {
      this.audioTrack = audioDaCaptura
      this.somLigado = false
      // A faixa sai da stream local: assim ela NÃO entra na negociação e a
      // transmissão começa sem som, como o projeto define. Continua viva,
      // só fora do stream, e volta pelo botão.
      stream.removeTrack(audioDaCaptura)
      // Se a pessoa desmarcar o som no meio da captura (ou trocar a fonte),
      // a faixa termina: aí o som fica indisponível sem parar o vídeo.
      audioDaCaptura.addEventListener(
        'ended',
        () => {
          if (this.audioTrack === audioDaCaptura) this.#limparAudio('acabou')
        },
        { once: true }
      )
    }
    this.presetAtual = presetId
    this.conteudoAtual = conteudoId
    this.bitrateAtual = bitrateParaResolucao(presetId)
    this.metadata = {
      tipo: 'tela',
      dono: this.self.userId,
      nome: this.nome,
      qualidade: presetId,
      conteudo: conteudoId,
      bitrate: this.bitrateAtual,
      // Quem assiste mostra "Ouvir este" só quando a transmissão realmente
      // tem áudio. Como o som começa desligado, isso é false no início e
      // passa a true quando a pessoa clicar em "Transmitir som".
      temAudio: false
    }

    const track = stream.getVideoTracks()[0]
    track.addEventListener(
      'ended',
      () => {
        // Botão "Parar compartilhamento" do próprio navegador.
        if (this.streamLocal === stream) {
          this.pararTransmissao().catch((erro) => {
            console.warn('[sala] pararTransmissao após ended falhou', erro)
          })
        }
      },
      { once: true }
    )

    try {
      await this.transmissao.set({
        nome: this.nome,
        qualidade: presetId,
        conteudo: conteudoId,
        desde: Date.now(),
        // Começa sem som: só passa a true quando a pessoa clicar em
        // "Transmitir som" (`ligarSom` → `#atualizarTransmissao`).
        temAudio: false
      })
    } catch (erro) {
      this.#encerrarLocal()
      throw erro
    }

    this.#sincronizarAlvos()
    this.#emitir('captura-iniciada', { stream, preset: presetId, conteudo: conteudoId })
    this.#emitirTransmissores()
    this.#emitirParticipantes()
    return { stream, preset: presetId, conteudo: conteudoId }
  }

  /** Liga/desliga o recebimento automático de todas as transmissões. */
  async definirAuto(auto, manter = null) {
    const meu = this.meuPerfil
    if (auto) {
      await this.perfil.set({ ...meu, auto: true, ocultos: [] })
    } else {
      const vendo = Array.isArray(manter)
        ? manter.slice(0, MAX_TRANSMISSORES)
        : manter
          ? [manter]
          : []
      await this.perfil.set({ ...meu, auto: false, vendo })
    }
    this.#reavaliarRecebimento()
    this.#sincronizarAlvos()
    this.#emitirTransmissores()
  }

  /** Assiste ou deixa de assistir uma transmissão específica. */
  async alternarVista(userId, ligado) {
    const meu = this.meuPerfil
    if (ligado) {
      const vendo = [...new Set([...(meu.vendo || []), userId])].slice(0, MAX_TRANSMISSORES)
      await this.perfil.set({
        ...meu,
        vendo,
        ocultos: (meu.ocultos || []).filter((id) => id !== userId)
      })
    } else {
      await this.perfil.set({
        ...meu,
        vendo: (meu.vendo || []).filter((id) => id !== userId),
        ocultos: [...new Set([...(meu.ocultos || []), userId])].slice(0, 8)
      })
    }
    this.#reavaliarRecebimento()
    this.#sincronizarAlvos()
    this.#emitirTransmissores()
  }

  /** Só o dono da sala: encerra a transmissão de outro participante. */
  async encerrarTransmissaoDe(userId) {
    if (!this.souDono || !userId || userId === this.self?.userId) return
    this.comando.send({ tipo: 'parar', alvo: userId }).catch((erro) => {
      console.warn('[sala] comando de parar falhou', erro)
    })
  }

  /** Só o dono da sala: muda a qualidade (720p30 ou 1080p30) de um transmissor. */
  async mudarQualidadeDe(userId, qualidade) {
    if (!this.souDono || !userId || userId === this.self?.userId) return
    const presetId = presetValido(qualidade)
    this.comando.send({ tipo: 'mudar-qualidade', alvo: userId, qualidade: presetId }).catch((erro) => {
      console.warn('[sala] comando de mudar qualidade falhou', erro)
    })
  }


  async #trocarQualidade(novoPreset) {
    if (!this.streamLocal || !this.room) return
    const presetId = presetValido(novoPreset)
    const preset = PRESETS[presetId]
    const track = this.streamLocal.getVideoTracks()[0]
    if (!track) return

    try {
      // Reajusta a captura em andamento. Não derruba a transmissão nem pede
      // para escolher a tela de novo, então quem está assistindo não vê o
      // stream terminar e voltar.
      await track.applyConstraints({
        frameRate: { ideal: 30, max: 30 },
        width: { ideal: preset.largura, max: preset.largura },
        height: { ideal: preset.altura, max: preset.altura }
      })
    } catch (erro) {
      // Navegador que não deixa reajustar uma captura ativa: cai no caminho
      // antigo de parar e capturar de novo.
      console.warn('[sala] ajustar captura em andamento falhou; recapturando', erro)
      // Mantém a superfície que a pessoa está usando, não força o monitor.
      const superficie = this.superficie || 'monitor'
      const conteudo = this.conteudoAtual
      await this.pararTransmissao()
      await this.iniciarTransmissao({ preset: presetId, superficie, conteudo })
      return
    }

    this.presetAtual = presetId
    this.bitrateAtual = bitrateParaResolucao(presetId)
    this.metadata = { ...(this.metadata || {}), qualidade: presetId, bitrate: this.bitrateAtual }

    this.transmissao
      ?.set({
        nome: this.nome,
        qualidade: presetId,
        conteudo: this.conteudoAtual,
        desde: this.transmissao.get()?.desde || Date.now()
      })
      .catch((erro) => console.warn('[sala] atualizar qualidade falhou', erro))

    for (const peerId of this.alvos) this.#aplicarLimitePeer(peerId)

    this.#emitir('captura-iniciada', {
      stream: this.streamLocal,
      preset: presetId,
      conteudo: this.conteudoAtual
    })
    this.#emitirTransmissores()
    this.#emitirParticipantes()
  }

  async pararTransmissao() {
    if (!this.room) return
    this.#encerrarLocal()
    this.#emitirTransmissores()
    this.#emitirParticipantes()
  }

  #encerrarLocal() {
    if (!this.streamLocal) return
    const stream = this.streamLocal
    this.streamLocal = null
    this.metadata = null
    this.audioTrack = null
    this.somLigado = false
    this.superficie = null

    try {
      this.room?.removeStream(stream)
    } catch (erro) {
      console.warn('[sala] removeStream falhou', erro)
    }

    for (const peerId of this.alvos) {
      try {
        this.room?.removeStream(stream, { target: peerId })
      } catch {
        /* peer pode ter saído */
      }
    }
    this.alvos.clear()

    pararStream(stream)

    this.transmissao?.clear().catch((erro) => {
      console.warn('[sala] limpar estado de transmissão falhou', erro)
    })

    this.#emitir('captura-encerrada')
  }

  /* --------------------------- distribuição ------------------------------- */

  /* ------------------------------ áudio ---------------------------------- */

  /** A pessoa está enviando som agora? */
  get audioLigado() {
    return this.somLigado
  }

  /**
   * Existe som nesta captura? Ou seja: a pessoa escolheu algo que o Chrome
   * sabe capturar áudio — aba do Chrome, janela (som do sistema) ou tela
   * inteira (se marcou "Compartilhar áudio do sistema").
   *
   * Isso NÃO quer dizer que o som está ligado: ele só passa a ser enviado
   * quando a pessoa clica em "Transmitir som" (`ligarSom`).
   */
  get temSomDisponivel() {
    return Boolean(this.audioTrack)
  }

  /** Superfície da captura atual ('monitor', 'window', 'browser', …). */
  get superficieAtual() {
    return this.superficie
  }

  /**
   * Coloca o som do conteúdo na transmissão. A faixa já existe (veio com a
   * captura): ela entra na stream local — para quem entrar depois — e é
   * ligada em cada peer já conectado pelo `#definirAudioPeer`, sem renegociar
   * a conexão inteira.
   *
   * A transmissão de vídeo não é interrompida em nenhum momento.
   */
  async ligarSom() {
    if (!this.streamLocal || !this.room) {
      return { ok: false, codigo: 'sem-transmissao' }
    }
    const track = this.audioTrack
    if (!track) {
      return { ok: false, codigo: 'sem-audio-na-captura' }
    }
    if (this.somLigado) return { ok: true }

    this.somLigado = true
    this.streamLocal.addTrack(track)
    for (const peerId of this.alvos) this.#definirAudioPeer(peerId, track)
    if (this.metadata) this.metadata.temAudio = true
    this.#atualizarTransmissao()

    this.#emitir('audio-mudou', { ligado: true })
    return { ok: true }
  }

  /** Desliga o som. A transmissão de vídeo continua normalmente. */
  desligarSom() {
    if (!this.somLigado) return { ok: true }
    const track = this.audioTrack
    this.somLigado = false

    for (const peerId of this.alvos) this.#definirAudioPeer(peerId, null)
    if (track) {
      try {
        this.streamLocal?.removeTrack(track)
      } catch {
        /* já estava fora */
      }
    }
    if (this.metadata) this.metadata.temAudio = false
    this.#atualizarTransmissao()

    this.#emitir('audio-mudou', { ligado: false })
    return { ok: true }
  }

  /**
   * Chamado quando a faixa de áudio termina sozinha: a pessoa desmarcou o som
   * no meio da captura (ou trocou a fonte compartilhada). O vídeo segue — o
   * app não desliga a transmissão por causa do áudio.
   */
  #limparAudio(motivo) {
    const tinhaSom = this.somLigado
    this.audioTrack = null
    this.somLigado = false
    if (this.metadata) this.metadata.temAudio = false
    if (teveSom) {
      this.#emitir('audio-mudou', { ligado: false, motivo })
    }
  }

  #atualizarTransmissao() {
    this.transmissao
      ?.set({
        nome: this.nome,
        qualidade: this.presetAtual,
        conteudo: this.conteudoAtual,
        desde: this.transmissao.get()?.desde || Date.now(),
        temAudio: Boolean(this.metadata?.temAudio)
      })
      .catch((erro) => console.warn('[sala] atualizar transmissão falhou', erro))
  }

  /**
   * Coloca (ou tira) a faixa de áudio em um peer já conectado. Usa
   * `replaceTrack` para não renegociar; só na primeira vez o sender não
   * existe e o `addTrack` renegocia uma única vez.
   *
   * O sender é procurado pelo TRANSCEIVER, não pelo track: quando a gente
   * tira a faixa (`replaceTrack(null)`), o sender continua existindo mas com
   * track nulo, e procurar por `sender.track?.kind === 'audio'` não acharia
   * nada — aí ligar de novo criaria uma segunda faixa de áudio na mesma
   * conexão e o som sairia duplicado.
   */
  #definirAudioPeer(peerId, track) {
    const connection = this.room?.getPeers()?.[peerId]?.connection
    if (!connection) return

    try {
      const transceiver = connection
        .getTransceivers()
        .find((item) => item.receiver?.track?.kind === 'audio')
      if (track) {
        if (transceiver) transceiver.sender.replaceTrack(track)
        else connection.addTrack(track, this.streamLocal)
      } else if (transceiver) {
        transceiver.sender.replaceTrack(null)
      }
    } catch (erro) {
      console.warn('[sala] áudio no peer falhou', erro)
    }
  }

  #sincronizarAlvos() {
    if (!this.room || !this.streamLocal) return

    const peers = this.room.getPeers()
    const desejados = new Set()
    for (const [peerId, info] of Object.entries(peers)) {
      if (!info?.userId) continue
      if (this.#deveReceberDe(this.perfil.get(info.userId))) desejados.add(peerId)
    }

    // Peer que saiu da sala: tira o track de vez.
    for (const peerId of [...this.alvos]) {
      if (peers[peerId]) continue
      this.alvos.delete(peerId)
      try {
        this.room.removeStream(this.streamLocal, { target: peerId })
      } catch {
        /* peer já foi */
      }
    }

    for (const [peerId, info] of Object.entries(peers)) {
      if (!info?.userId) continue

      if (!this.alvos.has(peerId)) {
        if (!desejados.has(peerId)) continue
        this.alvos.add(peerId)
        this.#enviarStreamParaPeer(peerId)
        continue
      }

      // O track já está nessa conexão: só liga/desliga o envio. NÃO chamar
      // addStream de novo aqui — isso criava um segundo track de vídeo na mesma
      // conexão e era o que deixava a tela preta ao reabrir o vídeo.
      this.#definirEnvioAtivo(peerId, desejados.has(peerId))
    }
  }

  /**
   * Liga/desliga o envio do vídeo para um peer pelo encoding (`active`), sem
   * renegociar e SEM trocar o track.
   *
   * O `replaceTrack(null)` que existia aqui soltava o track do sender enquanto o
   * vídeo estava fechado. O Chrome então desacelerava/parava a captura, e ao
   * reabrir a transmissão voltava a 5 fps. Mantendo o track preso ao sender e
   * só desativando o encoding, a captura continua viva e a retomada é imediata.
   *
   * Retorna true quando já existe um sender de vídeo nessa conexão.
   */
  #definirEnvioAtivo(peerId, ativo) {
    const connection = this.room?.getPeers()?.[peerId]?.connection
    if (!connection) return false

    let encontrou = false
    let reativou = false
    for (const sender of this.#sendersDeVideo(connection)) {
      encontrou = true
      try {
        const params = sender.getParameters()
        if (!params.encodings?.length) continue
        let mudou = false
        for (const encoding of params.encodings) {
          if (encoding.active !== ativo) {
            encoding.active = ativo
            mudou = true
          }
        }
        if (mudou) {
          if (ativo) reativou = true
          sender
            .setParameters(params)
            .catch((erro) => console.warn('[sala] pausar/retomar envio falhou', erro))
        }
      } catch (erro) {
        console.warn('[sala] pausar/retomar envio falhou', erro)
      }
    }

    // Reaplica os limites ao voltar, para o encoder já retomar com o teto certo.
    if (reativou) this.#agendar(() => this.#aplicarLimitePeer(peerId), 400)
    return encontrou
  }

  /** Senders que estão enviando o vídeo desta conexão. */
  #sendersDeVideo(connection) {
    return connection.getSenders().filter((sender) => sender.track?.kind === 'video')
  }

  #enviarStreamParaPeer(peerId, tentativa = 0) {
    if (!this.streamLocal || !this.metadata || !this.room) return
    this.room
      .addStream(this.streamLocal, { target: peerId, metadata: this.metadata })
      .then(() => {
        this.#aplicarLimitePeer(peerId)
        this.#agendar(() => this.#vigiarResolucaoEnviada(peerId), 10_000)
      })
      .catch((erro) => {
        console.warn('[sala] addStream para peer falhou', erro)
        if (tentativa < 3) {
          this.#agendar(() => this.#enviarStreamParaPeer(peerId, tentativa + 1), 1200)
        } else {
          this.alvos.delete(peerId)
        }
      })
  }

  #aplicarLimitePeer(peerId) {
    const tentar = () => {
      const info = this.room?.getPeers()?.[peerId]
      if (!info?.connection || !this.streamLocal) return
      aplicarLimitesDeEncode(info.connection, PRESETS[this.presetAtual], {
        bitrate: this.bitrateAtual,
        conteudo: this.conteudoAtual
      })
    }
    tentar()
    this.#agendar(tentar, 600)
    this.#agendar(tentar, 2500)
    this.#agendar(tentar, 6000)
  }

  /**
   * O encoder do Chrome pode reduzir a resolução sozinho (até 320×180) quando
   * acha que a banda caiu, e costuma ficar preso nesse degrau. Se isso
   * acontecer, reaplica os parâmetros (scaleResolutionDownBy = 1).
   */
  #vigiarResolucaoEnviada(peerId) {
    if (!this.streamLocal || this.saindo) return

    const larguraAlvo = Number(settingsDoTrack(this.streamLocal.getVideoTracks()[0])?.width) || 0
    const connection = this.room?.getPeers()?.[peerId]?.connection

    // Continua conferindo a cada 15s enquanto essa pessoa estiver recebendo.
    const continuar = () => {
      if (!this.saindo && this.streamLocal && this.alvos.has(peerId)) {
        this.#agendar(() => this.#vigiarResolucaoEnviada(peerId), 15_000)
      }
    }

    if (!larguraAlvo || !connection) {
      continuar()
      return
    }

    connection
      .getStats()
      .then((relatorio) => {
        let largura = 0
        relatorio.forEach((stat) => {
          if (stat.type === 'outbound-rtp' && stat.kind === 'video' && stat.frameWidth) {
            largura = Math.max(largura, stat.frameWidth)
          }
        })
        if (largura && largura < larguraAlvo * 0.85) {
          console.warn(`[sala] encoder reduziu ${larguraAlvo}→${largura}; reaplicando limites`)
          this.#aplicarLimitePeer(peerId)
        }
      })
      .catch(() => {})
      .finally(continuar)
  }

  /* -------------------------------- sair ---------------------------------- */

  async sair() {
    if (this.saindo) return
    this.saindo = true

    for (const id of this.timers) clearTimeout(id)
    this.timers.clear()

    this.#encerrarLocal()

    const room = this.room
    this.room = null
    this.self = null
    this.recebidos.clear()

    if (room) {
      try {
        await room.leave()
      } catch (erro) {
        console.warn('[sala] leave falhou', erro)
      }
    }

    this.#emitir('saiu')
  }
}
