"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, FileText, Plus, Pencil, Trash2, Send, Archive, Bold, Italic, List, ListOrdered, Link2, ImagePlus, Eye, Code } from "lucide-react";
import { createClient } from "@/lib/supabase";
import AdminWorkspaceNav from "@/components/admin-workspace-nav";
import { contentMarkdownFirstImage, contentMarkdownToHtml, contentMarkdownToText } from "@/lib/content-markdown";

type Kind = "announcement" | "article";
type Entry = { id:string; title:string; body:string; status:string; created_at:string; category?:string; is_pinned?:boolean; slug?:string; excerpt?:string; author_name?:string; cover_image_url?:string|null };
const blank = { title:"", body:"", category:"general", is_pinned:false, excerpt:"", author_name:"", coverImageUrl:"" };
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
  const [preview,setPreview]=useState(false);
  const [uploading,setUploading]=useState(false);
  const bodyRef=useRef<HTMLTextAreaElement>(null);
  const imageInputRef=useRef<HTMLInputElement>(null);
  const coverInputRef=useRef<HTMLInputElement>(null);

  const load=useCallback(async()=>{
    const db=createClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user){router.replace("/login");return;}
    const {data:admin}=await db.from("chapter_admins").select("role").eq("user_id",user.id).eq("is_active",true).maybeSingle();
    if(!admin || !["president","administrator","vice_president","editor","general_secretary","assistant_secretary_general","public_relations_officer","director_socials","welfare_secretary"].includes(admin.role)){setError("You do not have permission to manage announcements or articles.");setLoading(false);return;}
    setRole(admin.role);
    if(admin.role==="welfare_secretary" && kind==="article"){setError("The Welfare Secretary can publish announcements, not journal articles.");setLoading(false);return;}
    const table=kind==="announcement"?"announcements":"articles";
    const {data,error:queryError}=await db.from(table).select("*").order("created_at",{ascending:false});
    if(queryError)setError(queryError.message);else setEntries((data??[]) as Entry[]);
    setLoading(false);
  },[kind,router]);

  useEffect(()=>{void load();},[load]);

  function resetForm(){setForm(blank);setEditing(null);setNotice("");setPreview(false);}
  function editEntry(entry:Entry){
    setEditing(entry.id);
    setForm({title:entry.title,body:entry.body,category:entry.category??"general",is_pinned:entry.is_pinned??false,excerpt:entry.excerpt??"",author_name:entry.author_name??"",coverImageUrl:entry.cover_image_url??""});
    setNotice("");
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function restoreEditorPosition(field:HTMLTextAreaElement,selectionStart:number,selectionEnd:number,scrollTop:number,pageTop:number){
  requestAnimationFrame(()=>{field.focus({preventScroll:true});field.setSelectionRange(selectionStart,selectionEnd);field.scrollTop=scrollTop;window.scrollTo({top:pageTop,left:0,behavior:"auto"});});
 }
 function insertMarkup(before:string,after=before){
  const field=bodyRef.current;if(!field)return;
  const start=field.selectionStart,end=field.selectionEnd,scrollTop=field.scrollTop,pageTop=window.scrollY;
  const selected=form.body.slice(start,end)||"your text";
  const next=form.body.slice(0,start)+before+selected+after+form.body.slice(end);
  setForm(current=>({...current,body:next}));
  restoreEditorPosition(field,start+before.length,start+before.length+selected.length,scrollTop,pageTop);
 }
 function insertLinePrefix(prefix:string){
  const field=bodyRef.current;if(!field)return;
  const start=field.selectionStart,end=field.selectionEnd,scrollTop=field.scrollTop,pageTop=window.scrollY;
  const lineStart=form.body.lastIndexOf("\n",Math.max(0,start-1))+1;
  const next=form.body.slice(0,lineStart)+prefix+form.body.slice(lineStart);
  setForm(current=>({...current,body:next}));
  restoreEditorPosition(field,start+prefix.length,end+prefix.length,scrollTop,pageTop);
 }
  async function uploadCoverImage(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];event.target.value="";if(!file)return;
    if(!file.type.startsWith("image/")){setError("Choose an image file.");return;}
    if(file.size>5*1024*1024){setError("Images must be 5 MB or smaller.");return;}
    setUploading(true);setError("");
    try{const db=createClient();const safeName=file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,"-");const path="content/article-covers/"+Date.now()+"-"+safeName;const {error:uploadError}=await db.storage.from("article-covers").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {data}=db.storage.from("article-covers").getPublicUrl(path);setForm(current=>({...current,coverImageUrl:data.publicUrl}));setNotice("Article cover image uploaded. Check it in Preview before publishing.");}
    catch(err){setError(err instanceof Error?err.message:"Cover image upload failed.");}finally{setUploading(false);}
  }

  async function uploadImage(event:ChangeEvent<HTMLInputElement>){const file=event.target.files?.[0];event.target.value="";if(!file)return;if(!file.type.startsWith("image/")){setError("Choose an image file.");return;}if(file.size>5*1024*1024){setError("Images must be 5 MB or smaller.");return;}setUploading(true);setError("");try{const db=createClient();const safeName=file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,"-");const path="content/"+kind+"/"+Date.now()+"-"+safeName;const {error:uploadError}=await db.storage.from("article-covers").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {data}=db.storage.from("article-covers").getPublicUrl(path);const alt=window.prompt("Briefly describe this image for accessibility:",file.name.replace(/\.[^.]+$/,""))||"Chapter image";const field=bodyRef.current;const start=field?.selectionStart??form.body.length;const end=field?.selectionEnd??form.body.length;const scrollTop=field?.scrollTop??0;const pageTop=window.scrollY;const snippet="\n\n!["+alt.replace(/\]/g,"") +"]("+data.publicUrl+")\n\n";setForm(current=>({...current,body:current.body.slice(0,start)+snippet+current.body.slice(end),coverImageUrl:kind==="article"?(current.coverImageUrl||data.publicUrl):current.coverImageUrl}));if(field)restoreEditorPosition(field,start+snippet.length,start+snippet.length,scrollTop,pageTop);setNotice("Image uploaded and inserted into your content.");}catch(err){setError(err instanceof Error?err.message:"Image upload failed.");}finally{setUploading(false);}}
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
      const payload = {title:form.title.trim(),slug:slugify(form.title),body:form.body.trim(),excerpt:form.excerpt.trim()||null,author_name:form.author_name.trim()||null,cover_image_url:form.coverImageUrl||contentMarkdownFirstImage(form.body)?.url||null,author_id:user.id,updated_at:now};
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

  return <main className="content-admin-shell"><AdminWorkspaceNav/>
    <header className="content-admin-top"><Link href="/admin" className="content-back"><ArrowLeft size={16}/> Dashboard</Link><span className="content-role">{role}</span></header>
    <div className="content-admin-wrap">
      <div className="content-admin-heading"><div><span className="admin-kicker">CHAPTER PUBLISHING DESK</span><h1>Content management</h1><p>Create and maintain official chapter updates and journal articles.</p></div></div>
      <div className="content-tabs"><button className={kind==="announcement"?"selected":""} onClick={()=>{setKind("announcement");resetForm();}}><Bell size={17}/> Announcements</button>{role!=="welfare_secretary" && <button className={kind==="article"?"selected":""} onClick={()=>{setKind("article");resetForm();}}><FileText size={17}/> Articles</button>}</div>
      {error&&<div className="content-admin-alert">{error}</div>}{notice&&<div className="content-admin-notice">{notice}</div>}
      <section className="content-editor-panel"><div className="content-panel-heading"><div><span className="admin-kicker">{editing?"EDIT CONTENT":"NEW CONTENT"}</span><h2>{editing?"Update your entry":kind==="announcement"?"Write an announcement":"Write a journal article"}</h2></div><button type="button" className="content-new-button" onClick={resetForm}><Plus size={15}/> New</button></div>
        <form className="content-editor-form" onSubmit={save}>
          <label>Title<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder={kind==="announcement"?"e.g. Departmental meeting notice":"e.g. Understanding thermodynamic systems"}/></label>
          {kind==="announcement"?<><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="general">General</option><option value="academic">Academic</option><option value="events">Events</option><option value="dues">Dues and payments</option><option value="opportunity">Opportunities</option></select></label><label className="content-check"><input type="checkbox" checked={form.is_pinned} onChange={e=>setForm({...form,is_pinned:e.target.checked})}/> Pin this announcement</label></>:<><label>Short excerpt<textarea rows={2} value={form.excerpt} onChange={e=>setForm({...form,excerpt:e.target.value})} placeholder="A short introduction shown in article listings"/></label><label>Author name<input value={form.author_name} onChange={e=>setForm({...form,author_name:e.target.value})} placeholder="Optional display name"/></label>
            <div className="content-cover-field"><div className="content-cover-heading"><label>Article cover image <span>(shown on Journal cards)</span></label><button type="button" className="content-cover-select" onClick={()=>coverInputRef.current?.click()} disabled={uploading}><ImagePlus size={15}/>{uploading?"Uploading…":form.coverImageUrl?"Replace cover":"Choose cover image"}</button></div><input ref={coverInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={uploadCoverImage}/>{form.coverImageUrl?<div className="content-cover-preview"><img src={form.coverImageUrl} alt="Article cover preview"/><button type="button" onClick={()=>setForm(current=>({...current,coverImageUrl:""}))}>Remove cover</button></div>:<p className="content-cover-empty">No cover selected. You can also use the Image button below to insert images into the article body.</p>}</div></>}
          <label>Content</label>
          <div className="content-rich-toolbar" role="toolbar" aria-label="Content formatting">
            <button type="button" title="Bold" onClick={()=>insertMarkup("**")}><Bold size={16}/></button>
            <button type="button" title="Italic" onClick={()=>insertMarkup("*")}><Italic size={16}/></button>
            <button type="button" title="Heading" onClick={()=>insertLinePrefix("### ")}><Code size={16}/><span>Heading</span></button>
            <button type="button" title="Bulleted list" onClick={()=>insertLinePrefix("- ")}><List size={16}/></button>
            <button type="button" title="Numbered list" onClick={()=>insertLinePrefix("1. ")}><ListOrdered size={16}/></button>
            <button type="button" title="Insert link" onClick={()=>{const url=window.prompt("Paste the full https:// link");if(url&&/^https?:\/\//i.test(url))insertMarkup("[","]("+url+")");else if(url)setError("Please use a valid http or https link.");}}><Link2 size={16}/></button>
            <button type="button" title="Upload image" onClick={()=>imageInputRef.current?.click()} disabled={uploading}><ImagePlus size={16}/><span>{uploading?"Uploading…":"Image"}</span></button>
            <span className="content-toolbar-spacer"/>
            <button type="button" className={preview?"active":""} onClick={()=>setPreview(!preview)}><Eye size={16}/><span>{preview?"Edit":"Preview"}</span></button>
          </div>
          <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={uploadImage}/>
          {preview?<div className="content-rich-preview"><div className="content-preview-label">PREVIEW · {kind==="announcement"?"ANNOUNCEMENT":"ARTICLE"}</div><h2>{form.title||"Your title will appear here"}</h2>{kind==="article"&&form.coverImageUrl&&<img className="content-preview-cover" src={form.coverImageUrl} alt="Article cover preview"/>}<div className="rich-content-body" dangerouslySetInnerHTML={{__html:contentMarkdownToHtml(form.body||"Your content preview will appear here.")}}/></div>:<textarea ref={bodyRef} className="content-rich-textarea" required rows={12} value={form.body} onChange={e=>setForm({...form,body:e.target.value})} placeholder={"Write your content here…\n\nUse the toolbar to format text, add links and upload images."}/>}
          <p className="content-editor-hint">Formatting is saved with your content. Images are uploaded to the public chapter media bucket (5 MB maximum).</p>
          <div className="content-form-actions"><button className="content-save" disabled={saving}>{saving?"Saving…":editing?"Save changes":"Save as draft"}</button>{editing&&<button type="button" className="content-cancel" onClick={resetForm}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="content-list-panel"><div className="content-panel-heading"><div><span className="admin-kicker">CONTENT LIBRARY</span><h2>{kind==="announcement"?"All announcements":"All articles"}</h2></div><span className="content-total">{entries.length} entries</span></div>
        {entries.length===0?<div className="content-empty">Nothing here yet. Create your first {kind} above.</div>:<div className="content-entry-list">{entries.map(entry=><article className="content-entry" key={entry.id}><div className="content-entry-main">{(entry.cover_image_url||contentMarkdownFirstImage(entry.body)?.url)&&<img className="content-entry-thumb" src={entry.cover_image_url||contentMarkdownFirstImage(entry.body)?.url} alt=""/>}<div className="content-entry-meta"><span className={"content-status status-"+entry.status}>{entry.status.replaceAll("_"," ")}</span>{entry.is_pinned&&<span className="content-pinned">Pinned</span>}<span>{new Date(entry.created_at).toLocaleDateString()}</span></div><h3>{entry.title}</h3><p>{contentMarkdownToText(entry.body,150)}</p></div><div className="content-entry-actions"><button title="Edit" onClick={()=>editEntry(entry)}><Pencil size={15}/> Edit</button>{entry.status!=="published"?<button title="Publish" onClick={()=>void setStatus(entry,"published")}><Send size={15}/> Publish</button>:<button title="Unpublish" onClick={()=>void setStatus(entry,"draft")}><Archive size={15}/> Unpublish</button>}<button className="content-delete" title="Delete" onClick={()=>void remove(entry)}><Trash2 size={15}/> Delete</button></div></article>)}</div>}
      </section>
      <p className="content-admin-foot">Public pages only display content marked as published.</p>
    </div>
  </main>;
}
