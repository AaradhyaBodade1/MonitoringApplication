import { useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import Navbar from '@/components/Navbar'
import LogViewer from '@/components/LogViewer'
import { Shield, Users, Database, Activity, Server, CheckCircle } from 'lucide-react'

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    } else if (status === 'authenticated' && session?.user?.role !== 'admin') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-grafana-primary flex items-center justify-center">
        <div className="grafana-loading">
          <div className="grafana-loading-spinner"></div>
          <span>Loading admin panel...</span>
        </div>
      </div>
    )
  }

  if (session?.user?.role !== 'admin') {
    return null
  }

  return (
    <div className="min-h-screen bg-grafana-primary">
      <Navbar />
      <main className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-grafana-primary flex items-center gap-2">
            <Shield className="w-6 h-6 text-grafana-blue" />
            Admin Panel
          </h2>
          <p className="text-grafana-secondary">Full access to system logs and administration</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <h3 className="text-lg font-semibold text-grafana-primary flex items-center gap-2">
                <Activity className="w-5 h-5 text-grafana-green" />
                System Status
              </h3>
            </div>
            <div className="grafana-panel-body">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-grafana-green" />
                <span className="text-grafana-green font-medium">All Systems Operational</span>
              </div>
              <p className="text-grafana-tertiary text-sm mt-2">Last checked: Just now</p>
            </div>
          </div>

          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <h3 className="text-lg font-semibold text-grafana-primary flex items-center gap-2">
                <Users className="w-5 h-5 text-grafana-blue" />
                Active Users
              </h3>
            </div>
            <div className="grafana-panel-body">
              <div className="text-3xl font-bold text-grafana-primary">2</div>
              <p className="text-grafana-tertiary text-sm mt-1">Authenticated sessions</p>
            </div>
          </div>

          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <h3 className="text-lg font-semibold text-grafana-primary flex items-center gap-2">
                <Server className="w-5 h-5 text-grafana-purple" />
                Log Sources
              </h3>
            </div>
            <div className="grafana-panel-body">
              <div className="text-3xl font-bold text-grafana-primary">Multiple</div>
              <p className="text-grafana-tertiary text-sm mt-1">Docker + System logs</p>
            </div>
          </div>

          <div className="grafana-panel">
            <div className="grafana-panel-header">
              <h3 className="text-lg font-semibold text-grafana-primary flex items-center gap-2">
                <Database className="w-5 h-5 text-grafana-orange" />
                Data Volume
              </h3>
            </div>
            <div className="grafana-panel-body">
              <div className="text-3xl font-bold text-grafana-primary">~2.5GB</div>
              <p className="text-grafana-tertiary text-sm mt-1">Log data stored</p>
            </div>
          </div>
        </div>

        <div className="grafana-panel">
          <div className="grafana-panel-header">
            <h3 className="text-lg font-semibold text-grafana-primary">Unified Log Viewer</h3>
            <p className="text-grafana-tertiary text-sm">Real-time monitoring of all system and container logs</p>
          </div>
          <div className="grafana-panel-body">
            <LogViewer />
          </div>
        </div>
      </main>
    </div>
  )
}
