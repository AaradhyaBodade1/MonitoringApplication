import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import {
  getDockerContainers,
  getSystemServices,
  getKernelLogs,
  type Container,
  type SystemService,
} from '@/lib/logCollector'

export interface SourcesResponse {
  containers: Container[]
  services: SystemService[]
  systemLogs: { id: string; name: string; description: string }[]
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const [containers, services] = await Promise.all([
      getDockerContainers(),
      getSystemServices(),
    ])

    const systemLogs: { id: string; name: string; description: string }[] = [
      { id: 'kernel', name: 'Kernel Logs', description: 'Linux kernel messages' },
      { id: 'system', name: 'System Logs', description: 'General system messages' },
    ]

    const response: SourcesResponse = {
      containers,
      services,
      systemLogs,
    }

    res.json(response)
  } catch (error) {
    console.error('Error fetching sources:', error)
    res.status(500).json({ error: 'Failed to fetch sources', details: String(error) })
  }
}
