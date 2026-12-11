// Captura de tela e limites de encode.
// Regra do projeto: vídeo a 30 fps travado, sem câmera, e áudio do conteúdo
// capturado (só é ENVIADO quando a pessoa clicar em "Transmitir som").

export const PRESETS = {
  '720p30': {
    id: '720p30',
    rotulo: '720p',
    detalhe: '720p · 30 fps · até 3 Mbps por pessoa',
    largura: 1280,
    altura: 720,
    bitrate: 3_000_000
  },
  '1080p30': {
    id: '1080p30',
    rotulo: '1080p',
    detalhe: '1080p · 30 fps · até 6 Mbps por pessoa',
    largura: 1920,
    altura: 1080,
    bitrate: 6_000_000
  }
}

export const PRESET_PADRAO = '720p30'

/**
 * Como o encoder deve tratar o conteúdo. "detail" preserva texto e bordas;
 * "motion" prioriza fluidez e deixa o encoder borrar em movimento.
 */
export const CONTEUDOS = {
  texto: {
    id: 'texto',
    rotulo: 'Texto',
    detalhe: 'prioriza nitidez de texto e bordas',
    hint: 'detail',
    degradacao: 'maintain-resolution'
  },
  jogo: {
    id: 'jogo',
    rotulo: 'Jogo',
    detalhe: 'prioriza fluidez do movimento',
    hint: 'motion',
    // Mantém a RESOLUÇÃO mesmo com banda apertada. Com "maintain-framerate" o
    // Chrome reduz a imagem em degraus (1920→960→480→320×180) para segurar os
    // 30 fps, e essa redução fica "grudada" mesmo quando a banda volta.
    degradacao: 'maintain-resolution'
  }
}

export const CONTEUDO_PADRAO = 'texto'

export function presetValido(id) {
  return Object.prototype.hasOwnProperty.call(PRESETS, id) ? id : PRESET_PADRAO
}

export function conteudoValido(id) {
  return Object.prototype.hasOwnProperty.call(CONTEUDOS, id) ? id : CONTEUDO_PADRAO
}

const par = (valor) => Math.max(2, Math.floor(Number(valor) / 2) * 2)

/**
 * Bitrate usado como TETO no encode. Segue o preset escolhido (6 Mbps no 1080p,
 * 3 Mbps no 720p), não a resolução capturada.
 *
 * O encoder nunca usa mais do que precisa, então um teto maior só dá folga. Já
 * um teto calculado pela resolução real ficava baixo demais quando a tela era
 * 1366×768 num preset 1080p: o modo "manter resolução" segurava a imagem e
 * derrubava o FPS para caber no teto, causando o efeito de quadro a quadro.
 */
export function bitrateParaResolucao(presetId) {
  return PRESETS[presetValido(presetId)].bitrate
}

