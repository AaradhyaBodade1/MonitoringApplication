import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import {
  getDockerContainers,
  getAllDockerContainersLogs,
  getJournalLogs,
  getKernelLogs,
  getSystemServices,
  type LogEntry,
  type Container,
  type SystemService,
} from '@/lib/logCollector'

export interface LogsResponse {
  logs: LogEntry[]
  containers: Container[]
  services: SystemService[]
  sources: { id: string; name: string; type: string }[]
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const {
    source,
    level,
    search,
    limit = '200',
    sourceType,
    sourceUrl,
    includeDocker = 'true',
    system = 'true',
    kernel = 'false',
    containers = undefined,
  } = req.query

  const limitNum = Math.min(parseInt(limit as string) || 200, 1000)
  const logs: LogEntry[] = []
  const sources: { id: string; name: string; type: string }[] = []
  let containersList: Container[] = []
  const includeSystem = system !== 'false'
  const includeKernel = kernel === 'true'
  const externalUrl = typeof sourceUrl === 'string' ? sourceUrl.trim() : undefined
  const logSourceType = typeof sourceType === 'string' ? sourceType : undefined

  try {
    if (externalUrl && logSourceType === 'remote') {
      const remoteLogs = await fetchRemoteLogs(externalUrl)
      console.log(`[API] Loaded ${remoteLogs.length} remote logs from ${externalUrl}`)
      logs.push(...remoteLogs)
      sources.push({ id: 'remote', name: 'Remote Logs', type: 'remote' })
    } else {
      // Fetch Docker container logs (with higher limit to avoid being squeezed out)
      if (includeDocker !== 'false') {
        containersList = await getDockerContainers()
        
        const dockerLimit = Math.max(limitNum, 300) // Ensure we fetch enough Docker logs
        
        if (containers && typeof containers === 'string') {
          // Filter by specific containers
          const containerNames = containers.split(',')
          const dockerLogs = await getAllDockerContainersLogs(dockerLimit)
          console.log(`[API] Filtering ${dockerLogs.length} docker logs for containers: ${containerNames.join(',')}`)
          const filtered = dockerLogs.filter(log =>
            containerNames.some(name => log.source.includes(name) || log.containerId?.includes(name))
          )
          console.log(`[API] After filtering: ${filtered.length} docker logs`)
          logs.push(...filtered)
        } else {
          // Get all container logs
          const dockerLogs = await getAllDockerContainersLogs(dockerLimit)
          console.log(`[API] Got ${dockerLogs.length} docker logs (no container filter)`)
          logs.push(...dockerLogs)
        }
        
        for (const c of containersList) {
          sources.push({ id: c.id, name: c.name, type: 'docker' })
        }
      }

      // Fetch system/journalctl logs
      if (includeSystem) {
        const systemLimit = Math.max(limitNum, 300) // Ensure we fetch enough system logs
        const journalLogs = await getJournalLogs(undefined, systemLimit, search as string)
        console.log(`[API] Got ${journalLogs.length} system logs`)
        logs.push(...journalLogs)
        sources.push({ id: 'system', name: 'System Logs', type: 'system' })
      }

      if (includeKernel) {
        const kernelLimit = Math.max(limitNum, 200)
        const kernelLogs = await getKernelLogs(kernelLimit)
        console.log(`[API] Got ${kernelLogs.length} kernel logs`)
        logs.push(...kernelLogs)
        sources.push({ id: 'kernel', name: 'Kernel Logs', type: 'system' })
      }
    }

    const services = await getSystemServices()

    // Filter by level
    let filteredLogs = logs
    if (level) {
      filteredLogs = filteredLogs.filter(l => l.level.toLowerCase() === (level as string).toLowerCase())
      console.log(`[API] After level filter (${level}): ${filteredLogs.length} logs`)
    }

    // Filter by search
    if (search) {
      const searchLower = (search as string).toLowerCase()
      filteredLogs = filteredLogs.filter(l =>
        l.message.toLowerCase().includes(searchLower) ||
        l.source.toLowerCase().includes(searchLower)
      )
      console.log(`[API] After search filter (${search}): ${filteredLogs.length} logs`)
    }

    // Sort by timestamp (newest first)
    filteredLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    
    if (filteredLogs.length > 0) {
      const dockerCount = filteredLogs.filter(l => l.sourceType === 'docker').length
      const systemCount = filteredLogs.filter(l => l.sourceType === 'system').length
      console.log(`[API] Before slice: Docker=${dockerCount}, System=${systemCount}, Total=${filteredLogs.length}`)
      console.log(`[API] First log: ${filteredLogs[0]?.timestamp} - ${filteredLogs[0]?.source}`)
      if (filteredLogs.length > limitNum) {
        console.log(`[API] Log at position ${limitNum}: ${filteredLogs[limitNum]?.timestamp} - ${filteredLogs[limitNum]?.source}`)
      }
    }
    
    // Ensure the most recent logs are returned, with a minimum Docker presence if available.
    filteredLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    if (filteredLogs.length > limitNum) {
      const topLogs = filteredLogs.slice(0, limitNum)
      const dockerCount = topLogs.filter(l => l.sourceType === 'docker').length

      // If no Docker logs are present in the top slice and Docker logs exist, preserve a small number
      if (dockerCount === 0) {
        const dockerLogs = filteredLogs.filter(l => l.sourceType === 'docker').slice(0, Math.min(5, limitNum))
        const rest = filteredLogs.filter(l => l.sourceType !== 'docker').slice(0, limitNum - dockerLogs.length)
        filteredLogs = [...dockerLogs, ...rest].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      } else {
        filteredLogs = topLogs
      }
    }

    if (filteredLogs.length > 0) {
      const dockerCount = filteredLogs.filter(l => l.sourceType === 'docker').length
      const systemCount = filteredLogs.filter(l => l.sourceType === 'system').length
      console.log(`[API] Final response: Docker=${dockerCount}, System=${systemCount}, Total=${filteredLogs.length}`)
    }

    const response: LogsResponse = {
      logs: filteredLogs,
      containers: containersList,
      services,
      sources,
    }

    res.json(response)
  } catch (error) {
    console.error('Error fetching logs:', error)
    res.status(500).json({ error: 'Failed to fetch logs', details: String(error) })
  }
}

async function fetchRemoteLogs(url: string): Promise<LogEntry[]> {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      console.error(`Remote logs fetch failed: ${response.status}`)
      return []
    }

    const payload = await response.json()
    const rawLogs = Array.isArray(payload) ? payload : payload.logs || payload.data || []
    if (!Array.isArray(rawLogs)) {
      console.error('Remote logs payload is not an array', payload)
      return []
    }

    return rawLogs.map((item: any) => ({
      id: item.id || Math.random().toString(36).slice(2),
      timestamp: item.timestamp || new Date().toISOString(),
      level: item.level || 'INFO',
      message: item.message || item.msg || JSON.stringify(item),
      source: item.source || item.container || 'remote',
      sourceType: item.sourceType || 'remote',
      containerId: item.containerId || item.container || undefined,
    }))
  } catch (error) {
    console.error('Failed to parse remote logs:', error)
    return []
  }
}
