"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, CheckCircle2, Flag, RefreshCw, ShieldCheck, Trash2, XCircle } from "lucide-react";
import AdminWorkspaceNav from "@/components/admin-workspace-nav";
import { createClient } from "@/lib/supabase";

type Story = {
  id: string;
  title: string;
  display_name: string | null;
  is_anonymous: boolean;
  submitter_name?: string | null;
  body: string;
  status: "pending_review" | "published" | "rejected" | string;
  created_at: string;
  published_at: string | null;
  image_paths: string[];
  image_urls?: string[];
};

type Filter = "pending_review" | "published" | "rejected";

const filters: Array<{ value: Filter; label: string }> = [
  { value: "pending_review", label: "Awaiting review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
];

const allowedRoles = [
  "president", "administrator", "vice_president", "moderator", "editor",
  "general_secretary", "assistant_secretary_general", "public_relations_officer",
];

export default function AdminStoriesPage() {
  const router = useRouter();
  const [role, setRole] = useState("");
  const [stories, setStories] = useState<Story[]>([]);
  const [filter, setFilter] = useState<Filter>("pending_review");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    const db = createClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) { router.replace("/login"); return; }
    const { data: admin, error: roleError } = await db.from("chapter_admins")
      .select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
    if (roleError || !admin || !allowedRoles.includes(admin.role)) {
      setError("Your executive role does not include story-review access.");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setRole(admin.role);
    const { data, error: queryError } = await db.from("stories")
      .select("id,title,display_name,is_anonymous,body,status,created_at,published_at,image_paths")
      .in("status", ["pending_review", "published", "rejected"])
      .order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      const rows = (data ?? []) as Story[];
      const enriched = await Promise.all(rows.map(async story => {
        const { data: signedImages } = story.image_paths?.length
          ? await db.storage.from("student-photo-submissions").createSignedUrls(story.image_paths, 3600)
          : { data: [] };
        const image_urls = (signedImages ?? []).map(item => item.signedUrl).filter(Boolean) as string[];
        if (!story.is_anonymous) return { ...story, image_urls };
        const { data: author } = await db.rpc("get_story_submitter", { p_story_id: story.id });
        const record = Array.isArray(author) ? author[0] : author;
        return { ...story, submitter_name: record?.full_name ?? null, image_urls };
      }));
      setStories(enriched);
    }
    setLoading(false);
    setRefreshing(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function moderate(story: Story, status: "published" | "rejected") {
    const action = status === "published" ? "publish" : "reject";
    const confirmation = status === "published"
      ? `Publish “${story.title}”? It will become visible in MechE Voices.`
      : `Reject “${story.title}”? It will not appear in the community feed.`;
    if (!window.confirm(confirmation)) return;
    const db = createClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    setBusyId(story.id);
    setError("");
    setNotice("");
    const { error: updateError } = await db.from("stories").update({
      status,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      published_at: status === "published" ? new Date().toISOString() : null,
    }).eq("id", story.id).eq("status", "pending_review");
    if (updateError) setError(updateError.message);
    else {
      setNotice(status === "published" ? "Story published successfully." : "Story rejected.");
      await load();
    }
    setBusyId("");
  }

  async function deleteStory(story: Story) {
    const confirmation = `Permanently delete “${story.title}”? This also removes its comments, likes, reports and attached photos. This cannot be undone.`;
    if (!window.confirm(confirmation)) return;
    const db = createClient();
    setBusyId(story.id);
    setError("");
    setNotice("");
    if (story.image_paths?.length) {
      const { error: photoError } = await db.storage.from("student-photo-submissions").remove(story.image_paths);
      if (photoError) {
        setError(`Could not remove the attached photos. The story was not deleted: ${photoError.message}`);
        setBusyId("");
        return;
      }
    }
    const { error: deleteError } = await db.from("stories").delete().eq("id", story.id);
    if (deleteError) setError(deleteError.message);
    else {
      setNotice("Story permanently deleted.");
      await load();
    }
    setBusyId("");
  }

  const visible = stories.filter(story => story.status === filter);
  const counts = {
    pending_review: stories.filter(story => story.status === "pending_review").length,
    published: stories.filter(story => story.status === "published").length,
    rejected: stories.filter(story => story.status === "rejected").length,
  };

  if (loading) return <main className="story-review-loading"><div className="admin-spinner"/><p>Loading story-review desk…</p></main>;
  if (!role) return <main className="story-review-shell"><AdminWorkspaceNav/><section className="story-review-message"><ShieldCheck size={28}/><h1>Story review access</h1><p>{error || "You do not have permission to review student stories."}</p><Link href="/admin">Return to dashboard</Link></section></main>;

  return (
    <main className="story-review-shell">
      <AdminWorkspaceNav/>
      <div className="story-review-content">
        <header className="story-review-top">
          <div><span className="admin-kicker">COMMUNITY VOICES</span><h1>Story review</h1><p>Review student submissions before they appear in MechE Voices.</p></div>
          <div className="story-review-actions"><Link className="admin-refresh" href="/admin/stories/reports"><Flag size={15}/>Reports</Link><span className="admin-role"><ShieldCheck size={15}/>{role.replaceAll("_", " ")}</span><button className="admin-refresh" onClick={() => void load()} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "spin" : ""}/>Refresh</button></div>
        </header>
        {error && <div className="story-review-alert" role="alert">{error}</div>}
        {notice && <div className="story-review-notice" role="status"><CheckCircle2 size={16}/>{notice}</div>}
        <section className="story-review-hero"><div><span>THE EDITORIAL DESK</span><h2>Every voice deserves a thoughtful review.</h2><p>Check each submission for relevance, clarity and suitability before publishing.</p></div><BookOpen size={38}/></section>
        <div className="story-review-tabs" role="tablist" aria-label="Filter stories">
          {filters.map(item => <button key={item.value} role="tab" aria-selected={filter === item.value}
            className={filter === item.value ? "selected" : ""} onClick={() => setFilter(item.value)}>
            {item.label}<span>{counts[item.value]}</span>
          </button>)}
        </div>
        <section className="story-review-list">
          <div className="story-review-list-heading"><div><span className="admin-kicker">SUBMISSIONS</span><h2>{filters.find(item => item.value === filter)?.label}</h2></div><span className="admin-count">{visible.length} shown</span></div>
          {visible.length === 0 ? <div className="story-review-empty"><BookOpen size={27}/><strong>{filter === "pending_review" ? "No stories are waiting for review." : filter === "published" ? "No published stories yet." : "No rejected stories."}</strong><span>When there are submissions in this category, they will appear here.</span></div> :
            visible.map(story => <article className="story-review-card" key={story.id}>
              <div className="story-review-card-head"><div><span className={"content-status status-" + story.status}>{story.status.replaceAll("_", " ")}</span><span className="story-review-date">{new Date(story.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span></div><span className="story-review-author">{story.is_anonymous ? `Anonymous · ${story.submitter_name || "author identity unavailable"}` : story.display_name?.trim() || "Student"}</span></div>
              <h3>{story.title}</h3><p>{story.body}</p>{story.image_urls?.length ? <div className="story-review-images" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:8,marginTop:12}}>{story.image_urls.map((url,index)=><img key={`${story.id}-${index}`} src={url} alt={`Submission photo ${index+1}`} style={{width:"100%",height:240,maxHeight:460,aspectRatio:"4 / 3",objectFit:"contain",background:"#f4f2eb",borderRadius:8}} />)}</div> : null}
              <div className="story-review-card-actions">
                {filter === "pending_review" && <>
                  <button className="story-publish" disabled={busyId === story.id} onClick={() => void moderate(story, "published")}><CheckCircle2 size={15}/>{busyId === story.id ? "Saving…" : "Publish story"}</button>
                  <button className="story-reject" disabled={busyId === story.id} onClick={() => void moderate(story, "rejected")}><XCircle size={15}/>Reject</button>
                </>}
                <button className="story-reject" disabled={busyId === story.id} onClick={() => void deleteStory(story)}><Trash2 size={15}/>{busyId === story.id ? "Deleting…" : "Delete story"}</button>
              </div>
              {filter === "published" && story.published_at && <span className="story-review-published"><ArrowUpRight size={14}/> Published {new Date(story.published_at).toLocaleDateString("en-NG")}</span>}
            </article>)
          }
        </section>
        <footer className="admin-footer">NIMechE-NSF University of Jos Chapter · Story review</footer>
      </div>
    </main>
  );
}
