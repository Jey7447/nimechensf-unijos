"use client";
import { FormEvent,useState } from "react";
import Link from "next/link";
import { ArrowRight,Mail } from "lucide-react";
import { createClient } from "@/lib/supabase";
export default function ForgotPasswordPage(){
 const [email,setEmail]=useState("jessebriska2@gmail.com");const [loading,setLoading]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setError("");setMessage("");try{const supabase=createClient();const redirectTo=`${window.location.origin}/auth/callback?next=/auth/reset-password`;const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo});if(error)throw error;setMessage("If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.");}catch(err){setError(err instanceof Error?err.message:"Unable to send the reset email.");}finally{setLoading(false);}}
 return <main className="auth-shell"><section className="auth-card"><Link href="/login" className="auth-back">← Back to sign in</Link><div className="auth-logo"><img src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem"/></div><p className="auth-eyebrow">ACCOUNT RECOVERY</p><h1>Reset your <em>password.</em></h1><p className="auth-intro">Enter your administrator email address. We'll send you a secure link to choose a new password.</p><form onSubmit={submit} className="auth-form"><label>Email address</label><div className="auth-input"><Mail size={18}/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></div>{error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-success" role="status">{message}</p>}<button className="auth-submit" disabled={loading}>{loading?"Sending…":"Send reset link"} <ArrowRight size={17}/></button></form><p className="auth-secure">Protected by Supabase authentication</p></section></main>;
}
