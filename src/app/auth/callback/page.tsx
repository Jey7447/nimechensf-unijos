"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your email…");

  useEffect(() => {
    let active = true;

    async function finishAuthentication() {
      try {
        // Capture the fragment before Supabase's automatic URL detection can
        // clean it from the address bar.
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const hasImplicitTokens = Boolean(
          hashParams.get("access_token") && hashParams.get("refresh_token")
        );
        const type = params.get("type") ?? hashParams.get("type");
        const supabase = createClient();

        if (!code && !tokenHash && !hasImplicitTokens) {
          throw new Error(
            "This verification link is incomplete or has expired. Please request a fresh confirmation email."
          );
        }

        // PKCE and token-hash links are exchanged explicitly. Supabase's
        // implicit flow is handled by detectSessionInUrl during client
        // initialization, so it may already have established a session here.
        let exchangeError: Error | null = null;
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) exchangeError = error;
        } else if (
          tokenHash &&
          (type === "signup" || type === "invite" || type === "email" || type === "recovery")
        ) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) exchangeError = error;
        }

        // Do not let an unrelated pre-existing session turn a failed
        // PKCE/token-hash exchange into a false success. The implicit flow is
        // different: Supabase has already consumed its fragment into this
        // browser session during client initialization.
        if (exchangeError && !hasImplicitTokens) throw exchangeError;

        // Trust only a server-confirmed user with email_confirmed_at.
        const { data, error: userError } = await supabase.auth.getUser();
        if (userError || !data.user) {
          throw exchangeError ?? userError ?? new Error(
            "This verification link is incomplete or has expired. Please request a fresh confirmation email."
          );
        }
        if (!data.user.email_confirmed_at && type !== "recovery") {
          throw exchangeError ?? new Error(
            "Your email has not been confirmed yet. Please request a fresh confirmation email and open it in the same browser."
          );
        }

        if (type === "recovery" || params.get("next") === "/auth/reset-password") {
          if (active) {
            setMessage("Recovery link verified. Choose your new password…");
            router.replace("/auth/reset-password");
          }
          return;
        }

        const { data: admin } = await supabase
          .from("chapter_admins")
          .select("role")
          .eq("user_id", data.user.id)
          .eq("is_active", true)
          .maybeSingle();

        if (admin) {
          if (active) {
            setMessage("Email verified. Opening your chapter workspace…");
            router.replace("/admin");
          }
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("status")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profileError) throw profileError;
        if (!profile) {
          throw new Error("Your email is verified, but we couldn't find your student record. Please contact a chapter administrator.");
        }

        if (active && profile.status === "active") {
          router.replace("/login?status=verified");
        } else if (active && profile.status === "pending_verification") {
          router.replace("/login?status=pending");
        } else if (active && profile.status === "rejected") {
          await supabase.auth.signOut();
          router.replace("/login?status=rejected");
        } else if (active) {
          setMessage("This student account is currently suspended. Please contact a chapter administrator.");
          await supabase.auth.signOut();
          router.replace("/login?status=suspended");
        }
      } catch (err) {
        if (active) {
          setMessage(err instanceof Error ? err.message : "We couldn't complete verification. Please return to the login page.");
        }
      }
    }

    void finishAuthentication();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="admin-loading">
      <div className="admin-spinner" />
      <h1 style={{ color: "var(--green)", fontFamily: "Space Grotesk" }}>NIMechE-NSF</h1>
      <p>{message}</p>
      <Link href="/login" style={{ color: "var(--orange)", fontWeight: 700, fontSize: 12 }}>
        Continue to sign in
      </Link>
    </main>
  );
}
