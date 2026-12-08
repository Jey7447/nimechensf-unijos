import { InnerPage } from "@/components/inner-page";
import { Newspaper, Lightbulb, Wrench, GraduationCap } from "lucide-react";

export default function ArticlesPage() {
  return <InnerPage config={{
    eyebrow:"THE MECH E JOURNAL",
    title:"Ideas worth",accent:"passing around.",
    intro:"Weekly articles from the PRO, student contributors and invited voices. Engineering, campus life, career thinking and the things we are curious about.",
    noteTitle:"A growing editorial desk",
    note:"Articles will be published by authorised contributors and chapter editors. Individual stories, authors, publication dates and reading pages will appear here as content is added.",
    sectionTitle:"A few things we want to talk about",
    sectionText:"The journal can grow into a lively archive of practical knowledge and student perspectives.",
    cards:[
      {title:"Engineering, explained",tag:"MAKE IT MAKE SENSE",description:"Accessible explainers about mechanical engineering ideas, tools and technologies.",icon:Wrench,tone:"mint"},
      {title:"Campus notes",tag:"STUDENT LIFE",description:"Experiences, opportunities and observations from the UNIJOS engineering community.",icon:Newspaper,tone:"peach"},
      {title:"Careers and next steps",tag:"WHAT'S NEXT?",description:"Internships, professional development, industry insights and career journeys.",icon:GraduationCap,tone:"lilac"},
      {title:"Ideas in motion",tag:"CURIOSITY",description:"Fresh perspectives, thoughtful opinions and interesting things worth exploring.",icon:Lightbulb,tone:"yellow"}
    ],
    cta:{label:"Share a student story",href:"/stories"}
  }} />;
}
