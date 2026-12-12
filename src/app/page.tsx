import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, GraduationCap, HardHat, Users, Wrench } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { LiveAnnouncementStack, LiveEventBoard, LiveJournalPreview, LiveChapterMoments } from "@/components/live-home-content";

const pathways = [
  { number: "01", icon: BookOpen, title: "Learn and grow", text: "Academic resources, course materials and people who can help you find your way.", href: "/academics", link: "Explore academics" },
  { number: "02", icon: Wrench, title: "Build and showcase", text: "Discover what fellow students are designing, making and putting into practice.", href: "/projects", link: "Visit the Project Wall" },
  { number: "03", icon: Users, title: "Connect and participate", text: "Meet the people, share experiences and take part in chapter life.", href: "/stories", link: "Read MechE Voices" },
  { number: "04", icon: CalendarDays, title: "Stay involved", text: "Keep up with events, announcements and opportunities around the chapter.", href: "/events", link: "See what's happening" },
];

function SectionIntro({ eyebrow, title, accent, text, href, link }: { eyebrow: string; title: string; accent?: string; text: string; href?: string; link?: string }) {
  return <div className="home-section-intro"><div><span className="home-eyebrow">{eyebrow}</span><h2>{title} {accent && <em>{accent}</em>}</h2><p>{text}</p></div>{href && link && <Link href={href} className="home-text-link">{link} <ArrowUpRight size={17}/></Link>}</div>;
}

