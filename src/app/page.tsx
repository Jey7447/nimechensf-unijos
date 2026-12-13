import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Cog, GraduationCap,
  MessageCircle, Newspaper, Sparkles, Users, Wrench, MoveUpRight, Star
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import {
  LiveAnnouncementStack,
  LiveEventBoard,
  LiveJournalPreview,
  LiveChapterMoments,
} from "@/components/live-home-content";

const pathways = [
  {
    number: "01",
    icon: GraduationCap,
    tag: "LEARN SMARTER",
    title: "The academic plug",
    text: "Course materials, academic guidance and useful resources for every stage of the journey.",
    href: "/academics",
    action: "Explore academics",
    tone: "mint",
  },
  {
    number: "02",
    icon: Wrench,
    tag: "MAKE IT REAL",
    title: "The Project Wall",
    text: "See what fellow students are designing, building, testing and improving.",
    href: "/projects",
    action: "Explore student projects",
    tone: "peach",
  },
  {
    number: "03",
    icon: CalendarDays,
    tag: "GET INVOLVED",
    title: "Chapter life",
    text: "Find workshops, visits, seminars and the moments that bring our people together.",
    href: "/events",
    action: "See what's on",
    tone: "lilac",
  },
  {
    number: "04",
    icon: MessageCircle,
    tag: "YOUR SPACE",
    title: "MechE Voices",
    text: "Share the lessons, small wins and experiences that make your engineering story yours.",
    href: "/stories",
    action: "Read the stories",
    tone: "yellow",
  },
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className={footer ? "brand brand-footer" : "brand"} aria-label="NIMechE-NSF home">
      <Image
        src="/images/nimeche-logo.png"
        alt="NIMechE-NSF official emblem"
        width={footer ? 58 : 48}
        height={footer ? 58 : 48}
        priority={!footer}
        className="brand-logo"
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
    <main id="main-content">
      <style jsx global>{`
        .hero-tagline { isolation: isolate; }
        .hero-tagline-lead { display: inline-block; text-wrap: nowrap; }
        .hero-tagline-finish { position: relative; display: inline-block; padding-bottom: .12em; color: #ffad70; text-shadow: 0 5px 24px rgba(255, 173, 112, .13); }
        .hero-tagline-finish::after { content: ""; position: absolute; left: 2px; bottom: 0; width: 0; height: 4px; border-radius: 99px; background: linear-gradient(90deg, #f36b21, #ffd09b); animation: tagline-draw .9s .35s cubic-bezier(.2,.75,.25,1) forwards; }
        @keyframes tagline-draw { to { width: min(94%, 470px); } }
        @media (prefers-reduced-motion: reduce) { .hero-tagline-finish::after { animation: none; width: min(94%, 470px); } }
        .chapter-moments-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
        .chapter-moment-card { position: relative; display: block; min-width: 0; height: clamp(330px, 42vw, 470px); overflow: hidden; border-radius: 20px; isolation: isolate; background: #d8dfd4; }
        .chapter-moment-card > img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; object-fit: cover; object-position: center; transform: scale(1.015); }
        .chapter-moment-card > img.chapter-moment-image-rotated { left: 50%; top: 50%; right: auto; bottom: auto; width: 100%; height: 100%; inset: auto; object-fit: cover; transform: translate(-50%, -50%) rotate(var(--moment-image-rotation, 90deg)) scale(1.34); }
        .chapter-moment-card:hover > img { transform: scale(1.055); transition: transform .45s ease; }
        .chapter-moment-card:hover > img.chapter-moment-image-rotated { transform: translate(-50%, -50%) rotate(var(--moment-image-rotation, 90deg)) scale(1.39); }
        .chapter-moment-shade { position: absolute; inset: 30% 0 0; background: linear-gradient(180deg, transparent 0%, rgba(5, 35, 20, .78) 100%); pointer-events: none; }
        .chapter-moment-copy { position: absolute; z-index: 2; left: 22px; right: 22px; bottom: 22px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; color: white; }
        .chapter-moment-copy small { color: #ffd09b; font-size: 10px; font-weight: 800; letter-spacing: 1.6px; }
        .chapter-moment-copy strong { font-family: "Space Grotesk", sans-serif; font-size: clamp(17px, 1.8vw, 22px); line-height: 1.2; }
        .chapter-moment-copy em { display: inline-flex; align-items: center; gap: 7px; color: #f4e8d7; font-size: 12px; font-style: normal; font-weight: 700; }
        @media (max-width: 760px) {
          .hero-tagline-lead { text-wrap: balance; }
          .chapter-moments-grid { grid-template-columns: 1fr; gap: 14px; }
          .chapter-moment-card { height: 330px; }
          .chapter-moment-copy { left: 17px; right: 17px; bottom: 18px; }
        }
        @media (min-width: 761px) and (max-width: 1000px) { .chapter-moment-card { height: 350px; } }
      `}</style>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <section className="hero">
        <Cog className="gear-decoration gear-one" aria-hidden="true" />
        <Cog className="gear-decoration gear-two" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="hero-kicker"><span className="status-dot" /> THE ENGINEERING COMMUNITY, WITH A HUMAN SIDE</div>
            <h1 className="hero-tagline"><span className="hero-tagline-lead">When it moves...</span><br /><span className="hero-tagline-finish">It&apos;s Mechanical</span></h1>
            <p>
              Welcome to the NIMechE-NSF University of Jos Chapter. Your corner of campus
              for learning, making, meeting people and figuring out what comes next.
            </p>
            <div className="hero-actions">
              <Link href="/about" className="button button-orange">Get to know us <ArrowRight size={17} /></Link>
              <Link href="/login" className="button button-outline">Student portal <MoveUpRight size={16} /></Link>
            </div>
            <div className="hero-caption">
              <span>LEARN LOUDLY</span><span>MAKE THINGS</span><span>FIND YOUR PEOPLE</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-logo-frame">
              <div className="hero-logo-ring">
                <Image src="/images/nimeche-logo.png" alt="Official NIMechE-NSF emblem" width={250} height={250} priority />
              </div>
            </div>
            <div className="hero-stamp"><Sparkles size={17} /><span>MADE IN UNIJOS<br />BUILT TOGETHER</span></div>
            <span className="hero-visual-note">MECHANICAL ENGINEERING · JOS, NIGERIA</span>
          </div>
        </div>
        <div className="hero-bottom">
          <div className="container hero-bottom-inner">
            <span>ENGINEERING IS A TEAM SPORT</span><span>✳ IDEAS IN MOTION</span>
            <span>FROM LECTURE HALL TO WORKSHOP</span><span>MADE IN UNIJOS</span>
          </div>
        </div>
      </section>

      <section className="section intro-section">
        <div className="container">
          <div className="section-heading playful-heading">
            <div>
              <span className="eyebrow">MORE THAN THE LECTURE HALL</span>
              <h2>Find your <span>people.</span><br />Find your thing.</h2>
              <p>
                Coursework is part of the story. The friendships, late-night breakthroughs,
                workshops and wild ideas are part of it too.
              </p>
            </div>
            <div className="heading-doodle"><span>GOOD<br />ENERGY<br /><b>ONLY ↗</b></span><Star size={26} /></div>
          </div>
          <div className="feature-grid">
            {pathways.map((item) => {
              const Icon = item.icon;
              return (
                <Link href={item.href} className={`feature-card feature-${item.tone}`} key={item.number}>
                  <div className="feature-top">
                    <span className="feature-icon"><Icon size={23} /></span>
                    <span className="feature-number">{item.number}</span>
                  </div>
                  <span className="feature-tag">{item.tag}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <span className="card-arrow">{item.action} <ArrowUpRight size={17} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section chapter-moments-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">01 / THE CHAPTER, IN MOTION</span>
              <h2>Good people.<br /><span>Real moments.</span></h2>
              <p>Industry visits, celebrations, workshops and milestones. A look at the people and experiences shaping our chapter.</p>
            </div>
            <Link href="/gallery" className="text-link">Explore the gallery <ArrowUpRight size={17} /></Link>
          </div>
          <LiveChapterMoments />
        </div>
      </section>

      <section className="section community-showcase">
        <div className="container community-showcase-grid">
          <div>
            <span className="home-eyebrow home-eyebrow-light">02 / IDEAS INTO ACTION</span>
            <h2>Curiosity is good.<br /><em>Building something is better.</em></h2>
            <p>
              Engineering gets exciting when ideas leave the page. Explore projects from
              fellow students, discover practical approaches and share what you are working on.
            </p>
            <Link href="/projects" className="button button-orange">Explore the Project Wall <ArrowRight size={17} /></Link>
          </div>
          <div className="community-showcase-art">
            <div className="showcase-orbit" />
            <div className="showcase-tool"><Wrench size={54} /><span>DESIGN · TEST · IMPROVE</span></div>
            <span className="showcase-note">STUDENT IDEAS<br />INTO REAL-WORLD WORK ↗</span>
          </div>
        </div>
      </section>

      <section className="section announcement-section">
        <div className="container announcement-grid">
          <div className="announcement-intro">
            <span className="eyebrow eyebrow-orange">03 / THE NOTICEBOARD</span>
            <h2>Know what&apos;s<br />going <span>on.</span></h2>
            <p>Deadlines, department news, opportunities and notes from your executive council. The important stuff, without the corridor hunt.</p>
            <Link href="/announcements" className="text-link">All updates <ArrowUpRight size={17} /></Link>
          </div>
          <LiveAnnouncementStack />
        </div>
      </section>

      <section className="section events-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">04 / OUT OF THE CLASSROOM</span>
              <h2>Make room for<br /><span>what&apos;s next.</span></h2>
              <p>Workshops, hangouts, seminars, competitions and the moments that make campus feel like a community.</p>
            </div>
            <Link href="/events" className="text-link">All events <ArrowUpRight size={17} /></Link>
          </div>
          <LiveEventBoard />
        </div>
      </section>

      <section className="section journal-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">05 / THE THINKING CORNER</span>
              <h2>Fresh ideas.<br /><span>Worth sharing.</span></h2>
              <p>Engineering explainers, career notes, student perspectives and stories worth passing around.</p>
            </div>
            <Link href="/articles" className="text-link">Read the journal <ArrowUpRight size={17} /></Link>
          </div>
          <LiveJournalPreview />
        </div>
      </section>

      <section className="section voices-section">
        <div className="container voices-grid">
          <div className="voices-copy">
            <span className="eyebrow eyebrow-orange">06 / NO GATEKEEPING</span>
            <h2>Pass the mic.<br /><span>Tell your story.</span></h2>
            <p>First workshop nerves. A project that finally worked. A lecturer quote you will never forget. Share a short story, anonymously or with your name. Submissions are reviewed before publication.</p>
            <Link href="/stories" className="button button-orange">Explore MechE Voices <ArrowRight size={17} /></Link>
          </div>
          <div className="voices-art">
            <div className="voice-paper"><MessageCircle size={34} /><span>THIS ONE<br />IS YOURS.</span><small>STUDENT STORIES / UNIJOS</small></div>
            <div className="voice-burst">YOUR<br />VOICE<br />MATTERS!</div>
            <div className="voice-caption">REAL PEOPLE. REAL EXPERIENCES. OUR DEPARTMENT.</div>
          </div>
        </div>
      </section>

      <section className="section president-section">
        <div className="container president-grid">
          <div className="president-image-placeholder"><Users size={58} /><span>YOUR EXECUTIVE COUNCIL</span><small>MEET THE PEOPLE SERVING THE CHAPTER</small></div>
          <div className="president-copy">
            <span className="eyebrow">07 / LEADERSHIP & SERVICE</span>
            <h2>A chapter is only as strong as its <span>people.</span></h2>
            <p>Meet the students working behind the scenes, learn about their responsibilities and keep up with what your executives are building.</p>
            <Link href="/executives" className="text-link">Meet the people <ArrowUpRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="section community-section">
        <div className="community-doodle">✳</div>
        <div className="container">
          <span className="eyebrow eyebrow-orange">YOUR PEOPLE ARE HERE</span>
          <h2>Come curious.<br /><span>Leave connected.</span></h2>
          <p>Whether you are finding your feet or already making waves, there is a place for you in this community.</p>
          <Link href="/register" className="button button-orange">Join the student community <ArrowRight size={17} /></Link>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Brand footer />
            <span>Engineering minds. Building tomorrow.</span>
            <p>A student community with ideas, energy and room to grow.</p>
          </div>
          <div><h4>Explore</h4><Link href="/about">The chapter</Link><Link href="/academics">Academics</Link><Link href="/projects">Project Wall</Link><Link href="/gallery">Gallery</Link></div>
          <div><h4>Student services</h4><Link href="/student/payments">Pay departmental dues</Link><Link href="/login">Student login</Link><Link href="/register">Join the chapter</Link></div>
          <div><h4>Community</h4><Link href="/events">Events</Link><Link href="/articles">MechE Journal</Link><Link href="/stories">MechE Voices</Link><Link href="/executives">Executive council</Link><Link href="/contact">Contact us</Link></div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} NIMechE-NSF University of Jos Chapter.</span>
          <span>Made with curiosity in Jos. <span className="footer-star">✳</span></span>
        </div>
      </footer>
    </main>
  );
}
