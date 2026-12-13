"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, CalendarDays, FileText, Image as ImageIcon, LayoutDashboard, Users, Wallet, Vote, Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase";

const items = [
  { href: "/admin", label: "Overview", icon: Activity, roles: ["president","administrator","moderator","editor","finance","vice_president","general_secretary","assistant_secretary_general","public_relations_officer","financial_secretary","treasurer","welfare_secretary","director_socials","director_sports"] },
  { href: "/admin#student-analytics", label: "Student analytics", icon: Users, roles: ["president","administrator","moderator","editor","finance","vice_president","general_secretary","assistant_secretary_general","public_relations_officer","financial_secretary","treasurer","director_socials"] },
  { href: "/admin/members", label: "Student applications", icon: Users, roles: ["president","administrator","vice_president","general_secretary","assistant_secretary_general"] },
  { href: "/admin/dues", label: "Dues & payments", icon: Wallet, roles: ["president","administrator","finance","financial_secretary","treasurer"] },
  { href: "/admin/polls", label: "Poll management", icon: Vote, roles: ["president","administrator","general_secretary","assistant_secretary_general","public_relations_officer","director_socials"] },
  { href: "/admin/projects", label: "Project review", icon: Wrench, roles: ["president","administrator","vice_president","editor","general_secretary","assistant_secretary_general","public_relations_officer"] },
  { href: "/admin/stories", label: "Story review", icon: BookOpen, roles: ["president","administrator","vice_president","moderator","editor","general_secretary","assistant_secretary_general","public_relations_officer"] },
  { href: "/admin/content", label: "Content management", icon: FileText, roles: ["president","administrator","vice_president","editor","general_secretary","assistant_secretary_general","public_relations_officer","director_socials","welfare_secretary"] },
  { href: "/admin/events", label: "Events management", icon: CalendarDays, roles: ["president","administrator","editor","general_secretary","assistant_secretary_general","director_socials","director_sports"] },
  { href: "/admin/gallery", label: "Media library", icon: ImageIcon, roles: ["president","administrator","editor","public_relations_officer","director_socials"] },
];

export default function AdminWorkspaceNav() {
  const pathname = usePathname();
  const [role, setRole] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return;
      const { data } = await db.from("chapter_admins").select("role")
        .eq("user_id", user.id).eq("is_active", true).maybeSingle();
      if (active && data?.role) setRole(data.role);
    }
    void load();
    return () => { active = false; };
  }, []);

  const visible = items.filter(item => item.roles.includes(role));
  const current = visible.find(item => item.href.split("#")[0] === pathname);
  return (
    <nav className="admin-workspace-nav" aria-label="Executive workspace navigation">
      <div className="admin-workspace-desktop-links">
        {visible.map(item => {
          const Icon = item.icon;
          const selected = item.href.split("#")[0] === pathname &&
            (item.href.includes("#") ? false : item.href === pathname);
          return <Link key={item.href} href={item.href} aria-current={selected ? "page" : undefined}
            className={selected ? "is-current" : ""}><Icon size={16}/><span>{item.label}</span></Link>;
        })}
      </div>
      <details className="admin-workspace-mobile-picker">
        <summary><LayoutDashboard size={17}/><span>{current?.label ?? "Workspace sections"}</span><span className="admin-workspace-mobile-count">{visible.length}</span></summary>
        <div className="admin-workspace-mobile-links">
          {visible.map(item => {
            const Icon = item.icon;
            const selected = item.href.split("#")[0] === pathname && !item.href.includes("#");
            return <Link key={item.href} href={item.href} aria-current={selected ? "page" : undefined}
              className={selected ? "is-current" : ""}><Icon size={17}/><span>{item.label}</span></Link>;
          })}
        </div>
      </details>
    </nav>
  );
}
