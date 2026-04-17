import { spawn } from 'child_process'
import { Readable } from 'stream'

export interface LogEntry {
  id: string
  timestamp: string
  level: string
  message: string
  source: string
  sourceType: 'docker' | 'system' | 'file'
  containerId?: string
}

export interface Container {
  id: string
  name: string
  image: string
  status: string
}

export interface SystemService {
  name: string
  description: string
  state: string
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

function parseLevel(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('error') || lower.includes('err') || lower.includes('fatal') || lower.includes('crit')) return 'ERROR'
  if (lower.includes('warn') || lower.includes('warning')) return 'WARN'
  if (lower.includes('debug') || lower.includes('trace')) return 'DEBUG'
  if (lower.includes('info') || lower.includes('notice')) return 'INFO'
  return 'INFO'
}

function parseDockerTimestamp(line: string): string {
  const match = line.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z/)
  if (match) return match[0]
  return new Date().toISOString()
}

function parseJournalTimestamp(line: string): string {
  const shortIsoMatch = line.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/) 
  if (shortIsoMatch) {
    return shortIsoMatch[0]
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const regex = new RegExp(`^(${months.join('|')})\\s+(\\d+)\\s+(\\d{2}):(\\d{2}):(\\d{2})`)
  const match = line.match(regex)
  if (match) {
    const month = months.indexOf(match[1]) + 1
    const day = match[2].padStart(2, '0')
    const time = `${match[3]}:${match[4]}:${match[5]}`
    const year = new Date().getFullYear()
    return `${year}-${month.toString().padStart(2, '0')}-${day}T${time}.000Z`
  }

  const isoDate = new Date().toISOString()
  return isoDate
}

export async function getDockerContainers(): Promise<Container[]> {
  return new Promise((resolve) => {
    const containers: Container[] = []
    const proc = spawn('docker', ['ps', '--format', '{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}'])
    
    proc.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean)
      for (const line of lines) {
        const [id, name, image, status] = line.split('|')
        if (id && name) {
          containers.push({ id, name, image, status })
        }
      }
    })
    
    proc.on('close', () => resolve(containers))
    proc.on('error', () => resolve([]))
  })
}

export async function getDockerLogs(containerId?: string, limit: number = 100): Promise<LogEntry[]> {
  return new Promise((resolve) => {
    const logs: LogEntry[] = []
    const dockerArgs = containerId 
      ? ['logs', '--tail', String(limit), '--timestamps', containerId]
      : ['ps', '--format', '{{.Names}}']
    
    if (containerId) {
      const proc = spawn('docker', dockerArgs)
      
      proc.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(Boolean)
        console.log(`[Docker] Got ${lines.length} lines from ${containerId.substring(0, 12)}`)
        
        for (const line of lines) {
          if (!line.trim()) continue
          const timestamp = parseDockerTimestamp(line)
          const messageStart = line.indexOf(' ') + 1
          const message = messageStart > 0 ? line.substring(messageStart).trim() : line
          
          const logEntry = {
            id: generateId(),
            timestamp,
            level: parseLevel(message),
            message: message || 'No message',
            source: containerId,
            sourceType: 'docker' as const,
            containerId,
          }
          
          logs.push(logEntry)
        }
      })
      
      proc.stderr.on('data', () => {
        // Suppress stderr output from docker logs
      })
      
      proc.on('close', () => {
        console.log(`[Docker] Returning ${logs.length} logs for ${containerId.substring(0, 12)}`)
        resolve(logs.slice(-limit))
      })
      
      proc.on('error', (err) => {
        console.error(`Failed to get logs for ${containerId}:`, err)
        resolve([])
      })
    } else {
      resolve([])
    }
  })
}

