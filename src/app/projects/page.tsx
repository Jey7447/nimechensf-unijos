"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, FlaskConical, Hammer, Search, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase";
import "./projects.css";

type Project = { id:string; title:string; summary:string; category:string; discipline:string|null; tools:string[]; cover_image_url:string|null; published_at:string|null };
const categories = ["all","design","fabrication","research","automation","energy","software","innovation","other"];
const label = (v:string) => v.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
const iconFor = (v:string) => v==="fabrication"?Hammer:v==="research"?FlaskConical:v==="automation"||v==="software"?Cpu:Sparkles;

export default function ProjectsPage(){
 const [projects,setProjects]=useState<Project[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [signedIn,setSignedIn]=useState(false);
 const [category,setCategory]=useState("all");
 const [search,setSearch]=useState("");
 useEffect(()=>{let alive=true;async function load(){const db=createClient();const {data:{user}}=await db.auth.getUser();if(alive)setSignedIn(Boolean(user));const {data,error:e}=await db.from("chapter_projects").select("id,title,summary,category,discipline,tools,cover_image_url,published_at").eq("status","published").order("published_at",{ascending:false});if(!alive)return;if(e)setError(e.message);else setProjects((data??[]) as Project[]);setLoading(false)}void load();return()=>{alive=false}},[]);
 const visible=useMemo(()=>projects.filter(p=>(category==="all"||p.category===category)&&(!search.trim()||[p.title,p.summary,p.discipline??"",...(p.tools??[])].join(" ").toLowerCase().includes(search.trim().toLowerCase()))),[projects,category,search]);
 return <main className="project-wall"><header className="project-wall-top"><Link href={signedIn?"/student":"/"}>NIMechE-NSF <span> / Project Wall</span></Link><div className="project-wall-top-actions">{signedIn && <Link href="/student">My student portal</Link>}<Link href="/student/projects/submit">Submit a project <ArrowUpRight size={15}/></Link></div></header>
 <section className="project-wall-hero"><div className="project-wall-hero-copy"><span className="project-eyebrow">IDEAS BUILT HERE</span><h1>Engineering<br/><em>in motion.</em></h1><p>A showcase of student-built machines, research, prototypes and ideas from the Mechanical Engineering community at the University of Jos.</p><div className="project-wall-hero-actions"><Link href="/student/projects/submit">Showcase your work <ArrowUpRight size={16}/></Link><span><Sparkles size={15}/> Student ideas. Real engineering.</span></div></div><div className="project-wall-art" aria-hidden="true"><div className="project-orbit orbit-one"/><div className="project-orbit orbit-two"/><div className="project-art-core"><Cpu size={64}/></div><span className="project-art-tag tag-one">DESIGN</span><span className="project-art-tag tag-two">BUILD</span><span className="project-art-tag tag-three">TEST</span></div></section>
 <section className="project-wall-content"><div className="project-wall-heading"><div><span className="project-eyebrow">THE SHOWCASE</span><h2>Made by our people.</h2><p>Explore the work, the thinking and the craft behind each project.</p></div><span className="project-total">{projects.length.toString().padStart(2,"0")} PROJECTS</span></div>
 <div className="project-wall-tools"><div className="project-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search projects, tools or disciplines…"/></div><div className="project-filters">{categories.map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{label(c)}</button>)}</div></div>
 {loading?<div className="project-empty">Gathering the latest student projects…</div>:error?<div className="project-empty">The Project Wall could not load. Please try again later.</div>:!visible.length?<div className="project-empty"><Sparkles size={28}/><h3>{projects.length?"No projects match that search.":"The first project is waiting to be shared."}</h3><p>Student projects will appear here after review and approval.</p><Link href="/student/projects/submit">Submit your project <ArrowUpRight size={15}/></Link></div>:<div className="project-grid">{visible.map((p,i)=>{const Icon=iconFor(p.category);return <Link className="project-card" href={"/projects/"+p.id} key={p.id}><div className="project-card-image">{p.cover_image_url?<img src={p.cover_image_url} alt={p.title}/>:<div className="project-card-placeholder"><Icon size={42}/><span>{String(i+1).padStart(2,"0")}</span></div>}<span className="project-card-category">{label(p.category)}</span></div><div className="project-card-body"><span className="project-card-discipline">{p.discipline||"Mechanical Engineering"}</span><h3>{p.title}</h3><p>{p.summary}</p><div className="project-card-foot"><span>{(p.tools??[]).slice(0,3).join(" · ")||"Student project"}</span><ArrowUpRight size={17}/></div></div></Link>})}</div>}</section>
 <footer className="project-wall-footer"><span>NIMechE-NSF · UNIVERSITY OF JOS</span><span>Curiosity, made tangible.</span></footer></main>
}
