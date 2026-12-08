import { InnerPage } from "@/components/inner-page";
import { MessageCircle, PenLine, ShieldCheck, Users } from "lucide-react";

export default function StoriesPage() {
  return <InnerPage config={{
    eyebrow:"MECH E VOICES",
    title:"Your story. Your",accent:"space.",
    intro:"Share the moments, lessons, wins, funny experiences and honest reflections that make student life memorable. You choose whether your story carries your name.",
    noteTitle:"How story submissions will work",
    note:"Students will be able to submit a short story anonymously or with their name. Every submission goes to an administrator for review and approval before it appears publicly. The submission form and moderation workflow will be connected in a later backend milestone.",
    sectionTitle:"Small stories. Big community.",
    sectionText:"We want this to feel welcoming, safe and genuinely student-led.",
    cards:[
      {title:"Your name, your choice",tag:"ANONYMOUS OR NAMED",description:"Choose whether your published story displays your name or is shared anonymously.",icon:PenLine,tone:"mint"},
      {title:"Reviewed before publishing",tag:"MODERATED",description:"Submissions are checked by an authorised administrator before they become public.",icon:ShieldCheck,tone:"peach"},
      {title:"A space for every level",tag:"COMMUNITY",description:"Share a lesson, a project milestone, a campus memory or a moment worth remembering.",icon:Users,tone:"lilac"}
    ],
    cta:{label:"Explore the journal",href:"/articles"}
  }} />;
}
