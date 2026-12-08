import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronRight,
  Menu, MessageCircle, Newspaper, Wallet, Users, Cog,
  Megaphone, Sparkles, Wrench, MoveUpRight, Quote, Star
} from "lucide-react";

const navigation = [
  { label: "Academics", href: "/academics" },
  { label: "Lecturers", href: "/lecturers" },
  { label: "Stories", href: "/stories" },
  { label: "Journal", href: "/articles" },
  { label: "Events", href: "/events" },
  { label: "The chapter", href: "/about" },
];

const features = [
  { icon: BookOpen, title: "The academic plug", description: "Course outlines, level-by-level materials and the resources that make tough weeks a little easier.", href: "/academics", number: "01", tag: "STUDY SMART", tone: "mint" },
  { icon: Wallet, title: "Dues, sorted.", description: "Register, pay your sessional dues securely and keep your receipts close.", href: "/student/payments", number: "02", tag: "STUDENT LIFE", tone: "peach" },
  { icon: Newspaper, title: "The MechE Journal", description: "Fresh ideas, engineering explainers, career notes and voices from around the department.", href: "/articles", number: "03", tag: "GOOD READS", tone: "lilac" },
  { icon: MessageCircle, title: "MechE Voices", description: "Tiny wins, big lessons, funny field notes. Your story belongs in the mix.", href: "/stories", number: "04", tag: "YOUR SPACE", tone: "yellow" },
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className={footer ? "brand brand-footer" : "brand"} aria-label="NIMechE-NSF home">
      <Image src="/images/nimeche-logo.png" alt="NIMechE-NSF official emblem" width={footer ? 58 : 48} height={footer ? 58 : 48} priority={!footer} className="brand-logo" />
      <span className="brand-copy"><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span>
    </Link>
  );
}

