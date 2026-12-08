import { InnerPage } from "@/components/inner-page";
import { Mail, MessageCircle, MapPin, Users } from "lucide-react";

export default function ContactPage() {
  return <InnerPage config={{
    eyebrow:"GET IN TOUCH",
    title:"Have a question?",accent:"Let's talk.",
    intro:"Reach the chapter for enquiries about student activities, academic resources, publications, events and the website.",
    noteTitle:"Official contact details needed",
    note:"The chapter's approved email address, social media accounts and any public contact numbers have not yet been provided. We will add verified channels here rather than publish placeholder contact information.",
    sectionTitle:"The right conversation starts here",
    sectionText:"Contact routes can be organised by the type of enquiry so messages reach the right people.",
    cards:[
      {title:"General enquiries",tag:"CHAPTER",description:"Questions about the association and its activities.",icon:Mail,tone:"mint"},
      {title:"Student support",tag:"STUDENTS",description:"Questions about registration, academic resources and student services.",icon:Users,tone:"peach"},
      {title:"Stories and publications",tag:"EDITORIAL",description:"Contributions, corrections and enquiries about the chapter journal.",icon:MessageCircle,tone:"lilac"},
      {title:"Visit the department",tag:"LOCATION",description:"Departmental location and visitor information will be added after confirmation.",icon:MapPin,tone:"yellow"}
    ]
  }} />;
}
