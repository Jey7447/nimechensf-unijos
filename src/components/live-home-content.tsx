"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { ArrowUpRight,ChevronRight,Megaphone,CalendarDays,BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { contentMarkdownFirstImage, contentMarkdownToText } from "@/lib/content-markdown";
type Announcement={id:string;title:string;body:string;category:string;published_at:string|null;is_pinned:boolean};
type EventRow={id:string;title:string;description:string;venue:string|null;starts_at:string};
type Article={id:string;title:string;slug:string;excerpt:string|null;body:string;author_name:string|null;published_at:string|null;cover_image_url?:string|null};
export function LiveAnnouncementStack(){const [items,setItems]=useState<Announcement[]>([]);const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await createClient().from("announcements").select("id,title,body,category,is_pinned,published_at").eq("status","published").order("is_pinned",{ascending:false}).order("published_at",{ascending:false}).limit(3);if(active){if(!error)setItems((data??[]) as Announcement[]);setLoaded(true);}}void load();return()=>{active=false;};},[]);
 return <div className="announcement-stack"><div className="announcement-label"><Megaphone size={18}/> LATEST FROM THE CHAPTER <span>LIVE BOARD</span></div>{items.length?items.map(item=><article className="announcement-placeholder live-home-entry" key={item.id}><div className="announcement-icon"><Megaphone size={25}/></div><div>{contentMarkdownFirstImage(item.body)&&<img className="home-publication-thumb" src={contentMarkdownFirstImage(item.body)!.url} alt={contentMarkdownFirstImage(item.body)!.alt} loading="lazy"/>}<strong>{item.title}</strong><p>{contentMarkdownToText(item.body,145)}</p><small>{item.is_pinned?"PINNED · ":""}{item.category}</small></div><Link href={"/announcements/"+item.id} aria-label={"Read "+item.title}><ChevronRight/></Link></article>):<div className="announcement-placeholder"><div className="announcement-icon"><Megaphone size={25}/></div><div><strong>{loaded?"No announcements yet.":"Loading chapter updates…"}</strong><p>{loaded?"Published announcements will appear here.":"Checking the chapter noticeboard."}</p></div><Link href="/announcements" aria-label="View announcements"><ChevronRight/></Link></div>}<div className="announcement-footnote">A LITTLE ORGANISATION NEVER HURT ANY ENGINEER. <span>✳</span></div></div>;
}
export function LiveEventBoard(){const [items,setItems]=useState<EventRow[]>([]);const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await createClient().from("events").select("id,title,description,venue,starts_at").eq("status","published").gte("starts_at",new Date().toISOString()).order("starts_at",{ascending:true}).limit(2);if(active){if(!error)setItems((data??[]) as EventRow[]);setLoaded(true);}}void load();return()=>{active=false;};},[]);
 return <div className="event-board"><div className="event-board-note"><CalendarDays size={27}/><span>YOUR NEXT<br/>GOOD PLAN</span></div>{items.length?<div className="live-home-event-list">{items.map(event=><article className="empty-feature live-home-event" key={event.id}><span className="event-sticker">{new Date(event.starts_at).toLocaleDateString(undefined,{day:"numeric",month:"short"}).toUpperCase()}</span><h3>{event.title}</h3><p>{new Date(event.starts_at).toLocaleString(undefined,{weekday:"long",hour:"numeric",minute:"2-digit"})}{event.venue?" · "+event.venue:""}</p><Link href={"/events/"+event.id} className="text-link">Event details <ArrowUpRight size={16}/></Link></article>)}</div>:<div className="empty-feature"><span className="event-sticker">SAVE THE DATE</span><div className="event-sun">✳</div><h3>{loaded?"Something is brewing.":"Loading the calendar…"}</h3><p>{loaded?"Upcoming association events will pop up here. Keep an eye out.":"Checking published chapter events."}</p><Link href="/events" className="text-link">Explore events <ArrowUpRight size={16}/></Link></div>}<span className="event-board-caption">SHOW UP. JOIN IN. MAKE A MEMORY.</span></div>;
}
export function LiveJournalPreview(){const [items,setItems]=useState<Article[]>([]);const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await createClient().from("articles").select("id,title,slug,excerpt,body,author_name,published_at,cover_image_url").eq("status","published").order("published_at",{ascending:false}).limit(2);if(active){if(!error)setItems((data??[]) as Article[]);setLoaded(true);}}void load();return()=>{active=false;};},[]);
 return <div className="journal-preview-list">{items.length?items.map((article,index)=><article className="journal-preview-entry" key={article.id}>{(article.cover_image_url||contentMarkdownFirstImage(article.body)?.url)&&<img className="home-journal-thumb" src={article.cover_image_url||contentMarkdownFirstImage(article.body)!.url} alt={contentMarkdownFirstImage(article.body)?.alt||article.title} loading="lazy"/>}<span className="eyebrow eyebrow-orange">{article.author_name?"BY "+article.author_name.toUpperCase():"CHAPTER JOURNAL"} · {article.published_at?new Date(article.published_at).toLocaleDateString():""}</span><h3>{article.title}</h3><p>{article.excerpt||contentMarkdownToText(article.body,170)}</p><Link href={"/articles/"+article.slug} className="text-link">Read article <ArrowUpRight size={16}/></Link></article>):<article className="journal-preview-entry"><span className="eyebrow eyebrow-orange">WEEKLY PUBLICATIONS</span><h3>{loaded?"Not just nuts and bolts.":"Loading the journal…"}</h3><p>{loaded?"Published articles from the chapter will appear here.":"Checking the latest journal articles."}</p><Link href="/articles" className="text-link">Explore the journal <ArrowUpRight size={16}/></Link></article>}</div>;
}

