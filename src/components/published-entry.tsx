"use client";
import { useEffect,useState } from "react";
import { useParams } from "next/navigation";
import { InnerPage } from "@/components/inner-page";
import { createClient } from "@/lib/supabase";
import { contentMarkdownToHtml } from "@/lib/content-markdown";

type PublishedRecord={id:string;title:string;body:string;category?:string;author_name?:string|null;published_at:string|null};

export function PublishedEntry({kind}:{kind:"announcement"|"article"}){
 const params=useParams<{slug?:string;id?:string}>();
 const key=kind==="article"?params.slug:params.id;
 const [entry,setEntry]=useState<PublishedRecord|null>(null);
 const [loading,setLoading]=useState(true);

 useEffect(()=>{
  let active=true;
  async function load(){
   if(!key){setEntry(null);setLoading(false);return;}
   const supabase=createClient();
   if(kind==="article"){
    const {data,error}=await supabase.from("articles").select("id,title,body,category,author_name,published_at").eq("slug",key).eq("status","published").maybeSingle();
    if(error) console.error("Unable to load published article:",error);
    if(active){setEntry(!error&&data?data as unknown as PublishedRecord:null);setLoading(false);}
   }else{
    const {data,error}=await supabase.from("announcements").select("id,title,body,category,published_at").eq("id",key).eq("status","published").maybeSingle();
    if(error) console.error("Unable to load published announcement:",error);
    if(active){setEntry(!error&&data?data as unknown as PublishedRecord:null);setLoading(false);}
   }
  }
  void load();
  return()=>{active=false;};
 },[kind,key]);

 const date=entry?.published_at?new Date(entry.published_at).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"}):"";
 const back=kind==="article"?"/articles":"/announcements";
 return <InnerPage config={{eyebrow:kind==="article"?"THE MECH E JOURNAL":"THE CHAPTER NOTICEBOARD",title:loading?"Loading…":entry?.title??"Content unavailable",accent:"",intro:entry?(kind==="article"?(entry.author_name?"By "+entry.author_name+" · ":"")+date:(entry.category??"General")+" · "+date):"This published item may have been removed or is not available.",noteTitle:entry?"":"A quick note",noteHtml:entry?contentMarkdownToHtml(entry.body):undefined,note:entry?undefined:loading?"Please wait while we retrieve this publication.":"We couldn't find a published item at this address.",cta:{label:kind==="article"?"Back to journal":"All announcements",href:back},secondaryCta:{label:"Home",href:"/"}}}/>;
}
