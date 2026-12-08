import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";

const navigation = [
  { label: "Academics", href: "/academics" },
  { label: "Lecturers", href: "/lecturers" },
  { label: "Stories", href: "/stories" },
  { label: "Journal", href: "/articles" },
  { label: "Events", href: "/events" },
  { label: "The chapter", href: "/about" },
];

export function SiteHeader() {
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
          <Link href="/login" className="login-link">Student login</Link>
          <Link href="/student/payments" className="button button-orange button-small">Pay dues <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <details className="mobile-nav">
          <summary aria-label="Open site navigation"><Menu size={25} aria-hidden="true" /></summary>
          <nav aria-label="Mobile navigation">
            {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
            <Link href="/login">Student login</Link>
            <Link href="/student/payments">Pay dues</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
