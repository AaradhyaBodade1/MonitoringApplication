import { useState, useEffect, useRef, useCallback } from 'react'
import { format } from 'date-fns'
import {
  RefreshCw,
  Filter,
  Download,
  Search,
  Play,
  Pause,
  Wifi,
  WifiOff,
  Terminal,
  Server,
  Eye,
  EyeOff,
  Settings,
  Zap,
  Clock,
  Hash,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react'

interface LogEntry {
  id: string
  timestamp: string
  level: string
  message: string
  source: string
  sourceType?: string
  containerId?: string
}

interface Container {
  id: string
  name: string
  image: string
  status: string
}

interface SystemService {
  name: string
  description: string
  state: string
}

interface Source {
  id: string
  name: string
  type: string
}

export default function LogViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [containers, setContainers] = useState<Container[]>([])
  const [services, setServices] = useState<SystemService[]>([])
  const [sources, setSources] = useState<Source[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('')
  const [selectedSources, setSelectedSources] = useState<string[]>([])
  const [autoScroll, setAutoScroll] = useState(true)
  const [isStreaming, setIsStreaming] = useState(false)
  const [connected, setConnected] = useState(false)
  const [logLimit, setLogLimit] = useState(500)
  const [showFilters, setShowFilters] = useState(false)
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set())
  const [externalSourceUrl, setExternalSourceUrl] = useState('')
  const [dataSourceType, setDataSourceType] = useState<'local' | 'remote'>('local')
  const eventSourceRef = useRef<EventSource | null>(null)
  const pollingRef = useRef<number | null>(null)
  const logsContainerRef = useRef<HTMLDivElement>(null)

  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch('/api/logs/sources')
      const data = await res.json()
      setContainers(data.containers || [])
      setServices(data.services || [])
    } catch (error) {
      console.error('Failed to fetch sources:', error)
    }
  }, [])

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (level) params.append('level', level)
      if (search) params.append('search', search)
      if (selectedSources.length > 0) {
        const dockerSources = selectedSources.filter(s => !['system', 'kernel'].includes(s))
        if (dockerSources.length > 0) {
          params.append('containers', dockerSources.join(','))
        }
        params.append('system', selectedSources.includes('system') ? 'true' : 'false')
        params.append('kernel', selectedSources.includes('kernel') ? 'true' : 'false')
      }
      if (dataSourceType === 'remote' && externalSourceUrl.trim()) {
        params.append('sourceUrl', externalSourceUrl.trim())
        params.append('sourceType', 'remote')
      }
      params.append('limit', String(logLimit))

      const res = await fetch(`/api/logs?${params.toString()}`)
      const data = await res.json()
      
      console.log('[LogViewer] Received logs:', {
        totalLogs: data.logs?.length || 0,
        dockerLogs: data.logs?.filter((l: LogEntry) => l.sourceType === 'docker').length || 0,
        systemLogs: data.logs?.filter((l: LogEntry) => l.sourceType === 'system').length || 0,
        sources: data.sources?.length || 0,
      })
      
      setLogs(data.logs || [])
      setSources(data.sources || [])
      setLoading(false)
    } catch (error) {
      console.error('Failed to fetch logs:', error)
      setLoading(false)
    }
  }, [level, search, selectedSources, logLimit, dataSourceType, externalSourceUrl])

  const startStreaming = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }

    if (dataSourceType === 'remote' && externalSourceUrl.trim()) {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
      }
      setConnected(true)
      setIsStreaming(true)
      pollingRef.current = window.setInterval(() => {
        fetchLogs().catch(() => {})
      }, 5000)
      return
    }

    const params = new URLSearchParams()
    if (level) params.append('level', level)
    if (search) params.append('search', search)
    if (selectedSources.length > 0) {
      const dockerSources = selectedSources.filter(s => !['system', 'kernel'].includes(s))
      if (dockerSources.length > 0) {
        params.append('containers', dockerSources.join(','))
      }
      params.append('system', selectedSources.includes('system') ? 'true' : 'false')
      params.append('kernel', selectedSources.includes('kernel') ? 'true' : 'false')
    }
    if (dataSourceType === 'remote' && externalSourceUrl.trim()) {
      params.append('sourceUrl', externalSourceUrl.trim())
      params.append('sourceType', 'remote')
    }
    params.append('limit', String(logLimit))

    const url = `/api/logs/stream?${params.toString()}`
    const eventSource = new EventSource(url)
    eventSourceRef.current = eventSource

    eventSource.onopen = () => {
      setConnected(true)
      setIsStreaming(true)
    }

    eventSource.onmessage = (event) => {
      try {
        const log = JSON.parse(event.data)
        if (log.id) {
          setLogs(prev => {
            const newLogs = [log, ...prev]
            return newLogs.slice(0, logLimit)
          })
        }
      } catch (e) {
        console.error('Failed to parse log:', e)
      }
    }

    eventSource.onerror = () => {
      setConnected(false)
      setIsStreaming(false)
      eventSource.close()
    }
  }, [level, search, selectedSources, logLimit, dataSourceType, externalSourceUrl, fetchLogs])

  const stopStreaming = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    if (pollingRef.current) {
      window.clearInterval(pollingRef.current)
      pollingRef.current = null
    }
    setConnected(false)
    setIsStreaming(false)
  }

  useEffect(() => {
    fetchSources()
    fetchLogs()
  }, [fetchSources, fetchLogs])

  useEffect(() => {
    if (isStreaming) {
      startStreaming()
    }
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
  }, [isStreaming, startStreaming])

  useEffect(() => {
    if (autoScroll && logsContainerRef.current) {
      logsContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const sortedLogs = [...logs].sort((a, b) => {
    const left = a.timestamp ? new Date(a.timestamp).getTime() : 0
    const right = b.timestamp ? new Date(b.timestamp).getTime() : 0
    return right - left
  })

  const filteredLogs = sortedLogs.filter(log => {
    if (selectedSources.length > 0) {
      const sourceKey = log.containerId || log.source || ''
      const matchesSource = selectedSources.some(source => {
        if (source === 'system') return log.source.toLowerCase().includes('system') || sourceKey.toLowerCase().includes('system')
        if (source === 'kernel') return log.source.toLowerCase().includes('kernel') || sourceKey.toLowerCase().includes('kernel')
        return sourceKey === source || log.source === source || log.source.includes(source)
      })
      if (!matchesSource) {
        return false
      }
    }

    if (level && log.level.toLowerCase() !== level.toLowerCase()) {
      return false
    }

    if (search) {
      const searchLower = search.toLowerCase()
      const isRegex = search.startsWith('/') && search.endsWith('/')
      if (isRegex) {
        try {
          const regex = new RegExp(search.slice(1, -1), 'i')
          return regex.test(log.message) || regex.test(log.source)
        } catch {
          return log.message.toLowerCase().includes(searchLower) || log.source.toLowerCase().includes(searchLower)
        }
      }
      return log.message.toLowerCase().includes(searchLower) || log.source.toLowerCase().includes(searchLower)
    }

    return true
  })

  useEffect(() => {
    console.log('[LogViewer] Filtered logs:', {
      originalCount: logs.length,
      filteredCount: filteredLogs.length,
      hasSelectedSources: selectedSources.length > 0,
      hasLevelFilter: !!level,
      hasSearchFilter: !!search,
    })
  }, [logs, filteredLogs, selectedSources, level, search])

  const getLevelBadge = (lvl: string) => {
    const level = lvl.toLowerCase()
    if (level === 'error') return 'grafana-badge-error'
    if (level === 'warn' || level === 'warning') return 'grafana-badge-warning'
    if (level === 'debug' || level === 'trace') return 'grafana-badge-debug'
    if (level === 'info') return 'grafana-badge-info'
    return 'grafana-badge-info'
  }

  const getSourceIcon = (sourceType?: string) => {
    if (sourceType === 'docker') return <Server className="w-4 h-4" />
    return <Terminal className="w-4 h-4" />
  }

  const downloadLogs = () => {
    const content = filteredLogs.map(l =>
      `[${l.timestamp}] [${l.level.padEnd(5)}] [${l.source}] ${l.message}`
    ).join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `logs-${new Date().toISOString().split('T')[0]}.log`
    a.click()
  }

  const toggleSource = (sourceId: string) => {
    setSelectedSources(prev => {
      if (prev.includes(sourceId)) {
        return prev.filter(s => s !== sourceId)
      }
      return [...prev, sourceId]
    })
  }

  const toggleLogExpansion = (logId: string) => {
    setExpandedLogs(prev => {
      const newSet = new Set(prev)
      if (newSet.has(logId)) {
        newSet.delete(logId)
      } else {
        newSet.add(logId)
      }
      return newSet
    })
  }

  const clearAllFilters = () => {
    setSearch('')
    setLevel('')
    setSelectedSources([])
  }

  const stats = {
    total: filteredLogs.length,
    errors: filteredLogs.filter(l => l.level.toLowerCase() === 'error').length,
    warnings: filteredLogs.filter(l => l.level.toLowerCase() === 'warn' || l.level.toLowerCase() === 'warning').length,
    docker: containers.length,
    services: services.length,
  }

  return (
    <div className="h-full bg-grafana-secondary">
      {/* Toolbar */}
      <div className="p-4 border-b border-grafana-border-primary bg-grafana-tertiary">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => isStreaming ? stopStreaming() : startStreaming()}
              className={`grafana-btn ${isStreaming ? 'grafana-btn-danger' : 'grafana-btn-primary'}`}
            >
              {isStreaming ? (
                <>
                  <Pause className="w-4 h-4" />
                  Stop Stream
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Start Stream
                </>
              )}
            </button>
            <button
              onClick={fetchLogs}
              className="grafana-btn grafana-btn-secondary"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <div className={`grafana-status ${connected ? 'grafana-status-streaming' : 'grafana-status-offline'}`}>
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connected ? 'Live' : 'Offline'}
            </div>
          </div>

          <div className="h-6 w-px bg-grafana-border-secondary" />

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-grafana-tertiary" />
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="grafana-select"
            >
              <option value="">All Levels</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARNING</option>
              <option value="ERROR">ERROR</option>
              <option value="DEBUG">DEBUG</option>
            </select>
          </div>

          <div className="flex-1 min-w-[200px] max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-grafana-tertiary" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search logs or /regex/ pattern..."
                className="grafana-input pl-10 pr-3 py-2"
              />
            </div>
          </div>

          <div className="min-w-[220px]">
            <div className="text-xs text-grafana-secondary mb-2">External log source</div>
            <input
              type="text"
              value={externalSourceUrl}
              onChange={(e) => setExternalSourceUrl(e.target.value)}
              placeholder="https://example.com/logs"
              className="grafana-input w-full"
            />
            <select
              value={dataSourceType}
              onChange={(e) => setDataSourceType(e.target.value as 'local' | 'remote')}
              className="grafana-select mt-2 w-full"
            >
              <option value="local">Local logs</option>
              <option value="remote">Remote logs</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="grafana-btn grafana-btn-secondary"
            >
              <Settings className="w-4 h-4" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
            </button>

            <button
              onClick={downloadLogs}
              className="grafana-btn grafana-btn-secondary"
              title="Download Logs"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="mt-4 p-4 bg-grafana-secondary rounded-lg border border-grafana-border-secondary">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <span className="text-sm font-medium text-grafana-secondary">Sources:</span>
              {containers.slice(0, 6).map(c => (
                <button
                  key={c.id}
                  onClick={() => toggleSource(c.id)}
                  className={`grafana-badge ${selectedSources.includes(c.id) ? 'grafana-badge-info' : 'bg-grafana-tertiary text-grafana-tertiary border-grafana-border-secondary'}`}
                >
                  {c.name}
                </button>
              ))}
              <button
                onClick={() => toggleSource('system')}
                className={`grafana-badge ${selectedSources.includes('system') ? 'grafana-badge-warning' : 'bg-grafana-tertiary text-grafana-tertiary border-grafana-border-secondary'}`}
              >
                System Logs
              </button>
              <button
                onClick={() => toggleSource('kernel')}
                className={`grafana-badge ${selectedSources.includes('kernel') ? 'grafana-badge-debug' : 'bg-grafana-tertiary text-grafana-tertiary border-grafana-border-secondary'}`}
              >
                Kernel Logs
              </button>
              {selectedSources.length > 0 && (
                <button
                  onClick={() => setSelectedSources([])}
                  className="grafana-btn grafana-btn-secondary text-xs"
                >
                  <X className="w-3 h-3 mr-1" />
                  Clear All
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-grafana-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoScroll}
                  onChange={(e) => setAutoScroll(e.target.checked)}
                  className="w-4 h-4 rounded bg-grafana-secondary border-grafana-border-secondary text-grafana-blue focus:ring-grafana-blue"
                />
                Auto-scroll to latest logs
              </label>

              <div className="flex items-center gap-2">
                <span className="text-sm text-grafana-secondary">Limit:</span>
                <select
                  value={logLimit}
                  onChange={(e) => setLogLimit(Number(e.target.value))}
                  className="grafana-select text-sm"
                >
                  <option value="100">100</option>
                  <option value="500">500</option>
                  <option value="1000">1000</option>
                  <option value="2000">2000</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stats Bar */}
      <div className="px-4 py-2 border-b border-grafana-border-primary bg-grafana-tertiary flex items-center gap-6 text-sm">
        <span className="text-grafana-secondary">
          <span className="font-semibold text-grafana-primary">{stats.total}</span> logs
        </span>
        <span className="text-grafana-red">
          <span className="font-semibold">{stats.errors}</span> errors
        </span>
        <span className="text-grafana-orange">
          <span className="font-semibold">{stats.warnings}</span> warnings
        </span>
        <span className="text-grafana-blue">
          <span className="font-semibold">{stats.docker}</span> containers
        </span>
        <span className="text-grafana-green">
          <span className="font-semibold">{stats.services}</span> services
        </span>
      </div>

      {/* Logs Container */}
      <div ref={logsContainerRef} className="flex-1 overflow-auto">
        {loading && logs.length === 0 ? (
          <div className="grafana-loading">
            <div className="grafana-loading-spinner"></div>
            <span>Loading logs...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="grafana-empty">
            <Search className="grafana-empty-icon" />
            <h3 className="grafana-empty-title">No logs found</h3>
            <p className="grafana-empty-description">
              Try adjusting your filters or search terms
            </p>
            <button onClick={clearAllFilters} className="grafana-btn grafana-btn-primary mt-4">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-grafana-border-primary">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="grafana-log-entry"
                onClick={() => toggleLogExpansion(log.id)}
              >
                <span className="grafana-log-timestamp">
                  {log.timestamp ? format(new Date(log.timestamp), 'HH:mm:ss') : '??:??:??'}
                </span>
                <span className={`grafana-badge ${getLevelBadge(log.level)}`}>
                  {log.level}
                </span>
                <span className="grafana-log-source">
                  {getSourceIcon(log.sourceType)}
                  {log.source}
                </span>
                <span className="grafana-log-message">
                  {expandedLogs.has(log.id)
                    ? log.message
                    : log.message.length > 120
                      ? `${log.message.substring(0, 120)}...`
                      : log.message}
                  {log.message.length > 120 && (
                    <button className="ml-2 text-grafana-blue hover:text-grafana-blue-light text-xs">
                      {expandedLogs.has(log.id) ? 'Show less' : 'Show more'}
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Load More */}
      {logs.length >= logLimit && (
        <div className="px-4 py-3 border-t border-grafana-border-primary bg-grafana-tertiary text-center">
          <button
            onClick={() => setLogLimit(prev => prev + 500)}
            className="text-grafana-blue hover:text-grafana-blue-light text-sm font-medium"
          >
            Load more logs...
          </button>
        </div>
      )}
    </div>
  )
}
