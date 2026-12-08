"use client";
import { useEffect,useState } from "react";
import { useParams } from "next/navigation";
import { InnerPage } from "@/components/inner-page";
import { createClient } from "@/lib/supabase";
type EventRow={id:string;title:string;description:string;venue:string|null;starts_at:string;ends_at:string|null;cover_image_url:string|null;registration_url:string|null};
export default function EventDetailPage(){const params=useParams<{id:string}>();const [event,setEvent]=useState<EventRow|null>(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;async function load(){const {data}=await createClient().from("events").select("id,title,description,venue,starts_at,ends_at,cover_image_url,registration_url").eq("id",params.id).eq("status","published").maybeSingle();if(active){setEvent(data as EventRow|null);setLoading(false);}}void load();return()=>{active=false;};},[params.id]);
 const date=event?new Date(event.starts_at).toLocaleString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"numeric",minute:"2-digit"}):"";
 const end=event?.ends_at?new Date(event.ends_at).toLocaleString():"";
 return <InnerPage config={{eyebrow:"CHAPTER EVENT",title:loading?"Loading event…":event?.title??"Event unavailable",accent:"",intro:event?date:"This event may have been removed or is not published.",noteTitle:event?.venue??"Event details",note:event?[event.description,event.venue?"Venue: "+event.venue:"",end?"Ends: "+end:""].filter(Boolean).join("\n\n"):loading?"Please wait while we retrieve the event.":"We couldn't find a published event at this address.",cta:{label:"All events",href:"/events"},secondaryCta:event?.registration_url?{label:"Register for this event",href:event.registration_url}:undefined}}/>;
}
