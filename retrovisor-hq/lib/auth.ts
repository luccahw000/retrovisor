// Sem 'server-only': o proxy roda em outro bundle. Só Web Crypto.
// Os vídeos mostram pessoas identificáveis: o painel inteiro fica atrás de uma senha única.
export const COOKIE = "rv_session";

export async function authToken() {
  const data = new TextEncoder().encode("retrovisor-hq:" + process.env.RV_PASSWORD);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
