import { NextResponse } from "next/server";
import { COLECOES, validar, type Colecao } from "@/lib/schemas";
import { adicionar, remover } from "@/lib/store";

const ehColecao = (c: string): c is Colecao => (COLECOES as readonly string[]).includes(c);

// POST e PUT gravam (PUT existe para o calendário atualizar um evento pelo mesmo id). DELETE ?id= remove.
async function gravar(req: Request, ctx: RouteContext<"/api/dados/[colecao]">) {
  const { colecao } = await ctx.params;
  if (!ehColecao(colecao)) return NextResponse.json({ erro: "Coleção desconhecida." }, { status: 404 });
  const corpo = await req.json().catch(() => null);
  const v = validar(colecao, corpo);
  if ("erro" in v) return NextResponse.json(v, { status: 400 });
  const reg = await adicionar(colecao, v.item);
  return NextResponse.json(reg);
}

export const POST = gravar;
export const PUT = gravar;

export async function DELETE(req: Request, ctx: RouteContext<"/api/dados/[colecao]">) {
  const { colecao } = await ctx.params;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!ehColecao(colecao) || !/^[\w-]{3,40}$/.test(id)) return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  const ok = await remover(colecao, id);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ erro: "Não encontrado." }, { status: 404 });
}