export async function capturarTela(presetId, superficie = 'monitor', conteudoId = CONTEUDO_PADRAO) {
  const preset = PRESETS[presetValido(presetId)]
  const modo = CONTEUDOS[conteudoValido(conteudoId)]

  if (!navigator.mediaDevices?.getDisplayMedia) {
    const erro = new Error('Este navegador não permite compartilhar tela.')
    erro.code = 'SEM_SUPORTE'
    throw erro
  }

  // Áudio do CONTEÚDO compartilhado (som do jogo, do vídeo da aba, do sistema).
  // Sem processamento de voz: eco cancelamento / supressão de ruído / AGC
  // estragam música e som de jogo, deixando tudo fino e metálico.
  // suppressLocalAudioPlayback: false mantém o som tocando em quem transmite
  // (sem isso a pessoa fica muda para o próprio computador).
  //
  // O áudio só é ENVIADO quando a pessoa clicar em "Transmitir som": aqui ele
  // só é pedido para existir. Quem nunca apertar o botão transmite só imagem.
  //
  // `restrictOwnAudio: true` é a peça que resolve o eco de chamada. Sem ela, o
  // Chrome no Windows captura o som do computador INTEIRO — inclusive a voz de
  // quem está do outro lado do Discord/Meet tocando no fone de quem transmite,
  // que volta para essa mesma pessoa pela transmissão (é o bug clássico de
  // "screen capture with system audio replays the other person's voice").
  // Com ela, o Chrome usa o loopback de processo no modo "exclude", que não
  // entrega as streams da categoria "communications" — ou seja, chamada de voz
  // (Discord, Teams, Zoom desktop) fica fora da captura, enquanto o jogo e a
  // música (categoria multimedia/games) continuam entrando.
  const audio = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    suppressLocalAudioPlayback: false,
    restrictOwnAudio: true
  }

  // Último recurso: navegador que não conhece `restrictOwnAudio`. Captura o som
  // do sistema sem o filtro — o eco de chamada volta a acontecer nesse caso.
  const audioSemRestricao = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    suppressLocalAudioPlayback: false
  }

  const comTeto = {
    video: {
      frameRate: { ideal: 30, max: 30 },
      // `max` garante que a captura não passe do preset escolhido. Sem isso,
      // uma tela 2560×1080 em 1080p seria enviada com 2560 de largura pelo
      // bitrate de 1080p, e ficaria borrada.
      width: { ideal: preset.largura, max: preset.largura },
      height: { ideal: preset.altura, max: preset.altura },
      displaySurface: superficie
    },
    audio,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    systemAudio: 'include',
    // Chrome 141+: no compartilhamento de janela, "window" pede o áudio do
    // APLICATIVO daquela janela (loopback de processo: WASAPI com
    // PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE no PID da janela).
    // É o caminho que isola o som do jogo: o Discord, o Spotify e o resto do
    // sistema ficam FORA da captura. Com 'system' aqui, o Chrome oferecia o som
    // do computador inteiro — e a voz da chamada voltava para quem chamava.
    windowAudio: 'window'
  }

  const semTeto = {
    video: {
      frameRate: { ideal: 30, max: 30 },
      width: { ideal: preset.largura },
      height: { ideal: preset.altura },
      displaySurface: superficie
    },
    audio,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    systemAudio: 'include',
    windowAudio: 'window'
  }

  const semRestricao = {
    video: {
      frameRate: { ideal: 30, max: 30 },
      width: { ideal: preset.largura },
      height: { ideal: preset.altura },
      displaySurface: superficie
    },
    audio: audioSemRestricao,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    systemAudio: 'include',
    windowAudio: 'window'
  }

  let stream = null
  // Três tentativas, da mais completa para a mais simples:
  //   1. com teto de resolução e o filtro de chamada (`restrictOwnAudio`);
  //   2. sem o teto (navegador que recusa `max`/`ideal` de resolução);
  //   3. sem o filtro de chamada (navegador que não conhece a restrição).
  // Erro de escolha da tela (NotAllowedError, AbortError) nunca é tentado de
  // novo: a pessoa cancelou, e reabrir o seletor seria forçabar uma escolha.
  for (const opcoes of [comTeto, semTeto, semRestricao]) {
    try {
      stream = await navigator.mediaDevices.getDisplayMedia(opcoes)
      break
    } catch (erro) {
      const recuperavel = erro?.name === 'OverconstrainedError' || erro?.name === 'TypeError'
      if (!recuperavel || opcoes === semRestricao) throw erro
    }
  }
  if (!stream) {
    const erro = new Error('A captura não retornou vídeo.')
    erro.code = 'SEM_VIDEO'
    throw erro
  }

  const track = stream.getVideoTracks()[0]
  if (!track) {
    pararStream(stream)
    const erro = new Error('A captura não retornou vídeo.')
    erro.code = 'SEM_VIDEO'
    throw erro
  }

  // Reforça o teto de 30 fps e a resolução alvo no track capturado.
  // Se o navegador não aceitar, segue com o que ele entregou.
  try {
    await track.applyConstraints({
      frameRate: { ideal: 30, max: 30 },
      width: { ideal: preset.largura, max: preset.largura },
      height: { ideal: preset.altura, max: preset.altura }
    })
  } catch (erro) {
    console.warn('[captura] applyConstraints falhou', erro)
  }

  // Verifica se a resolução capturada está abaixo do preset e avisa.
  const { width, height } = track.getSettings?.() ?? {}
  if (width && height && (width < preset.largura || height < preset.altura)) {
    console.warn(
      `[captura] Resolução capturada (${width}×${height}) abaixo do preset ${preset.id} (${preset.largura}×${preset.altura}). ` +
      'Compartilhe a tela inteira ou uma janela maior.'
    )
  }

  // H.264 e vários encoders de hardware recusam altura/largura ímpar.
  // Melhor esforço: pede um teto par e confere o resultado.
  await garantirDimensoesPares(track)

  // Ajusta a estratégia do encoder ao tipo de conteúdo escolhido.
  try {
    track.contentHint = modo.hint
  } catch {
    /* alguns navegadores não suportam */
  }

  return stream
}

async function garantirDimensoesPares(track) {
  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    const { width, height } = track.getSettings?.() ?? {}
    if (!width || !height) return
    if (width % 2 === 0 && height % 2 === 0) return

    try {
      await track.applyConstraints({
        width: { max: par(width) },
        height: { max: par(height) }
      })
    } catch {
      return
    }
  }
}

/**
 * Aplica teto de bitrate/fps e a preferência de degradação em cada sender.
 * `opcoes.bitrate` vem da resolução real; `opcoes.conteudo` do modo escolhido.
 */
export async function aplicarLimitesDeEncode(connection, preset, opcoes = {}) {
  if (!connection || connection.connectionState === 'closed') return false

  const presetObj =
    typeof preset === 'string' ? PRESETS[presetValido(preset)] : preset ?? PRESETS[PRESET_PADRAO]
  const modo = CONTEUDOS[conteudoValido(opcoes.conteudo)]
  const maxBitrate = Math.round(Number(opcoes.bitrate) || presetObj.bitrate)

  let aplicou = false
  for (const sender of connection.getSenders()) {
    if (sender.track?.kind !== 'video') continue

    const aplicar = async (comDegradacao) => {
      const params = sender.getParameters()
      // Antes da negociação o array pode estar vazio; o chamador tenta de novo.
      if (!params.encodings?.length) return false

      if (comDegradacao && modo.degradacao) params.degradationPreference = modo.degradacao
      for (const encoding of params.encodings) {
        encoding.maxBitrate = maxBitrate
        encoding.maxFramerate = 30
        // 1 = nunca reduzir a resolução no encoder. Sem isso, sob banda baixa o
        // Chrome desce até 320×180 e não volta sozinho.
        encoding.scaleResolutionDownBy = 1
        encoding.priority = 'high'
      }

      await sender.setParameters(params)
      return true
    }

    try {
      if (await aplicar(true)) aplicou = true
    } catch {
      // Alguns navegadores recusam degradationPreference em setParameters.
      try {
        if (await aplicar(false)) aplicou = true
      } catch (erro) {
        console.warn('[captura] setParameters falhou', erro)
      }
    }
  }

  return aplicou
}

export function pararStream(stream) {
  stream?.getTracks().forEach((track) => {
    try {
      track.stop()
    } catch {
      /* ignore */
    }
  })
}

export function settingsDoTrack(track) {
  if (!track) return null
  try {
    return track.getSettings()
  } catch {
    return null
  }
}
