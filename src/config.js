// Configuração do app. Tudo pode ser trocado por variáveis VITE_* no build.

export const APP_ID = import.meta.env.VITE_APP_ID || 'tela-p2p-br/v1'

export const MAX_PARTICIPANTES = 25
export const MIN_PARTICIPANTES = 2
export const VAGAS_PADRAO = MAX_PARTICIPANTES
export const CODIGO_TAMANHO = 8
export const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const NOME_PADRAO = 'Convidado'
export const CHAVE_NOME = 'tela-p2p:nome'
export const CHAVE_PRESET = 'tela-p2p:preset'
export const CHAVE_AUTO = 'tela-p2p:auto'
export const CHAVE_CONTEUDO = 'tela-p2p:conteudo'
export const CHAVE_VAGAS = 'tela-p2p:vagas'
export const CHAVE_TERMOS = 'tela-p2p:termos'
// Muda a data quando o texto dos termos mudar: quem já aceitou é perguntado
// de novo.
export const VERSAO_TERMOS = '2026-12-04'
export const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL || '').trim().replace(/\/+$/, '')

/** Normaliza o limite de pessoas da sala (incluindo o dono). */
export function vagasValidas(valor) {
  const numero = Math.round(Number(valor))
  if (!Number.isFinite(numero)) return VAGAS_PADRAO
  return Math.min(MAX_PARTICIPANTES, Math.max(MIN_PARTICIPANTES, numero))
}

/**
 * Apoio via Pix (opcional). Chave vazia = o card de apoio não aparece.
 * Pode vir do .env (VITE_PIX_*) ou ser escrita aqui direto.
 * Chave: CPF/CNPJ (só números), celular (+5511...), e-mail ou aleatória.
 *
 * Os valores abaixo são os reais. Nome/cidade passam pelo padrão do BR Code:
 * sem acento, maiúsculo, nome até 25 e cidade até 15 caracteres.
 */
export const PIX = {
  chave: (import.meta.env.VITE_PIX_CHAVE || '16c910d4-eec0-4cfa-a7a0-c9ce5e161cfb').trim(),
  nome: (import.meta.env.VITE_PIX_NOME || 'Adriano G. de Resende').trim(),
  cidade: (import.meta.env.VITE_PIX_CIDADE || 'Belo Horizonte').trim(),
  descricao: (import.meta.env.VITE_PIX_DESCRICAO || 'Apoio ao Tela P2P').trim()
}

const turnUrls = (import.meta.env.VITE_TURN_URLS || '')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean)

const turnServer = turnUrls.length ? { urls: turnUrls } : null
if (turnServer) {
  if (import.meta.env.VITE_TURN_USERNAME) {
    turnServer.username = import.meta.env.VITE_TURN_USERNAME
  }
  if (import.meta.env.VITE_TURN_CREDENTIAL) {
    turnServer.credential = import.meta.env.VITE_TURN_CREDENTIAL
  }
}

// ICE servers: STUN (descobre IP público) + TURN (relay se P2P falhar)
// Mais servidores = mais chances de conectar direto ou via relay.
const ICE_SERVERS = [
  // STUN (Google, Cloudflare)
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  // TURN grátis (openrelay.metered.ca) — ajuda se P2P falhar (CGNAT/firewall)
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  // TURN sobre TLS na 443: funciona em redes/VPNs que bloqueiam UDP
  // (Cloudflare WARP, Wi-Fi corporativo, proxy). É a última rota possível.
  { urls: 'turns:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
]

// TURN configurável via env (sobrepõe o padrão se definido)
const turnConfigured = turnServer ? [turnServer] : ICE_SERVERS

// TURN é opcional. Sem ele, redes com CGNAT/NAT simétrico podem não conectar.
export const TURN_CONFIG = turnConfigured

/**
 * Relays Nostr de sinalização. Por padrão o Trystero usa uma lista pública
 * grande (redundância 5). Em redes que bloqueiam esses relays (Wi-Fi corporativo,
 * alguns países/VPN), dá para informar os seus por VITE_RELAY_URLS.
 */
const relayUrlsEnv = (import.meta.env.VITE_RELAY_URLS || '')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean)

const redundanciaEnv = Number(import.meta.env.VITE_RELAY_REDUNDANCY || 0)

export const RELAY_CONFIG = relayUrlsEnv.length
  ? {
      urls: relayUrlsEnv,
      ...(Number.isFinite(redundanciaEnv) && redundanciaEnv > 0
        ? { redundancy: redundanciaEnv }
        : {})
    }
  : null
