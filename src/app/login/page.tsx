"use client";

import { FormEvent, useEffect, useState } from "react";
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
  useEffect(() => {
    let active = true;
    async function redirectExistingSession() {
      // Email verification deliberately returns students to the sign-in page.
      // Do not let the still-valid verification session immediately bypass it.
      const callbackStatus = new URLSearchParams(window.location.search).get("status");
      if (callbackStatus) return;

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!active || !user) return;

      const { data: admin } = await supabase.from("chapter_admins").select("role")
        .eq("user_id", user.id).eq("is_active", true).maybeSingle();
      if (!active) return;
      if (admin) {
        router.replace("/admin");
        return;
      }

      const { data: profile } = await supabase.from("profiles").select("status")
        .eq("id", user.id).maybeSingle();
      if (active && profile?.status === "active") router.replace("/student");
    }
    void redirectExistingSession();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("status");
    if (status === "verified") setError("Your email has been verified. You can now sign in.");
    if (status === "pending") setError("Your email is verified. Your student registration is awaiting chapter administrator approval.");
    if (status === "suspended") setError("This student account is suspended. Please contact a chapter administrator.");
    if (status === "rejected") setError("Your student application was not approved. Please review the administrator’s note or contact the chapter office.");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const supabase = createClient();
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError || !data.user) throw signInError ?? new Error("Unable to sign in.");
      const { data: admin } = await supabase.from("chapter_admins").select("role")
        .eq("user_id", data.user.id).eq("is_active", true).maybeSingle();
      if (admin) { router.replace("/admin"); router.refresh(); return; }

      const { data: profile, error: profileError } = await supabase.from("profiles")
        .select("status").eq("id", data.user.id).maybeSingle();
      if (profileError) throw profileError;
      if (!profile) throw new Error("No student profile is linked to this account. Please contact a chapter administrator.");
      if (profile.status === "pending_verification") {
        await supabase.auth.signOut();
        throw new Error("Your email is verified, but your student registration is still awaiting chapter administrator approval.");
      }
      if (profile.status === "rejected") {
        await supabase.auth.signOut();
        throw new Error("Your student application was not approved. Please contact a chapter administrator for guidance.");
      }
      if (profile.status === "suspended") {
        await supabase.auth.signOut();
        throw new Error("This student account is suspended. Please contact a chapter administrator.");
      }
      router.replace("/student"); router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in right now.");
      setLoading(false);
    }
  }

  return <main className="auth-shell"><section className="auth-card">
    <Link href="/" className="auth-back">← Back to NIMechE-NSF</Link>
    <div className="auth-mark auth-logo"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>
    <p className="auth-eyebrow">MEMBER & ADMIN PORTAL</p><h1>Welcome <em>back.</em></h1>
    <p className="auth-intro">Sign in securely to access your NIMechE-NSF account and chapter services.</p>
    <form onSubmit={handleSubmit} className="auth-form">
      <label htmlFor="login-email">Email address</label><div className="auth-input"><Mail size={18}/><input id="login-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <div className="auth-password-label"><label htmlFor="login-password">Password</label><Link href="/forgot-password">Forgot password?</Link></div>
      <div className="auth-input"><LockKeyhole size={18}/><input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword(v=>!v)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={loading}>{loading ? "Signing you in..." : "Sign in"} <ArrowRight size={17}/></button>
    </form>
    <p className="auth-foot">Need a student account? <Link href="/register">Register here</Link></p>
    <p className="auth-secure">Protected by Supabase authentication</p>
  </section></main>;
}