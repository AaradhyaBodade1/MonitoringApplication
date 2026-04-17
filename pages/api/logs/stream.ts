import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import {
  createLogStream,
  streamDockerLogs,
  streamJournalLogs,
  getDockerContainers,
  type LogEntry,
} from '@/lib/logCollector'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const {
    containers,
    system = 'true',
    kernel = 'false',
    search,
    level,
    sourceUrl,
    sourceType,
  } = req.query

  const externalUrl = typeof sourceUrl === 'string' ? sourceUrl.trim() : undefined
  const logSourceType = typeof sourceType === 'string' ? sourceType : undefined

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.flushHeaders()

  const sendLog = (log: LogEntry) => {
    res.write(`data: ${JSON.stringify(log)}\n\n`)
  }

  const sendHeartbeat = () => {
    res.write(`: heartbeat\n\n`)
  }

  const cleanups: Array<() => void> = []
  let isActive = true

  const runStream = async () => {
    try {
      if (externalUrl && logSourceType === 'remote') {
        console.log('Remote log streaming is not supported for external sources')
        res.write(`data: ${JSON.stringify({ error: 'Remote log streaming is not supported. Use the logging dashboard fetch mode.' })}\n\n`)
        return
      }

      // Stream Docker container logs
      if (containers || containers === undefined) {
        if (containers && typeof containers === 'string') {
          // Stream specific containers
          const containerList = Array.isArray(containers) ? containers : containers.split(',')
          for (const containerId of containerList) {
            if (!isActive) break
            const allContainers = await getDockerContainers()
            const container = allContainers.find(c => c.id === containerId || c.name === containerId)
            if (container) {
              console.log(`Starting Docker stream for: ${container.name}`)
              const cleanup = streamDockerLogs(container.id, (log) => {
                if (level && log.level.toLowerCase() !== (level as string).toLowerCase()) return
                if (search && !log.message.toLowerCase().includes((search as string).toLowerCase())) return
                sendLog(log)
              }, container.name)
              cleanups.push(cleanup)
            }
          }
        } else {
          // Stream all containers
          const allContainers = await getDockerContainers()
          console.log(`Starting Docker streams for ${allContainers.length} containers`)
          for (const container of allContainers) {
            if (!isActive) break
            const cleanup = streamDockerLogs(container.id, (log) => {
              if (level && log.level.toLowerCase() !== (level as string).toLowerCase()) return
              if (search && !log.message.toLowerCase().includes((search as string).toLowerCase())) return
              sendLog(log)
            }, container.name)
            cleanups.push(cleanup)
          }
        }
      }

      // Stream system/journal logs
      if (system !== 'false') {
        console.log('Starting journalctl stream')
        const cleanup = streamJournalLogs(undefined, (log) => {
          if (level && log.level.toLowerCase() !== (level as string).toLowerCase()) return
          if (search && !log.message.toLowerCase().includes((search as string).toLowerCase())) return
          sendLog(log)
        })
        cleanups.push(cleanup)
      }

      if (kernel === 'true') {
        console.log('Starting kernel log stream')
        const cleanup = streamJournalLogs('kernel', (log) => {
          if (level && log.level.toLowerCase() !== (level as string).toLowerCase()) return
          if (search && !log.message.toLowerCase().includes((search as string).toLowerCase())) return
          sendLog(log)
        })
        cleanups.push(cleanup)
      }
    } catch (error) {
      console.error('Stream error:', error)
      res.write(`data: ${JSON.stringify({ error: String(error) })}\n\n`)
    }
  }

  runStream()

  const heartbeatInterval = setInterval(sendHeartbeat, 30000)

  req.on('close', () => {
    isActive = false
    clearInterval(heartbeatInterval)
    for (const cleanup of cleanups) {
      try {
        cleanup()
      } catch (e) {
        console.error('Cleanup error:', e)
      }
    }
    res.end()
  })
}
