"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, ShieldCheck, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase";
import "../../stories/voices.css";

type PublicProfile = { id: string; full_name: string; username: string; level_id: number };

export default function StudentPublicProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) { router.replace("/login?next=" + encodeURIComponent(`/students/${params.username}`)); return; }
      const { data, error } = await db.from("story_author_profiles")
        .select("author_id,full_name,username,level_id")
        .eq("username", params.username)
        .limit(1)
        .maybeSingle();
      if (!active) return;
      if (error || !data) { setProfile(null); setLoading(false); return; }
      const author = { id: data.author_id, full_name: data.full_name, username: data.username, level_id: data.level_id };
      const { data: avatar } = db.storage.from("student-avatars").getPublicUrl(`${author.id}/avatar`);
      setProfile(author);
      setAvatarUrl(avatar.publicUrl);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [params.username, router]);

  if (loading) return <main className="voices-loading">Loading student profile…</main>;

  return <main className="voices-page student-public-profile">
    <header className="voices-nav">
      <Link href="/stories/community" className="voices-brand"><b>✳</b><span>MechE Voices<small>UNIVERSITY OF JOS</small></span></Link>
      <nav><Link href="/stories/community"><ArrowLeft size={15}/> Back to community</Link></nav>
    </header>
    <section className="public-profile-card">
      {profile ? <>
        <div className="public-profile-avatar">
          {avatarUrl && !avatarFailed ? <Image src={avatarUrl} alt={`${profile.full_name} profile picture`} width={120} height={120} unoptimized onError={() => setAvatarFailed(true)}/> : <UserRound size={48}/>}
        </div>
        <span className="voices-kicker"><ShieldCheck size={14}/> ACTIVE CHAPTER MEMBER</span>
        <h1>{profile.full_name}</h1>
        <p className="public-profile-username">@{profile.username}</p>
        <div className="public-profile-level"><BookOpen size={16}/> {profile.level_id} Level · Mechanical Engineering</div>
        <p className="public-profile-note">A member of the NIMechE-NSF University of Jos student community.</p>
        <Link className="voices-button" href="/stories/community">Back to MechE Voices <ArrowUpRight size={15}/></Link>
      </> : <>
        <div className="public-profile-avatar"><UserRound size={48}/></div>
        <h1>Profile unavailable</h1>
        <p>This student profile may be private or no longer active.</p>
        <Link className="voices-button" href="/stories/community">Return to community</Link>
      </>}
    </section>
  </main>;
}
