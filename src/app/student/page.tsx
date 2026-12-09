"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut, GraduationCap, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase";

type StudentProfile = { full_name: string; username: string; matric_number: string; level_id: number; status: string };

export default function StudentPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let mounted = true;
    async function load() {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) { router.replace("/login"); return; }
      const { data: admin } = await supabase.from("chapter_admins").select("role")
        .eq("user_id", user.id).eq("is_active", true).maybeSingle();
      if (admin) { router.replace("/admin"); return; }
      const { data, error: profileError } = await supabase.from("profiles")
        .select("full_name,username,matric_number,level_id,status").eq("id", user.id).maybeSingle();
      if (profileError || !data) { if (mounted) { setError(profileError?.message ?? "Student profile not found."); setLoading(false); } return; }
      if (data.status !== "active") {
        await supabase.auth.signOut();
        router.replace("/login?status=" + (data.status === "suspended" ? "suspended" : data.status === "rejected" ? "rejected" : "pending"));
        return;
      }
      if (mounted) { setProfile(data); setLoading(false); }
    }
    void load();
    return () => { mounted = false; };
  }, [router]);
  async function signOut() { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }
  if (loading) return <main className="admin-loading"><div className="admin-spinner"/><p>Loading your student space…</p></main>;
  return <main className="admin-loading"><section className="auth-card">
    <Link href="/" className="auth-back">← NIMechE-NSF website</Link>
    <div className="auth-mark auth-logo"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>
    <p className="auth-eyebrow">STUDENT PORTAL</p><h1>Welcome, <em>{profile?.full_name.split(" ")[0] ?? "student"}.</em></h1>
    {error ? <p className="auth-error">{error}</p> : <><p className="auth-intro">Your student membership is approved.</p>
      <div className="auth-success"><ShieldCheck size={18}/> Membership active</div>
      <p className="auth-intro"><strong>Portal username:</strong> @{profile?.username}<br/><strong>Matriculation number:</strong> {profile?.matric_number}<br/><strong>Academic level:</strong> {profile?.level_id} Level</p>
      <p className="auth-secure">Student services, academic resources and dues management will be added to this portal in the next stage.</p></>}
    <button className="auth-submit" onClick={signOut}>Sign out <LogOut size={17}/></button>
  </section></main>;
}