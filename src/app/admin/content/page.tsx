"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, FileText, Plus, Pencil, Trash2, Send, Archive } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Kind = "announcement" | "article";
type Entry = { id:string; title:string; body:string; status:string; created_at:string; category?:string; is_pinned?:boolean; slug?:string; excerpt?:string; author_name?:string };
const blank = { title:"", body:"", category:"general", is_pinned:false, excerpt:"", author_name:"" };
const slugify = (value:string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

export default function ContentManagementPage() {
  const router=useRouter();
  const [kind,setKind]=useState<Kind>("announcement");
  const [entries,setEntries]=useState<Entry[]>([]);
  const [form,setForm]=useState(blank);
  const [editing,setEditing]=useState<string|null>(null);
  const [role,setRole]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load=useCallback(async()=>{
    const db=createClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user){router.replace("/login");return;}
    const {data:admin}=await db.from("chapter_admins").select("role").eq("user_id",user.id).eq("is_active",true).maybeSingle();
    if(!admin || !["president","administrator","editor"].includes(admin.role)){setError("You do not have permission to manage announcements or articles.");setLoading(false);return;}
    setRole(admin.role);
    const table=kind==="announcement"?"announcements":"articles";
    const {data,error:queryError}=await db.from(table).select("*").order("created_at",{ascending:false});
    if(queryError)setError(queryError.message);else setEntries((data??[]) as Entry[]);
    setLoading(false);
  },[kind,router]);

  useEffect(()=>{void load();},[load]);

  function resetForm(){setForm(blank);setEditing(null);setNotice("");}
  function editEntry(entry:Entry){
    setEditing(entry.id);
    setForm({title:entry.title,body:entry.body,category:entry.category??"general",is_pinned:entry.is_pinned??false,excerpt:entry.excerpt??"",author_name:entry.author_name??""});
    setNotice("");
    window.scrollTo({top:0,behavior:"smooth"});
  }

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSaving(true);setError("");setNotice("");
    const db=createClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user){router.replace("/login");return;}
    const now=new Date().toISOString();
    const table=kind==="announcement"?"announcements":"articles";
    let saveError: { message: string } | null = null;
    if (kind === "announcement") {
      const payload = {title:form.title.trim(),body:form.body.trim(),category:form.category,is_pinned:form.is_pinned,updated_at:now,created_by:user.id};
      if (editing) {
        const {error} = await db.from("announcements").update(payload).eq("id",editing);
        saveError = error;
      } else {
        const {error} = await db.from("announcements").insert(payload);
        saveError = error;
      }
    } else {
      const payload = {title:form.title.trim(),slug:slugify(form.title),body:form.body.trim(),excerpt:form.excerpt.trim()||null,author_name:form.author_name.trim()||null,author_id:user.id,updated_at:now};
      if (editing) {
        const {error} = await db.from("articles").update(payload).eq("id",editing);
        saveError = error;
      } else {
        const {error} = await db.from("articles").insert(payload);
        saveError = error;
      }
    }
    if(saveError){setError(saveError.message);setSaving(false);return;}
    setNotice(editing?"Changes saved.":"Draft created.");
    resetForm();
    await load();
    setSaving(false);
  }

  async function setStatus(entry:Entry,status:"published"|"archived"|"draft"){
    setError("");setNotice("");
    const db=createClient();
    const table=kind==="announcement"?"announcements":"articles";
    const {error:actionError}=await db.from(table).update({status,published_at:status==="published"?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("id",entry.id);
    if(actionError)setError(actionError.message);else{setNotice(`“${entry.title}” updated to ${status.replace("_"," ")}.`);await load();}
  }

  async function remove(entry:Entry){
    if(!window.confirm(`Permanently delete “${entry.title}”? This cannot be undone.`))return;
    const db=createClient();const table=kind==="announcement"?"announcements":"articles";
    const {error:deleteError}=await db.from(table).delete().eq("id",entry.id);
    if(deleteError)setError(deleteError.message);else{setNotice("Content deleted.");if(editing===entry.id)resetForm();await load();}
  }

  if(loading)return <main className="content-admin-loading">Loading content workspace…</main>;
  if(error && !role)return <main className="content-admin-loading"><div className="content-admin-alert">{error}<p><Link href="/admin">Return to dashboard</Link></p></div></main>;

  return <main className="content-admin-shell">
    <header className="content-admin-top"><Link href="/admin" className="content-back"><ArrowLeft size={16}/> Dashboard</Link><span className="content-role">{role}</span></header>
    <div className="content-admin-wrap">
      <div className="content-admin-heading"><div><span className="admin-kicker">CHAPTER PUBLISHING DESK</span><h1>Content management</h1><p>Create and maintain official chapter updates and journal articles.</p></div></div>
      <div className="content-tabs"><button className={kind==="announcement"?"selected":""} onClick={()=>{setKind("announcement");resetForm();}}><Bell size={17}/> Announcements</button><button className={kind==="article"?"selected":""} onClick={()=>{setKind("article");resetForm();}}><FileText size={17}/> Articles</button></div>
      {error&&<div className="content-admin-alert">{error}</div>}{notice&&<div className="content-admin-notice">{notice}</div>}
      <section className="content-editor-panel"><div className="content-panel-heading"><div><span className="admin-kicker">{editing?"EDIT CONTENT":"NEW CONTENT"}</span><h2>{editing?"Update your entry":kind==="announcement"?"Write an announcement":"Write a journal article"}</h2></div><button type="button" className="content-new-button" onClick={resetForm}><Plus size={15}/> New</button></div>
        <form className="content-editor-form" onSubmit={save}>
          <label>Title<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder={kind==="announcement"?"e.g. Departmental meeting notice":"e.g. Understanding thermodynamic systems"}/></label>
          {kind==="announcement"?<><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="general">General</option><option value="academic">Academic</option><option value="events">Events</option><option value="dues">Dues and payments</option><option value="opportunity">Opportunities</option></select></label><label className="content-check"><input type="checkbox" checked={form.is_pinned} onChange={e=>setForm({...form,is_pinned:e.target.checked})}/> Pin this announcement</label></>:<><label>Short excerpt<textarea rows={2} value={form.excerpt} onChange={e=>setForm({...form,excerpt:e.target.value})} placeholder="A short introduction shown in article listings"/></label><label>Author name<input value={form.author_name} onChange={e=>setForm({...form,author_name:e.target.value})} placeholder="Optional display name"/></label></>}
          <label>Content<textarea required rows={9} value={form.body} onChange={e=>setForm({...form,body:e.target.value})} placeholder="Write the full content here…"/></label>
          <div className="content-form-actions"><button className="content-save" disabled={saving}>{saving?"Saving…":editing?"Save changes":"Save as draft"}</button>{editing&&<button type="button" className="content-cancel" onClick={resetForm}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="content-list-panel"><div className="content-panel-heading"><div><span className="admin-kicker">CONTENT LIBRARY</span><h2>{kind==="announcement"?"All announcements":"All articles"}</h2></div><span className="content-total">{entries.length} entries</span></div>
        {entries.length===0?<div className="content-empty">Nothing here yet. Create your first {kind} above.</div>:<div className="content-entry-list">{entries.map(entry=><article className="content-entry" key={entry.id}><div className="content-entry-main"><div className="content-entry-meta"><span className={"content-status status-"+entry.status}>{entry.status.replaceAll("_"," ")}</span>{entry.is_pinned&&<span className="content-pinned">Pinned</span>}<span>{new Date(entry.created_at).toLocaleDateString()}</span></div><h3>{entry.title}</h3><p>{entry.body.slice(0,150)}{entry.body.length>150?"…":""}</p></div><div className="content-entry-actions"><button title="Edit" onClick={()=>editEntry(entry)}><Pencil size={15}/> Edit</button>{entry.status!=="published"?<button title="Publish" onClick={()=>void setStatus(entry,"published")}><Send size={15}/> Publish</button>:<button title="Unpublish" onClick={()=>void setStatus(entry,"draft")}><Archive size={15}/> Unpublish</button>}<button className="content-delete" title="Delete" onClick={()=>void remove(entry)}><Trash2 size={15}/> Delete</button></div></article>)}</div>}
      </section>
      <p className="content-admin-foot">Public pages only display content marked as published.</p>
    </div>
  </main>;
}
