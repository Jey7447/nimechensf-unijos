"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, LogOut, Menu, RefreshCw, ShieldCheck, UserCheck, UserX, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase";
import AdminWorkspaceNav from "@/components/admin-workspace-nav";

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
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [appointmentRows, setAppointmentRows] = useState<Array<{user_id:string;role:string;is_active:boolean;appointed_at:string;full_name:string;matric_number:string;email:string|null}>>([]);
  const [candidateQuery, setCandidateQuery] = useState("");
  const [candidates, setCandidates] = useState<Array<{id:string;full_name:string;matric_number:string;email:string|null}>>([]);
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [selectedRole, setSelectedRole] = useState("president");
  const [appointmentBusy, setAppointmentBusy] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true); setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { router.replace("/login"); return; }
    setEmail(user.email ?? "");
    setIsSuperAdmin(user.id === "f3cc7f4c-2768-43b8-ac21-42672cf6ab09");
    const { data: admin, error: adminError } = await supabase.from("chapter_admins")
      .select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
    if (adminError || !admin) { await supabase.auth.signOut(); router.replace("/login"); return; }
    setRole(admin.role);
    if (user.id === "f3cc7f4c-2768-43b8-ac21-42672cf6ab09") {
      const { data: appointments, error: appointmentError } = await supabase
        .from("chapter_admins").select("user_id,role,is_active,appointed_at")
        .neq("user_id", user.id).order("appointed_at", { ascending: false });
      if (appointmentError) setError(appointmentError.message);
      else if (appointments?.length) {
        const ids = appointments.map(item => item.user_id);
        const { data: appointmentProfiles, error: peopleError } = await supabase
          .from("profiles").select("id,full_name,matric_number,email").in("id", ids);
        if (peopleError) setError(peopleError.message);
        else {
          const people = new Map((appointmentProfiles ?? []).map(person => [person.id, person]));
          setAppointmentRows(appointments.map(item => ({...item, ...(people.get(item.user_id) ?? {full_name:"Former student record",matric_number:"",email:null})})));
        }
      } else setAppointmentRows([]);
    }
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

  async function searchAppointmentCandidates() {
    const term = candidateQuery.trim();
    if (!term) { setCandidates([]); setError("Enter a name or matriculation number to search."); return; }
    setAppointmentBusy(true); setError("");
    const supabase = createClient();
    const [byName, byMatric] = await Promise.all([
      supabase.from("profiles").select("id,full_name,matric_number,email")
        .eq("status","active").not("email_verified_at","is",null).ilike("full_name", `%${term}%`).limit(8),
      supabase.from("profiles").select("id,full_name,matric_number,email")
        .eq("status","active").not("email_verified_at","is",null).ilike("matric_number", `%${term}%`).limit(8),
    ]);
    const problem = byName.error ?? byMatric.error;
    if (problem) setError(problem.message);
    else {
      const unique = new Map([...(byName.data ?? []), ...(byMatric.data ?? [])].map(person => [person.id, person]));
      setCandidates([...unique.values()]);
      setSelectedCandidate("");
      if (!unique.size) setNotice("No approved, email-verified student matched that search.");
    }
    setAppointmentBusy(false);
  }

  async function saveAppointment() {
    if (!selectedCandidate) { setError("Choose a student first."); return; }
    setAppointmentBusy(true); setError(""); setNotice("");
    const { error: saveError } = await createClient().rpc("manage_chapter_appointment", {
      p_user_id: selectedCandidate, p_role: selectedRole, p_is_active: true,
    });
    if (saveError) setError(saveError.message);
    else { setNotice("Executive appointment saved."); setCandidates([]); setSelectedCandidate(""); setCandidateQuery(""); await load(); }
    setAppointmentBusy(false);
  }

  async function revokeAppointment(userId: string) {
    if (!window.confirm("Remove this executive appointment? The student's membership will remain active.")) return;
    setAppointmentBusy(true); setError(""); setNotice("");
    const { error: revokeError } = await createClient().rpc("manage_chapter_appointment", {
      p_user_id: userId, p_role: null, p_is_active: false,
    });
    if (revokeError) setError(revokeError.message);
    else { setNotice("Executive appointment removed. Student membership was not changed."); await load(); }
    setAppointmentBusy(false);
  }

  const executiveRoles = [
    ["president","President"],["vice_president","Vice President"],
    ["general_secretary","General Secretary"],["assistant_secretary_general","Assistant Secretary General"],
    ["public_relations_officer","Public Relations Officer"],["financial_secretary","Financial Secretary"],
    ["treasurer","Treasurer"],["welfare_secretary","Welfare Secretary"],
    ["director_socials","Director of Socials"],["director_sports","Director of Sports"],
  ];

  async function signOut() { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }
  const canReview = ["president", "administrator", "general_secretary", "assistant_secretary_general"].includes(role);
  const counts = { pending_verification: "Awaiting review", active: "Approved", rejected: "Rejected", suspended: "Suspended" };

  if (loading) return <main className="admin-loading"><div className="admin-spinner"/><p>Loading student applications…</p></main>;

  return <main className="admin-shell"><AdminWorkspaceNav/>
    <aside className={`admin-sidebar${mobileNavOpen ? " is-open" : ""}`}>
      <Link href="/" className="admin-brand"><span className="admin-brand-mark"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={48} height={48}/></span><span><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS</small></span></Link>
      <button type="button" className="admin-mobile-menu" aria-expanded={mobileNavOpen} aria-controls="admin-workspace-navigation" onClick={() => setMobileNavOpen(open => !open)}><span>{mobileNavOpen ? "Close menu" : "Workspace menu"}</span>{mobileNavOpen ? <X size={18}/> : <Menu size={18}/>}</button>
      <div id="admin-workspace-navigation" className="admin-sidebar-navigation"><p className="admin-nav-label">WORKSPACE</p>
      <Link onClick={() => setMobileNavOpen(false)} className="admin-nav" href="/admin"><ArrowLeft size={17}/> Overview</Link>
      <Link onClick={() => setMobileNavOpen(false)} className="admin-nav active" href="/admin/members"><Users size={17}/> Student applications</Link>
      </div>
      <div className="admin-sidebar-bottom"><div className="admin-user"><div className="admin-avatar">{email.slice(0,1).toUpperCase()}</div><div><strong>{email}</strong><small>{role}</small></div></div><button onClick={signOut} className="admin-signout"><LogOut size={16}/> Sign out</button></div>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><div><span className="admin-kicker">CHAPTER MEMBERSHIP</span><h1>Student applications</h1></div><div className="admin-top-actions"><Link className="admin-refresh" href="/student">Student portal</Link><span className="admin-role"><ShieldCheck size={15}/> {role}</span><button onClick={()=>void load()} className="admin-refresh" disabled={refreshing}><RefreshCw size={16} className={refreshing ? "spin" : ""}/> Refresh</button></div></header>
      <div className="admin-welcome"><div><span>MEMBERSHIP REVIEW DESK</span><h2>Every member starts somewhere.</h2><p>Check each student&apos;s university details and email verification before granting chapter access.</p></div><div className="admin-welcome-icon"><UserCheck size={38}/></div></div>
      {!canReview && <div className="admin-alert">You have read-only access to student applications. Only the President, General Secretary and Assistant Secretary General can make membership decisions.</div>}
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="member-review-notice" role="status"><CheckCircle2 size={17}/>{notice}</div>}
      {isSuperAdmin && <section className="admin-panel" style={{marginBottom:24}}>
        <div className="admin-panel-heading"><div><span className="admin-kicker">SUPER-ADMIN CONTROL</span><h3>Executive appointments</h3></div><span className="admin-count">Restricted access</span></div>
        <p>Only your designated admin account can appoint, change or remove elected officers. Students must already have verified their email and have approved membership.</p>
        <div style={{display:"grid",gridTemplateColumns:"minmax(180px,1fr) auto",gap:10,margin:"18px 0"}}>
          <input aria-label="Search student by name or matriculation number" value={candidateQuery} onChange={e=>setCandidateQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")void searchAppointmentCandidates();}} placeholder="Search name or matric number" />
          <button className="admin-refresh" disabled={appointmentBusy} onClick={()=>void searchAppointmentCandidates()}>Search students</button>
        </div>
        {candidates.length>0 && <div style={{display:"grid",gap:8,marginBottom:16}}>
          <label htmlFor="appointment-student">Select student</label>
          <select id="appointment-student" value={selectedCandidate} onChange={e=>setSelectedCandidate(e.target.value)}>
            <option value="">Choose an approved student</option>
            {candidates.map(person=><option key={person.id} value={person.id}>{person.full_name} · {person.matric_number} · {person.email ?? "No email"}</option>)}
          </select>
          <label htmlFor="appointment-role">Executive position</label>
          <select id="appointment-role" value={selectedRole} onChange={e=>setSelectedRole(e.target.value)}>
            {executiveRoles.map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
          <button className="member-approve-button" disabled={appointmentBusy || !selectedCandidate} onClick={()=>void saveAppointment()}>{appointmentBusy?"Saving…":"Assign / update position"}</button>
        </div>}
        <h4 style={{marginTop:24}}>Current and previous appointments</h4>
        {appointmentRows.length===0 ? <p>No executive appointments have been recorded yet.</p> : <div className="member-application-list">
          {appointmentRows.map(item=><article className="member-application" key={item.user_id}>
            <div className="member-application-head"><div><h3>{item.full_name}</h3><span>{item.matric_number} · {item.email ?? "No email"}</span></div><span className={"member-status "+(item.is_active?"active":"suspended")}>{item.is_active?"Active appointment":"Removed"}</span></div>
            <div className="member-decision-actions"><span>{executiveRoles.find(([value])=>value===item.role)?.[1] ?? item.role}</span>{item.is_active && <button className="member-reject-button" disabled={appointmentBusy} onClick={()=>void revokeAppointment(item.user_id)}>Remove appointment</button>}</div>
          </article>)}
        </div>}
      </section>}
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
