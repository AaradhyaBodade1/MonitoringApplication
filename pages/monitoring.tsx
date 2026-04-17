import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import Navbar from '@/components/Navbar'
import {
  Cpu, Activity, Server, Database, ShieldCheck, Layers, Clock,
  HardDrive, Network, Zap, AlertTriangle, CheckCircle, XCircle,
  BarChart3, PieChart, TrendingUp, Settings, RefreshCw,
  ChevronDown, ChevronRight, Eye, EyeOff, Filter
} from 'lucide-react'

interface MetricsData {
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
  nodes?: NodeMetrics[]
  pods?: PodMetrics[]
  namespaces?: NamespaceMetrics[]
  pvcs?: PVCMetrics[]
  clusterSummary?: ClusterSummary
}

interface NodeMetrics {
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

interface PodMetrics {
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

interface NamespaceMetrics {
  name: string
  status: string
  createdAt: string
  podCount?: number
  resourceQuota?: string
}

interface PVCMetrics {
  name: string
  namespace: string
  status: string
  storageClass: string
  capacity: string
  used?: string
  accessMode?: string
}

interface ClusterSummary {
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

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatNetwork(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB/s`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB/s`
}

export default function MonitoringPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [metrics, setMetrics] = useState<MetricsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dataSourceType, setDataSourceType] = useState<'local' | 'prometheus'>('prometheus')
  const [sourceUrl, setSourceUrl] = useState('https://stage-api.nsdcdigital.org/monitoring')
  const [sourceInfo, setSourceInfo] = useState('Local system metrics')
  const [selectedTimeRange, setSelectedTimeRange] = useState('5m')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(30000) // 30 seconds
  const [activeTab, setActiveTab] = useState<'overview' | 'nodes' | 'pods' | 'namespaces' | 'storage'>('overview')
  const [selectedNode, setSelectedNode] = useState<NodeMetrics | null>(null)
  const [showNodeDetails, setShowNodeDetails] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true)
        const params = new URLSearchParams()
        if (dataSourceType === 'prometheus' && sourceUrl.trim()) {
          params.append('sourceType', 'prometheus')
          params.append('sourceUrl', sourceUrl.trim())
          setSourceInfo(`Prometheus source: ${sourceUrl}`)
        } else {
          setSourceInfo('Local system metrics')
        }

