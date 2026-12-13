"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, FileUp, ReceiptText, ShieldCheck, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase";
import "./payments.css";

type Profile = { id: string; full_name: string; level_id: number; status: string };
type Dues = { id: string; level_id: number; academic_session: string; amount_minor: number; currency: string; is_active: boolean };
type Settings = { academic_session: string; bank_name: string | null; account_name: string | null; account_number: string | null; transfer_instructions: string | null };
type Payment = { id: string; dues_id: string; provider_reference: string; amount_minor: number; currency: string; payment_method: string | null; status: string; submitted_reference: string | null; rejection_reason: string | null; created_at: string; paid_at: string | null };

const money = (amount: number, currency = "NGN") => new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount / 100);
const statusLabel: Record<string, string> = { pending: "Awaiting verification", success: "Paid", rejected: "Rejected", cancelled: "Cancelled", initialized: "Not completed", failed: "Failed", abandoned: "Abandoned", refunded: "Refunded" };

export default function PaymentsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dues, setDues] = useState<Dues | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { router.replace("/login"); return; }
    const { data: student, error: profileError } = await supabase.from("profiles").select("id,full_name,level_id,status").eq("id", user.id).maybeSingle();
    if (profileError || !student || student.status !== "active") { router.replace("/login"); return; }
    const { data: activeSettings, error: settingsError } = await supabase.from("payment_settings").select("academic_session,bank_name,account_name,account_number,transfer_instructions").eq("is_active", true).maybeSingle();
    if (settingsError) setError(settingsError.message);
    let currentDues: Dues | null = null;
    if (activeSettings) {
      const { data: duesRow, error: duesError } = await supabase.from("level_dues").select("id,level_id,academic_session,amount_minor,currency,is_active").eq("level_id", student.level_id).eq("academic_session", activeSettings.academic_session).eq("is_active", true).maybeSingle();
      if (duesError) setError(duesError.message);
      currentDues = duesRow as Dues | null;
    }
    const { data: history, error: historyError } = await supabase.from("payments").select("id,dues_id,provider_reference,amount_minor,currency,payment_method,status,submitted_reference,rejection_reason,created_at,paid_at").eq("profile_id", user.id).order("created_at", { ascending: false });
    if (historyError) setError(historyError.message);
    setProfile(student as Profile);
    setSettings(activeSettings as Settings | null);
    setDues(currentDues);
    setPayments((history ?? []) as Payment[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  async function submitClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !dues || !file) return;
    setSubmitting(true); setError(""); setNotice("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.replace("/login"); return; }
    const internalRef = "DUES-" + crypto.randomUUID().replaceAll("-", "").toUpperCase();
    const { data: payment, error: paymentError } = await supabase.from("payments").insert({
      profile_id: user.id, dues_id: dues.id, amount_minor: dues.amount_minor, currency: dues.currency,
      provider: "manual", provider_reference: internalRef, payment_method: "bank_transfer",
      submitted_reference: reference.trim(), status: "pending"
    }).select("id").single();
    if (paymentError || !payment) {
      setError(paymentError?.message ?? "Could not create your payment claim.");
      setSubmitting(false); return;
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90);
    const storagePath = `${user.id}/${payment.id}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from("dues-payment-evidence").upload(storagePath, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      setError("Your claim was created, but the evidence upload failed: " + uploadError.message + ". Contact finance before submitting another claim.");
      setSubmitting(false); await load(); return;
    }
    const { error: evidenceError } = await supabase.from("payment_evidence").insert({
      payment_id: payment.id, storage_path: storagePath, original_filename: file.name,
      mime_type: file.type, file_size_bytes: file.size, uploaded_by: user.id
    });
    if (evidenceError) {
      setError("Your transfer claim was saved, but its evidence record could not be saved. Contact finance with reference " + internalRef + ".");
      setSubmitting(false); await load(); return;
    }
    setReference(""); setFile(null); setNotice("Transfer claim submitted. Finance will verify it before your dues are marked as paid.");
    setSubmitting(false); await load();
  }

  if (loading) return <main className="dues-loading"><span className="dues-spinner"/>Loading your dues…</main>;
  const successful = Boolean(dues && payments.some(p => p.dues_id === dues.id && p.status === "success"));
  const openClaim = Boolean(dues && payments.some(p => p.dues_id === dues.id && ["pending", "initialized"].includes(p.status)));
  return <main className="dues-shell">
    <header className="dues-header"><Link href="/student" className="dues-back"><ArrowLeft size={17}/> Student hub</Link><span className="dues-brand">NIMechE-NSF <i>·</i> FINANCE</span></header>
    <section className="dues-intro"><span className="dues-kicker"><Wallet size={15}/> STUDENT FINANCE</span><h1>Your dues,<br/><em>clearly accounted for.</em></h1><p>View the approved amount for your academic level, submit a bank-transfer claim and follow its verification status.</p></section>
    {error && <div className="dues-alert" role="alert">{error}</div>}
    {notice && <div className="dues-notice" role="status"><CheckCircle2 size={18}/>{notice}</div>}
    <section className="dues-summary">
      <div><span>ACADEMIC SESSION</span><strong>{settings?.academic_session ?? "Not configured"}</strong></div>
      <div><span>YOUR LEVEL</span><strong>{profile?.level_id} Level</strong></div>
      <div><span>SESSIONAL DUES</span><strong>{dues ? money(dues.amount_minor, dues.currency) : "Not set"}</strong></div>
      <div><span>PAYMENT STATUS</span><strong className={successful ? "is-paid" : openClaim ? "is-pending" : ""}>{successful ? "Paid" : openClaim ? "Under review" : "Not paid"}</strong></div>
    </section>
    {successful ? <section className="dues-panel dues-paid"><CheckCircle2 size={28}/><div><h2>Payment confirmed</h2><p>Your sessional dues have been recorded as paid. Keep this page as your payment history.</p></div></section> :
      <div className="dues-columns">
        <section className="dues-panel"><span className="dues-kicker">BANK TRANSFER DETAILS</span><h2>Make your transfer</h2>
          {settings?.bank_name && settings.account_name && settings.account_number ? <><div className="dues-bank-details"><div><small>BANK</small><strong>{settings.bank_name}</strong></div><div><small>ACCOUNT NAME</small><strong>{settings.account_name}</strong></div><div><small>ACCOUNT NUMBER</small><strong>{settings.account_number}</strong></div></div><p>{settings.transfer_instructions || "Transfer the exact amount shown above. Use your matriculation number as the transfer narration where possible."}</p></> : <p className="dues-muted">The chapter has not published bank details yet. Please check back later or contact the finance officers.</p>}
        </section>
        <section className="dues-panel"><span className="dues-kicker">SUBMIT A TRANSFER CLAIM</span><h2>Already transferred?</h2>
          {openClaim ? <p className="dues-muted">You already have a payment claim awaiting a decision. Please wait for finance to review it before submitting another.</p> : !dues ? <p className="dues-muted">There is no active dues amount configured for your level and session yet.</p> : !settings?.bank_name ? <p className="dues-muted">Claims will open once the official bank details are published.</p> : <form onSubmit={submitClaim} className="dues-form">
            <label>Bank transfer reference<input required value={reference} onChange={e=>setReference(e.target.value)} maxLength={100} placeholder="Reference from your bank"/></label>
            <label>Upload transfer evidence <small>JPG, PNG or PDF. Maximum 5 MB.</small><input required type="file" accept="image/jpeg,image/png,application/pdf" onChange={e=>setFile(e.target.files?.[0] ?? null)}/></label>
            {file && <p className="dues-file"><FileUp size={16}/>{file.name}</p>}
            <button disabled={submitting || !file}>{submitting ? "Submitting claim…" : "Submit for verification"}</button>
          </form>}
        </section>
      </div>}
    <section className="dues-panel dues-history"><span className="dues-kicker"><ReceiptText size={14}/> PAYMENT RECORD</span><h2>Payment history</h2>
      {payments.length ? <div className="dues-history-list">{payments.map(p=><article key={p.id}><div><strong>{money(p.amount_minor,p.currency)}</strong><small>{new Date(p.created_at).toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"})} · {(p.payment_method ?? "online").replaceAll("_"," ")}</small>{p.rejection_reason && <small className="dues-reason">Reason: {p.rejection_reason}</small>}</div><div className="dues-history-actions"><span className={"dues-status status-"+p.status}>{statusLabel[p.status] ?? p.status}</span>{p.status === "success" && <Link href={`/student/payments/receipt/${p.id}`} className="dues-receipt-link">View receipt <ReceiptText size={14}/></Link>}</div></article>)}</div> : <p className="dues-muted">No payments recorded for your account yet.</p>}
    </section>
    <footer className="dues-footer"><ShieldCheck size={16}/> Payments are not confirmed until verified by an authorised chapter finance officer.</footer>
  </main>;
}
