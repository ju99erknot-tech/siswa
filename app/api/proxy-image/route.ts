import { NextRequest, NextResponse } from 'next/server'

// ── Allowed origins — lock down CORS in production ──────────
const ALLOWED_ORIGINS = new Set([
  'http://localhost:3000',
  'http://localhost:3001',
  process.env.NEXT_PUBLIC_SITE_URL, // e.g. https://kesiswaan.sdn02cibadak.sch.id
].filter(Boolean))

function getCorsOrigin(request: NextRequest): string {
  const origin = request.headers.get('origin') || ''
  // In development, allow any localhost origin
  if (process.env.NODE_ENV === 'development') return origin || '*'
  // In production, only allow whitelisted origins
  return ALLOWED_ORIGINS.has(origin) ? origin : ''
}

// ── Allowed image hosts (anti-SSRF allowlist) ────────────────
const ALLOWED_IMAGE_HOSTS = [
  'blogger.googleusercontent.com',
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'drive.google.com',
  'ui-avatars.com',
]

function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false

    const hostname = parsed.hostname.toLowerCase()
    // Block localhost and private IP literals
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
    ) {
      return false
    }

    if (ALLOWED_IMAGE_HOSTS.includes(hostname)) return true
    if (hostname.endsWith('.supabase.co')) return true
    if (hostname.endsWith('.googleusercontent.com')) return true

    const configuredSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (configuredSupabase) {
      try {
        if (hostname === new URL(configuredSupabase).hostname.toLowerCase()) return true
      } catch { /* ignore */ }
    }

    return false
  } catch {
    return false
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const imageUrl = searchParams.get('url')
    const corsOrigin = getCorsOrigin(request)

    if (!imageUrl) {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 })
    }

    if (!isAllowedImageUrl(imageUrl)) {
      return NextResponse.json({ error: 'Image host is not allowed' }, { status: 403 })
    }

    // Fetch the image
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch image' }, { status: response.status })
    }

    // Ensure response is actually an image (prevent HTML/JS proxying)
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.toLowerCase().startsWith('image/')) {
      return NextResponse.json({ error: 'Target URL did not return an image' }, { status: 415 })
    }

    // Get the image data
    const imageBuffer = await response.arrayBuffer()

    // Return the image with proper CORS headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        ...(corsOrigin && { 'Access-Control-Allow-Origin': corsOrigin }),
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800', // 1 day + 7 day stale
      },
    })
  } catch (error) {
    console.error('[proxy-image] Error:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function OPTIONS(request: NextRequest) {
  const corsOrigin = getCorsOrigin(request)
  return new NextResponse(null, {
    status: 200,
    headers: {
      ...(corsOrigin && { 'Access-Control-Allow-Origin': corsOrigin }),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
