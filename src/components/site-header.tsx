"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu, Moon, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase";

const navigation = [
  { label: "The chapter", href: "/about" },
  { label: "Executives", href: "/executives" },
  { label: "Academics", href: "/academics" },
  { label: "Project Wall", href: "/projects" },
  { label: "Journal", href: "/articles" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
];

type AccountState =
  | "checking"
  | "signed-out"
  | "student"
  | "executive"
  | "pending"
  | "rejected"
  | "suspended"
  | "registration"
  | "unavailable";

export function SiteHeader() {
  const [accountState, setAccountState] = useState<AccountState>("checking");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("nimeche-theme");
    const preferred = saved === "dark" || saved === "light" ? saved : "light";
    setTheme(preferred);
    document.documentElement.dataset.theme = preferred;
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("nimeche-theme", next);
  }

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let latestRequest = 0;

    async function syncAccount(userId: string | null) {
      const requestId = ++latestRequest;

      if (!userId) {
        if (active) setAccountState("signed-out");
        return;
      }

      if (active) setAccountState("checking");

      try {
        const [adminResult, profileResult] = await Promise.all([
          supabase
            .from("chapter_admins")
            .select("role")
            .eq("user_id", userId)
            .eq("is_active", true)
            .maybeSingle(),
          supabase
            .from("profiles")
            .select("status")
            .eq("id", userId)
            .maybeSingle(),
        ]);

        if (!active || requestId !== latestRequest) return;

        if (adminResult.error || profileResult.error) {
          setAccountState("unavailable");
          return;
        }

        if (adminResult.data) {
          setAccountState("executive");
          return;
        }

        switch (profileResult.data?.status) {
          case "active":
            setAccountState("student");
            break;
          case "pending_verification":
            setAccountState("pending");
            break;
          case "rejected":
            setAccountState("rejected");
            break;
          case "suspended":
            setAccountState("suspended");
            break;
          default:
            setAccountState("registration");
        }
      } catch {
        if (active && requestId === latestRequest) {
          setAccountState("unavailable");
        }
      }
    }

    // Keep the auth callback synchronous. Defer database lookups until after
    // Supabase has finished dispatching the auth event.
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED"
      ) {
        window.setTimeout(() => {
          if (active) void syncAccount(session?.user.id ?? null);
        }, 0);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const accountLink = (() => {
    switch (accountState) {
      case "checking":
        return <span className="login-link" aria-live="polite">Checking account…</span>;
      case "student":
        return <Link href="/student" className="login-link">My student portal</Link>;
      case "executive":
        return <Link href="/admin" className="login-link">Executive workspace</Link>;
      case "pending":
        return <Link href="/login?status=pending" className="login-link">Membership pending</Link>;
      case "rejected":
        return <Link href="/login?status=rejected" className="login-link">Application update</Link>;
      case "suspended":
        return <Link href="/login?status=suspended" className="login-link">Account suspended</Link>;
      case "registration":
        return <Link href="/register" className="login-link">Complete registration</Link>;
      case "unavailable":
        return <span className="login-link" aria-live="polite">Account status unavailable</span>;
      default:
        return <Link href="/login" className="login-link">Student login</Link>;
    }
  })();

  const mobileAccountLink = (() => {
    switch (accountState) {
      case "checking":
        return <span aria-live="polite">Checking account…</span>;
      case "student":
        return <Link href="/student">My student portal</Link>;
      case "executive":
        return <Link href="/admin">Executive workspace</Link>;
      case "pending":
        return <Link href="/login?status=pending">Membership pending</Link>;
      case "rejected":
        return <Link href="/login?status=rejected">Application update</Link>;
      case "suspended":
        return <Link href="/login?status=suspended">Account suspended</Link>;
      case "registration":
        return <Link href="/register">Complete registration</Link>;
      case "unavailable":
        return <span aria-live="polite">Account status unavailable</span>;
      default:
        return <Link href="/login">Student login</Link>;
    }
  })();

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
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
            {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
          <Link href="/student/payments" className="button button-orange button-small">Pay dues <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <details className="mobile-nav">
          <summary aria-label="Open site navigation"><Menu size={21} aria-hidden="true" /><span>Menu</span></summary>
          <nav aria-label="Mobile navigation">
            <button type="button" className="theme-toggle mobile-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
              <span>Switch to {theme === "dark" ? "light" : "dark"} mode</span>
            </button>
            {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
            {mobileAccountLink}
            <Link href="/student/payments">Pay dues</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
