'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/router'
import { LogIn, Eye, EyeOff, Activity } from 'lucide-react'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    setLoading(false)
    if (result?.error) {
      setError('Invalid email or password')
    } else if (result?.ok) {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-grafana-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Activity className="w-12 h-12 text-grafana-blue" />
            <div>
              <h1 className="text-3xl font-bold text-grafana-primary">ArkaOps</h1>
              <p className="text-grafana-secondary">Unified Metrics and Log Observability</p>
            </div>
          </div>
        </div>

        {/* Sign In Form */}
        <div className="grafana-panel">
          <div className="grafana-panel-header">
            <h2 className="text-xl font-semibold text-grafana-primary flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              Sign In
            </h2>
          </div>

          <div className="grafana-panel-body">
            <div className="mb-6 p-4 bg-grafana-blue/10 border border-grafana-blue/30 rounded-lg">
              <h3 className="text-sm font-medium text-grafana-blue mb-2">Demo Credentials</h3>
              <div className="space-y-1 text-sm text-grafana-secondary font-mono">
                <div>Email: <span className="text-grafana-primary">admin@example.com</span></div>
                <div>Password: <span className="text-grafana-primary">aaradhya@123</span></div>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-grafana-red/10 border border-grafana-red/30 rounded-lg">
                <p className="text-grafana-red text-sm font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-grafana-secondary text-sm font-medium mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="grafana-input w-full"
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div>
                <label className="block text-grafana-secondary text-sm font-medium mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="grafana-input w-full pr-10"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-grafana-tertiary hover:text-grafana-secondary"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="grafana-btn grafana-btn-primary w-full"
              >
                {loading ? (
                  <>
                    <div className="grafana-loading-spinner w-4 h-4 mr-2"></div>
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 mr-2" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-grafana-border-primary">
              <div className="text-center text-sm text-grafana-tertiary">
                <p>Secure authentication powered by NextAuth.js</p>
                <p className="mt-1">All data is encrypted and secure</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-grafana-tertiary text-sm">
          <p>© 2026 ArkaOps</p>
          <p className="mt-1">Real-time metrics and log monitoring for Docker and system services</p>
        </div>
      </div>
    </div>
  )
}
