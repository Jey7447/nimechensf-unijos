import { InnerPage } from "@/components/inner-page";
import { Cog, GraduationCap, Users, BookOpen } from "lucide-react";

export default function AboutPage() {
  return <InnerPage config={{
    eyebrow:"ABOUT THE CHAPTER",
    title:"Mechanical engineering,",accent:"together.",
    intro:"The digital home of the NIMechE-NSF University of Jos Chapter: a student community for academic support, professional growth, shared experiences and engineering curiosity.",
    statementSections:{
      vision:"The vision of the Department of Mechanical Engineering is in line with the vision of the University of Jos which is to be a globally rated University providing an excellent educational experience with high impact on society. The Department of Mechanical Engineering has the vision to provide excellent mechanical engineering educational experience with high positive impact on society at all levels.",
      mission:"The Department of Mechanical Engineering pursues the University of Jos primary mission which is to serve the people of Nigeria and humanity at large by promoting a culture of excellence and building an innovative Department for the training of Mechanical Engineering manpower that will drive the infrastructural development of Nigeria and the world at large. It further delivers an outstanding and inclusive practical and theoretical knowledge in the various fields of mechanical engineering in its undergraduate and post-graduate students while promoting good character development.",
      objectives:[
        "Develop into professional mechanical engineers who will demonstrate sound engineering knowledge, skill (including transferable skills, such as leadership, motivation, time management, prioritization, delegation, listening, communication, analytics) and understanding, as well as awareness and “know how”, in the fields of mechanical engineering and its related disciplines so that as graduates they will be equipped to enter into self-employment and employment as professional engineers progressing on to be Registered Engineers (or equivalent status) or a wide range of other professional careers.",
        "Develop into professional mechanical engineers who will engage in life-long and critical enquiry with skills in research and knowledge acquisition and an appreciation of the value of education to the wider community going on to acquire internationally recognized qualifications which meet and exceed the requirements of the COREN Outcome-Based Education Benchmark for Engineering Programmes in Nigeria as well as other international Benchmark Statements.",
        "Develop into professional mechanical engineers who will conduct sustainable professional practice considering socio-economic, ethical and environmental aspects of economic and technological advancement.",
        "Develop into professional mechanical engineers who will be prepared as ready, employable and enterprising graduates for the assumption of technical, managerial and financial responsibilities in the mechanical engineering industry and profession, in Nigeria and elsewhere.",
        "Develop into professional mechanical engineers who will achieve the above in the contexts of the University of Jos mission to serve the people of Nigeria and humanity at large by encouraging and promoting a culture of excellence, building an innovative university, and delivering an outstanding and inclusive student academic experience as well as promoting good character."
      ]
    },
    sectionTitle:"What this platform is here to do",
    sectionText:"Bring useful academic information and student community life into one accessible place.",
    cards:[
      {title:"Support learning",tag:"ACADEMICS",description:"Make course resources and academic information easier for students to find.",icon:BookOpen,tone:"mint"},
      {title:"Build connection",tag:"COMMUNITY",description:"Create space for students across levels to share experiences and stay informed.",icon:Users,tone:"peach"},
      {title:"Grow professionally",tag:"ENGINEERING",description:"Encourage curiosity, practical thinking and engagement with the profession.",icon:Cog,tone:"lilac"},
      {title:"Celebrate the journey",tag:"STUDENT EXPERIENCE",description:"Document the people, projects and moments that shape department life.",icon:GraduationCap,tone:"yellow"}
    ]
  }} />;
}
