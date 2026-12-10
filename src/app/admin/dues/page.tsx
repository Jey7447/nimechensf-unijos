"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Banknote, CheckCircle2, Clock3, LogOut, RefreshCw, Save, Search, ShieldCheck, Wallet, XCircle, Settings, Tags, ReceiptText, LayoutDashboard } from "lucide-react";
import { createClient } from "@/lib/supabase";
import "./dues.css";
import AdminWorkspaceNav from "@/components/admin-workspace-nav";

type Level = { id: number; name: string };
type Dues = { id: string; level_id: number; academic_session: string; amount_minor: number; currency: string; is_active: boolean };
type Settings = { academic_session: string; bank_name: string | null; account_name: string | null; account_number: string | null; transfer_instructions: string | null; is_active: boolean };
type Payment = { id: string; profile_id: string; amount_minor: number; currency: string; payment_method: string; status: string; submitted_reference: string | null; created_at: string; rejection_reason: string | null; dues_id: string };
type Profile = { id: string; full_name: string; matric_number: string; level_id: number; status?: string };
type Evidence = { payment_id: string; storage_path: string; original_filename: string | null };

const naira = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(minor / 100);

export default function AdminDuesPage() {
  const router = useRouter();
  const [role, setRole] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [email, setEmail] = useState("");
  const [levels, setLevels] = useState<Level[]>([]);
  const [dues, setDues] = useState<Dues[]>([]);
  const [settings, setSettings] = useState<Settings>({ academic_session: "2026/2027", bank_name: "", account_name: "", account_number: "", transfer_instructions: "", is_active: true });
  const [payments, setPayments] = useState<Payment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [evidence, setEvidence] = useState<Record<string, Evidence>>({});
  const [cash, setCash] = useState({ profile_id: "", level_id: "", amount: "" });
  const [matricSearch, setMatricSearch] = useState("");
  const [offlineStudent, setOfflineStudent] = useState<Profile | null>(null);
  const [offlineNote, setOfflineNote] = useState("");
  const [rejecting, setRejecting] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { router.replace("/login"); return; }
    setEmail(user.email ?? "");
    const { data: admin } = await supabase.from("chapter_admins").select("role").eq("user_id", user.id).eq("is_active", true).maybeSingle();
    if (!admin || !["president", "administrator", "finance", "financial_secretary", "treasurer"].includes(admin.role)) { router.replace("/admin"); return; }
    setRole(admin.role);
    const [levelResult, duesResult, settingsResult, profileResult] = await Promise.all([
      supabase.from("academic_levels").select("id,name").order("id"),
      supabase.from("level_dues").select("id,level_id,academic_session,amount_minor,currency,is_active").order("academic_session").order("level_id"),
      supabase.from("payment_settings").select("academic_session,bank_name,account_name,account_number,transfer_instructions,is_active").eq("is_active", true).maybeSingle(),
      supabase.from("profiles").select("id,full_name,matric_number,level_id").eq("status", "active").order("full_name").limit(1000)
    ]);
    const paymentRows: Payment[] = [];
    let paymentLoadError: { message: string } | null = null;
    for (let offset = 0; ; offset += 500) {
      const { data, error: pageError } = await supabase.from("payments")
        .select("id,profile_id,amount_minor,currency,payment_method,status,submitted_reference,created_at,rejection_reason,dues_id")
        .eq("provider", "manual").order("created_at", { ascending: false }).range(offset, offset + 499);
      if (pageError) { paymentLoadError = pageError; break; }
      const page = (data ?? []) as Payment[];
      paymentRows.push(...page);
      if (page.length < 500) break;
    }
    const paymentIds = paymentRows.filter(payment => payment.status === "pending").map(payment => payment.id);
    const evidenceResult = paymentIds.length
      ? await supabase.from("payment_evidence").select("payment_id,storage_path,original_filename").in("payment_id", paymentIds)
      : { data: [], error: null };
    const firstError = [levelResult,duesResult,settingsResult,profileResult,evidenceResult].find(x=>x.error)?.error ?? paymentLoadError;
    if (firstError) setError(firstError.message);
    setLevels((levelResult.data ?? []) as Level[]);
    setDues((duesResult.data ?? []) as Dues[]);
    if (settingsResult.data) setSettings(settingsResult.data as Settings);
    setPayments(paymentRows);
    setEvidence(Object.fromEntries(((evidenceResult.data ?? []) as Evidence[]).map(item=>[item.payment_id,item])));
    setProfiles(Object.fromEntries(((profileResult.data ?? []) as Profile[]).map(p=>[p.id,p])));
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("settings"); setError(""); setNotice("");
    const supabase = createClient();
    const { error: offError } = await supabase.from("payment_settings").update({ is_active: false }).eq("is_active", true);
    if (offError) { setError(offError.message); setBusy(""); return; }
    const payload = { ...settings, bank_name: settings.bank_name || null, account_name: settings.account_name || null, account_number: settings.account_number || null, transfer_instructions: settings.transfer_instructions || null, is_active: true };
    const { error: saveError } = await supabase.from("payment_settings").upsert(payload, { onConflict: "academic_session" });
    if (saveError) setError(saveError.message); else setNotice("Session and bank instructions saved.");
    setBusy(""); await load();
  }

  async function saveDues(levelId: number, amount: string) {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) { setError("Enter a valid dues amount greater than zero."); return; }
    setBusy("level-"+levelId); setError(""); setNotice("");
    const payload = { level_id: levelId, academic_session: settings.academic_session, amount_minor: Math.round(value * 100), currency: "NGN", is_active: true };
    const { error: saveError } = await createClient().from("level_dues").upsert(payload, { onConflict: "level_id,academic_session" });
    if (saveError) setError(saveError.message); else setNotice("Level dues updated.");
    setBusy(""); await load();
  }

  async function openEvidence(paymentId: string) {
    const item = evidence[paymentId];
    if (!item) { setError("No transfer evidence has been uploaded for this claim."); return; }
    const { data, error: signedError } = await createClient().storage.from("dues-payment-evidence").createSignedUrl(item.storage_path, 600);
    if (signedError || !data?.signedUrl) { setError(signedError?.message ?? "Could not open transfer evidence."); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function decide(payment: Payment, status: "success" | "rejected") {
    if (status === "rejected" && !reason.trim()) { setError("Add a reason before rejecting this claim."); return; }
    setBusy(payment.id); setError(""); setNotice("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    const { error: updateError } = await supabase.from("payments").update({
      status, verified_by: user.id, rejection_reason: status === "rejected" ? reason.trim() : null
    }).eq("id", payment.id).eq("status", "pending");
    if (updateError) setError(updateError.message); else setNotice(status === "success" ? "Transfer marked as paid." : "Transfer claim rejected.");
    setBusy(""); setRejecting(""); setReason(""); await load();
  }


  async function findOfflineStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice(""); setOfflineStudent(null);
    const matric = matricSearch.trim().toUpperCase();
    if (!matric) return;
    const { data, error: lookupError } = await createClient().from("profiles")
      .select("id,full_name,matric_number,level_id,status")
      .eq("matric_number", matric).maybeSingle();
    if (lookupError) { setError(lookupError.message); return; }
    if (!data) { setError("No student account matches that matriculation number."); return; }
    if (data.status !== "active") { setError("This student's membership is not active. Payment cannot be recorded."); return; }
    setOfflineStudent(data as Profile);
  }

  async function confirmOfflinePayment() {
    if (!["administrator", "finance", "financial_secretary", "treasurer"].includes(role) || !offlineStudent) { setError("Only authorised chapter administrators can confirm offline payments."); return; }
    const levelDues = dues.find(d=>d.level_id===offlineStudent.level_id && d.academic_session===settings.academic_session && d.is_active);
    if (!levelDues) { setError("No dues amount is configured for this student's level and active session."); return; }
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) return router.replace("/login");
    setBusy("offline"); setError(""); setNotice("");
    const { error: insertError } = await createClient().from("payments").insert({
      profile_id: offlineStudent.id, dues_id: levelDues.id,
      amount_minor: levelDues.amount_minor, currency: levelDues.currency,
      provider: "manual", payment_method: "offline", status: "success",
      recorded_by: user.id, verified_by: user.id,
      notes: offlineNote.trim() || "Offline dues payment confirmed by an authorised administrator."
    });
    if (insertError) setError(insertError.message);
    else {
      setNotice("Offline payment confirmed for " + offlineStudent.full_name + ". The receipt is now available in the student's portal.");
      setOfflineStudent(null); setMatricSearch(""); setOfflineNote("");
    }
    setBusy(""); await load();
  }

  async function recordCash(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!["administrator", "finance", "financial_secretary", "treasurer"].includes(role)) { setError("Only finance officers can record cash payments."); return; }
    const student = profiles[cash.profile_id];
    const levelDues = dues.find(d=>d.level_id===student?.level_id && d.academic_session===settings.academic_session && d.is_active);
    if (!student || !levelDues) { setError("Choose an active student with dues configured for the current session."); return; }
    const { data: { user } } = await createClient().auth.getUser();
    if (!user) return router.replace("/login");
    setBusy("cash"); setError(""); setNotice("");
    const { error: insertError } = await createClient().from("payments").insert({
      profile_id: student.id, dues_id: levelDues.id, amount_minor: levelDues.amount_minor, currency: levelDues.currency,
      provider: "manual", payment_method: "cash", status: "success", recorded_by: user.id, verified_by: user.id
    });
    if (insertError) setError(insertError.message); else { setNotice("Cash payment recorded and confirmed."); setCash({profile_id:"",level_id:"",amount:""}); }
    setBusy(""); await load();
  }

  async function signOut() { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }

  if (loading) return <main className="finance-loading">Loading finance workspace…</main>;
  const pending = payments.filter(p=>p.status==="pending" && p.payment_method==="bank_transfer");
  return <main className="finance-shell"><AdminWorkspaceNav/>
    <aside className="finance-sidebar"><Link href="/" className="finance-brand"><Image src="/images/nimeche-logo.png" alt="" width={44} height={44}/><span><b>NIMechE-NSF</b><small>UNIVERSITY OF JOS</small></span></Link><p>FINANCE WORKSPACE</p><Link href="/student">Student portal</Link><Link href="/admin"><ArrowLeft size={16}/> Admin overview</Link><nav className="finance-nav" aria-label="Dues management sections"><button className={activeSection==="overview"?"active":""} onClick={()=>setActiveSection("overview")}><LayoutDashboard size={16}/> Overview</button><button className={activeSection==="settings"?"active":""} onClick={()=>setActiveSection("settings")}><Settings size={16}/> Session & bank details</button><button className={activeSection==="pricing"?"active":""} onClick={()=>setActiveSection("pricing")}><Tags size={16}/> Level-based dues</button>{["administrator","finance","financial_secretary","treasurer"].includes(role)&&<><button className={activeSection==="offline"?"active":""} onClick={()=>setActiveSection("offline")}><Search size={16}/> Offline confirmation</button><button className={activeSection==="cash"?"active":""} onClick={()=>setActiveSection("cash")}><Banknote size={16}/> Cash desk</button></>}<button className={activeSection==="claims"?"active":""} onClick={()=>setActiveSection("claims")}><Clock3 size={16}/> Transfer verification <b>{pending.length}</b></button><button className={activeSection==="ledger"?"active":""} onClick={()=>setActiveSection("ledger")}><ReceiptText size={16}/> Payment ledger</button></nav><div className="finance-user"><span>{email}</span><small>{role}</small><button onClick={signOut}><LogOut size={15}/> Sign out</button></div></aside>
    <section className="finance-main"><header className="finance-top"><div><span>CHAPTER FINANCE</span><h1>{({overview:"Dues overview",settings:"Session & bank details",pricing:"Level-based dues",offline:"Offline payment confirmation",cash:"Cash desk",claims:"Transfer verification",ledger:"Payment ledger"} as Record<string,string>)[activeSection]}</h1></div><button onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></header>
      {error && <div className="finance-error" role="alert">{error}</div>}{notice && <div className="finance-notice" role="status"><CheckCircle2 size={17}/>{notice}</div>}
      {activeSection === "overview" && <><div className="finance-stats"><article><small>AWAITING REVIEW</small><strong>{pending.length}</strong></article><article><small>PAYMENT RECORDS</small><strong>{payments.length}</strong></article><article><small>ACTIVE SESSION</small><strong>{settings.academic_session}</strong></article></div><div className="finance-overview-grid"><article><span>SESSION</span><strong>{settings.academic_session}</strong><small>{settings.bank_name ? settings.bank_name+" · bank details saved" : "Bank details not configured"}</small></article><article><span>LEVEL RATES</span><strong>{dues.filter(d=>d.academic_session===settings.academic_session && d.is_active).length} / {levels.length}</strong><small>Academic levels configured</small></article><article><span>TRANSFER CLAIMS</span><strong>{pending.length}</strong><small>Awaiting finance review</small></article></div></>}
      {activeSection === "settings" && <section className="finance-panel"><span className="finance-eyebrow">SESSION & TRANSFER DETAILS</span><h2>Payment instructions</h2><form className="finance-settings-form" onSubmit={saveSettings}>
        <label>Academic session<input required value={settings.academic_session} onChange={e=>setSettings({...settings,academic_session:e.target.value})} placeholder="2026/2027" pattern="[0-9]{4}/[0-9]{4}"/></label>
        <label>Bank name<input value={settings.bank_name ?? ""} onChange={e=>setSettings({...settings,bank_name:e.target.value})}/></label>
        <label>Account name<input value={settings.account_name ?? ""} onChange={e=>setSettings({...settings,account_name:e.target.value})}/></label>
        <label>Account number<input value={settings.account_number ?? ""} onChange={e=>setSettings({...settings,account_number:e.target.value})} inputMode="numeric" maxLength={20}/></label>
        <label className="wide">Transfer instructions<textarea value={settings.transfer_instructions ?? ""} onChange={e=>setSettings({...settings,transfer_instructions:e.target.value})}/></label>
        <button disabled={busy==="settings"}><Save size={16}/>{busy==="settings"?"Saving…":"Save session & bank details"}</button>
      </form></section>}
      {activeSection === "pricing" && <section className="finance-panel"><span className="finance-eyebrow">LEVEL-BASED PRICING</span><h2>Set sessional dues</h2><p className="finance-muted">Amounts are entered in naira. The database stores them in kobo.</p><div className="finance-level-grid">{levels.map(level=>{const row=dues.find(d=>d.level_id===level.id && d.academic_session===settings.academic_session);return <LevelAmount key={level.id} level={level} current={row} busy={busy==="level-"+level.id} onSave={amount=>void saveDues(level.id,amount)}/>})}</div></section>}
      {activeSection === "offline" && ["administrator","finance","financial_secretary","treasurer"].includes(role) && <section className="finance-panel"><span className="finance-eyebrow"><Search size={14}/> OFFLINE PAYMENT CONFIRMATION</span><h2>Confirm an offline payment</h2><p className="finance-muted">Find the student by matriculation number. Confirm only after you have verified that the student has already paid offline. The configured full dues amount will be recorded and a receipt will appear in their portal.</p><form className="finance-cash-form" onSubmit={findOfflineStudent}><label>Student matriculation number<input value={matricSearch} onChange={e=>setMatricSearch(e.target.value.toUpperCase())} placeholder="Enter exact matric number" required/></label><button><Search size={15}/> Find student</button></form>{offlineStudent && <div className="finance-offline-match"><div><strong>{offlineStudent.full_name}</strong><small>{offlineStudent.matric_number} · {offlineStudent.level_id} Level · {settings.academic_session}</small><b>{naira(dues.find(d=>d.level_id===offlineStudent.level_id && d.academic_session===settings.academic_session && d.is_active)?.amount_minor ?? 0)}</b></div><label>Optional note<input value={offlineNote} onChange={e=>setOfflineNote(e.target.value)} placeholder="e.g. Cash received at department office"/></label><button disabled={busy==="offline"} onClick={()=>void confirmOfflinePayment()}><CheckCircle2 size={15}/>{busy==="offline"?"Confirming…":"Confirm payment and issue receipt"}</button></div>}</section>}
      {activeSection === "cash" && ["administrator","finance","financial_secretary","treasurer"].includes(role) && <section className="finance-panel"><span className="finance-eyebrow"><Banknote size={14}/> CASH DESK</span><h2>Record cash received</h2><form className="finance-cash-form" onSubmit={recordCash}><label>Student<select required value={cash.profile_id} onChange={e=>setCash({...cash,profile_id:e.target.value})}><option value="">Choose student</option>{Object.values(profiles).map(p=><option key={p.id} value={p.id}>{p.full_name} · {p.matric_number} · {p.level_id} Level</option>)}</select></label><button disabled={busy==="cash" || !cash.profile_id}>{busy==="cash"?"Recording…":"Record full cash payment"}</button></form><p className="finance-muted">Cash is recorded as received and confirmed immediately. The configured full amount for the student’s level is used.</p></section>}
      {activeSection === "claims" && <section className="finance-panel" id="claims"><span className="finance-eyebrow"><Clock3 size={14}/> TRANSFER VERIFICATION</span><h2>Claims awaiting review</h2>{pending.length ? <div className="finance-claim-list">{pending.map(payment=>{const student=profiles[payment.profile_id];return <article key={payment.id}><div className="finance-claim-head"><div><strong>{student?.full_name ?? "Student record unavailable"}</strong><small>{student?.matric_number ?? payment.profile_id} · {student?.level_id ?? "?"} Level</small></div><b>{naira(payment.amount_minor)}</b></div><p>Bank reference: <strong>{payment.submitted_reference || "Not supplied"}</strong></p><p>{evidence[payment.id] ? <button className="finance-evidence-link" onClick={()=>void openEvidence(payment.id)}>View {evidence[payment.id].original_filename || "transfer evidence"}</button> : <strong className="finance-no-evidence">Evidence missing</strong>}</p><small>Submitted {new Date(payment.created_at).toLocaleString("en-NG")}</small><div className="finance-claim-actions">{rejecting===payment.id?<div className="finance-reject"><input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Reason for rejection"/><button disabled={busy===payment.id || !reason.trim()} onClick={()=>void decide(payment,"rejected")}><XCircle size={15}/> Confirm rejection</button><button onClick={()=>{setRejecting("");setReason("");}}>Cancel</button></div>:<><button disabled={busy===payment.id || !evidence[payment.id]} onClick={()=>void decide(payment,"success")}><CheckCircle2 size={15}/> Verify payment</button><button className="finance-reject-button" disabled={busy===payment.id} onClick={()=>{setRejecting(payment.id);setReason("");}}>Reject claim</button></>}</div></article>})}</div>:<p className="finance-muted">No bank-transfer claims are waiting for review.</p>}</section>}
      {activeSection === "ledger" && (() => {
        const confirmedPayments = payments.filter(payment => payment.status === "success");
        const duesById = Object.fromEntries(dues.map(item => [item.id, item]));
        const currentSessionPayments = confirmedPayments.filter(payment => duesById[payment.dues_id]?.academic_session === settings.academic_session);
        const totalCollected = currentSessionPayments.reduce((sum, payment) => sum + payment.amount_minor, 0);
        const allTimeCollected = confirmedPayments.reduce((sum, payment) => sum + payment.amount_minor, 0);
        const levelRows = levels.map(level => {
          const levelDuesIds = new Set(dues.filter(item => item.level_id === level.id).map(item => item.id));
          const allLevelPayments = confirmedPayments.filter(payment => levelDuesIds.has(payment.dues_id));
          const sessionLevelPayments = allLevelPayments.filter(payment => duesById[payment.dues_id]?.academic_session === settings.academic_session);
          const sessionPayers = new Set(sessionLevelPayments.map(payment => payment.profile_id));
          const allTimePayers = new Set(allLevelPayments.map(payment => payment.profile_id));
          return { level, sessionAmount: sessionLevelPayments.reduce((sum, payment) => sum + payment.amount_minor, 0), sessionPaymentCount: sessionLevelPayments.length, sessionPeople: sessionPayers.size, allTimeAmount: allLevelPayments.reduce((sum, payment) => sum + payment.amount_minor, 0), allTimePaymentCount: allLevelPayments.length, allTimePeople: allTimePayers.size };
        });
        return <>
          <section className="finance-ledger-summary">
            <article><span>COLLECTED THIS SESSION · {settings.academic_session}</span><strong>{naira(totalCollected)}</strong><small>{new Set(currentSessionPayments.map(payment=>payment.profile_id)).size} students paid · {currentSessionPayments.length} payment records</small></article>
            <article><span>ALL-TIME COLLECTIONS</span><strong>{naira(allTimeCollected)}</strong><small>{new Set(confirmedPayments.map(payment=>payment.profile_id)).size} students paid · {confirmedPayments.length} payment records</small></article>
            <article><span>AWAITING CONFIRMATION</span><strong>{payments.filter(payment=>payment.status==="pending").length}</strong><small>Pending claims excluded from collected totals</small></article>
          </section>
          <section className="finance-panel"><span className="finance-eyebrow">SESSION BREAKDOWN · {settings.academic_session}</span><h2>Collections by academic level</h2>
            <div className="finance-level-ledger">
              {levelRows.map(row=><article key={row.level.id}>
                <div className="finance-level-ledger-title"><strong>{row.level.name}</strong><span>{row.sessionPeople} students paid</span></div>
                <b>{naira(row.sessionAmount)}</b>
                <small>Collected this session · {row.sessionPaymentCount} payment records</small>
                <div className="finance-level-ledger-meta"><span>All-time: <strong>{naira(row.allTimeAmount)}</strong></span><span>{row.allTimePeople} students · {row.allTimePaymentCount} records</span></div>
              </article>)}
            </div>
            <div className="finance-level-ledger-total"><span>ALL LEVELS · SESSION TOTAL</span><strong>{naira(totalCollected)}</strong><small>{new Set(currentSessionPayments.map(payment=>payment.profile_id)).size} students paid · {currentSessionPayments.length} records</small></div>
          </section>
          <section className="finance-panel"><span className="finance-eyebrow">STUDENT PAYMENT PARTICIPATION · {settings.academic_session}</span><h2>How many students have paid?</h2>
            <div className="finance-level-ledger">
              {levelRows.map(row=><article key={row.level.id}>
                <div className="finance-level-ledger-title"><strong>{row.level.name}</strong><span>Unique students</span></div>
                <b>{row.sessionPeople.toLocaleString()}</b>
                <small>Students with confirmed dues payments</small>
                <div className="finance-level-ledger-meta"><span>{row.sessionPaymentCount} payment records</span></div>
              </article>)}
            </div>
            <div className="finance-level-ledger-total"><span>ALL LEVELS · STUDENTS PAID</span><strong>{new Set(currentSessionPayments.map(payment=>payment.profile_id)).size.toLocaleString()}</strong><small>Unique students with a successful payment in {settings.academic_session}</small></div>
          </section>
          <section className="finance-panel"><span className="finance-eyebrow">PAYMENT RECORDS</span><h2>Payment ledger</h2>{payments.length ? <div className="finance-ledger">{payments.slice(0,100).map(p=><div key={p.id}><span>{profiles[p.profile_id]?.full_name ?? "Student"}<small>{profiles[p.profile_id]?.matric_number ?? "Matric number unavailable"} · {profiles[p.profile_id]?.level_id ? levels.find(level=>level.id===profiles[p.profile_id].level_id)?.name ?? profiles[p.profile_id].level_id+" Level" : "Level unavailable"} · {p.payment_method?.replaceAll("_"," ") ?? "Online"} · {new Date(p.created_at).toLocaleDateString("en-NG")}</small></span><b>{naira(p.amount_minor)}</b><em className={"ledger-"+p.status}>{p.status}</em></div>)}</div> : <p className="finance-muted">No payment records yet.</p>}</section>
        </>;
      })()}
      <footer className="finance-footer"><ShieldCheck size={15}/> All payment decisions are recorded in the audit history.</footer>
    </section>
  </main>;
}

function LevelAmount({level,current,busy,onSave}:{level:Level;current?:Dues;busy:boolean;onSave:(amount:string)=>void}) {
  const [amount,setAmount]=useState(current ? String(current.amount_minor/100) : "");
  useEffect(()=>setAmount(current ? String(current.amount_minor/100) : ""),[current?.amount_minor]);
  return <form className="finance-level-card" onSubmit={e=>{e.preventDefault();onSave(amount);}}><span>{level.name}</span><strong>{current ? naira(current.amount_minor) : "Not configured"}</strong><label>Amount (₦)<input required type="number" min="1" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 5000"/></label><button disabled={busy}>{busy?"Saving…":current?"Update amount":"Set amount"}</button></form>;
}