export async function getAllDockerContainersLogs(limit: number = 50): Promise<LogEntry[]> {
  const containers = await getDockerContainers()
  const allLogs: LogEntry[] = []
  
  console.log(`[Docker] Fetching logs from ${containers.length} containers, limit=${limit}`)
  
  for (const container of containers) {
    const logs = await getDockerLogs(container.id, limit)
    console.log(`[Docker] Container ${container.name}: ${logs.length} logs`)
    
    for (const log of logs) {
      log.source = container.name
      allLogs.push(log)
    }
  }
  
  console.log(`[Docker] Total ${allLogs.length} logs after combining all containers`)
  return allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

export async function getJournalLogs(
  unit?: string,
  limit: number = 100,
  search?: string
): Promise<LogEntry[]> {
  return new Promise((resolve) => {
    const logs: LogEntry[] = []
    const args = ['-n', String(limit), '--no-pager', '-o', 'short-iso']
    
    if (unit) {
      args.unshift('-u', unit)
    }
    
    if (search) {
      args.push('--grep', search)
    }
    
    const proc = spawn('journalctl', args)
    let hasData = false
    
    proc.stdout.on('data', (data) => {
      hasData = true
      const lines = data.toString().split('\n').filter(Boolean)
      for (const line of lines) {
        if (line.includes('Logs begin at') || line.includes('-- No entries')) continue
        
        const timestamp = parseJournalTimestamp(line)
        const messageStart = line.indexOf(' ')
        let message = messageStart > 0 ? line.substring(messageStart).trim() : line
        
        // Extract source from the message if available
        const sourceMatch = message.match(/^([a-zA-Z0-9\-_.]+)\[(\d+)\]:?\s*(.*)/)
        if (sourceMatch) {
          message = sourceMatch[3] || message
        }
        
        logs.push({
          id: generateId(),
          timestamp,
          level: parseLevel(message),
          message: message || 'No message',
          source: unit || 'system',
          sourceType: 'system',
        })
      }
    })
    
proc.stderr.on('data', () => {
        // Suppress journalctl permission hints
    })
    
    proc.on('close', () => {
      if (logs.length === 0 && hasData === false) {
        console.warn(`No journalctl logs found for unit: ${unit || 'all'}`)
      }
      resolve(logs.slice(-limit))
    })
    
    proc.on('error', (err) => {
      console.error('Failed to get journal logs:', err)
      resolve([])
    })
  })
}

export async function getSystemServices(): Promise<SystemService[]> {
  return new Promise((resolve) => {
    const services: SystemService[] = []
    const proc = spawn('systemctl', ['list-units', '--type=service', '--no-pager', '--format=full'])
    
    proc.stdout.on('data', (data) => {
      const lines = data.toString().split('\n')
      for (const line of lines) {
        const match = line.match(/^(.+?)\s+.+\.service\s+(.+?)\s+(.+?)(?:\s|$)/)
        if (match) {
          const [, name, state, description] = match
          services.push({
            name: name.replace(/\.service$/, ''),
            state: state.toLowerCase(),
            description: description.trim(),
          })
        }
      }
    })
    
    proc.on('close', () => resolve(services.filter(s => s.state === 'running')))
    proc.on('error', () => resolve([]))
  })
}

export async function getKernelLogs(limit: number = 50): Promise<LogEntry[]> {
  return new Promise((resolve) => {
    const logs: LogEntry[] = []
    const proc = spawn('journalctl', ['-k', '-n', String(limit), '--no-pager', '-o', 'short-iso'])
    
    proc.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(Boolean)
      for (const line of lines) {
        if (!line.trim() || line.includes('Logs begin at')) continue
        
        const timestamp = parseJournalTimestamp(line)
        const messageStart = line.indexOf(' ')
        const message = messageStart > 0 ? line.substring(messageStart).trim() : line
        
        logs.push({
          id: generateId(),
          timestamp,
          level: parseLevel(message),
          message: message || 'No message',
          source: 'kernel',
          sourceType: 'system',
        })
      }
    })
    
    proc.stderr.on('data', (data) => {
      console.error('Kernel logs error:', data.toString())
    })
    
    proc.on('close', () => {
      resolve(logs.slice(-limit))
    })
    
    proc.on('error', (err) => {
      console.error('Failed to get kernel logs:', err)
      resolve([])
    })
  })
}

export function streamDockerLogs(
  containerId: string,
  onLog: (log: LogEntry) => void,
  containerName?: string
): () => void {
  const proc = spawn('docker', ['logs', '-f', '--tail', '50', '--timestamps', containerId])
  
  proc.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean)
    for (const line of lines) {
      if (!line.trim()) continue
      
      const timestamp = parseDockerTimestamp(line)
      const messageStart = line.indexOf(' ') + 1
      const message = messageStart > 0 ? line.substring(messageStart).trim() : line
      
      onLog({
        id: generateId(),
        timestamp,
        level: parseLevel(message),
        message: message || 'No message',
        source: containerName || containerId,
        sourceType: 'docker',
        containerId,
      })
    }
  })
  
  proc.stderr.on('data', () => {
    // Suppress stderr from docker logs stream
  })
  
  proc.on('error', (err) => {
    console.error(`Failed to stream docker logs for ${containerName || containerId}:`, err)
  })
  
  return () => {
    proc.kill()
  }
}

export function streamJournalLogs(
  unit: string | undefined,
  onLog: (log: LogEntry) => void
): () => void {
  const args = unit === 'kernel'
    ? ['-k', '-f', '--no-pager', '-o', 'short-iso', '-n', '100']
    : unit
      ? ['-u', unit, '-f', '--no-pager', '-o', 'short-iso', '-n', '100']
      : ['-f', '--no-pager', '-o', 'short-iso', '-n', '100']
  const proc = spawn('journalctl', args)
  
  proc.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean)
    for (const line of lines) {
      if (!line.trim() || line.includes('Logs begin at')) continue
      
      const timestamp = parseJournalTimestamp(line)
      const messageStart = line.indexOf(' ')
      let message = messageStart > 0 ? line.substring(messageStart).trim() : line
      
      // Extract source from the message if available
      const sourceMatch = message.match(/^([a-zA-Z0-9\-_.]+)\[(\d+)\]:?\s*(.*)/)
      if (sourceMatch) {
        message = sourceMatch[3] || message
      }
      
      onLog({
        id: generateId(),
        timestamp,
        level: parseLevel(message),
        message: message || 'No message',
        source: unit === 'kernel' ? 'kernel' : unit || 'system',
        sourceType: 'system',
      })
    }
  })
  
  proc.stderr.on('data', () => {
    // Suppress journalctl permission hints
  })
  
  proc.on('error', (err) => {
    console.error('Failed to stream journal logs:', err)
  })
  
  return () => {
    proc.kill()
  }
}

export function createLogStream(
  options: {
    dockerContainers?: string[]
    systemEnabled?: boolean
    search?: string
  },
  onLog: (log: LogEntry) => void
): () => void {
  const cleanups: Array<() => void> = []
  
  if (options.dockerContainers && options.dockerContainers.length > 0) {
    for (const containerId of options.dockerContainers) {
      const cleanup = streamDockerLogs(containerId, onLog)
      cleanups.push(cleanup)
    }
  }
  
  if (options.systemEnabled) {
    const cleanup = streamJournalLogs(options.search, onLog)
    cleanups.push(cleanup)
  }
  
  return () => {
    for (const cleanup of cleanups) {
      cleanup()
    }
  }
}
