import { InnerPage } from "@/components/inner-page";
import { Users, UserRound, Megaphone, ClipboardList } from "lucide-react";

export default function ExecutivesPage() {
  return <InnerPage config={{
    eyebrow:"THE EXECUTIVE COUNCIL",
    title:"The people",accent:"making things happen.",
    intro:"Meet the elected and appointed student leaders serving the NIMechE-NSF University of Jos Chapter and find out what each office is responsible for.",
    noteTitle:"Current executive roster",
    note:"The names, photographs, portfolios and tenure dates of the current executives will be added after the association provides and approves the official list.",
    sectionTitle:"A team with different roles",
    sectionText:"The directory will give every office a clear profile and make it easier for students to know who to approach.",
    cards:[
      {title:"President",tag:"LEADERSHIP",description:"Chapter leadership, direction and official communications.",icon:UserRound,tone:"mint"},
      {title:"Vice President",tag:"SUPPORT",description:"Support for the president and coordination of executive activities.",icon:Users,tone:"peach"},
      {title:"Public Relations Officer",tag:"COMMUNICATION",description:"Publications, student updates, publicity and chapter storytelling.",icon:Megaphone,tone:"lilac"},
      {title:"Secretary and other offices",tag:"OPERATIONS",description:"Records, administration and the responsibilities of the wider executive council.",icon:ClipboardList,tone:"yellow"}
    ],
    cta:{label:"Read chapter announcements",href:"/announcements"}
  }} />;
}
