import { InnerPage } from "@/components/inner-page";
import { Megaphone, Bell, FileText, CalendarDays } from "lucide-react";

export default function AnnouncementsPage() {
  return <InnerPage config={{
    eyebrow:"THE CHAPTER NOTICEBOARD",
    title:"The latest from",accent:"your chapter.",
    intro:"Official notices, important deadlines, opportunities and messages from the president and executive council.",
    noteTitle:"Official chapter updates",
    note:"Announcements will be posted by authorised administrators. We will show the publication date, issuing office and any relevant deadline so students can tell what is current.",
    sectionTitle:"What belongs on the noticeboard?",
    sectionText:"A single place for the updates students need to find and act on.",
    cards:[
      {title:"President's updates",tag:"FROM THE PRESIDENT",description:"Messages, priorities and important chapter-wide communications.",icon:Megaphone,tone:"mint"},
      {title:"Department notices",tag:"OFFICIAL",description:"Verified information and notices relevant to students in the department.",icon:Bell,tone:"peach"},
      {title:"Deadlines and reminders",tag:"DON'T MISS IT",description:"Important dates, submissions, registrations and time-sensitive reminders.",icon:CalendarDays,tone:"lilac"},
      {title:"Executive reports",tag:"TRANSPARENCY",description:"Updates and reports shared by the executive council.",icon:FileText,tone:"yellow"}
    ]
  }} />;
}
