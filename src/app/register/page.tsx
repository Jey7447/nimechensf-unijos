import { InnerPage } from "@/components/inner-page";
import { UserRound, GraduationCap, ShieldCheck, Wallet } from "lucide-react";

export default function RegisterPage() {
  return <InnerPage config={{
    eyebrow:"STUDENT PORTAL",
    title:"Get your student",accent:"space.",
    intro:"Register for the NIMechE-NSF student portal to access student services and manage your sessional departmental dues.",
    noteTitle:"What students will need",
    note:"Registration will collect the student's matriculation number, full name and academic level. Students must register before making a dues payment. Account creation and verification will be connected to the database in the next milestone.",
    sectionTitle:"A simple route into the portal",
    sectionText:"The portal is designed around the student details the association needs to identify each member.",
    cards:[
      {title:"Matriculation number",tag:"IDENTIFICATION",description:"Your university matriculation number will identify your student record.",icon:UserRound,tone:"mint"},
      {title:"Name and level",tag:"STUDENT DETAILS",description:"Register your name and current academic level so the right services can be shown.",icon:GraduationCap,tone:"peach"},
      {title:"Secure student access",tag:"ACCOUNT",description:"Your student account will provide access to your personal portal.",icon:ShieldCheck,tone:"lilac"},
      {title:"Dues when you're ready",tag:"PAYMENTS",description:"After registration, view the dues amount assigned to your academic level.",icon:Wallet,tone:"yellow"}
    ],
    cta:{label:"Already registered? Sign in",href:"/login"}
  }} />;
}
