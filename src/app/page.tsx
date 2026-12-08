import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  Menu,
  MessageCircle,
  Newspaper,
  Wallet,
  Users,
  Cog,
  Megaphone,
  Camera,
} from "lucide-react";

const navigation = [
  { label: "Academics", href: "/academics" },
  { label: "Stories", href: "/stories" },
  { label: "Articles", href: "/articles" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
];

const features = [
  {
    icon: BookOpen,
    title: "Academic Hub",
    description: "Course outlines, learning materials and resources organised by level.",
    href: "/academics",
    number: "01",
  },
  {
    icon: Wallet,
    title: "Pay Departmental Dues",
    description: "Manage your sessional dues and access your payment receipts.",
    href: "/student/payments",
    number: "02",
  },
  {
    icon: Newspaper,
    title: "MechE Journal",
    description: "Engineering ideas, student perspectives and knowledge worth sharing.",
    href: "/articles",
    number: "03",
  },
  {
    icon: MessageCircle,
    title: "MechE Voices",
    description: "Share experiences and connect with fellow engineering students.",
    href: "/stories",
    number: "04",
  },
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className={footer ? "brand brand-footer" : "brand"} aria-label="NIMechE-NSF home">
      <Image
        src="/images/nimeche-logo.png"
        alt="NIMechE-NSF official emblem"
        width={footer ? 62 : 52}
        height={footer ? 62 : 52}
        priority={!footer}
        className="brand-logo"
        onError={() => undefined}
      />
      <span className="brand-copy">
        <strong>NIMechE-NSF</strong>
        <small>UNIVERSITY OF JOS CHAPTER</small>
      </span>
    </Link>
  );
}

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="container nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link key={item.label} href={item.href}>{item.label}</Link>
            ))}
          </nav>
          <div className="nav-actions">
            <Link href="/login" className="login-link">Student login</Link>
            <Link href="/student/payments" className="button button-orange button-small">
              Pay dues <ArrowUpRight size={16} />
            </Link>
          </div>
          <details className="mobile-nav">
            <summary aria-label="Open navigation"><Menu size={25} /></summary>
            <nav aria-label="Mobile navigation">
              {navigation.map((item) => (
                <Link key={item.label} href={item.href}>{item.label}</Link>
              ))}
              <Link href="/login">Student login</Link>
              <Link href="/student/payments">Pay dues</Link>
            </nav>
          </details>
        </div>
      </header>

      <section className="hero">
        <div className="gear-decoration gear-one" aria-hidden="true"><Cog /></div>
        <div className="gear-decoration gear-two" aria-hidden="true"><Cog /></div>
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="eyebrow eyebrow-light"><span className="status-dot" /> THE ENGINEERING COMMUNITY</div>
            <h1>Engineering is more than what we build. <span>It&apos;s who we become.</span></h1>
            <p>
              Your community for academic growth, innovation, opportunities and
              unforgettable experiences. Welcome to NIMechE-NSF, University of Jos.
            </p>
            <div className="hero-actions">
              <Link href="/about" className="button button-orange">Explore our community <ArrowRight size={17} /></Link>
              <Link href="/register" className="button button-outline">Join the student portal</Link>
            </div>
            <div className="hero-caption"><span>LEARN.</span><span>CONNECT.</span><span>INNOVATE.</span><span>BUILD.</span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-logo-frame">
              <div className="hero-logo-ring">
                <Image src="/images/nimeche-logo.png" alt="Official NIMechE-NSF emblem" width={230} height={230} priority />
              </div>
              <div className="hero-stamp"><GraduationCap size={21} /><span>MECHANICAL<br />ENGINEERING</span></div>
            </div>
            <span className="hero-visual-note">UNIVERSITY OF JOS · NIGERIA</span>
          </div>
        </div>
        <div className="hero-bottom">
          <div className="container hero-bottom-inner"><span>THE ENGINEERING COMMUNITY</span><span>UNIVERSITY OF JOS</span></div>
        </div>
      </section>

      <section className="section intro-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR DEPARTMENT. YOUR COMMUNITY.</span>
              <h2>Everything happening in MechE.</h2>
              <p>One place for everything that keeps our engineering community learning, growing and moving forward.</p>
            </div>
            <Link href="/about" className="text-link">Discover NIMechE <ArrowUpRight size={17} /></Link>
          </div>
          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link href={feature.href} className="feature-card" key={feature.number}>
                  <div className="feature-top">
                    <span className="feature-icon"><Icon size={24} /></span>
                    <span className="feature-number">{feature.number}</span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <span className="card-arrow">Explore <ArrowRight size={16} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section announcement-section">
        <div className="container announcement-grid">
          <div>
            <span className="eyebrow eyebrow-orange">STAY IN THE LOOP</span>
            <h2>What&apos;s happening?</h2>
            <p>Important information and updates from the association and its executives.</p>
          </div>
          <div className="announcement-placeholder">
            <Megaphone size={30} />
            <div><strong>Departmental updates will appear here.</strong><p>Official announcements, deadlines and messages from the executive council.</p></div>
            <Link href="/announcements" aria-label="View announcements"><ChevronRight /></Link>
          </div>
        </div>
      </section>

      <section className="section events-section">
        <div className="container">
          <div className="section-heading">
            <div><span className="eyebrow">MARK YOUR CALENDAR</span><h2>Things to look forward to.</h2><p>Workshops, seminars, departmental activities and opportunities to connect.</p></div>
            <Link href="/events" className="text-link">All events <ArrowUpRight size={17} /></Link>
          </div>
          <div className="empty-feature"><CalendarDays size={32} /><h3>Something exciting is coming.</h3><p>Upcoming association events will be published here.</p></div>
        </div>
      </section>

      <section className="section journal-section">
        <div className="container">
          <div className="section-heading">
            <div><span className="eyebrow">READ. LEARN. EXPLORE.</span><h2>The MechE Journal.</h2><p>Engineering ideas, student perspectives and knowledge from our community.</p></div>
            <Link href="/articles" className="text-link">Read articles <ArrowUpRight size={17} /></Link>
          </div>
          <div className="journal-placeholder">
            <div className="journal-art"><Cog size={92} strokeWidth={0.8} /><span>THE ENGINEERING MIND</span></div>
            <div className="journal-copy"><span className="eyebrow eyebrow-orange">WEEKLY PUBLICATIONS</span><h3>Ideas that move engineering forward.</h3><p>Read articles on engineering, student development, careers and the experiences that shape our profession.</p><Link href="/articles" className="text-link">Explore the journal <ArrowRight size={17} /></Link></div>
          </div>
        </div>
      </section>

      <section className="section voices-section">
        <div className="container voices-grid">
          <div className="voices-copy">
            <span className="eyebrow eyebrow-orange">THE COMMUNITY SPEAKS</span>
            <h2>Every engineer has a story.</h2>
            <p>The memorable moments, lessons, challenges, achievements and experiences that make our departmental community special.</p>
            <Link href="/stories" className="button button-orange">Explore MechE Voices <ArrowRight size={17} /></Link>
          </div>
          <div className="voices-art">
            <div className="voice-circle"><MessageCircle size={48} /><span>YOUR VOICE<br />MATTERS.</span></div>
            <div className="voice-caption">SHARE AN EXPERIENCE. INSPIRE SOMEONE.</div>
          </div>
        </div>
      </section>

      <section className="section president-section">
        <div className="container president-grid">
          <div className="president-image-placeholder"><Users size={65} /><span>PRESIDENTIAL PORTRAIT</span></div>
          <div className="president-copy">
            <span className="eyebrow">A MESSAGE FROM THE PRESIDENT</span>
            <h2>Leading together. Building together.</h2>
            <p>A dedicated space for messages, priorities and updates from the association president.</p>
            <span className="coming-soon">MESSAGE COMING SOON</span>
          </div>
        </div>
      </section>

      <section className="section community-section">
        <div className="container">
          <span className="eyebrow eyebrow-orange">BE PART OF SOMETHING BIGGER</span>
          <h2>Your engineering journey is better together.</h2>
          <p>Connect with fellow students, discover opportunities and stay involved in the NIMechE community.</p>
          <Link href="/register" className="button button-orange">Access student portal <ArrowRight size={17} /></Link>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Brand footer />
            <span>Engineering minds. Building tomorrow.</span>
          </div>
          <div><h4>Explore</h4>{navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}</div>
          <div><h4>Student services</h4><Link href="/academics">Academic resources</Link><Link href="/student/payments">Pay departmental dues</Link><Link href="/login">Student login</Link><Link href="/stories">Share your story</Link></div>
          <div><h4>Community</h4><Link href="/events">Events</Link><Link href="/gallery">Gallery</Link><Link href="/executives">Executive council</Link><Link href="/contact">Contact us</Link></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} NIMechE-NSF University of Jos Chapter.</span><span>Built for the engineering community.</span></div>
      </footer>
    </main>
  );
}
