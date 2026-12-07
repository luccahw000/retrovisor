import { NextResponse } from "next/server";
import { aplicar, type Acao } from "@/lib/aulas";

const ACOES: Acao[] = ["confirmar", "ia_errou", "contestar", "aceitar_contestacao", "manter"];

export async function POST(req: Request, ctx: RouteContext<"/api/aulas/[id]/ocorrencias/[oid]">) {
  const { id, oid } = await ctx.params;
  const body = (await req.json().catch(() => null)) as { acao?: string; motivo?: string; por?: string } | null;
  if (!body?.acao || !ACOES.includes(body.acao as Acao)) {
    return NextResponse.json({ erro: "Ação inválida." }, { status: 400 });
  }
  const por = body.por === "instrutor" ? "instrutor" : "aluno";
  const r = await aplicar(id, oid, body.acao as Acao, body.motivo, por);
  if ("erro" in r) return NextResponse.json(r, { status: 409 });
  return NextResponse.json(r);
}
