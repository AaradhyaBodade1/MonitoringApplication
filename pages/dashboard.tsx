import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import LogViewer from '@/components/LogViewer'
import Navbar from '@/components/Navbar'
import { Activity, Server, AlertTriangle, CheckCircle, Database, Cpu, Terminal } from 'lucide-react'

interface Metrics {
  totalLogs: number
  errorCount: number
  warningCount: number
  containerCount: number
  activeStreams: number
  uptime: string
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [metrics, setMetrics] = useState<Metrics>({
    totalLogs: 0,
    errorCount: 0,
    warningCount: 0,
    containerCount: 0,
    activeStreams: 0,
    uptime: '00:00:00'
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    const fetchSourceMetrics = async () => {
      try {
        const res = await fetch('/api/logs/sources')
        if (!res.ok) return
        const data = await res.json()
        setMetrics(prev => ({
          ...prev,
          containerCount: data.containers?.length || 0,
          activeStreams: data.containers?.length || prev.activeStreams,
        }))
      } catch (error) {
        console.error('Failed to load container metrics:', error)
      }
    }

    if (status === 'authenticated') {
      fetchSourceMetrics()
    }
  }, [status])

  // Simulate real-time metrics updates
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => ({
        ...prev,
        uptime: new Date().toLocaleTimeString()
      }))
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-grafana-primary flex items-center justify-center">
        <div className="grafana-loading">
          <div className="grafana-loading-spinner"></div>
          <span>Loading dashboard...</span>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-grafana-bg-primary text-grafana-primary">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-grafana-primary mb-2">
              ArkaOps Logging Dashboard
            </h1>
            <p className="text-grafana-secondary">
              Real-time logs for Docker containers and system services, with fast filtering and live streaming.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="grafana-status grafana-status-online">
              <div className="w-2 h-2 bg-grafana-green rounded-full animate-pulse"></div>
              System Online
            </div>
            <div className="text-sm text-grafana-tertiary">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="grafana-metric-card">
            <div className="flex items-center gap-3 mb-4">
              <Database className="w-6 h-6 text-grafana-blue" />
              <span className="text-grafana-secondary font-medium">Total Logs</span>
            </div>
            <div className="grafana-metric-value">{metrics.totalLogs.toLocaleString()}</div>
            <div className="grafana-metric-label">All time</div>
          </div>

          <div className="grafana-metric-card">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-grafana-red" />
              <span className="text-grafana-secondary font-medium">Errors</span>
            </div>
            <div className="grafana-metric-value text-grafana-red">{metrics.errorCount}</div>
            <div className="grafana-metric-label">Last 24h</div>
          </div>

          <div className="grafana-metric-card">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle className="w-6 h-6 text-grafana-green" />
              <span className="text-grafana-secondary font-medium">Containers</span>
            </div>
            <div className="grafana-metric-value text-grafana-green">{metrics.containerCount}</div>
            <div className="grafana-metric-label">Running</div>
          </div>

          <div className="grafana-metric-card">
            <div className="flex items-center gap-3 mb-4">
              <Activity className="w-6 h-6 text-grafana-purple" />
              <span className="text-grafana-secondary font-medium">Active Streams</span>
            </div>
            <div className="grafana-metric-value text-grafana-purple">{metrics.activeStreams}</div>
            <div className="grafana-metric-label">Live connections</div>
          </div>
        </div>

        {/* System Status Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-grafana-blue" />
                <span className="font-semibold text-grafana-primary">System Status</span>
              </div>
            </div>
            <div className="grafana-panel-body">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">Docker Daemon</span>
                  <div className="grafana-status grafana-status-online">
                    <div className="w-2 h-2 bg-grafana-green rounded-full"></div>
                    Running
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">System Logs</span>
                  <div className="grafana-status grafana-status-online">
                    <div className="w-2 h-2 bg-grafana-green rounded-full"></div>
                    Available
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">Kernel Logs</span>
                  <div className="grafana-status grafana-status-online">
                    <div className="w-2 h-2 bg-grafana-green rounded-full"></div>
                    Available
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <div className="flex items-center gap-3">
                <Cpu className="w-5 h-5 text-grafana-orange" />
                <span className="font-semibold text-grafana-primary">Performance</span>
              </div>
            </div>
            <div className="grafana-panel-body">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">Uptime</span>
                  <span className="text-grafana-primary font-mono">{metrics.uptime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">Memory Usage</span>
                  <span className="text-grafana-primary">2.1 GB / 8 GB</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-grafana-secondary">CPU Load</span>
                  <span className="text-grafana-primary">23%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-grafana-green" />
                <span className="font-semibold text-grafana-primary">Quick Actions</span>
              </div>
            </div>
            <div className="grafana-panel-body">
              <div className="space-y-2">
                <button className="grafana-btn grafana-btn-primary w-full">
                  <Activity className="w-4 h-4" />
                  Start All Streams
                </button>
                <button className="grafana-btn grafana-btn-secondary w-full">
                  <Database className="w-4 h-4" />
                  Refresh Logs
                </button>
                <button className="grafana-btn grafana-btn-secondary w-full">
                  <AlertTriangle className="w-4 h-4" />
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Log Viewer */}
        <div className="grafana-panel">
          <div className="grafana-panel-header">
            <div className="flex items-center gap-3">
              <Terminal className="w-5 h-5 text-grafana-blue" />
              <span className="font-semibold text-grafana-primary">Log Stream</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="grafana-status grafana-status-streaming">
                <div className="w-2 h-2 bg-grafana-blue rounded-full"></div>
                Live Stream
              </div>
            </div>
          </div>
          <div className="grafana-panel-body p-0">
            <LogViewer />
          </div>
        </div>
      </main>
    </div>
  )
}
