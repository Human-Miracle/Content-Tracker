"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(res.status === 401 ? "That's not it. Try again?" : (body.error ?? "Something went wrong. Try again."));
    } catch {
      setError("Can't reach the server. Check your connection.");
    }
    setBusy(false);
    inputRef.current?.select();
  }

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-bg px-5 pb-[var(--safe-b)] pt-[var(--safe-t)]">
      <form onSubmit={submit} className="w-full max-w-[340px] animate-[rise_200ms_ease-out]">
        <style>{`@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-xl font-semibold text-white">C</span>
          <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-text-2">Enter your passcode to open your notes.</p>
        </div>

        {/* Hidden username helps password managers / iOS keychain file the passcode under this site. */}
        <input type="text" name="username" autoComplete="username" value="me" readOnly hidden />
        <label htmlFor="passcode" className="sr-only">Passcode</label>
        <input
          ref={inputRef}
          id="passcode"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          value={passcode}
          onChange={(e) => { setPasscode(e.target.value); if (error) setError(null); }}
          placeholder="Passcode"
          aria-invalid={!!error}
          aria-describedby={error ? "login-error" : undefined}
          className={`h-12 w-full rounded-xl border bg-surface px-4 text-base text-text outline-none! transition-colors duration-150 placeholder:text-text-3 focus:border-accent ${error ? "border-danger" : "border-border"}`}
        />
        <p id="login-error" role="alert" className="mt-2 h-5 text-sm text-danger">{error}</p>
        <button
          type="submit"
          disabled={!passcode || busy}
          className="mt-2 h-12 w-full rounded-xl bg-accent text-[15px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "Unlocking…" : "Unlock"}
        </button>
      </form>
    </main>
  );
}
