import { InnerPage } from "@/components/inner-page";
import { Cog, GraduationCap, Users, BookOpen } from "lucide-react";

export default function AboutPage() {
  return <InnerPage config={{
    eyebrow:"ABOUT THE CHAPTER",
    title:"Mechanical engineering,",accent:"together.",
    intro:"The digital home of the NIMechE-NSF University of Jos Chapter: a student community for academic support, professional growth, shared experiences and engineering curiosity.",
    noteTitle:"Our chapter, our story",
    note:"The association's approved history, mission, vision, constitution and official contact details will be added when supplied by the chapter leadership. This page avoids publishing unverified institutional claims.",
    sectionTitle:"What this platform is here to do",
    sectionText:"Bring useful academic information and student community life into one accessible place.",
    cards:[
      {title:"Support learning",tag:"ACADEMICS",description:"Make course resources and academic information easier for students to find.",icon:BookOpen,tone:"mint"},
      {title:"Build connection",tag:"COMMUNITY",description:"Create space for students across levels to share experiences and stay informed.",icon:Users,tone:"peach"},
      {title:"Grow professionally",tag:"ENGINEERING",description:"Encourage curiosity, practical thinking and engagement with the profession.",icon:Cog,tone:"lilac"},
      {title:"Celebrate the journey",tag:"STUDENT EXPERIENCE",description:"Document the people, projects and moments that shape department life.",icon:GraduationCap,tone:"yellow"}
    ],
    cta:{label:"Meet the executive council",href:"/executives"}
  }} />;
}
