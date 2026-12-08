import { InnerPage } from "@/components/inner-page";
import { CalendarDays, Wrench, Users, Trophy } from "lucide-react";

export default function EventsPage() {
  return <InnerPage config={{
    eyebrow:"WHAT'S ON",
    title:"Make room for",accent:"something good.",
    intro:"Keep up with chapter events, technical sessions, workshops, competitions, seminars and student activities.",
    noteTitle:"Upcoming events",
    note:"No event dates or venues have been supplied yet. The events feed will display verified event details, registration information and updates from the chapter once they are published.",
    sectionTitle:"More than a date on a calendar",
    sectionText:"Event listings can include the date, time, venue, organiser, description and registration instructions.",
    cards:[
      {title:"Technical sessions",tag:"LEARN",description:"Talks, demonstrations and sessions that connect classroom learning with practice.",icon:Wrench,tone:"mint"},
      {title:"Community events",tag:"CONNECT",description:"Departmental gatherings and activities that bring students together.",icon:Users,tone:"peach"},
      {title:"Competitions",tag:"CHALLENGE YOURSELF",description:"Design challenges, engineering competitions and opportunities to show what you can do.",icon:Trophy,tone:"lilac"},
      {title:"Chapter calendar",tag:"PLAN AHEAD",description:"A clear view of upcoming activities and important association dates.",icon:CalendarDays,tone:"yellow"}
    ]
  }} />;
}