function DoodleGear({ className = "" }: { className?: string }) {
  return <span className={`doodle-gear ${className}`} aria-hidden="true"><Cog /></span>;
}

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="container nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
          </nav>
          <div className="nav-actions">
            <Link href="/login" className="login-link">Student login</Link>
            <Link href="/student/payments" className="button button-orange button-small">Pay dues <ArrowUpRight size={16} /></Link>
          </div>
          <details className="mobile-nav">
            <summary aria-label="Open navigation"><Menu size={25} /></summary>
            <nav aria-label="Mobile navigation">
              {navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}
              <Link href="/login">Student login</Link><Link href="/student/payments">Pay dues</Link>
            </nav>
          </details>
        </div>
      </header>

      <section className="hero">
        <DoodleGear className="gear-one" /><DoodleGear className="gear-two" />
        <div className="hero-spark hero-spark-one">✳</div><div className="hero-spark hero-spark-two">✳</div>
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="hero-kicker"><span className="status-dot" /> THE ENGINEERING COMMUNITY, WITH A HUMAN SIDE</div>
            <h1>Big ideas.<br /><span>Greasy hands.</span><br />Good people.</h1>
            <p>Welcome to the NIMechE-NSF University of Jos Chapter. Your corner of campus for learning, making, meeting people and figuring out what comes next.</p>
            <div className="hero-actions">
              <Link href="/about" className="button button-orange">Come on in <ArrowRight size={17} /></Link>
              <Link href="/register" className="button button-outline">Student portal <MoveUpRight size={16} /></Link>
            </div>
            <div className="hero-note"><span className="note-star">✳</span><span>Built by students.<br /><strong>Powered by curiosity.</strong></span></div>
          </div>
          <div className="hero-visual">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-logo-frame">
              <div className="hero-logo-ring"><Image src="/images/nimeche-logo.png" alt="Official NIMechE-NSF emblem" width={250} height={250} priority /></div>
            </div>
            <div className="hero-sticker sticker-top"><Sparkles size={17} /> BUILT DIFFERENT</div>
            <div className="hero-sticker sticker-bottom"><Wrench size={17} /><span>MECHANICAL<br />ENGINEERING</span></div>
            <span className="hero-visual-note">UNIVERSITY OF JOS · NIGERIA</span>
          </div>
        </div>
        <div className="hero-bottom"><div className="container hero-bottom-inner"><span>LEARN LOUDLY</span><span>MAKE THINGS</span><span>FIND YOUR PEOPLE</span><span>REPEAT <span className="orange-dot">✳</span></span></div></div>
      </section>

      <div className="ticker" aria-label="Community values"><div className="ticker-track"><span>ENGINEERING IS A TEAM SPORT</span><b>✳</b><span>IDEAS IN MOTION</span><b>✳</b><span>FROM LECTURE HALL TO WORKSHOP</span><b>✳</b><span>MADE IN UNIJOS</span><b>✳</b><span>ENGINEERING IS A TEAM SPORT</span><b>✳</b><span>IDEAS IN MOTION</span><b>✳</b></div></div>

      <section className="section intro-section">
        <div className="container">
          <div className="section-heading playful-heading">
            <div><span className="eyebrow">01 / YOUR DEPARTMENT, OFF THE CLOCK TOO</span><h2>Find your <span>people.</span><br />Find your thing.</h2><p>Coursework is part of the story. The friendships, late-night breakthroughs, workshops and wild ideas are part of it too.</p></div>
            <div className="heading-doodle"><span>GOOD<br />ENERGY<br /><b>ONLY ↗</b></span><Star size={26} /></div>
          </div>
          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return <Link href={feature.href} className={`feature-card feature-${feature.tone}`} key={feature.number}>
                <div className="feature-top"><span className="feature-icon"><Icon size={23} /></span><span className="feature-number">{feature.number}</span></div>
                <span className="feature-tag">{feature.tag}</span><h3>{feature.title}</h3><p>{feature.description}</p>
                <span className="card-arrow">Take a look <ArrowUpRight size={17} /></span>
                <span className="feature-scribble" aria-hidden="true">✳</span>
              </Link>;
            })}
          </div>
        </div>
      </section>

      <section className="section announcement-section">
        <div className="container announcement-grid">
          <div className="announcement-intro"><span className="eyebrow eyebrow-orange">02 / THE NOTICEBOARD</span><h2>Heard it<br />here <span>first.</span></h2><p>Deadlines, department news, opportunities and notes from your executive council. The important stuff, without the corridor hunt.</p><Link href="/announcements" className="text-link">All updates <ArrowUpRight size={17} /></Link><span className="notice-doodle">PIN<br />THIS!</span></div>
          <div className="announcement-stack">
            <div className="announcement-label"><Megaphone size={18} /> LATEST FROM THE CHAPTER <span>LIVE BOARD</span></div>
            <div className="announcement-placeholder"><div className="announcement-icon"><Megaphone size={25} /></div><div><strong>The noticeboard is getting ready.</strong><p>Official announcements and messages from the executives will land here.</p></div><Link href="/announcements" aria-label="View announcements"><ChevronRight /></Link></div>
            <div className="announcement-footnote">A LITTLE ORGANISATION NEVER HURT ANY ENGINEER. <span>✳</span></div>
          </div>
        </div>
      </section>

      <section className="section events-section">
        <div className="container">
          <div className="section-heading"><div><span className="eyebrow">03 / OUT OF THE CLASSROOM</span><h2>Put it on<br /><span>the calendar.</span></h2><p>Workshops, hangouts, seminars, competitions and the moments that make campus feel like a community.</p></div><Link href="/events" className="text-link">All events <ArrowUpRight size={17} /></Link></div>
          <div className="event-board">
            <div className="event-board-note"><CalendarDays size={27} /><span>YOUR NEXT<br />GOOD PLAN</span></div>
            <div className="empty-feature"><span className="event-sticker">SAVE THE DATE</span><div className="event-sun">✳</div><h3>Something is brewing.</h3><p>Upcoming association events will pop up here. Keep an eye out.</p><Link href="/events" className="text-link">Explore events <ArrowRight size={16} /></Link></div>
            <span className="event-board-caption">SHOW UP. JOIN IN. MAKE A MEMORY.</span>
          </div>
        </div>
      </section>

      <section className="section journal-section">
        <div className="container">
          <div className="section-heading"><div><span className="eyebrow">04 / THE THINKING CORNER</span><h2>Fresh off <span>the press.</span></h2><p>Ideas, explainers, student perspectives and engineering stories worth passing around.</p></div><Link href="/articles" className="text-link">Read the journal <ArrowUpRight size={17} /></Link></div>
          <div className="journal-placeholder">
            <div className="journal-art"><div className="journal-art-top"><span>VOL. 01</span><span>UNIJOS / MECH</span></div><Cog size={115} strokeWidth={0.8} /><span className="journal-art-title">THINK. MAKE.<br />RETHINK.</span><div className="journal-art-bottom">THE MECHANICAL MINDSET <span>✳</span></div></div>
            <div className="journal-copy"><span className="eyebrow eyebrow-orange">WEEKLY PUBLICATIONS · IDEAS WITH CURIOSITY</span><h3>Not just nuts<br />and bolts.</h3><p>From the workshop floor to the future of engineering, this is a space for sharp thinking and stories from our corner of the world.</p><Link href="/articles" className="text-link">Get into it <ArrowRight size={17} /></Link><span className="journal-scribble">READ<br />THIS ↗</span></div>
          </div>
        </div>
      </section>

      <section className="section voices-section">
        <div className="container voices-grid">
          <div className="voices-copy"><span className="eyebrow eyebrow-orange">05 / NO GATEKEEPING</span><h2>Pass the mic.<br /><span>Tell your story.</span></h2><p>First workshop nerves. A project that finally worked. A lecturer quote you will never forget. Share a short story, anonymously or with your name. The team reviews submissions before they go live.</p><Link href="/stories" className="button button-orange">Explore MechE Voices <ArrowRight size={17} /></Link></div>
          <div className="voices-art"><div className="voice-paper"><Quote size={34} /><span>THIS ONE<br />IS YOURS.</span><small>STUDENT STORIES / UNIJOS</small></div><div className="voice-burst">YOUR<br />VOICE<br />MATTERS!</div><div className="voice-caption">REAL PEOPLE. REAL EXPERIENCES. OUR DEPARTMENT.</div></div>
        </div>
      </section>

      <section className="section president-section">
        <div className="container president-grid">
          <div className="president-image-placeholder"><Users size={58} /><span>YOUR EXECUTIVE COUNCIL</span><small>PORTRAITS COMING SOON</small></div>
          <div className="president-copy"><span className="eyebrow">06 / FROM THE EXECUTIVE DESK</span><h2>A chapter is only as strong as its <span>people.</span></h2><p>Meet the students working behind the scenes, hear directly from the president and keep up with what your executives are building.</p><Link href="/executives" className="text-link">Meet the people <ArrowUpRight size={17} /></Link></div>
        </div>
      </section>

      <section className="section community-section">
        <div className="community-doodle">✳</div><div className="container"><span className="eyebrow eyebrow-orange">YOUR PEOPLE ARE HERE</span><h2>Come curious.<br /><span>Leave connected.</span></h2><p>Whether you are finding your feet or already making waves, there is a place for you in this community.</p><Link href="/register" className="button button-orange">Step into the student portal <ArrowRight size={17} /></Link></div>
      </section>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand"><Brand footer /><span>Engineering minds. Building tomorrow.</span><p>A student community with ideas, energy and room to grow.</p></div>
          <div><h4>Explore</h4>{navigation.map((item) => <Link key={item.label} href={item.href}>{item.label}</Link>)}</div>
          <div><h4>Student services</h4><Link href="/academics">Academic resources</Link><Link href="/student/payments">Pay departmental dues</Link><Link href="/login">Student login</Link><Link href="/stories">Share your story</Link></div>
          <div><h4>Community</h4><Link href="/events">Events</Link><Link href="/gallery">Gallery</Link><Link href="/executives">Executive council</Link><Link href="/lecturers">Lecturers</Link><Link href="/contact">Contact us</Link></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} NIMechE-NSF University of Jos Chapter.</span><span>Made with curiosity in Jos. <span className="footer-star">✳</span></span></div>
      </footer>
    </main>
  );
}
