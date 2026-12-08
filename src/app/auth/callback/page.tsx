"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your invitation…");

  useEffect(() => {
    let active = true;
    async function finishAuthentication() {
      try {
        const supabase = createClient();
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const type = params.get("type");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && (type === "invite" || type === "email" || type === "recovery")) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) throw error;
        }
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) throw error ?? new Error("The invitation could not be verified. Please request a fresh link.");
        if (active) {
          if (type === "recovery" || params.get("next") === "/auth/reset-password") {
            setMessage("Recovery link verified. Choose your new password…");
            router.replace("/auth/reset-password");
          } else {
            setMessage("Email verified. Taking you to your chapter workspace…");
            router.replace("/admin");
          }
        }
      } catch (err) {
        if (active) setMessage(err instanceof Error ? err.message : "We couldn't complete sign-in. Please return to the login page.");
      }
    }
    void finishAuthentication();
    return () => { active = false; };
  }, [router]);

  return <main className="admin-loading"><div className="admin-spinner"/><h1 style={{color:"var(--green)",fontFamily:"Space Grotesk"}}>NIMechE-NSF</h1><p>{message}</p><Link href="/login" style={{color:"var(--orange)",fontWeight:700,fontSize:12}}>Continue to sign in</Link></main>;
}
