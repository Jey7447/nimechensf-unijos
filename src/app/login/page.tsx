"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) { setError(signInError.message); setLoading(false); return; }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in right now.");
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link href="/" className="auth-back">← Back to NIMechE-NSF</Link>
        <div className="auth-mark auth-logo"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>
        <p className="auth-eyebrow">MEMBER & ADMIN PORTAL</p>
        <h1>Welcome <em>back.</em></h1>
        <p className="auth-intro">Sign in securely to access your NIMechE-NSF account and chapter services.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>Email address</label>
          <div className="auth-input"><Mail size={18}/><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
          <div className="auth-password-label"><label>Password</label><Link href="/forgot-password">Forgot password?</Link></div>
          <div className="auth-input"><LockKeyhole size={18}/><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword(v=>!v)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" disabled={loading}>{loading ? "Signing you in..." : "Sign in"} <ArrowRight size={17}/></button>
        </form>
        <p className="auth-foot">Need a student account? <Link href="/register">Register here</Link></p>
        <p className="auth-secure">Protected by Supabase authentication</p>
      </section>
    </main>
  );
}
