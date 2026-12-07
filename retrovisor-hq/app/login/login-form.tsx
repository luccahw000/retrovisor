"use client";

import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const password = new FormData(e.currentTarget).get("password");
    const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ password }) });
    if (res.ok) window.location.href = "/";
    else {
      setError("Senha errada.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-fg-2 text-xs font-medium">Senha</label>
      <input
        id="password"
        name="password"
        type="password"
        autoFocus
        autoComplete="current-password"
        className="h-11 rounded-xl border border-line bg-surface-2 px-3 outline-none focus:border-accent"
      />
      {error && <p className="text-crit text-xs">{error}</p>}
      <button disabled={busy} className="mt-2 h-11 rounded-xl bg-accent font-medium text-accent-ink transition-opacity disabled:opacity-60">
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
