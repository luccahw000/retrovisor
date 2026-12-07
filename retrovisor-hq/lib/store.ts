import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { COLECOES, type Colecao, type Item } from "./schemas";

// Armazenamento dos lançamentos. Um único documento JSON com todas as coleções.
// - Local: arquivo data/estado/dados.json.
// - Vercel com Blob ligado (BLOB_READ_WRITE_TOKEN): uma versão nova do documento a cada gravação.
// - Vercel sem Blob: /tmp (some a cada cold start; só serve para demonstração).

export type Registro = Item & { id: string; criadoEm: string };
export type Dados = Record<Colecao, Registro[]>;

const vazio = (): Dados => Object.fromEntries(COLECOES.map((c) => [c, []])) as unknown as Dados;
const DIR = process.env.VERCEL ? "/tmp/rv" : path.join(process.cwd(), "data", "estado");
const ARQ = path.join(DIR, "dados.json");
const BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;
export const armazenamento = BLOB ? "blob" : process.env.VERCEL ? "temporario" : "arquivo";

async function lerBlob(): Promise<Dados> {
  const { list } = await import("@vercel/blob");
  const { blobs } = await list({ prefix: "rv/dados/" });
  if (!blobs.length) return vazio();
  const ult = blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1))[0];
  const r = await fetch(ult.url, { cache: "no-store" });
  return { ...vazio(), ...((await r.json()) as Partial<Dados>) };
}

async function gravarBlob(d: Dados) {
  const { put, list, del } = await import("@vercel/blob");
  await put(`rv/dados/${String(Date.now()).padStart(15, "0")}.json`, JSON.stringify(d), { access: "public", contentType: "application/json", addRandomSuffix: false });
  const { blobs } = await list({ prefix: "rv/dados/" });
  const velhos = blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1)).slice(6);
  if (velhos.length) await del(velhos.map((b) => b.url));
}

export async function lerDados(): Promise<Dados> {
  try {
    if (BLOB) return await lerBlob();
    return { ...vazio(), ...(JSON.parse(await fs.readFile(ARQ, "utf-8")) as Partial<Dados>) };
  } catch {
    return vazio();
  }
}

async function gravar(d: Dados) {
  if (BLOB) return gravarBlob(d);
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(ARQ, JSON.stringify(d, null, 2), "utf-8");
}

const novoId = () => "u" + Math.random().toString(36).slice(2, 10);

export async function adicionar(col: Colecao, item: Item): Promise<Registro> {
  const d = await lerDados();
  const reg = { ...item, id: (item.id as string) || novoId(), criadoEm: new Date().toISOString() } as Registro;
  if (col === "removidos") {
    if (!d.removidos.some((r) => r.id === reg.id)) d.removidos.push(reg);
    d.eventos = d.eventos.filter((e) => e.id !== reg.id);
  } else {
    d[col] = d[col].filter((r) => r.id !== reg.id).concat(reg);
  }
  await gravar(d);
  return reg;
}

export async function remover(col: Colecao, id: string): Promise<boolean> {
  const d = await lerDados();
  const antes = d[col].length;
  d[col] = d[col].filter((r) => r.id !== id);
  if (d[col].length === antes) return false;
  await gravar(d);
  return true;
}
