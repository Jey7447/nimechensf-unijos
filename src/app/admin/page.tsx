"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Activity, Bell, BookOpen, CalendarDays, Camera, ChevronRight, CircleUserRound, FileText, Image as ImageIcon, LogOut, RefreshCw, ShieldCheck, Users, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Story = { id: string; title: string; display_name: string | null; body: string; created_at: string };
type Profile = { id: string; full_name: string; matric_number: string; email: string | null; status: string; level_id: number };

export default function AdminPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({ members: 0, pendingMembers: 0, stories: 0, announcements: 0, articles: 0 });
  const [stories, setStories] = useState<Story[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true); setError("");
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) { router.replace("/login"); return; }
    setEmail(user.email ?? "");
    const { data: adminRecord, error: roleError } = await supabase.from("chapter_admins").select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
    if (roleError || !adminRecord || !["president", "administrator", "moderator", "editor", "finance"].includes(adminRecord.role)) {
      await supabase.auth.signOut(); setError("This account does not have an active chapter administrator role."); setLoading(false); setRefreshing(false); return;
    }
    setRole(adminRecord.role);
    const [allMembers, pendingMembers, pendingStories, announcements, articles, storyRows, memberRows] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending_verification"),
      supabase.from("stories").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
      supabase.from("announcements").select("id", { count: "exact", head: true }),
      supabase.from("articles").select("id", { count: "exact", head: true }),
      supabase.from("stories").select("id,title,display_name,body,created_at").eq("status", "pending_review").order("created_at", { ascending: false }).limit(6),
      supabase.from("profiles").select("id,full_name,matric_number,email,status,level_id").order("created_at", { ascending: false }).limit(8),
    ]);
    const firstError = [allMembers,pendingMembers,pendingStories,announcements,articles,storyRows,memberRows].find(result => result.error)?.error;
    if (firstError) setError(firstError.message);
    setStats({ members: allMembers.count ?? 0, pendingMembers: pendingMembers.count ?? 0, stories: pendingStories.count ?? 0, announcements: announcements.count ?? 0, articles: articles.count ?? 0 });
    setStories(storyRows.data ?? []); setMembers(memberRows.data ?? []); setLoading(false); setRefreshing(false);
  }, [router]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  async function updateMemberStatus(id: string, status: "active" | "suspended") {
    if (!["president", "administrator"].includes(role)) { setError("Only the president or an administrator can change membership status."); return; }
    const { error: updateError } = await createClient().from("profiles").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    if (updateError) { setError(updateError.message); return; }
    await loadDashboard();
  }

  async function moderateStory(id: string, status: "published" | "rejected") {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");
    const { error: updateError } = await supabase.from("stories").update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString(), published_at: status === "published" ? new Date().toISOString() : null }).eq("id", id);
    if (updateError) { setError(updateError.message); return; }
    await loadDashboard();
  }

  async function signOut() { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }

  if (loading) return <main className="admin-loading"><div className="admin-spinner"/><p>Securing your workspace…</p></main>;
  if (error && !role) return <main className="admin-loading"><div className="admin-error-card"><ShieldCheck size={30}/><h1>Access check</h1><p>{error}</p><Link href="/login">Return to sign in</Link></div></main>;

  const cards = [
    { label: "Registered members", value: stats.members, icon: Users, tone: "green" },
    { label: "Awaiting verification", value: stats.pendingMembers, icon: CircleUserRound, tone: "orange" },
    { label: "Stories to review", value: stats.stories, icon: BookOpen, tone: "purple" },
    { label: "Announcements", value: stats.announcements, icon: Bell, tone: "blue" },
    { label: "Articles", value: stats.articles, icon: FileText, tone: "gold" },
  ];

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand"><span className="admin-brand-mark"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={48} height={48} priority /></span><span><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS</small></span></Link>
        <p className="admin-nav-label">WORKSPACE</p>
        <a className="admin-nav active" href="#overview"><Activity size={17}/> Overview</a>
        <Link className="admin-nav" href="/admin/members"><Users size={17}/> Student applications <span>{stats.pendingMembers}</span></Link>
        {["president","administrator","finance"].includes(role) && <Link className="admin-nav" href="/admin/dues"><Wallet size={17}/> Dues & payments</Link>}
        <a className="admin-nav" href="#stories"><BookOpen size={17}/> Story review <span>{stats.stories}</span></a>
        <Link className="admin-nav" href="/admin/content"><FileText size={17}/> Content management</Link>
        <Link className="admin-nav" href="/admin/events"><CalendarDays size={17}/> Events management</Link>
        <Link className="admin-nav" href="/admin/gallery"><ImageIcon size={17}/> Media library</Link>
        <div className="admin-sidebar-bottom"><div className="admin-user"><div className="admin-avatar">{email.slice(0,1).toUpperCase()}</div><div><strong>{email}</strong><small>{role}</small></div></div><button onClick={signOut} className="admin-signout"><LogOut size={16}/> Sign out</button></div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar"><div><span className="admin-kicker">CHAPTER MANAGEMENT</span><h1>Admin overview</h1></div><div className="admin-top-actions"><span className="admin-role"><ShieldCheck size={15}/> {role}</span><button onClick={()=>void loadDashboard()} className="admin-refresh" disabled={refreshing}><RefreshCw size={16} className={refreshing ? "spin" : ""}/> Refresh</button></div></header>
        <div className="admin-welcome"><div><span>YOUR CHAPTER, IN GOOD ORDER</span><h2>Welcome to your workspace.</h2><p>Manage membership, review student contributions and keep chapter information current.</p></div><div className="admin-welcome-icon"><CalendarDays size={38}/></div></div>
        {error && <div className="admin-alert">{error}</div>}
        <div className="admin-stat-grid">{cards.map(card=>{const Icon=card.icon;return <article className="admin-stat" key={card.label}><div className={"admin-stat-icon "+card.tone}><Icon size={19}/></div><span>{card.label}</span><strong>{card.value.toLocaleString()}</strong></article>})}</div>
        <div className="admin-columns">
          <section className="admin-panel" id="stories"><div className="admin-panel-heading"><div><span className="admin-kicker">COMMUNITY VOICES</span><h3>Stories awaiting review</h3></div><span className="admin-count">{stats.stories} pending</span></div>
            {stories.length ? <div className="admin-review-list">{stories.map(story=><article className="admin-review-item" key={story.id}><div className="admin-review-meta"><strong>{story.title}</strong><span>{story.display_name || "Anonymous"} · {new Date(story.created_at).toLocaleDateString()}</span></div><p>{story.body.slice(0,180)}{story.body.length>180?"…":""}</p><div className="admin-review-actions"><button onClick={()=>void moderateStory(story.id,"published")} className="approve">Publish story</button><button onClick={()=>void moderateStory(story.id,"rejected")} className="reject">Reject</button></div></article>)}</div> : <div className="admin-empty"><BookOpen size={24}/><p>No stories are waiting for review.</p></div>}
          </section>
          <section className="admin-panel" id="members"><div className="admin-panel-heading"><div><span className="admin-kicker">MEMBERSHIP</span><h3>Recent student records</h3></div><span className="admin-count">{stats.pendingMembers} pending</span></div>
            {members.length ? <div className="admin-member-list">{members.map(member=><article className="admin-member" key={member.id}><div className="admin-member-details"><strong>{member.full_name}</strong><span>{member.matric_number} · {member.level_id} Level</span><span>{member.email || "No email on file"}</span></div><div className="admin-member-controls"><span className={"member-status "+member.status}>{member.status.replaceAll("_"," ")}</span>{["president","administrator"].includes(role) && <div className="admin-member-actions">{member.status !== "active" && <button className="member-activate" onClick={()=>void updateMemberStatus(member.id,"active")}>Approve</button>}{member.status !== "suspended" && <button className="member-suspend" onClick={()=>void updateMemberStatus(member.id,"suspended")}>Suspend</button>}</div>}</div></article>)}</div> : <div className="admin-empty"><Users size={24}/><p>No student profiles have been registered yet.</p></div>}
          </section>
        </div>
        <section className="admin-panel admin-quick-links" id="content"><div className="admin-panel-heading"><div><span className="admin-kicker">CONTENT & MEDIA</span><h3>Management areas</h3></div></div><div className="admin-quick-grid"><Link href="/admin/members"><Users/><strong>Student applications</strong><span>{stats.pendingMembers} awaiting review <ChevronRight size={15}/></span></Link><Link href="/announcements"><Bell/><strong>Announcements</strong><span>Public noticeboard <ChevronRight size={15}/></span></Link><Link href="/articles"><FileText/><strong>Articles & journal</strong><span>Chapter publications <ChevronRight size={15}/></span></Link><Link href="/gallery" id="media"><Camera/><strong>Photo gallery</strong><span>Published chapter photos <ChevronRight size={15}/></span></Link></div></section>
        <footer className="admin-footer">NIMechE-NSF University of Jos Chapter · Admin workspace</footer>
      </section>
    </main>
  );
}
