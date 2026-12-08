import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Camera, CheckCircle2,
  ChevronRight, CircleHelp, FileText, GraduationCap, Images, Info, Mail,
  MessageCircle, Newspaper, ShieldCheck, Users, Wallet, Wrench, Cog,
  Megaphone, UserRound, ClipboardList, ExternalLink
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type PageCard = {
  number?: string;
  tag?: string;
  title: string;
  description: string;
  href?: string;
  icon: LucideIcon;
  tone?: "mint" | "peach" | "lilac" | "yellow";
  action?: string;
  imageUrl?: string | null;
};

export type PageConfig = {
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  note?: string;
  noteHtml?: string;
  noteTitle?: string;
  cards?: PageCard[];
  sectionTitle?: string;
  sectionText?: string;
  cta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
};

const tones = ["mint", "peach", "lilac", "yellow"] as const;

export function InnerPage({ config }: { config: PageConfig }) {
  const cards = config.cards ?? [];
  const hasNoteContent = Boolean(config.note || config.noteHtml);
  return (
    <main className="inner-page">
      <header className="site-header">
        <div className="container nav-inner">
          <Link href="/" className="brand" aria-label="NIMechE-NSF home">
            <Image src="/images/nimeche-logo.png" alt="" width={48} height={48} className="brand-logo" />
            <span className="brand-copy"><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            <Link href="/academics">Academics</Link><Link href="/lecturers">Lecturers</Link><Link href="/stories">Stories</Link><Link href="/events">Events</Link><Link href="/about">The chapter</Link>
          </nav>
          <div className="nav-actions"><Link href="/login" className="login-link">Student login</Link><Link href="/student/payments" className="button button-orange button-small">Pay dues <ArrowUpRight size={15}/></Link></div>
          <details className="mobile-nav"><summary aria-label="Open navigation">☰</summary><nav><Link href="/academics">Academics</Link><Link href="/lecturers">Lecturers</Link><Link href="/stories">Stories</Link><Link href="/events">Events</Link><Link href="/about">The chapter</Link><Link href="/login">Student login</Link></nav></details>
        </div>
      </header>

      <section className="inner-hero">
        <div className="inner-hero-orbit" aria-hidden="true"><Cog /></div>
        <div className="container inner-hero-content">
          <div className="inner-breadcrumb"><Link href="/">HOME</Link><ChevronRight size={12}/><span>{config.eyebrow}</span></div>
          {config.eyebrow === "STUDENT PORTAL" && <div className="register-emblem"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>}
          <span className="eyebrow eyebrow-orange">{config.eyebrow}</span>
          <h1>{config.title} <em>{config.accent}</em></h1>
          <p>{config.intro}</p>
          <div className="inner-hero-actions">
            {config.cta && <Link href={config.cta.href} className="button button-orange">{config.cta.label}<ArrowRight size={16}/></Link>}
            {config.secondaryCta && <Link href={config.secondaryCta.href} className="inner-text-link">{config.secondaryCta.label}<ArrowUpRight size={16}/></Link>}
          </div>
        </div>
        <span className="inner-hero-stamp">NIMECH E / UNIJOS <b>✳</b></span>
      </section>

      <section className="inner-content">
        <div className="container">
          {hasNoteContent && <div className="inner-note"><Info size={21}/><div><strong>{config.noteTitle ?? "A quick note"}</strong>{config.noteHtml ? <div className="rich-content-body" dangerouslySetInnerHTML={{__html:config.noteHtml}}/> : <p>{config.note}</p>}</div></div>}
          {config.sectionTitle && <div className="inner-section-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2>{config.sectionTitle}</h2>{config.sectionText && <p>{config.sectionText}</p>}</div><span className="inner-heading-spark">✳</span></div>}
          {cards.length > 0 && <div className="inner-card-grid">{cards.map((card, index) => {
            const Icon = card.icon;
            const content = <>{card.imageUrl && <div className="inner-card-image"><img src={card.imageUrl} alt={card.title + " cover"} loading="lazy" /></div>}<div className="inner-card-top"><span className="inner-card-icon"><Icon size={23}/></span><span className="inner-card-number">{card.number ?? String(index + 1).padStart(2,"0")}</span></div>{card.tag && <span className="feature-tag">{card.tag}</span>}<h3>{card.title}</h3><p>{card.description}</p>{card.href && <span className="card-arrow">{card.action ?? "Explore"} <ArrowUpRight size={16}/></span>}</>;
            return card.href ? <Link href={card.href} className={`inner-card feature-${card.tone ?? tones[index % tones.length]}`} key={card.title}>{content}</Link> : <article className={`inner-card feature-${card.tone ?? tones[index % tones.length]}`} key={card.title}>{content}</article>;
          })}</div>}
          {!cards.length && !hasNoteContent && <div className="inner-empty"><span>✳</span><h3>Good things are taking shape.</h3><p>We are preparing this corner of the NIMechE-NSF community. Check back soon.</p></div>}
          <div className="inner-bottom-cta"><div><span className="eyebrow eyebrow-orange">STAY IN THE LOOP</span><h2>Keep your<br/><em>community close.</em></h2><p>Head back to the homepage to explore everything happening around the chapter.</p></div><Link href="/" className="button button-orange">Back to home <ArrowRight size={16}/></Link></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand"><Link href="/" className="brand brand-footer"><Image src="/images/nimeche-logo.png" alt="" width={58} height={58} className="brand-logo" /><span className="brand-copy"><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span></Link><span>Engineering minds. Building tomorrow.</span><p>A student community with ideas, energy and room to grow.</p></div>
          <div><h4>Explore</h4><Link href="/academics">Academics</Link><Link href="/lecturers">Lecturers</Link><Link href="/articles">Journal</Link><Link href="/events">Events</Link></div>
          <div><h4>Student services</h4><Link href="/student/payments">Pay departmental dues</Link><Link href="/login">Student login</Link><Link href="/register">Register</Link><Link href="/stories">Share your story</Link></div>
          <div><h4>Community</h4><Link href="/announcements">Announcements</Link><Link href="/gallery">Gallery</Link><Link href="/executives">Executive council</Link><Link href="/contact">Contact us</Link></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} NIMechE-NSF University of Jos Chapter.</span><span>Made with curiosity in Jos. ✳</span></div>
      </footer>
    </main>
  );
}
