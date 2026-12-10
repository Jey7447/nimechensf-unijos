"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";
import { createClient } from "@/lib/supabase";

const navigation = [
  { label: "Academics", href: "/academics" },
  { label: "Lecturers", href: "/lecturers" },
  { label: "Stories", href: "/stories" },
  { label: "Journal", href: "/articles" },
  { label: "Events", href: "/events" },
  { label: "The chapter", href: "/about" },
];

export function SiteHeader() {
  const [portalHref, setPortalHref] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function syncPortal(userId: string | null) {
      if (!userId) {
        if (active) {
          setPortalHref(null);
          setCheckingSession(false);
        }
        return;
      }

      if (active) {
        setPortalHref("/student");
        setCheckingSession(false);
      }

      const { data: admin } = await supabase
        .from("chapter_admins")
        .select("role")
        .eq("user_id", userId)
        .eq("is_active", true)
        .maybeSingle();

      if (active && admin) setPortalHref("/admin");
    }

    void supabase.auth.getUser().then(({ data }) => {
      if (active) void syncPortal(data.user?.id ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "INITIAL_SESSION" || event === "USER_UPDATED") {
        void syncPortal(session?.user.id ?? null);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const portalLabel = portalHref === "/admin" ? "Executive workspace" : "My student portal";
  const accountLink = checkingSession
    ? <span className="login-link" aria-live="polite">Checking account…</span>
    : portalHref
      ? <Link href={portalHref} className="login-link">{portalLabel}</Link>
      : <Link href="/login" className="login-link">Student login</Link>;

  return (
    <header className="site-header">
      <div className="container nav-inner">
        <Link href="/" className="brand" aria-label="NIMechE-NSF home">
          <Image src="/images/nimeche-logo.png" alt="" width={48} height={48} priority className="brand-logo" />
          <span className="brand-copy"><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
        </nav>
        <div className="nav-actions">
          {accountLink}
          <Link href="/student/payments" className="button button-orange button-small">Pay dues <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <details className="mobile-nav">
          <summary aria-label="Open site navigation"><Menu size={25} aria-hidden="true" /></summary>
          <nav aria-label="Mobile navigation">
            {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
            {checkingSession ? <span>Checking account…</span> : portalHref ? <Link href={portalHref}>{portalLabel}</Link> : <Link href="/login">Student login</Link>}
            <Link href="/student/payments">Pay dues</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