type GalleryAlbum={id:string;title:string;event_date:string|null};
type GalleryPhoto={id:string;album_id:string;image_url:string;sort_order:number};
const ROTATED_HOMEPAGE_PHOTO_IDS=new Set(["78f7c9fb-0f5c-41e9-bbb0-cf366fc383fa","cf61d0fd-146b-4edd-822d-003fb4c24eae","857c87fe-fdb5-482e-b70e-df27791ccc5b","3af9d9e7-8e14-45fb-a163-09fc828c5885"]);
const REVERSE_HOMEPAGE_PHOTO_IDS=new Set(["857c87fe-fdb5-482e-b70e-df27791ccc5b"]);
export function LiveChapterMoments(){
 const [items,setItems]=useState<Array<{id:string;title:string;date:string|null;image:string;count:number;rotation:number;position:string}>>([]);
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;async function load(){
  const db=createClient();
  const {data:albums,error:albumError}=await db.from("gallery_albums").select("id,title,event_date").eq("is_published",true).order("event_date",{ascending:false}).limit(3);
  if(albumError||!albums||albums.length===0){if(active)setLoaded(true);return;}
  const ids=(albums as GalleryAlbum[]).map(a=>a.id);
  const {data:photos,error:photoError}=await db.from("gallery_photos").select("id,album_id,image_url,sort_order").in("album_id",ids).order("sort_order",{ascending:true});
  if(active&&!photoError){
   const rows=(photos||[]) as GalleryPhoto[];
   const chosen=(albums as GalleryAlbum[]).map(album=>{
    const albumPhotos=rows.filter(photo=>photo.album_id===album.id);
    let preferred=albumPhotos[0];
    if(album.title.toLowerCase().includes("industrial"))preferred=albumPhotos.find(p=>p.sort_order===4)||preferred;
    return preferred?{id:album.id,title:album.title,date:album.event_date,image:preferred.image_url,count:albumPhotos.length,rotation:REVERSE_HOMEPAGE_PHOTO_IDS.has(preferred.id)?-90:ROTATED_HOMEPAGE_PHOTO_IDS.has(preferred.id)?90:0,position:album.title.toLowerCase().includes("industrial")?"50% 24%":"center"}:null;
   }).filter(Boolean) as Array<{id:string;title:string;date:string|null;image:string;count:number;rotation:number;position:string}>;
   setItems(chosen);
  }
  if(active)setLoaded(true);
 }void load();return()=>{active=false;};},[]);
 if(!items.length)return <div className="chapter-moments-empty">{loaded?"New chapter moments will appear here soon.":"Loading moments from the chapter gallery…"}</div>;
 return <div className="chapter-moments-grid">{items.map((item,index)=><Link href="/gallery" className={"chapter-moment-card chapter-moment-"+(index+1)} key={item.id}><img className={item.rotation?"chapter-moment-image-rotated":""} style={{objectPosition:item.position,...(item.rotation?{"--moment-image-rotation":item.rotation+"deg"}:{})} as React.CSSProperties} src={item.image} alt={item.title+" photograph"} loading="lazy"/><span className="chapter-moment-shade"/><span className="chapter-moment-copy"><small>{item.date?new Date(item.date+"T12:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"}):"CHAPTER MOMENTS"}</small><strong>{item.title}</strong><em>{item.count} photographs <ArrowUpRight size={15}/></em></span></Link>)}</div>;
}
