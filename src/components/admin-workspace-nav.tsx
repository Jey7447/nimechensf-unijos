"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, CalendarDays, FileText, Image as ImageIcon, LayoutDashboard, Users, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase";
const items = [
{href:"/admin",label:"Overview",icon:Activity,roles:["president","administrator","moderator","editor","finance","vice_president","general_secretary","assistant_secretary_general","public_relations_officer","financial_secretary","treasurer","welfare_secretary","director_socials","director_sports"]},
{href:"/admin/members",label:"Student applications",icon:Users,roles:["president","administrator","vice_president","general_secretary","assistant_secretary_general"]},
{href:"/admin/dues",label:"Dues & payments",icon:Wallet,roles:["president","administrator","finance","financial_secretary","treasurer"]},
{href:"/admin/content",label:"Content management",icon:FileText,roles:["president","administrator","editor","general_secretary","assistant_secretary_general","public_relations_officer","director_socials","welfare_secretary"]},
{href:"/admin/events",label:"Events management",icon:CalendarDays,roles:["president","administrator","editor","general_secretary","assistant_secretary_general","director_socials","director_sports"]},
{href:"/admin/gallery",label:"Media library",icon:ImageIcon,roles:["president","administrator","editor","public_relations_officer","director_socials"]}];
export default function AdminWorkspaceNav(){
const pathname=usePathname();const[role,setRole]=useState("");
useEffect(()=>{let active=true;async function load(){const db=createClient();const{data:{user}}=await db.auth.getUser();if(!user)return;const{data}=await db.from("chapter_admins").select("role").eq("user_id",user.id).eq("is_active",true).maybeSingle();if(active&&data?.role)setRole(data.role)}void load();return()=>{active=false}},[]);
const visible=items.filter(item=>item.roles.includes(role));
return <nav className="admin-workspace-mobile-nav" aria-label="Executive workspace navigation"><details><summary><LayoutDashboard size={17}/><span>Workspace sections</span><span className="admin-workspace-mobile-count">{visible.length}</span></summary><div className="admin-workspace-mobile-links">{visible.map(item=>{const Icon=item.icon;return <Link key={item.href} href={item.href} aria-current={pathname===item.href?"page":undefined} className={pathname===item.href?"is-current":""}><Icon size={17}/><span>{item.label}</span></Link>})}</div></details></nav>}
