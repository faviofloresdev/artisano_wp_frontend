import { NextResponse } from 'next/server';

// Fail closed until backend verification, reCAPTCHA and Resend delivery are implemented.
// No messages are stored, logged or forwarded by this preparatory endpoint.
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const expectedOrigin = new URL(process.env.SITE_URL || request.url).origin;
  if (!origin || origin !== expectedOrigin) {
    return NextResponse.json({ code: 'ORIGIN_NOT_ALLOWED' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  return NextResponse.json({ code: 'CONTACT_NOT_CONFIGURED' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
