import { execFile, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vite'

const PADRAO_TRYCLOUDFLARE = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i

function lerUrlDoLog(caminhoLog) {
  try {
    if (!fs.existsSync(caminhoLog)) return null
    const conteudo = fs.readFileSync(caminhoLog, 'utf8')
    const achado = conteudo.match(PADRAO_TRYCLOUDFLARE)
    return achado ? achado[0] : null
  } catch {
    return null
  }
}

function cloudflaredRodando() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      execFile(
        'tasklist',
        ['/FI', 'IMAGENAME eq cloudflared.exe', '/NH'],
        { windowsHide: true },
        (erro, stdout) => {
          if (erro) return resolve(false)
          resolve(/cloudflared\.exe/i.test(stdout))
        }
      )
      return
    }
    execFile('pgrep', ['-x', 'cloudflared'], (erro) => resolve(!erro))
  })
}

function tunelDevPlugin() {
  let processoTunel = null
  let urlTunel = null
  let promessaInicio = null
  let portaServidor = 5173

  const encerrarTunel = () => {
    if (processoTunel && !processoTunel.killed) {
      try {
        processoTunel.kill()
      } catch {
        /* ignore */
      }
    }
    processoTunel = null
    urlTunel = null
  }

  process.once('exit', encerrarTunel)

  const executavelCloudflared = () => {
    const local = path.resolve(
      process.cwd(),
      process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared'
    )
    if (fs.existsSync(local)) return local
    return process.platform === 'win32' ? null : 'cloudflared'
  }

  async function obterTunelAtivo() {
    if (processoTunel && !processoTunel.killed && urlTunel) {
      return urlTunel
    }
    const logBat = path.join(os.tmpdir(), 'tela-p2p-tunel.log')
    const urlLog = lerUrlDoLog(logBat)
    if (urlLog && (await cloudflaredRodando())) {
      return urlLog
    }
    return null
  }

  async function iniciarTunel() {
    const existente = await obterTunelAtivo()
    if (existente) return existente
    if (promessaInicio) return promessaInicio

    const bin = executavelCloudflared()
    if (!bin) {
      throw new Error('cloudflared.exe não encontrado na pasta do projeto.')
    }

    promessaInicio = new Promise((resolve, reject) => {
      const alvo = `http://localhost:${portaServidor}`
      const filho = spawn(bin, ['tunnel', '--url', alvo, '--no-autoupdate'], {
        cwd: process.cwd(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })

      processoTunel = filho
      urlTunel = null
      let finalizado = false

      const timer = setTimeout(() => {
        if (finalizado) return
        finalizado = true
        encerrarTunel()
        reject(new Error('Tempo esgotado ao gerar o link público pelo Cloudflare Tunnel.'))
      }, 25000)

      const inspecionar = (chunk) => {
        if (finalizado) return
        const texto = String(chunk)
        const achado = texto.match(PADRAO_TRYCLOUDFLARE)
        if (achado) {
          finalizado = true
          clearTimeout(timer)
          urlTunel = achado[0]
          resolve(urlTunel)
        }
      }

      filho.stdout?.on('data', inspecionar)
      filho.stderr?.on('data', inspecionar)

      filho.once('error', (erro) => {
        if (finalizado) return
        finalizado = true
        clearTimeout(timer)
        encerrarTunel()
        reject(erro)
      })

      filho.once('exit', (codigo) => {
        if (processoTunel === filho) {
          processoTunel = null
          urlTunel = null
        }
        if (finalizado) return
        finalizado = true
        clearTimeout(timer)
        reject(new Error(`cloudflared encerrou com código ${codigo ?? 'desconhecido'}.`))
      })
    }).finally(() => {
      promessaInicio = null
    })

    return promessaInicio
  }

  const anexarRotas = (server) => {
    server.httpServer?.once('listening', () => {
      const addr = server.httpServer?.address()
      if (addr && typeof addr === 'object' && addr.port) {
        portaServidor = addr.port
      }
    })
    server.httpServer?.once('close', encerrarTunel)

    server.middlewares.use('/__tunel', async (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'POST') return next()

      res.setHeader('Content-Type', 'application/json; charset=utf-8')

      try {
        if (req.method === 'GET') {
          const url = await obterTunelAtivo()
          res.statusCode = 200
          res.end(
            JSON.stringify({
              ativo: Boolean(url),
              url,
              disponivel: Boolean(executavelCloudflared())
            })
          )
          return
        }

        const url = await iniciarTunel()
        res.statusCode = 200
        res.end(JSON.stringify({ ativo: true, url, disponivel: true }))
      } catch (erro) {
        res.statusCode = 500
        res.end(
          JSON.stringify({
            ativo: false,
            url: null,
            erro: erro?.message || 'Falha ao iniciar o túnel público.'
          })
        )
      }
    })
  }

  return {
    name: 'tela-p2p-tunel',
    configureServer: anexarRotas,
    configurePreviewServer: anexarRotas
  }
}

export default defineConfig({
  // Caminhos relativos: funciona em Netlify, Cloudflare Pages e GitHub Pages
  // (inclusive em subpastas, como usuario.github.io/repositorio/).
  base: './',
  plugins: [tunelDevPlugin()],
  server: {
    host: true,
    // Permite abrir o servidor de desenvolvimento por tunel HTTPS
    // (ex.: testar no celular pelo 4G com o tunel-4g.bat).
    // Em producao o app eh build estatico, essa opcao nao se aplica.
    allowedHosts: true
  },
  preview: {
    host: true,
    allowedHosts: true
  }
})