export default function Home() {
  return (
    <main id="main-content" className="community-home">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />

      <section className="community-hero">
        <div className="community-hero-noise" aria-hidden="true"/>
        <div className="container community-hero-grid">
          <div className="community-hero-copy">
            <span className="community-kicker"><span/> NIMechE-NSF · UNIVERSITY OF JOS</span>
            <h1>Engineering minds.<br/><em>Building community.</em></h1>
            <p>Where ideas take shape, friendships grow and tomorrow's engineers find their people. Welcome to the NIMechE-NSF University of Jos Chapter.</p>
            <div className="community-hero-actions">
              <Link href="/about" className="button button-orange">Discover the chapter <ArrowRight size={17}/></Link>
              <Link href="/gallery" className="community-quiet-link">Explore student life <ArrowUpRight size={16}/></Link>
            </div>
            <div className="community-hero-foot"><span>LEARN TOGETHER</span><b>✳</b><span>MAKE THINGS</span><b>✳</b><span>GROW TOGETHER</span></div>
          </div>
          <div className="community-hero-photo">
            <Image src="/images/community/industrial-visit-group.webp" alt="NIMechE-NSF students and chapter members during an industrial visit" fill priority sizes="(max-width: 760px) 100vw, 52vw"/>
            <div className="community-photo-caption"><span>CHAPTER LIFE · 2026</span><strong>Out there, learning together.</strong></div>
            <span className="community-photo-stamp"><HardHat size={17}/> MADE IN UNIJOS</span>
          </div>
        </div>
      </section>

      <section className="community-intro section">
        <div className="container community-intro-grid">
          <div><span className="home-eyebrow">MORE THAN THE LECTURE HALL</span><h2>One department.<br/><em>Many ways to belong.</em></h2></div>
          <p>Mechanical engineering brings us together. The people we meet, the things we build and the experiences we share make the journey memorable. This is your place to find out what the chapter is about and where you fit in.</p>
        </div>
        <div className="container community-values"><span><Users/> PEOPLE FIRST</span><span><Wrench/> HANDS-ON THINKING</span><span><GraduationCap/> GROWTH MINDSET</span><span><CalendarDays/> SHARED EXPERIENCES</span></div>
      </section>

      <section className="section community-pathways">
        <div className="container">
          <SectionIntro eyebrow="FIND YOUR PLACE" title="There's more than one way" accent="to be part of it." text="Whether you're here to learn, create, meet people or keep up with chapter activities, there's a door open for you."/>
          <div className="community-pathway-grid">
            {pathways.map(item => { const Icon=item.icon; return <Link href={item.href} className="community-pathway" key={item.number}><div className="pathway-top"><span>{item.number}</span><Icon size={25}/></div><h3>{item.title}</h3><p>{item.text}</p><strong>{item.link} <ArrowUpRight size={16}/></strong></Link>; })}
          </div>
        </div>
      </section>

      <section className="section community-life">
        <div className="container">
          <SectionIntro eyebrow="THE CHAPTER, IN MOTION" title="Good people." accent="Real moments." text="A glimpse of the visits, celebrations and milestones that bring our community together." href="/gallery" link="Explore the gallery"/>
          <div className="community-photo-grid">
            <Link href="/gallery" className="community-photo-card community-photo-large"><Image src="/images/community/industrial-visit-group.webp" alt="Students gathered during the NIMechE industrial visit" fill sizes="(max-width: 760px) 100vw, 60vw"/><span><small>INDUSTRIAL VISIT · JUNE 2026</small><strong>Learning beyond the classroom</strong></span></Link>
            <Link href="/gallery" className="community-photo-card"><Image src="/images/community/awards-dinner-community.webp" alt="Students and guests gathered at the chapter awards and dinner night" fill sizes="(max-width: 760px) 100vw, 35vw"/><span><small>AWARDS & DINNER NIGHT · SEPTEMBER 2026</small><strong>Celebrating our people</strong></span></Link>
            <Link href="/gallery" className="community-photo-card"><Image src="/images/community/siwes-defence-group.webp" alt="400-level students at their SIWES II defence" fill sizes="(max-width: 760px) 100vw, 35vw"/><span><small>SIWES II DEFENCE · NOVEMBER 2026</small><strong>Milestones worth remembering</strong></span></Link>
          </div>
          <div className="community-gallery-live"><div><span className="home-eyebrow">FROM THE CHAPTER ARCHIVE</span><h3>More moments, more memories.</h3></div><LiveChapterMoments/></div>
        </div>
      </section>

      <section className="section community-showcase">
        <div className="container community-showcase-grid">
          <div><span className="home-eyebrow home-eyebrow-light">IDEAS INTO ACTION</span><h2>Curiosity is good.<br/><em>Building something is better.</em></h2><p>Explore the projects and practical ideas students are bringing to life. The Project Wall gives members a place to share their work and learn from one another.</p><Link href="/projects" className="button button-orange">Explore the Project Wall <ArrowRight size={17}/></Link></div>
          <div className="community-showcase-art"><div className="showcase-orbit"/><div className="showcase-tool"><Wrench size={54}/><span>DESIGN · TEST · IMPROVE</span></div><span className="showcase-note">MADE BY STUDENTS<br/>FOR THE NEXT BIG THING ↗</span></div>
        </div>
      </section>

      <section className="section community-updates">
        <div className="container">
          <SectionIntro eyebrow="KEEP IN THE LOOP" title="What's happening" accent="around the chapter?" text="Important notices, upcoming activities and ideas worth reading, gathered in one place."/>
          <div className="community-updates-grid">
            <div className="community-update-block"><div className="community-update-heading"><span>01 / NOTICEBOARD</span><Link href="/announcements">All updates <ArrowUpRight size={15}/></Link></div><LiveAnnouncementStack/></div>
            <div className="community-update-block"><div className="community-update-heading"><span>02 / UPCOMING</span><Link href="/events">All events <ArrowUpRight size={15}/></Link></div><LiveEventBoard/></div>
          </div>
        </div>
      </section>

      <section className="section community-journal">
        <div className="container">
          <SectionIntro eyebrow="THE THINKING CORNER" title="Ideas, experiences" accent="and fresh perspectives." text="Knowledge grows when we share it. Catch up on engineering reads and stories from the people who make this department what it is." href="/articles" link="Visit the journal"/>
          <div className="community-journal-grid"><div className="community-journal-feature"><BookOpen size={31}/><span>MEchE JOURNAL</span><h3>Good ideas deserve an audience.</h3><p>Engineering explainers, career notes and perspectives from around the department.</p><Link href="/articles">Read the journal <ArrowUpRight size={16}/></Link></div><div className="community-journal-live"><LiveJournalPreview/></div></div>
        </div>
      </section>

      <section className="section community-voices">
        <div className="container community-voices-grid"><div><span className="home-eyebrow home-eyebrow-light">REAL PEOPLE. REAL EXPERIENCES.</span><h2>Your story<br/><em>belongs here.</em></h2><p>First workshop nerves. A project that finally worked. A lesson you won't forget. MechE Voices gives students a space to share the moments that make the journey theirs.</p><Link href="/stories" className="button button-orange">Explore MechE Voices <ArrowRight size={17}/></Link></div><div className="community-voices-mark"><span>MEchE</span><strong>VOICES</strong><small>STUDENT STORIES · UNIJOS</small></div></div>
      </section>

      <section className="section community-leadership">
        <div className="container community-leadership-grid"><div className="community-leadership-image"><Users size={42}/><span>THE PEOPLE BEHIND THE CHAPTER</span></div><div><span className="home-eyebrow">LEADERSHIP & SERVICE</span><h2>A stronger chapter starts with <em>people who show up.</em></h2><p>Meet the students serving the chapter, learn about their responsibilities and hear directly from the executive council.</p><Link href="/executives" className="home-text-link">Meet the executive council <ArrowUpRight size={17}/></Link></div></div>
      </section>

      <section className="community-join"><div className="container"><span className="home-eyebrow home-eyebrow-light">YOUR PEOPLE ARE HERE</span><h2>Come curious.<br/><em>Leave connected.</em></h2><p>Whether you're finding your feet or already making waves, there's a place for you in this community.</p><div><Link href="/register" className="button button-orange">Join the student community <ArrowRight size={17}/></Link><Link href="/about" className="community-join-link">Get to know the chapter <ArrowUpRight size={16}/></Link></div></div></section>

      <footer className="site-footer"><div className="container footer-grid"><div className="footer-brand"><Link href="/" className="brand brand-footer"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={58} height={58}/><span className="brand-copy"><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span></Link><span>Engineering minds. Building community.</span><p>A student community with ideas, energy and room to grow.</p></div><div><h4>Explore</h4><Link href="/about">The chapter</Link><Link href="/gallery">Gallery</Link><Link href="/projects">Project Wall</Link><Link href="/executives">Executive council</Link></div><div><h4>Student services</h4><Link href="/academics">Academic resources</Link><Link href="/lecturers">Lecturers</Link><Link href="/student/payments">Pay departmental dues</Link><Link href="/login">Student login</Link></div><div><h4>Community</h4><Link href="/announcements">Announcements</Link><Link href="/events">Events</Link><Link href="/articles">MechE Journal</Link><Link href="/stories">MechE Voices</Link><Link href="/contact">Contact us</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} NIMechE-NSF University of Jos Chapter.</span><span>Made with curiosity in Jos. ✳</span></div></footer>
    </main>
  );
}
