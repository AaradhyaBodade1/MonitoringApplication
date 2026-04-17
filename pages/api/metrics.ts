import { NextApiRequest, NextApiResponse } from 'next'
import { getDockerContainers, getSystemServices } from '@/lib/logCollector'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import os from 'os'

export interface MetricsResponse {
  cpuCount: number
  loadAverage: number[]
  totalMemory: number
  freeMemory: number
  usedMemory: number
  memoryUsagePercent: number
  uptimeSeconds: number
  uptimeHuman: string
  containerCount: number
  serviceCount: number
  platform: string
  arch: string
  nodeVersion: string
  // Kubernetes detailed metrics
  nodes?: NodeMetrics[]
  pods?: PodMetrics[]
  namespaces?: NamespaceMetrics[]
  pvcs?: PVCMetrics[]
  clusterSummary?: ClusterSummary
  // Time series data
  timeSeries?: TimeSeriesData
  // Error message
  error?: string
}

export interface TimeSeriesData {
  cpuUsage: TimeSeriesPoint[]
  memoryUsage: TimeSeriesPoint[]
  networkRx: TimeSeriesPoint[]
  networkTx: TimeSeriesPoint[]
  podCount: TimeSeriesPoint[]
  nodeCount: TimeSeriesPoint[]
}

export interface TimeSeriesPoint {
  timestamp: number
  value: number
}

export interface NodeMetrics {
  name: string
  cpuCores: number
  memoryBytes: number
  status: string
  kubeletVersion: string
  osImage: string
  cpuUsage?: number
  memoryUsage?: number
  diskUsage?: number
  networkRx?: number
  networkTx?: number
  podsCount?: number
  conditions?: string[]
}

export interface PodMetrics {
  name: string
  namespace: string
  status: string
  nodeName: string
  containerCount: number
  restartCount: number
  cpuUsage?: number
  memoryUsage?: number
  age?: string
}

export interface NamespaceMetrics {
  name: string
  status: string
  createdAt: string
  podCount?: number
  resourceQuota?: string
}

export interface PVCMetrics {
  name: string
  namespace: string
  status: string
  storageClass: string
  capacity: string
  used?: string
  accessMode?: string
}

export interface ClusterSummary {
  totalNodes: number
  totalPods: number
  totalNamespaces: number
  totalPVCs: number
  healthyNodes: number
  runningPods: number
  totalCpuCores?: number
  totalMemory?: number
  usedCpuCores?: number
  usedMemory?: number
  clusterVersion?: string
  apiServerStatus?: string
  etcdStatus?: string
  schedulerStatus?: string
  controllerManagerStatus?: string
}

function parseTimeRange(range: string): { start: number, end: number } {
  const now = Math.floor(Date.now() / 1000)
  const match = range.match(/^(\d+)([mhd])$/)
  if (!match) return { start: now - 300, end: now } // default 5m

  const value = parseInt(match[1])
  const unit = match[2]
  let seconds = 0

  switch (unit) {
    case 'm': seconds = value * 60; break
    case 'h': seconds = value * 3600; break
    case 'd': seconds = value * 86400; break
  }

  return { start: now - seconds, end: now }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<MetricsResponse | { error: string }>) {
  const session = await getServerSession(req, res, authOptions)

  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { sourceUrl, sourceType = 'local', timeRange = '5m' } = req.query
  const remoteSourceUrl = typeof sourceUrl === 'string' ? sourceUrl.trim() : undefined
  const remoteSourceType = typeof sourceType === 'string' ? sourceType : 'local'
  const timeRangeParam = typeof timeRange === 'string' ? timeRange : '5m'

  try {
    if (remoteSourceUrl && remoteSourceType === 'prometheus') {
      const metrics = await fetchPrometheusMetrics(remoteSourceUrl, timeRangeParam)
      return res.status(200).json(metrics)
    }

    const [containers, services] = await Promise.all([
      getDockerContainers(),
      getSystemServices(),
    ])

    const totalMemory = os.totalmem()
    const freeMemory = os.freemem()
    const usedMemory = totalMemory - freeMemory
    const memoryUsagePercent = Math.round((usedMemory / totalMemory) * 100)
    const uptimeSeconds = os.uptime()

    const response: MetricsResponse = {
      cpuCount: os.cpus().length,
      loadAverage: os.loadavg(),
      totalMemory,
      freeMemory,
      usedMemory,
      memoryUsagePercent,
      uptimeSeconds,
      uptimeHuman: formatUptime(uptimeSeconds),
      containerCount: containers.length,
      serviceCount: services.length,
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
    }

    return res.status(200).json(response)
  } catch (error) {
    console.error('Failed to load metrics:', error)
    return res.status(500).json({ error: String(error) })
  }
}

