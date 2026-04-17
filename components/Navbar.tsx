import { signOut, useSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import { LogOut, LayoutDashboard, Terminal, Activity, Settings, User } from 'lucide-react'
import { useEffect } from 'react'
import Link from 'next/link'

export default function Navbar() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  if (status === 'loading') {
    return (
      <nav className="grafana-nav">
        <div className="animate-pulse bg-grafana-tertiary h-6 w-32 rounded"></div>
      </nav>
    )
  }

  const isActive = (path: string) => router.pathname === path

  return (
    <nav className="grafana-nav">
      <div className="flex items-center gap-8">
        <div className="grafana-nav-brand">
          <Activity className="w-8 h-8 text-grafana-blue" />
          <span>ArkaOps</span>
        </div>

        <div className="grafana-nav-links">
          <Link
            href="/dashboard"
            className={`grafana-nav-link ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Logs
          </Link>
          <Link
            href="/monitoring"
            className={`grafana-nav-link ${isActive('/monitoring') ? 'active' : ''}`}
          >
            <Activity className="w-4 h-4" />
            Monitoring
          </Link>
          {session?.user?.role === 'admin' && (
            <Link
              href="/admin"
              className={`grafana-nav-link ${isActive('/admin') ? 'active' : ''}`}
            >
              <Terminal className="w-4 h-4" />
              Admin
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3 text-grafana-secondary">
          <User className="w-4 h-4" />
          <span className="text-sm font-medium">
            {session?.user?.name}
          </span>
          <span className="text-xs bg-grafana-tertiary px-2 py-1 rounded border border-grafana-secondary">
            {session?.user?.role}
          </span>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: '/auth/signin' })}
          className="grafana-btn grafana-btn-secondary"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </nav>
  )
}
