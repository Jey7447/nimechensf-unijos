"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, LogOut, RefreshCw, ShieldCheck, UserCheck, UserX, Users } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Student = {
  id: string; full_name: string; username: string; matric_number: string;
  email: string | null; phone: string | null; level_id: number; status: string;
  created_at: string; email_verified_at: string | null; rejection_reason: string | null;
};
type Level = { id: number; name: string };

export default function AdminMembersPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [levels, setLevels] = useState<Record<number, string>>({});
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [filter, setFilter] = useState<"pending_verification" | "active" | "rejected" | "suspended">("pending_verification");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejectingId, setRejectingId] = useState("");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    setRefreshing(true); setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { router.replace("/login"); return; }
    setEmail(user.email ?? "");
    const { data: admin, error: adminError } = await supabase.from("chapter_admins")
      .select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
    if (adminError || !admin) { await supabase.auth.signOut(); router.replace("/login"); return; }
    setRole(admin.role);
    const [profileResult, levelResult] = await Promise.all([
      supabase.from("profiles").select("id,full_name,username,matric_number,email,phone,level_id,status,created_at,email_verified_at,rejection_reason")
        .eq("status", filter).order("created_at", { ascending: false }).limit(100),
      supabase.from("academic_levels").select("id,name"),
    ]);
    if (profileResult.error) setError(profileResult.error.message);
    else setStudents((profileResult.data ?? []) as Student[]);
    if (levelResult.error) setError(levelResult.error.message);
    else setLevels(Object.fromEntries(((levelResult.data ?? []) as Level[]).map(level => [level.id, level.name])));
    setLoading(false); setRefreshing(false);
  }, [filter, router]);

  useEffect(() => { void load(); }, [load]);

  async function decide(student: Student, status: "active" | "rejected" | "suspended") {
    if (!["president", "administrator", "general_secretary", "assistant_secretary_general"].includes(role)) {
      setError("Your role does not permit student membership decisions."); return;
    }
    if (status === "active" && !student.email_verified_at) {
      setError("This student must verify their email address before approval."); return;
    }
    if (status === "rejected" && !reason.trim()) {
      setError("Please add a short reason before rejecting this application."); return;
    }
    setBusyId(student.id); setError(""); setNotice("");
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) { router.replace("/login"); return; }
    const { error: updateError } = await createClient().from("profiles").update({
      status, reviewed_at: new Date().toISOString(), reviewed_by: user.id,
      rejection_reason: status === "rejected" ? reason.trim() : null,
      updated_at: new Date().toISOString(),
    }).eq("id", student.id);
    if (updateError) setError(updateError.message);
    else {
      setNotice(status === "active" ? student.full_name + " has been approved." : status === "rejected" ? student.full_name + "'s application was rejected." : student.full_name + "'s membership was suspended.");
      setRejectingId(""); setReason(""); await load();
    }
    setBusyId("");
  }

  async function signOut() { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }
  const canReview = ["president", "administrator", "general_secretary", "assistant_secretary_general"].includes(role);
  const counts = { pending_verification: "Awaiting review", active: "Approved", rejected: "Rejected", suspended: "Suspended" };

  if (loading) return <main className="admin-loading"><div className="admin-spinner"/><p>Loading student applications…</p></main>;

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <Link href="/" className="admin-brand"><span className="admin-brand-mark"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={48} height={48}/></span><span><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS</small></span></Link>
      <p className="admin-nav-label">WORKSPACE</p>
      <Link className="admin-nav" href="/admin"><ArrowLeft size={17}/> Overview</Link>
      <Link className="admin-nav active" href="/admin/members"><Users size={17}/> Student applications</Link>
      <div className="admin-sidebar-bottom"><div className="admin-user"><div className="admin-avatar">{email.slice(0,1).toUpperCase()}</div><div><strong>{email}</strong><small>{role}</small></div></div><button onClick={signOut} className="admin-signout"><LogOut size={16}/> Sign out</button></div>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><div><span className="admin-kicker">CHAPTER MEMBERSHIP</span><h1>Student applications</h1></div><div className="admin-top-actions"><Link className="admin-refresh" href="/student">Student portal</Link><span className="admin-role"><ShieldCheck size={15}/> {role}</span><button onClick={()=>void load()} className="admin-refresh" disabled={refreshing}><RefreshCw size={16} className={refreshing ? "spin" : ""}/> Refresh</button></div></header>
      <div className="admin-welcome"><div><span>MEMBERSHIP REVIEW DESK</span><h2>Every member starts somewhere.</h2><p>Check each student&apos;s university details and email verification before granting chapter access.</p></div><div className="admin-welcome-icon"><UserCheck size={38}/></div></div>
      {!canReview && <div className="admin-alert">You have read-only access to student applications. Only the President, General Secretary and Assistant Secretary General can make membership decisions.</div>}
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="member-review-notice" role="status"><CheckCircle2 size={17}/>{notice}</div>}
      <div className="member-filter-row" role="tablist" aria-label="Filter student applications">
        {Object.entries(counts).map(([key,label])=><button key={key} role="tab" aria-selected={filter===key} className={filter===key?"selected":""} onClick={()=>setFilter(key as typeof filter)}>{label}</button>)}
      </div>
      <section className="admin-panel member-applications-panel">
        <div className="admin-panel-heading"><div><span className="admin-kicker">STUDENT RECORDS</span><h3>{counts[filter]}</h3></div><span className="admin-count">{students.length} shown</span></div>
        {students.length === 0 ? <div className="admin-empty"><Users size={26}/><p>No student records in this category.</p></div> :
          <div className="member-application-list">{students.map(student=><article className="member-application" key={student.id}>
            <div className="member-application-head"><div className="member-identity"><div className="member-initial">{student.full_name.slice(0,1).toUpperCase()}</div><div><h3>{student.full_name}</h3><span>@{student.username}</span></div></div><span className={"member-status "+student.status}>{student.status.replaceAll("_"," ")}</span></div>
            <div className="member-detail-grid">
              <div><small>MATRICULATION NUMBER</small><strong>{student.matric_number}</strong></div>
              <div><small>ACADEMIC LEVEL</small><strong>{levels[student.level_id] ?? "Level " + student.level_id}</strong></div>
              <div><small>EMAIL ADDRESS</small><strong>{student.email ?? "Not provided"}</strong></div>
              <div><small>PHONE</small><strong>{student.phone ?? "Not provided"}</strong></div>
              <div><small>APPLICATION DATE</small><strong>{new Date(student.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}</strong></div>
              <div><small>EMAIL VERIFICATION</small><strong className={student.email_verified_at?"member-email-verified":"member-email-pending"}>{student.email_verified_at ? "Verified" : "Not yet verified"}</strong></div>
            </div>
            {student.rejection_reason && <p className="member-rejection-note"><strong>Previous decision note:</strong> {student.rejection_reason}</p>}
            {filter === "pending_verification" && canReview && <div className="member-decision-area">
              {rejectingId === student.id ? <div className="member-reject-form"><label htmlFor={"reason-"+student.id}>Reason for rejection</label><textarea id={"reason-"+student.id} value={reason} onChange={e=>setReason(e.target.value)} maxLength={300} placeholder="Briefly explain what needs correction or why this application cannot be accepted."/><div><button className="member-cancel" onClick={()=>{setRejectingId("");setReason("");}}>Cancel</button><button className="member-reject-confirm" disabled={busyId===student.id || !reason.trim()} onClick={()=>void decide(student,"rejected")}>{busyId===student.id?"Saving…":"Confirm rejection"}</button></div></div> :
              <div className="member-decision-actions"><span>{student.email_verified_at ? <><CheckCircle2 size={15}/> Email confirmed. Ready for review.</> : <><Clock3 size={15}/> Waiting for email confirmation.</>}</span><div><button className="member-reject-button" disabled={busyId===student.id} onClick={()=>{setRejectingId(student.id);setReason("");}}>Reject</button><button className="member-approve-button" disabled={!student.email_verified_at || busyId===student.id} onClick={()=>void decide(student,"active")}>{busyId===student.id?"Saving…":"Approve student"}</button></div></div>}
            </div>}
            {filter === "active" && canReview && <div className="member-decision-actions"><span><CheckCircle2 size={15}/> Student has portal access.</span><button className="member-reject-button" disabled={busyId===student.id} onClick={()=>void decide(student,"suspended")}>Suspend access</button></div>}
            {filter === "suspended" && canReview && <div className="member-decision-actions"><span><Clock3 size={15}/> Access is currently suspended.</span><button className="member-approve-button" disabled={busyId===student.id || !student.email_verified_at} onClick={()=>void decide(student,"active")}>Restore access</button></div>}
          </article>)}</div>}
      </section>
      <footer className="admin-footer">NIMechE-NSF University of Jos Chapter · Membership review</footer>
    </section>
  </main>;
}
