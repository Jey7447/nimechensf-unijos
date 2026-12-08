import { InnerPage } from "@/components/inner-page";
import { BookOpen, FileText, FolderOpen, GraduationCap, ClipboardList } from "lucide-react";

export default function AcademicsPage() {
  return <InnerPage config={{
    eyebrow: "ACADEMIC HUB",
    title: "Your level. Your", accent: "resources.",
    intro: "A home for course outlines, lecture materials and useful academic resources, organised around the levels in Mechanical Engineering.",
    noteTitle: "Level-by-level library",
    note: "The chapter's learning materials are already organised in Google Drive folders by academic level. We will connect the official folder links here once the association confirms each destination.",
    sectionTitle: "Find your level",
    sectionText: "Choose your current level to find the right collection. Folder destinations will be activated after the official links are supplied.",
    cards: [
      {title:"100 Level",tag:"FOUNDATION",description:"Introductory and foundational course materials, outlines and resources.",icon:GraduationCap,tone:"mint"},
      {title:"200 Level",tag:"BUILDING BLOCKS",description:"Course outlines and learning materials for second-year students.",icon:BookOpen,tone:"peach"},
      {title:"300 Level",tag:"CORE MECHANICAL",description:"Your level's course resources, organised in one place.",icon:FolderOpen,tone:"lilac"},
      {title:"400 Level",tag:"ADVANCED STUDY",description:"Course outlines and materials for advanced undergraduate study.",icon:FileText,tone:"yellow"},
      {title:"500 Level",tag:"FINAL YEAR",description:"Final-year course resources and academic reference materials.",icon:ClipboardList,tone:"mint"}
    ]
  }} />;
}
