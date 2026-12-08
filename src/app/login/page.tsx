import { InnerPage } from "@/components/inner-page";
import { ShieldCheck, UserRound, Wallet } from "lucide-react";

export default function LoginPage() {
  return <InnerPage config={{
    eyebrow:"STUDENT PORTAL",
    title:"Welcome",accent:"back.",
    intro:"Sign in to access your student information, departmental dues and member services.",
    noteTitle:"Student sign-in is being connected",
    note:"The authentication form will be enabled when the Supabase project and student account flow are configured. If you have not registered on the platform yet, create your student record first.",
    sectionTitle:"Your student space will bring together",
    sectionText:"A personal area for essential chapter services, with access based on your student account.",
    cards:[
      {title:"Your student profile",tag:"YOUR DETAILS",description:"Your matriculation number, name and current academic level.",icon:UserRound,tone:"mint"},
      {title:"Dues and receipts",tag:"PAYMENTS",description:"See your sessional dues status and payment history.",icon:Wallet,tone:"peach"},
      {title:"Account security",tag:"PRIVATE ACCESS",description:"A secure sign-in experience for registered students.",icon:ShieldCheck,tone:"lilac"}
    ],
    cta:{label:"Create a student account",href:"/register"}
  }} />;
}
