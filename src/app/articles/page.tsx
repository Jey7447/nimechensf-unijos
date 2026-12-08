"use client";
import { useEffect,useState } from "react";
import { InnerPage,PageCard } from "@/components/inner-page";
import { Newspaper,Lightbulb,Wrench,GraduationCap,BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { contentMarkdownFirstImage, contentMarkdownToText } from "@/lib/content-markdown";
type Article={id:string;title:string;slug:string;excerpt:string|null;body:string;author_name:string|null;published_at:string|null;created_at:string;cover_image_url?:string|null};
const fallback:PageCard[]=[
{title:"Engineering, explained",tag:"MAKE IT MAKE SENSE",description:"Accessible explainers about mechanical engineering ideas, tools and technologies.",icon:Wrench,tone:"mint"},
{title:"Campus notes",tag:"STUDENT LIFE",description:"Experiences, opportunities and observations from the UNIJOS engineering community.",icon:Newspaper,tone:"peach"},
{title:"Careers and next steps",tag:"WHAT'S NEXT?",description:"Internships, professional development, industry insights and career journeys.",icon:GraduationCap,tone:"lilac"},
{title:"Ideas in motion",tag:"CURIOSITY",description:"Fresh perspectives, thoughtful opinions and interesting things worth exploring.",icon:Lightbulb,tone:"yellow"}];
export default function ArticlesPage(){
 const [items,setItems]=useState<Article[]>([]);const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await createClient().from("articles").select("id,title,slug,excerpt,body,author_name,published_at,created_at,cover_image_url").eq("status","published").order("published_at",{ascending:false});if(active){if(!error)setItems((data??[]) as Article[]);setLoading(false);}}void load();return()=>{active=false;};},[]);
 const live:PageCard[]=items.map((item,index)=>({title:item.title,tag:item.author_name? "BY "+item.author_name.toUpperCase():"CHAPTER JOURNAL",description:item.excerpt||contentMarkdownToText(item.body,150),imageUrl:item.cover_image_url||contentMarkdownFirstImage(item.body)?.url,icon:BookOpen,tone:(["mint","peach","lilac","yellow"] as const)[index%4],href:"/articles/"+item.slug,action:"Read article"}));
 return <InnerPage config={{eyebrow:"THE MECH E JOURNAL",title:"Ideas worth",accent:"passing around.",intro:"Weekly articles from the PRO, student contributors and invited voices. Engineering, campus life, career thinking and the things we are curious about.",noteTitle:"A growing editorial desk",note:loading?"Loading published journal articles…":items.length?items.length+" published article"+(items.length===1?"":"s")+". Choose a story to read the full article.":"No journal articles have been published yet. Check back soon.",sectionTitle:items.length?"Latest journal articles":"A few things we want to talk about",sectionText:items.length?"Perspectives and knowledge shared by the NIMechE-NSF community.":"The journal can grow into a lively archive of practical knowledge and student perspectives.",cards:live.length?live:fallback,cta:{label:"Share a student story",href:"/stories"}}}/>;
}
