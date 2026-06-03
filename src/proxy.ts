import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that don't require login
const PUBLIC_PATHS = ['/login', '/register'];

export function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;
    
    // 1. Skip middleware for static files and internal Next.js paths
    if (
        pathname.startsWith('/_next') || 
        pathname.startsWith('/api') || 
        pathname.includes('.') || 
        pathname === '/favicon.ico'
    ) {
        return NextResponse.next();
    }

    const token = req.cookies.get('token')?.value;

    // 2. Handle public paths
    if (PUBLIC_PATHS.includes(pathname)) {
        // Just allow access to public paths (login, register)
        // We removed the auto-redirect to dashboard to ensure users always see the login/register forms
        return NextResponse.next();
    }

    // 3. Protect all other paths
    if (!token) {
        const loginUrl = new URL('/login', req.url);
        // Save the intended destination to redirect back after login
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|assets|favicon.ico).*)',
    ],
};
