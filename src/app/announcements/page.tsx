"use client";
import { useEffect,useState } from "react";
import { InnerPage,PageCard } from "@/components/inner-page";
import { Megaphone,Bell,CalendarDays,FileText,ArrowUpRight } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { contentMarkdownFirstImage, contentMarkdownToText } from "@/lib/content-markdown";
type Announcement={id:string;title:string;body:string;category:string;is_pinned:boolean;published_at:string|null;created_at:string};
const fallback:PageCard[]=[
{title:"President's updates",tag:"FROM THE PRESIDENT",description:"Messages, priorities and important chapter-wide communications.",icon:Megaphone,tone:"mint"},
{title:"Department notices",tag:"OFFICIAL",description:"Verified information and notices relevant to students in the department.",icon:Bell,tone:"peach"},
{title:"Deadlines and reminders",tag:"DON'T MISS IT",description:"Important dates, submissions, registrations and time-sensitive reminders.",icon:CalendarDays,tone:"lilac"},
{title:"Executive reports",tag:"TRANSPARENCY",description:"Updates and reports shared by the executive council.",icon:FileText,tone:"yellow"}];
export default function AnnouncementsPage(){
 const [items,setItems]=useState<Announcement[]>([]);const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await createClient().from("announcements").select("id,title,body,category,is_pinned,published_at,created_at").eq("status","published").order("is_pinned",{ascending:false}).order("published_at",{ascending:false});if(active){if(!error)setItems((data??[]) as Announcement[]);setLoading(false);}}void load();return()=>{active=false;};},[]);
 const live:PageCard[]=items.map((item,index)=>({title:item.title,tag:item.is_pinned?"PINNED · "+item.category.toUpperCase():item.category.toUpperCase(),description:contentMarkdownToText(item.body,150),imageUrl:contentMarkdownFirstImage(item.body)?.url,icon:item.is_pinned?Megaphone:Bell,tone:(["mint","peach","lilac","yellow"] as const)[index%4],href:"/announcements/"+item.id,action:"Read notice"}));
 return <InnerPage config={{eyebrow:"THE CHAPTER NOTICEBOARD",title:"The latest from",accent:"your chapter.",intro:"Official notices, important deadlines, opportunities and messages from the president and executive council.",noteTitle:"Official chapter updates",note:loading?"Loading published chapter notices…":items.length?items.length+" published notice"+(items.length===1?"":"s")+" from the chapter. Select a notice to read the full update.":"No announcements have been published yet. Check back for official chapter updates.",sectionTitle:items.length?"Published announcements":"What belongs on the noticeboard?",sectionText:items.length?"The latest notices published by authorised chapter administrators.":"A single place for the updates students need to find and act on.",cards:live.length?live:fallback,cta:{label:"Student portal",href:"/login"}}}/>;
}
