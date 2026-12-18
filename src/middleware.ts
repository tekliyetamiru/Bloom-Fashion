import { NextResponse, type NextRequest } from "next/server";

// Cheap first gate (Edge can't query the DB). Real authorization runs server-side in requireUser/requireAdmin.
export function middleware(req: NextRequest) {
  if (!req.cookies.get("sid")) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/cart", "/wishlist", "/checkout", "/orders/:path*", "/orders", "/payments", "/payment/:path*"],
};
