import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { ApiError, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'

export function LoginPage() {
  const { me, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/'
  if (me) return <Navigate to={redirectTo} replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(undefined)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields)
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/favicon.svg" alt="" className="mb-3 h-12 w-12" />
          <h1 className="text-xl font-semibold text-fg">Snaf Admin</h1>
          <p className="mt-1 text-sm text-fg-subtle">Đăng nhập bằng tài khoản quản trị</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-xl border border-border bg-surface p-6">
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          <Field label="Email" error={fieldErrors.email}>
            {(id, describedBy, invalid) => (
              <Input
                id={id}
                type="email"
                autoComplete="username"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
              />
            )}
          </Field>
          <Field label="Mật khẩu" error={fieldErrors.password}>
            {(id, describedBy, invalid) => (
              <div className="relative">
                <Input
                  id={id}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby={describedBy}
                  aria-invalid={invalid || undefined}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-fg-subtle hover:text-fg"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
            )}
          </Field>
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={submitting}
            disabled={!email || !password}
            icon={<Lock className="h-4 w-4" aria-hidden />}
          >
            Đăng nhập
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-fg-subtle">Chỉ tài khoản có quyền ADMIN mới vào được trang này.</p>
      </div>
    </main>
  )
}
