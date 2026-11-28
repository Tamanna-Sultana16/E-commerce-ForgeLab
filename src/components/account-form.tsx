"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
export default function AccountForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const result = await res.json();
    if (!res.ok) { setError(result.error ?? "Could not continue."); setBusy(false); return; }
    router.push("/dashboard");
  }
  return <main className="auth-page"><div className="auth-visual"><div className="auth-image"/><Link href="/" className="brand"><span className="brand-mark"><span/></span><span className="brand-name">forge<span>lab</span></span></Link><div className="auth-quote"><div className="eyebrow"><span className="eyebrow-dot"/> BUILT FOR WHAT&apos;S NEXT</div><h2>Good engineering<br/>changes everything.</h2><p>Ideas deserve a team that knows how to build them.</p></div><span className="auth-foot">ENGINEERING, WITHOUT THE GUESSWORK.</span></div><div className="auth-form-side"><Link href="/" className="back-link"><ArrowLeft size={16}/> Back to marketplace</Link><div className="auth-form-box"><div className="eyebrow"><span className="eyebrow-dot"/> {mode === "login" ? "WELCOME BACK" : "YOUR NEXT BUILD STARTS HERE"}</div><h1>{mode === "login" ? "Good to see you." : "Let’s get building."}</h1><p>{mode === "login" ? "Sign in to continue to your projects." : "Create your account to start a project."}</p><form onSubmit={submit}>{mode === "register"&&<label>Full name<input name="fullName" required minLength={2} maxLength={80} autoComplete="name" placeholder="Your name"/></label>}<label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com"/></label><label>Password<input name="password" type="password" required minLength={mode === "register" ? 10 : 1} maxLength={128} autoComplete={mode === "login"?"current-password":"new-password"} placeholder={mode === "register"?"At least 10 characters":"Your password"}/></label>{error&&<div className="form-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}<ArrowRight size={16}/></button></form>{mode==="login"&&<Link className="forgot-link" href="/forgot-password">Forgot your password?</Link>}<div className="auth-switch">{mode === "login"?<>New to ForgeLab? <Link href="/register">Create an account</Link></>:<>Already have an account? <Link href="/login">Sign in</Link></>}</div></div></div></main>;
}