async function fetchPrometheusMetrics(sourceUrl: string, timeRange: string = '5m'): Promise<MetricsResponse> {
  const url = sourceUrl.replace(/\/+$/, '')
  const baseUrl = url.includes('/api/v1') ? url.replace('/api/v1', '') : url
  console.log('Fetching real Prometheus metrics from:', baseUrl)

  const query = async (q: string) => {
    const endpoint = `${baseUrl}/api/v1/query?query=${encodeURIComponent(q)}`
    console.log('Querying:', endpoint)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    
    try {
      const response = await fetch(endpoint, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'ArkaOps/1.0',
          'Accept': 'application/json',
        },
        signal: controller.signal
      })
      clearTimeout(timeoutId)
      console.log('Response status:', response.status)
      if (!response.ok) {
        const text = await response.text()
        console.log('Response text:', text.substring(0, 200))
        throw new Error(`Prometheus query failed: ${response.status} - ${text}`)
      }
      const payload = await response.json()
      if (payload.status !== 'success' || !Array.isArray(payload.data?.result)) {
        console.log('Query failed:', payload)
        return []
      }
      return payload.data.result
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }
  }

  const queryRange = async (q: string, start: number, end: number, step: string = '15s') => {
    const endpoint = `${baseUrl}/api/v1/query_range?query=${encodeURIComponent(q)}&start=${start}&end=${end}&step=${step}`
    console.log('Range Querying:', endpoint)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    
    try {
      const response = await fetch(endpoint, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'ArkaOps/1.0',
          'Accept': 'application/json',
        },
        signal: controller.signal
      })
      clearTimeout(timeoutId)
      if (!response.ok) {
        throw new Error(`Prometheus range query failed: ${response.status}`)
      }
      const payload = await response.json()
      if (payload.status !== 'success' || !Array.isArray(payload.data?.result)) {
        return []
      }
      return payload.data.result
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }
  }

  try {
    // Fetch all nodes with detailed information
    console.log('Fetching node information...')
    const nodeResults = await query('kube_node_info')
    console.log(`Found ${nodeResults.length} nodes`)

    const nodes: NodeMetrics[] = []
    for (const result of nodeResults) {
      const labels = result.metric
      const nodeName = labels.node || labels.instance || 'unknown'

      // Get CPU and memory capacity
      const cpuCapacityResults = await query(`kube_node_status_capacity{resource="cpu",node="${nodeName}"}`)
      const memoryCapacityResults = await query(`kube_node_status_capacity{resource="memory",node="${nodeName}"}`)

      const cpuCores = cpuCapacityResults.length > 0 ? parseInt(cpuCapacityResults[0].value[1]) : 0
      const memoryBytes = memoryCapacityResults.length > 0 ? parseInt(memoryCapacityResults[0].value[1]) : 0

      // Get current usage
      const cpuUsageResults = await query(`100 - (avg by (node) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)`)
      const memoryUsageResults = await query(`100 - ((node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100)`)

      const cpuUsage = cpuUsageResults.length > 0 ? parseFloat(cpuUsageResults[0].value[1]) : 0
      const memoryUsage = memoryUsageResults.length > 0 ? parseFloat(memoryUsageResults[0].value[1]) : 0

      // Get pod count on this node
      const podCountResults = await query(`count(kube_pod_info{node="${nodeName}"})`)
      const podsCount = podCountResults.length > 0 ? parseInt(podCountResults[0].value[1]) : 0

      // Get node conditions
      const conditionResults = await query(`kube_node_status_condition{node="${nodeName}"}`)
      const conditions = conditionResults
        .filter((r: any) => r.value[1] === 'true')
        .map((r: any) => r.metric.condition)

      nodes.push({
        name: nodeName,
        cpuCores,
        memoryBytes,
        status: conditions.includes('Ready') ? 'Ready' : 'NotReady',
        kubeletVersion: labels.kubelet_version || 'unknown',
        osImage: labels.os_image || 'unknown',
        cpuUsage: Math.round(cpuUsage * 100) / 100,
        memoryUsage: Math.round(memoryUsage * 100) / 100,
        podsCount,
        conditions
      })
    }

    // Fetch all pods with detailed information
    console.log('Fetching pod information...')
    const podInfoResults = await query('kube_pod_info')
    console.log(`Found ${podInfoResults.length} pods`)

    const pods: PodMetrics[] = []
    for (const result of podInfoResults) {
      const labels = result.metric
      const podName = labels.pod
      const namespace = labels.namespace
      const nodeName = labels.node || 'unknown'

      // Get pod status
      const statusResults = await query(`kube_pod_status_phase{namespace="${namespace}",pod="${podName}"}`)
      const status = statusResults.length > 0 ? statusResults[0].metric.phase : 'Unknown'

      // Get container count
      const containerResults = await query(`kube_pod_container_info{namespace="${namespace}",pod="${podName}"}`)
      const containerCount = containerResults.length

      // Get restart count
      const restartResults = await query(`kube_pod_container_status_restarts_total{namespace="${namespace}",pod="${podName}"}`)
      const restartCount = restartResults.length > 0 ? parseInt(restartResults[0].value[1]) : 0

      // Get resource usage
      const cpuUsageResults = await query(`sum(rate(container_cpu_usage_seconds_total{namespace="${namespace}",pod="${podName}"}[5m])) by (pod)`)
      const memoryUsageResults = await query(`sum(container_memory_usage_bytes{namespace="${namespace}",pod="${podName}"}) by (pod)`)

      const cpuUsage = cpuUsageResults.length > 0 ? parseFloat(cpuUsageResults[0].value[1]) : 0
      const memoryUsage = memoryUsageResults.length > 0 ? parseFloat(memoryUsageResults[0].value[1]) : 0

      // Get pod age
      const createdResults = await query(`kube_pod_created{namespace="${namespace}",pod="${podName}"}`)
      const age = createdResults.length > 0 ? new Date(parseFloat(createdResults[0].value[1]) * 1000).toISOString() : 'unknown'

      pods.push({
        name: podName,
        namespace,
        status,
        nodeName,
        containerCount,
        restartCount,
        cpuUsage: Math.round(cpuUsage * 100) / 100,
        memoryUsage: Math.round(memoryUsage / (1024 * 1024)) / 100, // Convert to MB
        age
      })
    }

    // Fetch all namespaces
    console.log('Fetching namespace information...')
    const namespaceResults = await query('kube_namespace_created')
    console.log(`Found ${namespaceResults.length} namespaces`)

    const namespaces: NamespaceMetrics[] = []
    for (const result of namespaceResults) {
      const labels = result.metric
      const name = labels.namespace
      const createdAt = new Date(parseFloat(result.value[1]) * 1000).toISOString()

      // Get pod count in namespace
      const podCountResults = await query(`count(kube_pod_info{namespace="${name}"})`)
      const podCount = podCountResults.length > 0 ? parseInt(podCountResults[0].value[1]) : 0

      namespaces.push({
        name,
        status: 'active',
        createdAt,
        podCount
      })
    }

    // Fetch all PVCs
    console.log('Fetching PVC information...')
    const pvcInfoResults = await query('kube_persistentvolumeclaim_info')
    console.log(`Found ${pvcInfoResults.length} PVCs`)

    const pvcs: PVCMetrics[] = []
    for (const result of pvcInfoResults) {
      const labels = result.metric
      const name = labels.persistentvolumeclaim
      const namespace = labels.namespace

      // Get PVC status
      const statusResults = await query(`kube_persistentvolumeclaim_status_phase{namespace="${namespace}",persistentvolumeclaim="${name}"}`)
      const status = statusResults.length > 0 ? statusResults[0].metric.phase : 'Unknown'

      // Get capacity
      const capacityResults = await query(`kube_persistentvolumeclaim_resource_requests_storage_bytes{namespace="${namespace}",persistentvolumeclaim="${name}"}`)
      const capacityBytes = capacityResults.length > 0 ? parseInt(capacityResults[0].value[1]) : 0
      const capacity = capacityBytes > 0 ? `${(capacityBytes / (1024 * 1024 * 1024)).toFixed(2)}Gi` : 'unknown'

      // Get storage class
      const storageClass = labels.storageclass || 'unknown'

      // Get access mode
      const accessModeResults = await query(`kube_persistentvolumeclaim_info{namespace="${namespace}",persistentvolumeclaim="${name}"}`)
      const accessMode = accessModeResults.length > 0 ? accessModeResults[0].metric.access_mode || 'unknown' : 'unknown'

      pvcs.push({
        name,
        namespace,
        status,
        storageClass,
        capacity,
        accessMode
      })
    }

    // Calculate cluster summary
    const totalNodes = nodes.length
    const totalPods = pods.length
    const totalNamespaces = namespaces.length
    const totalPVCs = pvcs.length
    const healthyNodes = nodes.filter(n => n.status === 'Ready').length
    const runningPods = pods.filter(p => p.status === 'Running').length
    const totalCpuCores = nodes.reduce((sum, node) => sum + node.cpuCores, 0)
    const totalMemory = nodes.reduce((sum, node) => sum + node.memoryBytes, 0)

    const clusterSummary: ClusterSummary = {
      totalNodes,
      totalPods,
      totalNamespaces,
      totalPVCs,
      healthyNodes,
      runningPods,
      totalCpuCores,
      totalMemory
    }

    // Get basic system metrics
    const activeTargets = await query('up')
    const load1 = await query('node_load1').then(r => r.length > 0 ? parseFloat(r[0].value[1]) : 0)
    const load5 = await query('node_load5').then(r => r.length > 0 ? parseFloat(r[0].value[1]) : 0)
    const load15 = await query('node_load15').then(r => r.length > 0 ? parseFloat(r[0].value[1]) : 0)
    const totalMemoryBytes = await query('node_memory_MemTotal_bytes').then(r => r.length > 0 ? parseInt(r[0].value[1]) : 0)
    const freeMemoryBytes = await query('node_memory_MemAvailable_bytes').then(r => r.length > 0 ? parseInt(r[0].value[1]) : 0)
    const usedMemoryBytes = totalMemoryBytes - freeMemoryBytes
    const memoryUsagePercent = totalMemoryBytes > 0 ? Math.round((usedMemoryBytes / totalMemoryBytes) * 100) : 0
    const uptimeSeconds = await query('node_time_seconds').then(r => r.length > 0 ? Math.round(Date.now() / 1000 - parseFloat(r[0].value[1])) : 0)

    return {
      cpuCount: totalCpuCores,
      loadAverage: [load1, load5, load15],
      totalMemory: totalMemoryBytes,
      freeMemory: freeMemoryBytes,
      usedMemory: usedMemoryBytes,
      memoryUsagePercent,
      uptimeSeconds,
      uptimeHuman: formatUptime(uptimeSeconds),
      containerCount: totalPods,
      serviceCount: totalNamespaces,
      platform: 'kubernetes',
      arch: 'cluster',
      nodeVersion: 'prometheus',
      nodes,
      pods,
      namespaces,
      pvcs,
      clusterSummary,
    }

  } catch (error) {
    console.error('Failed to fetch Prometheus metrics:', error)
    return {
      cpuCount: 0,
      loadAverage: [0, 0, 0],
      totalMemory: 0,
      freeMemory: 0,
      usedMemory: 0,
      memoryUsagePercent: 0,
      uptimeSeconds: 0,
      uptimeHuman: '00:00:00',
      containerCount: 0,
      serviceCount: 0,
      platform: 'prometheus',
      arch: 'remote',
      nodeVersion: 'error',
      nodes: [],
      pods: [],
      namespaces: [],
      pvcs: [],
      clusterSummary: {
        totalNodes: 0,
        totalPods: 0,
        totalNamespaces: 0,
        totalPVCs: 0,
        healthyNodes: 0,
        runningPods: 0,
      },
      error: String(error)
    }
  }
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  
  return `${String(days).padStart(2, '0')}:${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
