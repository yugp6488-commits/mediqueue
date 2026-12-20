'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, Mail, Loader2 } from 'lucide-react'

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '')

async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text) as Record<string, unknown>
  } catch {
    return { error: text }
  }
}

export default function OTPLoginPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) return

    setIsLoading(true)
    setError(null)

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 15000)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail }),
        signal: controller.signal,
      })

      const data = await parseJsonSafe(response)

      if (!response.ok) {
        const serverError =
          typeof data.error === 'string'
            ? data.error
            : typeof data.message === 'string'
              ? data.message
              : 'Failed to send OTP'
        throw new Error(serverError)
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('OTP request result:', data)
      }

      if (data.email_sent === false) {
        const notice =
          (typeof data.dev_hint === 'string' && data.dev_hint) ||
          (typeof data.message === 'string' && data.message) ||
          'Email was not sent. Check server logs (dev) or mail settings.'
        sessionStorage.setItem('otp_delivery_notice', notice)
      } else {
        sessionStorage.removeItem('otp_delivery_notice')
      }

      const emailParam = encodeURIComponent(normalizedEmail)
      const targetUrl = `/auth/otp-verify?email=${emailParam}`

      if (process.env.NODE_ENV === 'development') {
        console.log('Redirecting to:', targetUrl)
      }

      router.push(targetUrl)
    } catch (err) {
      const errorMsg =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Request timed out. Please try again.'
          : err instanceof Error
            ? err.message
            : 'Failed to send OTP'

      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error sending OTP:', errorMsg)
      }

      setError(errorMsg)
      setIsLoading(false)
    } finally {
      window.clearTimeout(timeoutId)
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-gradient-to-b from-primary/10 to-background">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <span className="text-lg font-bold text-white">⚕️</span>
          </div>
          <h1 className="text-xl font-bold">MediCore</h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Mail className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl">OTP Login</CardTitle>
            <CardDescription>
              Secure login with One-Time Password
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSendOTP} className="space-y-6">
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">
                  We&apos;ll send you a 6-digit code to verify your identity
                </p>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !email.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  'Send OTP'
                )}
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={isLoading}
                onClick={() => router.push('/auth/login')}
              >
                Email & Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
