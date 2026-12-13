import { InnerPage } from "@/components/inner-page";
import { BookOpen, FileText, FolderOpen, GraduationCap, ClipboardList } from "lucide-react";

export default function AcademicsPage() {
  return <InnerPage config={{
    eyebrow: "ACADEMIC HUB",
    title: "Your level. Your", accent: "resources.",
    intro: "A home for course outlines, lecture materials and useful academic resources, organised around the levels in Mechanical Engineering.",
    noteTitle: "Level-by-level library",
    note: "Choose your current academic level to open its Google Drive folder. The folders are provided by the chapter and may contain course materials, outlines and other learning resources.",
    sectionTitle: "Find your level",
    sectionText: "Open the collection for your current level. Each folder opens securely in a new tab so you can return to the Academic Hub whenever you need.",
    cards: [
      {title:"100 Level",tag:"FOUNDATION",description:"Introductory and foundational course materials, outlines and resources.",href:"https://drive.google.com/drive/folders/1Up1RIVl447XiUlE2e7-3jVdNN1oThULs",external:true,action:"Open folder",icon:GraduationCap,tone:"mint"},
      {title:"200 Level",tag:"BUILDING BLOCKS",description:"Course outlines and learning materials for second-year students.",href:"https://drive.google.com/drive/folders/1LvaIGCi3twxCmc0crWfuGoAeDdLX3lXO",external:true,action:"Open folder",icon:BookOpen,tone:"peach"},
      {title:"300 Level",tag:"CORE MECHANICAL",description:"Your level's course resources, organised in one place.",href:"https://drive.google.com/drive/folders/1gFCNyfLXGpyXcxQt9CAQa88_QkeMaY2F",external:true,action:"Open folder",icon:FolderOpen,tone:"lilac"},
      {title:"400 Level",tag:"ADVANCED STUDY",description:"Course outlines and materials for advanced undergraduate study.",href:"https://drive.google.com/drive/folders/1keI8-1FM-24a_Stem7h5afb9-JF0x3ym",external:true,action:"Open folder",icon:FileText,tone:"yellow"},
      {title:"500 Level",tag:"FINAL YEAR",description:"Final-year course resources and academic reference materials.",href:"https://drive.google.com/drive/folders/1jO2piHoPclIZ9kAr0A6zLbu-KTC6_UyF",external:true,action:"Open folder",icon:ClipboardList,tone:"mint"}
    ]
  }} />;
}
