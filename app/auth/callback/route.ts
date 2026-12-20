import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return '/patient'
  if (!rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/patient'
  }
  return rawNext
}

function getRedirectOrigin(request: NextRequest): string {
  const { origin } = request.nextUrl
  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'

  if (isLocalEnv) return origin
  if (forwardedHost) {
    const proto = request.headers.get('x-forwarded-proto') ?? 'https'
    return `${proto}://${forwardedHost}`
  }
  return origin
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  const next = getSafeNextPath(searchParams.get('next'))
  const redirectOrigin = getRedirectOrigin(request)

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.session) {
      return NextResponse.redirect(new URL(next, redirectOrigin))
    }

    return NextResponse.redirect(
      new URL('/auth/error?reason=exchange_failed', redirectOrigin)
    )
  }

  return NextResponse.redirect(
    new URL('/auth/error?reason=missing_code', redirectOrigin)
  )
}
