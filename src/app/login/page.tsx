"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Wordmark } from "@/components/shell/Sidebar";
import { PoweredBy } from "@/components/shell/PoweredBy";
import { IconLock } from "@/components/shell/icons";

/** Three tilted "folder" cards: a hint of the library before you are in it. Decorative only. */
function Stack() {
  const card =
    "absolute w-[58%] rounded-[20px] border border-[var(--c-edge)] bg-[var(--c-tint)] p-4 shadow-[var(--shadow-md)]";
  const line = "h-2 rounded-full bg-[var(--c)] opacity-30";
  return (
    <div
      aria-hidden
      className="relative mx-auto h-[150px] w-full max-w-[320px] md:h-[230px] md:max-w-[420px]"
    >
      <div
        className={`accent-teal ${card} left-0 top-6 -rotate-6 md:top-10`}
        style={{ aspectRatio: "1.7" }}
      >
        <div className={`${line} w-1/2`} />
        <div className={`${line} mt-2 w-3/4`} />
      </div>
      <div
        className={`accent-amber ${card} right-0 top-3 rotate-6 md:top-4`}
        style={{ aspectRatio: "1.7" }}
      >
        <div className={`${line} w-2/5`} />
        <div className={`${line} mt-2 w-2/3`} />
      </div>
      <div
        className={`accent-violet ${card} left-[21%] top-12 md:top-[72px]`}
        style={{ aspectRatio: "1.7" }}
      >
        <span className="mb-2 block h-2.5 w-2.5 rounded-full bg-[var(--c)]" />
        <div className={`${line} w-3/5`} />
        <div className={`${line} mt-2 w-4/5`} />
        <div className={`${line} mt-2 w-1/3`} />
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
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
        // Stay in the pending state until the navigation lands.
        router.replace("/");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(
        res.status === 401
          ? "That passcode isn't right. Give it another go."
          : (body.error ?? "Something went wrong. Try again."),
      );
      setShake((n) => n + 1);
    } catch {
      setError("Can't reach the server. Check your connection.");
    }
    setBusy(false);
    inputRef.current?.select();
  }

  return (
    <main className="min-h-dvh bg-bg md:grid md:grid-cols-[1.1fr_1fr]">
      <style>{`@keyframes nudge{0%,100%{transform:none}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}`}</style>

      <section className="flex flex-col px-6 pb-2 pt-[calc(var(--safe-t)+28px)] md:justify-between md:border-r md:border-border md:bg-surface-2 md:p-12">
        <Wordmark />
        <div className="rise my-7 md:my-0">
          <Stack />
          <h1 className="mt-6 text-center text-[34px] font-bold leading-[1.05] tracking-[-0.03em] md:mt-12 md:text-left md:text-[52px]">
            Write it. Shoot it.
            <br />
            <span className="font-serif font-normal italic text-signal">
              Post it.
            </span>
          </h1>
        </div>
        <p className="hidden text-[13px] text-text-3 md:block">
          Scripts and posts, tracked from first draft to published.
        </p>
      </section>

      <section className="flex items-start justify-center px-6 pb-[calc(var(--safe-b)+16px)] pt-4 md:items-center md:p-12">
        <div className="w-full max-w-[380px]">
          <form
            onSubmit={submit}
            className="rise w-full"
            style={{ animationDelay: "60ms" }}
          >
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">
              Welcome back
            </h2>
            <p className="mb-5 mt-1 text-[14px] text-text-2">
              Enter your passcode to open your notes.
            </p>

            {/* Hidden username lets password managers / iOS Keychain file the passcode under this site. */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value="me"
              readOnly
              hidden
            />
            <label htmlFor="passcode" className="sr-only">
              Passcode
            </label>
            <div
              key={shake}
              className={`relative ${shake ? "animate-[nudge_320ms_ease-out]" : ""}`}
            >
              <IconLock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-text-3" />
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
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError(null);
                }}
                aria-label="Passcode"
                placeholder="Passcode"
                disabled={busy}
                aria-invalid={!!error}
                aria-describedby="login-error"
                className={`h-14 w-full rounded-2xl border bg-surface pl-11 pr-4 text-[16px] text-text outline-none! transition-colors duration-150 placeholder:text-text-3 focus:border-signal focus:ring-4 focus:ring-signal/20 disabled:opacity-70 ${error ? "border-danger focus:ring-danger/20" : "border-border"}`}
              />
            </div>
            {/* Always rendered at fixed height so the error never moves the button. */}
            <p
              id="login-error"
              role="alert"
              className="mt-2 h-10 text-[13px] leading-5 text-danger"
            >
              {error}
            </p>
            <button
              type="submit"
              disabled={!passcode || busy}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-accent text-[16px] font-semibold text-on-accent transition-[background-color,opacity,transform] duration-150 hover:bg-accent-hover active:scale-[0.99] disabled:opacity-45"
            >
              {busy && (
                <svg
                  viewBox="0 0 24 24"
                  className="h-[18px] w-[18px] animate-spin"
                  fill="none"
                  aria-hidden
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeOpacity="0.3"
                    strokeWidth="3"
                  />
                  <path
                    d="M21 12a9 9 0 0 0-9-9"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {busy ? "Unlocking" : "Unlock"}
            </button>
          </form>
          <PoweredBy className="pt-5 md:pt-8" />
        </div>
      </section>
    </main>
  );
}
