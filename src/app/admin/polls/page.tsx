"use client";
import { useCallback,useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft,Plus,RefreshCw,Send,Lock,Vote,BarChart3 } from "lucide-react";
import AdminWorkspaceNav from "@/components/admin-workspace-nav";
import { createClient } from "@/lib/supabase";
import "../../polls/polls.css";

type Poll={id:string;question:string;description:string|null;status:string;starts_at:string;ends_at:string};
type PollResult={option_id:string;option_label:string;vote_count:number};
const allowed=["president","administrator","general_secretary","assistant_secretary_general","public_relations_officer","director_socials"];

export default function AdminPollsPage(){
 const router=useRouter();
 const [role,setRole]=useState("");
 const [polls,setPolls]=useState<Poll[]>([]);
 const [results,setResults]=useState<Record<string,PollResult[]>>({});
 const [question,setQuestion]=useState("");
 const [description,setDescription]=useState("");
 const [options,setOptions]=useState(["",""]);
 const [starts,setStarts]=useState("");
 const [ends,setEnds]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 const load=useCallback(async()=>{
  const db=createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user){router.replace("/login");return;}
  const {data:admin}=await db.from("chapter_admins").select("role").eq("user_id",user.id).eq("is_active",true).maybeSingle();
  if(!admin||!allowed.includes(admin.role)){setError("Your executive role does not have poll-management access.");setLoading(false);return;}
  setRole(admin.role);
  const {data,error}=await db.from("chapter_polls").select("id,question,description,status,starts_at,ends_at").order("created_at",{ascending:false});
  if(error){setError(error.message);setLoading(false);return;}
  const rows=(data??[]) as Poll[];
  setPolls(rows);
  const publishedOrClosed=rows.filter(p=>p.status==="published"||p.status==="closed");
  const resultEntries=await Promise.all(publishedOrClosed.map(async poll=>{
   const {data:result,error:resultError}=await db.rpc("chapter_poll_results",{p_poll_id:poll.id});
   return {id:poll.id,data:(result??[]) as PollResult[],error:resultError};
  }));
  const next:Record<string,PollResult[]>={};
  const failed=resultEntries.find(entry=>entry.error);
  resultEntries.forEach(entry=>{if(!entry.error)next[entry.id]=entry.data;});
  setResults(next);
  if(failed?.error)setError("Polls loaded, but aggregate results could not be retrieved: "+failed.error.message);
  else setError("");
  setLoading(false);
 },[router]);

 useEffect(()=>{void load()},[load]);

 async function refresh(){
  setRefreshing(true);
  await load();
  setRefreshing(false);
 }

 async function createPoll(){
  const clean=options.map(x=>x.trim()).filter(Boolean);
  if(question.trim().length<8||clean.length<2||new Set(clean.map(x=>x.toLowerCase())).size!==clean.length){setError("Add a question of at least 8 characters and at least two distinct options.");return;}
  const start=starts?new Date(starts).toISOString():new Date().toISOString();
  const end=ends?new Date(ends).toISOString():"";
  if(!end||new Date(end)<=new Date(start)){setError("Choose a closing date and time later than the opening time.");return;}
  setBusy(true);setError("");setNotice("");
  const db=createClient();
  const {data:{user}}=await db.auth.getUser();
  if(!user){setBusy(false);router.replace("/login");return;}
  const {data:poll,error:insertError}=await db.from("chapter_polls").insert({question:question.trim(),description:description.trim()||null,status:"draft",starts_at:start,ends_at:end,created_by:user.id}).select("id").single();
  if(insertError){setError(insertError.message);setBusy(false);return;}
  const {error:optionError}=await db.from("chapter_poll_options").insert(clean.map((label,i)=>({poll_id:poll.id,label,sort_order:i})));
  if(optionError){await db.from("chapter_polls").delete().eq("id",poll.id);setError(optionError.message);setBusy(false);return;}
  const {error:publishError}=await db.from("chapter_polls").update({status:"published"}).eq("id",poll.id);
  if(publishError){setError("Poll saved as draft, but could not be published: "+publishError.message);}
  else{setNotice("Poll published. Eligible students can now vote.");setQuestion("");setDescription("");setOptions(["",""]);setStarts("");setEnds("");}
  await load();setBusy(false);
 }

 async function closePoll(id:string){
  if(!window.confirm("Close this poll now? Students will no longer be able to vote."))return;
  const {error}=await createClient().from("chapter_polls").update({status:"closed",updated_at:new Date().toISOString()}).eq("id",id);
  if(error)setError(error.message);
  else{setNotice("Poll closed. Final aggregate results are available below.");await load();}
 }

 const totalVotes=(rows:PollResult[])=>(rows??[]).reduce((sum,row)=>sum+Number(row.vote_count),0);

 if(loading)return <main className="poll-page"><p className="poll-loading">Loading poll management…</p></main>;
 if(error&&!role)return <main className="poll-page"><div className="poll-access"><Lock/><h1>Poll management</h1><p>{error}</p><Link href="/admin">Return to workspace</Link></div></main>;

 return (
  <main className="poll-page">
   <AdminWorkspaceNav/>
   <header className="poll-top">
    <Link href="/admin"><ArrowLeft size={16}/> Executive workspace</Link>
    <span>NIMechE-NSF · POLL MANAGEMENT</span>
   </header>
   <section className="poll-hero">
    <span>CHAPTER DECISIONS</span>
    <h1>Poll <em>studio.</em></h1>
    <p>Create a question, set the voting window and hear from the student body.</p>
   </section>
   {error&&<p className="poll-alert">{error}</p>}
   {notice&&<p className="poll-notice">{notice}</p>}
   <section className="poll-admin-grid">
    <form className="poll-create" onSubmit={e=>{e.preventDefault();void createPoll()}}>
     <span>NEW CHAPTER POLL</span>
     <h2>What should we ask?</h2>
     <label>Question<input value={question} onChange={e=>setQuestion(e.target.value)} maxLength={240} placeholder="e.g. Which activity should we prioritise this semester?" required/></label>
     <label>Description <small>(optional)</small><textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000} rows={3} placeholder="Add context to help students make an informed choice."/></label>
     <div className="poll-admin-options">
      <b>Answer options</b>
      {options.map((v,i)=>(
       <div key={i}>
        <input value={v} onChange={e=>setOptions(old=>old.map((x,j)=>j===i?e.target.value:x))} maxLength={160} placeholder={"Option "+(i+1)}/>
        {options.length>2&&<button type="button" onClick={()=>setOptions(old=>old.filter((_,j)=>j!==i))}>Remove</button>}
       </div>
      ))}
      {options.length<6&&<button type="button" className="poll-add-option" onClick={()=>setOptions(old=>[...old,""])}><Plus size={14}/> Add option</button>}
     </div>
     <div className="poll-date-grid">
      <label>Opens <input type="datetime-local" value={starts} onChange={e=>setStarts(e.target.value)}/></label>
      <label>Closes <input type="datetime-local" value={ends} onChange={e=>setEnds(e.target.value)} required/></label>
     </div>
     <p className="poll-help">Polls publish immediately after creation. Students can vote once while the poll is open. Results stay hidden from voters until they have voted or voting closes.</p>
     <button className="poll-publish" disabled={busy}>{busy?"Publishing…":"Publish poll"} <Send size={15}/></button>
    </form>
    <section className="poll-admin-list">
     <div className="poll-admin-list-head">
      <div><span>YOUR POLLS</span><h2>Poll register</h2></div>
      <button type="button" onClick={()=>void refresh()} disabled={refreshing} aria-label="Refresh polls and results"><RefreshCw size={14}/></button>
     </div>
     {polls.length===0 ? <p className="poll-empty-small">No polls created yet.</p> : polls.map(p=>{
      const rows=results[p.id]??[];
      const total=totalVotes(rows);
      return (
       <article className="poll-admin-entry" key={p.id}>
        <div className="poll-admin-entry-top">
         <div>
          <small>{p.status.toUpperCase()}</small>
          <h3>{p.question}</h3>
          <span>Closes {new Date(p.ends_at).toLocaleString("en-NG")}</span>
         </div>
         {p.status==="published"&&<button type="button" onClick={()=>void closePoll(p.id)}><Lock size={14}/> Close poll</button>}
        </div>
        {(p.status==="published"||p.status==="closed")&&(
         <section className="poll-admin-results" aria-label={"Aggregate results for "+p.question}>
          <div className="poll-admin-results-heading">
           <h4><BarChart3 size={15}/> Aggregate results</h4>
           <strong>{total} {total===1?"vote":"votes"}</strong>
          </div>
          {rows.length===0 ? <p className="poll-admin-no-votes">No votes recorded yet.</p> : rows.map(row=>{
           const count=Number(row.vote_count);
           const percent=total?Math.round(count/total*100):0;
           return (
            <div className="poll-admin-result-row" key={row.option_id}>
             <div><span>{row.option_label}</span><strong>{percent}% <small>{count}</small></strong></div>
             <div className="poll-admin-result-track"><i style={{width:percent+"%"}}/></div>
            </div>
           );
          })}
          <p className="poll-admin-privacy">Only totals are shown. Individual ballots and voter identities are not displayed.</p>
         </section>
        )}
       </article>
      );
     })}
    </section>
   </section>
   <footer className="poll-foot">Poll access is controlled by chapter executive permissions.</footer>
  </main>
 );
}