        const url = `/api/metrics?${params.toString()}`
        const res = await fetch(url)
        if (!res.ok) {
          throw new Error(`Failed to load metrics: ${res.status}`)
        }
        const data = await res.json()
        setMetrics(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchMetrics()
    }
  }, [status, dataSourceType, sourceUrl])

  // Auto refresh functionality
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      if (status === 'authenticated') {
        const params = new URLSearchParams()
        if (dataSourceType === 'prometheus' && sourceUrl.trim()) {
          params.append('sourceType', 'prometheus')
          params.append('sourceUrl', sourceUrl.trim())
        }

        const url = `/api/metrics?${params.toString()}`
        fetch(url)
          .then(res => res.ok ? res.json() : null)
          .then(data => data && setMetrics(data))
          .catch(err => console.error('Auto refresh failed:', err))
      }
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, status, dataSourceType, sourceUrl])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-grafana-bg-primary flex items-center justify-center">
        <div className="grafana-loading">
          <div className="grafana-loading-spinner"></div>
          <span>Loading SRE monitoring dashboard...</span>
        </div>
      </div>
    )
  }

  if (!session) return null

  const timeRanges = [
    { label: 'Last 5 minutes', value: '5m' },
    { label: 'Last 15 minutes', value: '15m' },
    { label: 'Last 30 minutes', value: '30m' },
    { label: 'Last 1 hour', value: '1h' },
    { label: 'Last 6 hours', value: '6h' },
    { label: 'Last 24 hours', value: '24h' }
  ]

  return (
    <div className="min-h-screen bg-grafana-bg-primary text-grafana-primary">
      <Navbar />

      {/* Top Bar - Grafana Style */}
      <div className="bg-grafana-secondary border-b border-grafana-border-secondary px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold text-grafana-primary">ArkaOps - SRE Monitoring</h1>
            <div className="flex items-center gap-2">
              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
                className="grafana-select text-sm"
              >
                {timeRanges.map(range => (
                  <option key={range.value} value={range.value}>{range.label}</option>
                ))}
              </select>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`p-1 rounded ${autoRefresh ? 'text-grafana-green' : 'text-grafana-secondary'}`}
              >
                <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-grafana-secondary">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-grafana-green rounded-full animate-pulse"></div>
              <span className="text-sm text-grafana-green">Connected</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-120px)]">
        {/* Left Sidebar - Navigation */}
        <div className="w-64 bg-grafana-secondary border-r border-grafana-border-secondary p-4">
          <div className="space-y-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${
                activeTab === 'overview' ? 'bg-grafana-blue text-white' : 'hover:bg-grafana-bg-secondary'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('nodes')}
              className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${
                activeTab === 'nodes' ? 'bg-grafana-blue text-white' : 'hover:bg-grafana-bg-secondary'
              }`}
            >
              <Server className="w-4 h-4" />
              Nodes ({metrics?.clusterSummary?.totalNodes || 0})
            </button>
            <button
              onClick={() => setActiveTab('pods')}
              className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${
                activeTab === 'pods' ? 'bg-grafana-blue text-white' : 'hover:bg-grafana-bg-secondary'
              }`}
            >
              <Activity className="w-4 h-4" />
              Pods ({metrics?.clusterSummary?.totalPods || 0})
            </button>
            <button
              onClick={() => setActiveTab('namespaces')}
              className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${
                activeTab === 'namespaces' ? 'bg-grafana-blue text-white' : 'hover:bg-grafana-bg-secondary'
              }`}
            >
              <Layers className="w-4 h-4" />
              Namespaces ({metrics?.clusterSummary?.totalNamespaces || 0})
            </button>
            <button
              onClick={() => setActiveTab('storage')}
              className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${
                activeTab === 'storage' ? 'bg-grafana-blue text-white' : 'hover:bg-grafana-bg-secondary'
              }`}
            >
              <Database className="w-4 h-4" />
              Storage ({metrics?.clusterSummary?.totalPVCs || 0})
            </button>
          </div>

          {/* Data Source Configuration */}
          <div className="mt-8 p-3 bg-grafana-bg-secondary rounded">
            <h3 className="text-sm font-medium text-grafana-primary mb-3">Data Source</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-grafana-secondary mb-1">Type</label>
                <select
                  value={dataSourceType}
                  onChange={(e) => setDataSourceType(e.target.value as 'local' | 'prometheus')}
                  className="grafana-select w-full text-sm"
                >
                  <option value="local">Local</option>
                  <option value="prometheus">Prometheus</option>
                </select>
              </div>
              {dataSourceType === 'prometheus' && (
                <div>
                  <label className="block text-xs text-grafana-secondary mb-1">URL</label>
                  <input
                    type="text"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    className="grafana-input w-full text-sm"
                    placeholder="https://prometheus.example.com"
                  />
                </div>
              )}
              <div className="text-xs text-grafana-secondary">{sourceInfo}</div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-auto">
          {activeTab === 'overview' && (
            <div className="p-6 space-y-6">
              {/* Cluster Health Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="grafana-panel">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-grafana-secondary">Cluster Status</span>
                    <CheckCircle className="w-4 h-4 text-grafana-green" />
                  </div>
                  <div className="text-2xl font-bold text-grafana-primary">
                    {metrics?.clusterSummary?.healthyNodes || 0}/{metrics?.clusterSummary?.totalNodes || 0}
                  </div>
                  <div className="text-sm text-grafana-secondary">Healthy Nodes</div>
                </div>

                <div className="grafana-panel">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-grafana-secondary">Pod Status</span>
                    <Activity className="w-4 h-4 text-grafana-blue" />
                  </div>
                  <div className="text-2xl font-bold text-grafana-primary">
                    {metrics?.clusterSummary?.runningPods || 0}/{metrics?.clusterSummary?.totalPods || 0}
                  </div>
                  <div className="text-sm text-grafana-secondary">Running Pods</div>
                </div>

                <div className="grafana-panel">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-grafana-secondary">CPU Usage</span>
                    <Cpu className="w-4 h-4 text-grafana-orange" />
                  </div>
                  <div className="text-2xl font-bold text-grafana-primary">
                    {metrics?.clusterSummary?.usedCpuCores?.toFixed(1) || '0'}/{metrics?.clusterSummary?.totalCpuCores || 0}
                  </div>
                  <div className="text-sm text-grafana-secondary">Cores Used</div>
                </div>

                <div className="grafana-panel">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-grafana-secondary">Memory Usage</span>
                    <Database className="w-4 h-4 text-grafana-purple" />
                  </div>
                  <div className="text-2xl font-bold text-grafana-primary">
                    {metrics?.clusterSummary?.usedMemory?.toFixed(1) || '0'}%
                  </div>
                  <div className="text-sm text-grafana-secondary">Cluster Memory</div>
                </div>
              </div>

              {/* Control Plane Status */}
              <div className="grafana-panel">
                <div className="grafana-panel-header">
                  <h3 className="font-semibold text-grafana-primary">Control Plane Status</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-grafana-green" />
                    <span className="text-sm">API Server</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-grafana-green" />
                    <span className="text-sm">etcd</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-grafana-green" />
                    <span className="text-sm">Scheduler</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-grafana-green" />
                    <span className="text-sm">Controller</span>
                  </div>
                </div>
              </div>

              {/* Resource Usage Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="grafana-panel">
                  <div className="grafana-panel-header">
                    <h3 className="font-semibold text-grafana-primary">Node Resource Usage</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-4">
                      {metrics?.nodes?.slice(0, 5).map((node, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-grafana-secondary truncate">{node.name.split('.')[0]}</span>
                            <span className="text-grafana-primary">{node.cpuUsage?.toFixed(1)}% CPU</span>
                          </div>
                          <div className="w-full bg-grafana-bg-secondary rounded-full h-2">
                            <div
                              className="bg-grafana-blue h-2 rounded-full"
                              style={{ width: `${node.cpuUsage}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grafana-panel">
                  <div className="grafana-panel-header">
                    <h3 className="font-semibold text-grafana-primary">Top Resource Consumers</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-3">
                      {metrics?.pods?.slice(0, 5).map((pod, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <div>
                            <div className="text-sm font-medium text-grafana-primary">{pod.name}</div>
                            <div className="text-xs text-grafana-secondary">{pod.namespace}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-grafana-primary">{pod.cpuUsage?.toFixed(1)}% CPU</div>
                            <div className="text-xs text-grafana-secondary">{pod.memoryUsage?.toFixed(1)} MB</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'nodes' && (
            <div className="p-6">
              <div className="grafana-panel">
                <div className="grafana-panel-header">
                  <h3 className="font-semibold text-grafana-primary">Cluster Nodes</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-grafana-border-secondary">
                        <th className="text-left py-3 px-4 text-grafana-secondary">Name</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Status</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">CPU</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Memory</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Disk</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Pods</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Network I/O</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics?.nodes?.map((node, index) => (
                        <tr key={index} className="border-b border-grafana-border-secondary/50 hover:bg-grafana-bg-secondary/50">
                          <td className="py-3 px-4">
                            <div>
                              <div className="font-medium text-grafana-primary">{node.name}</div>
                              <div className="text-xs text-grafana-secondary">{node.osImage}</div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${
                              node.status === 'Ready' ? 'bg-grafana-green/20 text-grafana-green' :
                              node.status === 'NotReady' ? 'bg-grafana-red/20 text-grafana-red' :
                              'bg-grafana-yellow/20 text-grafana-yellow'
                            }`}>
                              {node.status === 'Ready' ? <CheckCircle className="w-3 h-3" /> :
                               node.status === 'NotReady' ? <XCircle className="w-3 h-3" /> :
                               <AlertTriangle className="w-3 h-3" />}
                              {node.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="text-sm">{node.cpuUsage?.toFixed(1)}%</div>
                              <div className="w-16 bg-grafana-bg-secondary rounded-full h-1">
                                <div
                                  className="bg-grafana-blue h-1 rounded-full"
                                  style={{ width: `${node.cpuUsage}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="text-sm">{node.memoryUsage?.toFixed(1)}%</div>
                              <div className="w-16 bg-grafana-bg-secondary rounded-full h-1">
                                <div
                                  className="bg-grafana-purple h-1 rounded-full"
                                  style={{ width: `${node.memoryUsage}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="text-sm">{node.diskUsage?.toFixed(1)}%</div>
                              <div className="w-16 bg-grafana-bg-secondary rounded-full h-1">
                                <div
                                  className="bg-grafana-orange h-1 rounded-full"
                                  style={{ width: `${node.diskUsage}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-1 bg-grafana-bg-secondary rounded text-xs">
                              {node.podsCount || 0}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-grafana-secondary">
                            <div>{formatNetwork(node.networkRx || 0)}</div>
                            <div>{formatNetwork(node.networkTx || 0)}</div>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => {
                                setSelectedNode(node)
                                setShowNodeDetails(true)
                              }}
                              className="text-grafana-blue hover:text-grafana-blue-hover"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pods' && (
            <div className="p-6">
              <div className="grafana-panel">
                <div className="grafana-panel-header">
                  <h3 className="font-semibold text-grafana-primary">Pods Overview</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-grafana-border-secondary">
                        <th className="text-left py-3 px-4 text-grafana-secondary">Name</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Namespace</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Status</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Node</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">CPU</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Memory</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Restarts</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics?.pods?.map((pod, index) => (
                        <tr key={index} className="border-b border-grafana-border-secondary/50 hover:bg-grafana-bg-secondary/50">
                          <td className="py-3 px-4 font-medium text-grafana-primary">{pod.name}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-1 bg-grafana-bg-secondary rounded text-xs">
                              {pod.namespace}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${
                              pod.status === 'Running' ? 'bg-grafana-green/20 text-grafana-green' :
                              pod.status === 'Pending' ? 'bg-grafana-yellow/20 text-grafana-yellow' :
                              pod.status === 'Failed' ? 'bg-grafana-red/20 text-grafana-red' :
                              'bg-grafana-gray/20 text-grafana-secondary'
                            }`}>
                              {pod.status === 'Running' ? <CheckCircle className="w-3 h-3" /> :
                               pod.status === 'Pending' ? <Clock className="w-3 h-3" /> :
                               pod.status === 'Failed' ? <XCircle className="w-3 h-3" /> :
                               <AlertTriangle className="w-3 h-3" />}
                              {pod.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-grafana-secondary truncate max-w-48">
                            {pod.nodeName}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-1 bg-grafana-blue/20 text-grafana-blue rounded text-xs">
                              {pod.cpuUsage?.toFixed(1)}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-1 bg-grafana-purple/20 text-grafana-purple rounded text-xs">
                              {pod.memoryUsage?.toFixed(1)} MB
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-1 rounded text-xs ${
                              pod.restartCount > 0 ? 'bg-grafana-yellow/20 text-grafana-yellow' : 'bg-grafana-green/20 text-grafana-green'
                            }`}>
                              {pod.restartCount}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-grafana-secondary">
                            {pod.age}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'namespaces' && (
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="grafana-panel">
                  <div className="grafana-panel-header">
                    <h3 className="font-semibold text-grafana-primary">Namespaces</h3>
                  </div>
                  <div className="space-y-3 p-4 max-h-96 overflow-y-auto">
                    {metrics?.namespaces?.map((ns, index) => (
                      <div key={index} className="flex justify-between items-center py-2 px-3 bg-grafana-bg-secondary rounded">
                        <div>
                          <div className="font-medium text-grafana-primary">{ns.name}</div>
                          <div className="text-xs text-grafana-secondary">
                            {ns.podCount} pods • {ns.resourceQuota}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`px-2 py-1 rounded text-xs ${
                            ns.status === 'active' ? 'bg-grafana-green/20 text-grafana-green' : 'bg-grafana-yellow/20 text-grafana-yellow'
                          }`}>
                            {ns.status}
                          </div>
                          <div className="text-xs text-grafana-secondary mt-1">
                            {new Date(ns.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grafana-panel">
                  <div className="grafana-panel-header">
                    <h3 className="font-semibold text-grafana-primary">Namespace Resource Usage</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-4">
                      {metrics?.namespaces?.slice(0, 6).map((ns, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-grafana-secondary">{ns.name}</span>
                            <span className="text-grafana-primary">{ns.podCount} pods</span>
                          </div>
                          <div className="w-full bg-grafana-bg-secondary rounded-full h-2">
                            <div
                              className="bg-grafana-green h-2 rounded-full"
                              style={{ width: `${Math.min((ns.podCount || 0) * 10, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'storage' && (
            <div className="p-6">
              <div className="grafana-panel">
                <div className="grafana-panel-header">
                  <h3 className="font-semibold text-grafana-primary">Persistent Volume Claims</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-grafana-border-secondary">
                        <th className="text-left py-3 px-4 text-grafana-secondary">Name</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Namespace</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Status</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Storage Class</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Capacity</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Used</th>
                        <th className="text-left py-3 px-4 text-grafana-secondary">Access Mode</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics?.pvcs?.map((pvc, index) => (
                        <tr key={index} className="border-b border-grafana-border-secondary/50 hover:bg-grafana-bg-secondary/50">
                          <td className="py-3 px-4 font-medium text-grafana-primary">{pvc.name}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-1 bg-grafana-bg-secondary rounded text-xs">
                              {pvc.namespace}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs ${
                              pvc.status === 'Bound' ? 'bg-grafana-green/20 text-grafana-green' : 'bg-grafana-yellow/20 text-grafana-yellow'
                            }`}>
                              {pvc.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-1 bg-grafana-bg-secondary rounded text-xs">
                              {pvc.storageClass}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-grafana-primary font-medium">
                            {pvc.capacity}
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="text-sm text-grafana-primary">{pvc.used}</div>
                              <div className="w-16 bg-grafana-bg-secondary rounded-full h-1">
                                <div
                                  className="bg-grafana-orange h-1 rounded-full"
                                  style={{ width: '70%' }} // Mock usage percentage
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-grafana-secondary">
                            {pvc.accessMode}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center p-8">
              <div className="grafana-loading">
                <div className="grafana-loading-spinner"></div>
                <span>Refreshing metrics...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="m-6">
              <div className="grafana-panel border border-grafana-red/20 bg-grafana-red/10">
                <div className="grafana-panel-body">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-grafana-red" />
                    <strong className="text-grafana-red">Error:</strong>
                  </div>
                  <p className="text-grafana-red mt-2">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Node Details */}
        {showNodeDetails && selectedNode && (
          <div className="w-80 bg-grafana-secondary border-l border-grafana-border-secondary p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-grafana-primary">Node Details</h3>
              <button
                onClick={() => setShowNodeDetails(false)}
                className="text-grafana-secondary hover:text-grafana-primary"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm text-grafana-secondary mb-1">Name</div>
                <div className="font-medium text-grafana-primary break-all">{selectedNode.name}</div>
              </div>

              <div>
                <div className="text-sm text-grafana-secondary mb-1">Status</div>
                <span className={`px-2 py-1 rounded text-xs ${
                  selectedNode.status === 'Ready' ? 'bg-grafana-green/20 text-grafana-green' : 'bg-grafana-red/20 text-grafana-red'
                }`}>
                  {selectedNode.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-grafana-secondary mb-1">CPU Cores</div>
                  <div className="text-lg font-semibold text-grafana-primary">{selectedNode.cpuCores}</div>
                </div>
                <div>
                  <div className="text-sm text-grafana-secondary mb-1">Memory</div>
                  <div className="text-lg font-semibold text-grafana-primary">{formatBytes(selectedNode.memoryBytes)}</div>
                </div>
              </div>

              <div>
                <div className="text-sm text-grafana-secondary mb-2">Resource Usage</div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>CPU</span>
                      <span>{selectedNode.cpuUsage?.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-grafana-bg-secondary rounded-full h-2">
                      <div
                        className="bg-grafana-blue h-2 rounded-full"
                        style={{ width: `${selectedNode.cpuUsage}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Memory</span>
                      <span>{selectedNode.memoryUsage?.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-grafana-bg-secondary rounded-full h-2">
                      <div
                        className="bg-grafana-purple h-2 rounded-full"
                        style={{ width: `${selectedNode.memoryUsage}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Disk</span>
                      <span>{selectedNode.diskUsage?.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-grafana-bg-secondary rounded-full h-2">
                      <div
                        className="bg-grafana-orange h-2 rounded-full"
                        style={{ width: `${selectedNode.diskUsage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm text-grafana-secondary mb-2">System Info</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-grafana-secondary">OS:</span>
                    <span className="text-grafana-primary">{selectedNode.osImage}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-grafana-secondary">Kubelet:</span>
                    <span className="text-grafana-primary">{selectedNode.kubeletVersion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-grafana-secondary">Pods:</span>
                    <span className="text-grafana-primary">{selectedNode.podsCount}</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm text-grafana-secondary mb-2">Conditions</div>
                <div className="space-y-1">
                  {selectedNode.conditions?.map((condition, index) => (
                    <span key={index} className="inline-block px-2 py-1 bg-grafana-bg-secondary rounded text-xs mr-1 mb-1">
                      {condition}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm text-grafana-secondary mb-2">Network I/O</div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-grafana-secondary">RX:</span>
                    <span className="text-grafana-primary">{formatNetwork(selectedNode.networkRx || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-grafana-secondary">TX:</span>
                    <span className="text-grafana-primary">{formatNetwork(selectedNode.networkTx || 0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
