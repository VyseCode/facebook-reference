"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/api-client";
import { LogoMark } from "@/components/icons";

const DEMO = [
  { email: "maya@example.test", label: "Maya Chen — demo owner" },
  { email: "leo@example.test", label: "Leo Park — member" },
  { email: "priya@example.test", label: "Priya Nair — member" },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        await apiPost("/api/auth/register", { email: email.trim(), password, name: name.trim() });
      } else {
        await apiPost("/api/auth/login", { email: email.trim(), password });
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword("Demo1234!");
    setError("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-app px-4 py-10">
      <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <div className="flex items-center justify-center gap-3 lg:justify-start">
            <LogoMark size={64} />
            <span className="text-5xl font-bold tracking-tight text-accent">faceplace</span>
          </div>
          <p className="mx-auto mt-4 max-w-md text-xl leading-snug text-text-primary lg:mx-0">
            Connect with friends and the world around you on Faceplace.
          </p>
          <p className="mt-3 text-sm text-text-secondary">
            An independent reference clone inspired by Facebook web — fictional brand, fictional people, simulated media. Not affiliated with Facebook or Meta.
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-lg border border-border-subtle bg-bg-panel p-4 text-left lg:mx-0">
            <p className="mb-2 text-sm font-semibold">Demo accounts (password: Demo1234!)</p>
            <div className="flex flex-col gap-1.5">
              {DEMO.map((d) => (
                <button key={d.email} onClick={() => fillDemo(d.email)} className="rounded-md bg-bg-hover px-3 py-2 text-left text-sm hover:bg-border-subtle">
                  <span className="font-semibold">{d.label}</span>
                  <span className="block text-[13px] text-text-secondary">{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-bg-panel p-5 shadow-[var(--shadow-menu)]">
          <div className="mb-4 flex rounded-md bg-bg-input p-1" role="tablist" aria-label="Sign in or create account">
            <button role="tab" aria-selected={mode === "login"} onClick={() => setMode("login")} className={`flex-1 rounded-md py-2 text-[15px] font-semibold ${mode === "login" ? "bg-bg-panel shadow" : "text-text-secondary"}`}>Log in</button>
            <button role="tab" aria-selected={mode === "register"} onClick={() => setMode("register")} className={`flex-1 rounded-md py-2 text-[15px] font-semibold ${mode === "register" ? "bg-bg-panel shadow" : "text-text-secondary"}`}>Create account</button>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
            {mode === "register" ? (
              <div>
                <label htmlFor="name" className="sr-only">Full name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required className="w-full rounded-md border border-border-subtle px-3 py-3 text-[15px] focus:border-accent focus:outline-none" />
              </div>
            ) : null}
            <div>
              <label htmlFor="email" className="sr-only">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" required className="w-full rounded-md border border-border-subtle px-3 py-3 text-[15px] focus:border-accent focus:outline-none" />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "register" ? "New password (8+ characters)" : "Password"} required className="w-full rounded-md border border-border-subtle px-3 py-3 text-[15px] focus:border-accent focus:outline-none" />
            </div>
            {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-danger" role="alert">{error}</p> : null}
            <button type="submit" disabled={busy} className="rounded-md bg-accent py-3 text-xl font-bold text-white hover:bg-accent-hover disabled:opacity-50">
              {busy ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
            </button>
          </form>
          <p className="mt-4 text-center text-[13px] text-text-secondary">
            Demo only — accounts are stored in your local MongoDB. Never use a real password here.
          </p>
        </div>
      </div>
    </main>
  );
}
