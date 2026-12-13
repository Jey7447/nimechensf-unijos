"use client";

import { ChangeEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ChevronRight,
  FileText, GraduationCap, LogOut, Megaphone, MessageCircle, Vote,
  Settings2, ShieldCheck, Sparkles, Upload, Wallet, X, Wrench
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import ThemeToggle from "@/components/theme-toggle";
import { contentMarkdownFirstImage, contentMarkdownToText } from "@/lib/content-markdown";
import "./student.css";

type StudentProfile = {
  id: string;
  full_name: string;
  username: string;
  matric_number: string;
  level_id: number;
  status: string;
};
type Announcement = { id: string; title: string; body: string; category: string; is_pinned: boolean; published_at: string | null };
type EventItem = { id: string; title: string; description: string; venue: string | null; starts_at: string; cover_image_url: string | null };
type Article = { id: string; title: string; slug: string; excerpt: string | null; published_at: string | null };
type Resource = { id: string; title: string; description: string | null; drive_folder_url: string; resource_type: string };

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" }).format(new Date(value));
const dateFull = (value: string) => new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(value));

export default function StudentPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [hasExecutiveAccess, setHasExecutiveAccess] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) { router.replace("/login"); return; }
      const { data: admin } = await supabase.from("chapter_admins").select("role,is_active")
        .eq("user_id", user.id).eq("is_active", true).maybeSingle();
      if (admin?.role && admin.is_active) setHasExecutiveAccess(true);
      const { data, error: profileError } = await supabase.from("profiles")
        .select("id,full_name,username,matric_number,level_id,status")
        .eq("id", user.id).maybeSingle();
      if (profileError || !data) {
        if (mounted) { setError(profileError?.message ?? "Student profile not found."); setLoading(false); }
        return;
      }
      if (data.status !== "active") {
        await supabase.auth.signOut();
        router.replace("/login?status=" + (data.status === "suspended" ? "suspended" : data.status === "rejected" ? "rejected" : "pending"));
        return;
      }
      const avatarPath = `${user.id}/avatar`;
      const { data: avatar } = supabase.storage.from("student-avatars").getPublicUrl(avatarPath);
      const [announcementResult, eventResult, articleResult, resourceResult] = await Promise.all([
        supabase.from("announcements").select("id,title,body,category,is_pinned,published_at")
          .eq("status", "published").order("is_pinned", { ascending: false }).order("published_at", { ascending: false }).limit(3),
        supabase.from("events").select("id,title,description,venue,starts_at,cover_image_url")
          .eq("status", "published").gte("starts_at", new Date().toISOString()).order("starts_at").limit(3),
        supabase.from("articles").select("id,title,slug,excerpt,published_at")
          .eq("status", "published").order("published_at", { ascending: false }).limit(2),
        supabase.from("academic_resources").select("id,title,description,drive_folder_url,resource_type")
          .eq("level_id", data.level_id).eq("is_published", true).order("created_at", { ascending: false }).limit(3)
      ]);
      if (mounted) {
        setProfile(data);
        setAvatarUrl(avatar.publicUrl);
        setAvatarFailed(false);
        setAnnouncements(announcementResult.data ?? []);
        setEvents(eventResult.data ?? []);
        setArticles(articleResult.data ?? []);
        setResources(resourceResult.data ?? []);
        setLoading(false);
      }
    }
    void load();
    return () => { mounted = false; };
  }, [router]);

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !profile) return;
    setMessage("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please choose a JPG, PNG or WebP image."); event.target.value = ""; return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMessage("Your picture must be 3 MB or smaller."); event.target.value = ""; return;
    }
    setUploading(true);
    const supabase = createClient();
    const { error: uploadError } = await supabase.storage.from("student-avatars").upload(`${profile.id}/avatar`, file, {
      cacheControl: "3600", contentType: file.type, upsert: true
    });
    if (uploadError) {
      setMessage(uploadError.message);
    } else {
      const { data } = supabase.storage.from("student-avatars").getPublicUrl(`${profile.id}/avatar`);
      setAvatarUrl(`${data.publicUrl}?v=${Date.now()}`);
      setAvatarFailed(false);
      setMessage("Profile picture updated.");
    }
    setUploading(false);
    event.target.value = "";
  }

  async function removeAvatar() {
    if (!profile) return;
    setUploading(true);
    const { error: removeError } = await createClient().storage.from("student-avatars").remove([`${profile.id}/avatar`]);
    setMessage(removeError ? removeError.message : "Profile picture removed.");
    if (!removeError) { setAvatarUrl(""); setAvatarFailed(false); }
    setUploading(false);
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) return <main className="student-loading"><div className="admin-spinner" /><p>Getting your student space ready…</p></main>;

  if (error || !profile) return <main className="student-loading"><section className="student-error"><ShieldCheck size={30}/><h1>We couldn&apos;t load your portal.</h1><p>{error || "Please sign in again."}</p><Link href="/login" className="student-primary-button">Return to sign in</Link></section></main>;

  const firstName = profile.full_name.trim().split(/\s+/)[0];
  const upcomingDate = events[0]?.starts_at;

  return (
    <main className="student-shell">
      <header className="student-topbar">
        <Link href="/" className="student-brand" aria-label="NIMechE-NSF home">
          <Image src="/images/nimeche-logo.png" alt="" width={43} height={43} priority />
          <span><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></span>
        </Link>
        <nav className="student-topnav" aria-label="Student navigation">
          <a className="is-current" href="#overview">My space</a>
          <a href="#updates">Noticeboard</a>
          <a href="#resources">Study corner</a>
          {hasExecutiveAccess && <Link href="/admin">Executive dashboard</Link>}
          <Link href="/events">Events</Link>
          <Link href="/stories/community">MechE Voices</Link>
          <Link href="/polls">Chapter polls</Link>
          <Link href="/projects">Project Wall</Link>
          <Link href="/student/projects">My projects</Link>
        </nav>
        <div className="student-top-actions">
          <ThemeToggle className="student-theme-toggle" />
          {hasExecutiveAccess && <Link href="/admin" className="student-executive-switch"><ShieldCheck size={16}/><span>Admin workspace</span></Link>}
          <span className="student-member-pill"><span/> Active member</span>
          <button className="student-signout" onClick={signOut} aria-label="Sign out"><LogOut size={17}/><span>Sign out</span></button>
        </div>
      </header>

      <div className="student-content" id="overview">
        <div className="student-welcome-row">
          <div>
            <p className="student-kicker"><Sparkles size={14}/> YOUR CHAPTER. YOUR SPACE.</p>
            <h1>Good to have you here, <span>{firstName}.</span></h1>
            <p className="student-date">{dateFull(new Date().toISOString())} <i>·</i> Make yourself at home.</p>
          </div>
          <div className="student-welcome-mark" aria-hidden="true"><GraduationCap/><span>UNIJOS<br/>MECH. ENG.</span></div>
        </div>

        <section className="student-hero-card">
          <div className="student-hero-copy">
            <span className="student-hero-label">THE STUDENT HUB <b>✳</b></span>
            <h2>Learn things.<br/>Make things.<br/><em>Meet your people.</em></h2>
            <p>Your chapter life lives here. Keep up with what’s happening, find useful resources and stay connected to the community.</p>
            <a href="#updates" className="student-hero-link">Explore your hub <ChevronRight size={17}/></a>
          </div>
          <div className="student-hero-art" aria-hidden="true">
            <div className="student-art-orbit orbit-a"/><div className="student-art-orbit orbit-b"/>
            <div className="student-art-disc"><Image src="/images/nimeche-logo.png" alt="" width={145} height={145}/></div>
            <span className="student-art-sticker sticker-a">IDEAS<br/>IN MOTION</span>
            <span className="student-art-sticker sticker-b">✳ MADE IN UNIJOS</span>
            <span className="student-art-gear">⚙</span>
          </div>
        </section>

        <section className="student-quick-grid" aria-label="Student quick links">
          <Link href="/student/payments" className="student-quick-card quick-orange"><span className="quick-icon"><Wallet/></span><span><small>MEMBERSHIP</small><strong>My dues & payments</strong><em>View payment services <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/stories/community" className="student-quick-card quick-cream"><span className="quick-icon"><MessageCircle/></span><span><small>COMMUNITY</small><strong>MechE Voices</strong><em>Share and connect <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/academics" className="student-quick-card quick-sage"><span className="quick-icon"><BookOpen/></span><span><small>LEVEL {profile.level_id}</small><strong>Academic resources</strong><em>Find study materials <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/events" className="student-quick-card quick-cream"><span className="quick-icon"><CalendarDays/></span><span><small>CHAPTER LIFE</small><strong>Events & activities</strong><em>See what’s coming <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/polls" className="student-quick-card quick-sage"><span className="quick-icon"><Vote/></span><span><small>HAVE YOUR SAY</small><strong>Chapter polls</strong><em>Cast your vote <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/projects" className="student-quick-card quick-orange"><span className="quick-icon"><Wrench/></span><span><small>BUILD & SHARE</small><strong>Project Wall</strong><em>Explore student projects <ArrowUpRight size={14}/></em></span></Link>
          <Link href="/student/projects" className="student-quick-card quick-sage"><span className="quick-icon"><Wrench/></span><span><small>YOUR WORK</small><strong>My projects</strong><em>Track your submissions <ArrowUpRight size={14}/></em></span></Link>
        </section>

        <div className="student-main-grid">
          <div className="student-main-column">
            <section className="student-section" id="updates">
              <div className="student-section-heading"><div><span className="student-section-eyebrow">THE LATEST</span><h2>Noticeboard <Megaphone size={20}/></h2></div><Link href="/announcements">All updates <ArrowUpRight size={15}/></Link></div>
              {announcements.length ? <div className="student-notice-list">{announcements.map((item, index) => (
                <article className="student-notice" key={item.id}><span className={index === 0 ? "notice-index notice-hot" : "notice-index"}>{String(index + 1).padStart(2, "0")}</span><div className="student-notice-main"><span className="notice-category">{item.is_pinned ? "PINNED UPDATE" : item.category.replace(/_/g, " ").toUpperCase()}</span><h3>{item.title}</h3><p className="student-notice-excerpt">{contentMarkdownToText(item.body, 190)}</p><div className="student-notice-footer">{item.published_at && <small>{dateLabel(item.published_at)}</small>}<Link href={`/announcements/${item.id}`} className="student-notice-read">Read announcement <ArrowUpRight size={13}/></Link></div></div>{contentMarkdownFirstImage(item.body) && <Link href={`/announcements/${item.id}`} className="student-notice-thumb" aria-label={`View image in ${item.title}`}><Image src={contentMarkdownFirstImage(item.body)!.url} alt={contentMarkdownFirstImage(item.body)!.alt} width={88} height={88} unoptimized /></Link>}</article>
              ))}</div> : <div className="student-empty"><Megaphone/><strong>All quiet on the noticeboard.</strong><span>New chapter updates will appear here.</span></div>}
            </section>

            <section className="student-section" id="resources">
              <div className="student-section-heading"><div><span className="student-section-eyebrow">YOUR LEVEL, YOUR LIBRARY</span><h2>Study corner <BookOpen size={20}/></h2></div><Link href="/academics">Explore academics <ArrowUpRight size={15}/></Link></div>
              {resources.length ? <div className="student-resource-grid">{resources.map(item => <a className="student-resource" href={item.drive_folder_url} target="_blank" rel="noreferrer" key={item.id}><span><FileText size={19}/></span><div><small>{item.resource_type.replace(/_/g, " ").toUpperCase()}</small><strong>{item.title}</strong><p>{item.description || "Open this resource for your level."}</p></div><ArrowUpRight size={16}/></a>)}</div> : <div className="student-empty student-empty-horizontal"><BookOpen/><div><strong>Your study corner is getting ready.</strong><span>Published materials for your level will show up here.</span></div><Link href="/academics">Browse academics <ArrowUpRight size={14}/></Link></div>}
            </section>

            <section className="student-section">
              <div className="student-section-heading"><div><span className="student-section-eyebrow">GOOD READS</span><h2>From the journal <FileText size={20}/></h2></div><Link href="/articles">Read the journal <ArrowUpRight size={15}/></Link></div>
              {articles.length ? <div className="student-article-grid">{articles.map(item => <Link className="student-article" href={`/articles/${item.slug}`} key={item.id}><span>THE MECH.E JOURNAL</span><h3>{item.title}</h3><p>{item.excerpt || "A fresh perspective from our engineering community."}</p><b>Read story <ArrowUpRight size={15}/></b></Link>)}</div> : <div className="student-empty"><FileText/><strong>Fresh reads are on the way.</strong><span>New journal stories will appear here.</span></div>}
            </section>
          </div>

          <aside className="student-side-column">
            <section className="student-profile-card">
              <div className="profile-card-top"><span>YOUR PROFILE</span><Settings2 size={17}/></div>
              <div className="student-avatar-wrap">
                {avatarUrl && !avatarFailed ? <Image src={avatarUrl} alt={`${profile.full_name} profile picture`} width={112} height={112} unoptimized className="student-avatar" onError={() => setAvatarFailed(true)}/> : <div className="student-avatar student-avatar-placeholder" aria-label="Profile picture placeholder"><span>{profile.full_name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join("").toUpperCase()}</span></div>}
                <label className="avatar-upload-button" title="Change profile picture"><Upload size={15}/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadAvatar} disabled={uploading} /></label>
              </div>
              <h3>{profile.full_name}</h3><p className="profile-username">@{profile.username}</p>
              <div className="profile-status"><CheckCircle2 size={15}/> Verified chapter member</div>
              {message && <p className={message.includes("updated") || message.includes("removed") ? "avatar-message success" : "avatar-message"}>{message}</p>}
              <p className="avatar-hint">{uploading ? "Updating your picture…" : "Add a profile picture · JPG, PNG or WebP · Max 3 MB"}</p>
              {avatarUrl && <button className="avatar-remove" onClick={removeAvatar} disabled={uploading}><X size={13}/> Remove picture</button>}
              <div className="profile-divider"/>
              <div className="profile-detail"><span>MATRIC NUMBER</span><strong>{profile.matric_number}</strong></div>
              <div className="profile-detail"><span>ACADEMIC LEVEL</span><strong>{profile.level_id} Level</strong></div>
              <div className="profile-detail"><span>MEMBERSHIP</span><strong className="profile-active">Active</strong></div>
              <div className="profile-card-footer"><ShieldCheck size={16}/> Official student record</div>
            </section>

            <section className="student-event-card">
              <div className="event-card-heading"><span>UP NEXT</span><CalendarDays size={18}/></div>
              {events.length ? <><span className="event-date-tile">{dateLabel(upcomingDate!)}</span><h3>{events[0].title}</h3><p>{events[0].description}</p><div className="event-meta">{events[0].venue || "Venue to be announced"}</div><Link href="/events">Event details <ArrowUpRight size={15}/></Link></> : <><div className="event-empty-icon"><CalendarDays size={28}/></div><h3>Room for something great.</h3><p>New chapter events will appear here as soon as they’re announced.</p><Link href="/events">Explore events <ArrowUpRight size={15}/></Link></>}
            </section>

            <section className="student-community-card"><span>✳ A LITTLE REMINDER</span><h3>Engineering is a team sport.</h3><p>Ask questions, share what you learn and make the most of the people around you.</p><Link href="/stories">Meet the community <ArrowUpRight size={15}/></Link></section>
          </aside>
        </div>

        <footer className="student-footer"><Link href="/">← Back to the main NIMechE-NSF website</Link><span>Built by students. Powered by curiosity. <b>✳</b></span></footer>
      </div>

      <nav className="student-mobile-nav" aria-label="Quick student navigation">
        <a href="#overview" className="mobile-active"><GraduationCap/><span>Home</span></a>
        <a href="#updates"><Megaphone/><span>Updates</span></a>
        <a href="#resources"><BookOpen/><span>Study</span></a>
        <Link href="/student/payments"><Wallet/><span>Dues</span></Link>
      </nav>
    </main>
  );
}
