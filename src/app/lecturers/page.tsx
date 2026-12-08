import { InnerPage } from "@/components/inner-page";
import { UserRound, BookOpen, GraduationCap, Mail } from "lucide-react";

export default function LecturersPage() {
  return <InnerPage config={{
    eyebrow:"THE PEOPLE WHO TEACH US",
    title:"Meet the minds",accent:"behind the modules.",
    intro:"Get to know the lecturers in the Department of Mechanical Engineering, discover the courses they teach and find the right academic contact.",
    noteTitle:"Department information needed",
    note:"We have not added lecturer names, titles, profiles or course assignments yet because these must be verified by the department. Once you provide the approved staff list and course allocations, we can build accurate profiles.",
    sectionTitle:"A directory built around the department",
    sectionText:"Each profile can include a lecturer's name, academic title, area of specialisation, courses taught and approved contact or office information.",
    cards:[
      {title:"Lecturer profiles",tag:"PEOPLE",description:"Verified staff profiles with academic titles and areas of specialisation.",icon:UserRound,tone:"mint"},
      {title:"Courses taught",tag:"ACADEMICS",description:"See which courses are assigned to each lecturer and the level they serve.",icon:BookOpen,tone:"peach"},
      {title:"Academic contacts",tag:"GET IN TOUCH",description:"Approved office hours and departmental contact information where available.",icon:Mail,tone:"lilac"}
    ],
    cta:{label:"Explore academic resources",href:"/academics"}
  }} />;
}
