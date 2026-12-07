import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, authToken } from "@/lib/auth";

// Sem RV_PASSWORD (uso local) o painel abre direto. Com ela (Vercel), tudo exige login, vídeos incluídos.
export async function proxy(req: NextRequest) {
  if (!process.env.RV_PASSWORD) return NextResponse.next();
  if (req.cookies.get(COOKIE)?.value === (await authToken())) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Entre para continuar." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
