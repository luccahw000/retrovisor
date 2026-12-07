import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="glass w-full max-w-sm rounded-[var(--radius-card)] border p-8">
        <div className="mb-8 flex items-center gap-3">
          <img src="/icon.svg" alt="" className="size-9 rounded-xl" />
          <div>
            <p className="text-[15px] font-semibold">Retrovisor</p>
            <p className="text-fg-3 text-xs">Aulas, faltas e revisão. Acesso restrito.</p>
          </div>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
