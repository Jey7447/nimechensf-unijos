"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase";
import "./receipt.css";

type Receipt = { id: string; provider_reference: string; amount_minor: number; currency: string; payment_method: string | null; status: string; paid_at: string | null; created_at: string; notes: string | null; profile_id: string; dues_id: string };
type Student = { full_name: string; matric_number: string; level_id: number };
type Dues = { academic_session: string };
const formatMoney=(minor:number,currency:string)=>new Intl.NumberFormat("en-NG",{style:"currency",currency}).format(minor/100);

export default function PaymentReceiptPage() {
  const params=useParams<{id:string}>();
  const router=useRouter();
  const [payment,setPayment]=useState<Receipt|null>(null);
  const [student,setStudent]=useState<Student|null>(null);
  const [dues,setDues]=useState<Dues|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let alive=true;
    async function load(){
      const supabase=createClient();
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError||!user){router.replace("/login");return;}
      const {data:row,error:paymentError}=await supabase.from("payments").select("id,provider_reference,amount_minor,currency,payment_method,status,paid_at,created_at,notes,profile_id,dues_id").eq("id",params.id).eq("profile_id",user.id).maybeSingle();
      if(paymentError||!row){if(alive){setError(paymentError?.message??"Receipt not found for this student account.");setLoading(false);}return;}
      if(row.status!=="success"){if(alive){setError("This payment has not been confirmed, so a receipt is not available yet.");setLoading(false);}return;}
      const [profileResult,duesResult]=await Promise.all([
        supabase.from("profiles").select("full_name,matric_number,level_id").eq("id",user.id).single(),
        supabase.from("level_dues").select("academic_session").eq("id",row.dues_id).single()
      ]);
      if(alive){setPayment(row as Receipt);setStudent(profileResult.data as Student|null);setDues(duesResult.data as Dues|null);if(profileResult.error||duesResult.error)setError("Some receipt details could not be loaded.");setLoading(false);}
    }
    void load();return()=>{alive=false;};
  },[params.id,router]);
  if(loading)return <main className="receipt-loading">Preparing your receipt…</main>;
  if(error||!payment||!student)return <main className="receipt-loading"><p>{error||"Receipt unavailable."}</p><Link href="/student/payments">Back to payments</Link></main>;
  return <main className="receipt-shell">
    <div className="receipt-toolbar"><Link href="/student/payments"><ArrowLeft size={16}/> Back to payments</Link><button onClick={()=>window.print()}><Printer size={16}/> Print receipt</button></div>
    <article className="receipt-paper">
      <header><img className="receipt-logo" src="/images/nimeche-logo.png" alt="NIMechE-NSF University of Jos logo" /><div><strong>NIMechE-NSF</strong><small>UNIVERSITY OF JOS CHAPTER</small></div><span className="receipt-paid">PAID</span></header>
      <div className="receipt-rule"/>
      <p className="receipt-eyebrow">OFFICIAL PAYMENT RECEIPT</p><h1>Payment received.</h1><p className="receipt-subtitle">This receipt confirms that your sessional departmental dues have been recorded by the chapter finance office.</p>
      <section className="receipt-amount"><small>AMOUNT PAID</small><strong>{formatMoney(payment.amount_minor,payment.currency)}</strong><span>{dues?.academic_session??"Academic session"}</span></section>
      <section className="receipt-details">
        <div><small>STUDENT NAME</small><strong>{student.full_name}</strong></div><div><small>MATRICULATION NUMBER</small><strong>{student.matric_number}</strong></div>
        <div><small>ACADEMIC LEVEL</small><strong>{student.level_id} Level</strong></div><div><small>PAYMENT DATE</small><strong>{new Date(payment.paid_at??payment.created_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</strong></div>
        <div><small>PAYMENT METHOD</small><strong>{payment.payment_method==="offline"?"Offline payment":payment.payment_method?.replaceAll("_"," ")??"Online payment"}</strong></div>
        <div><small>RECEIPT NUMBER</small><strong>{payment.provider_reference}</strong></div>
      </section>
      {payment.notes&&<p className="receipt-note">{payment.notes}</p>}
      <footer><ShieldCheck size={17}/><span>Verified by NIMechE-NSF University of Jos Chapter Finance Office.<br/>Keep this receipt for your records.</span></footer>
      <div className="receipt-bottom">NIMechE-NSF · ENGINEERING IN MOTION</div>
    </article>
  </main>;
}
