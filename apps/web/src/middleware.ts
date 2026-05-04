import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Simple middleware - auth is handled client-side with JWT
  // This prevents flash of unauthenticated content on protected routes
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
