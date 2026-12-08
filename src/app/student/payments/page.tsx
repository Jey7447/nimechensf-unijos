import { InnerPage } from "@/components/inner-page";
import { Wallet, GraduationCap, Receipt, ShieldCheck } from "lucide-react";

export default function PaymentsPage() {
  return <InnerPage config={{
    eyebrow:"SESSIONAL DEPARTMENTAL DUES",
    title:"Dues, sorted.",accent:"securely.",
    intro:"A clear way for registered students to view their sessional departmental dues, pay online and keep a record of their receipts.",
    noteTitle:"How dues will be calculated",
    note:"Dues amounts differ by academic level. The official amounts have not yet been supplied, so no prices are displayed here. Students must register first; the portal will then show the amount assigned to their level. Paystack payment verification will be implemented server-side.",
    sectionTitle:"A payment flow students can trust",
    sectionText:"The payment experience will make the amount, payment status and receipt easy to understand.",
    cards:[
      {title:"Register first",tag:"STEP 01",description:"Create your student account using your matriculation number, name and level.",icon:GraduationCap,tone:"mint"},
      {title:"See your level's dues",tag:"STEP 02",description:"The portal displays the approved sessional amount for your academic level.",icon:Wallet,tone:"peach"},
      {title:"Pay and verify",tag:"STEP 03",description:"Complete payment through Paystack. The server verifies the transaction before marking dues as paid.",icon:ShieldCheck,tone:"lilac"},
      {title:"Keep your receipt",tag:"STEP 04",description:"Access your payment confirmation and transaction history from your student portal.",icon:Receipt,tone:"yellow"}
    ],
    cta:{label:"Register before paying",href:"/register"},
    secondaryCta:{label:"Already registered? Sign in",href:"/login"}
  }} />;
}
