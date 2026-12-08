import { InnerPage } from "@/components/inner-page";
import { Camera, Images, Users, Wrench } from "lucide-react";

export default function GalleryPage() {
  return <InnerPage config={{
    eyebrow:"LIFE IN THE DEPARTMENT",
    title:"The moments",accent:"we keep.",
    intro:"A visual record of our people, projects, workshops, events and everyday moments around the Mechanical Engineering community.",
    noteTitle:"Photo collection coming together",
    note:"The gallery will use photographs supplied or approved by the association. Albums can be organised by event, academic session and activity, with captions where useful.",
    sectionTitle:"A window into our community",
    sectionText:"We want the gallery to reflect real students, real work and real moments from the department.",
    cards:[
      {title:"Department life",tag:"OUR PEOPLE",description:"Student activities, everyday campus moments and community memories.",icon:Users,tone:"mint"},
      {title:"Workshops and projects",tag:"HANDS ON",description:"Practical sessions, builds, experiments and engineering projects.",icon:Wrench,tone:"peach"},
      {title:"Events and gatherings",tag:"TOGETHER",description:"Seminars, competitions, celebrations and chapter activities.",icon:Camera,tone:"lilac"},
      {title:"Photo albums",tag:"BROWSE",description:"Curated collections organised by activity and academic session.",icon:Images,tone:"yellow"}
    ]
  }} />;
}
