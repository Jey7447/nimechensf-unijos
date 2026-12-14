import { SiteHeader } from "@/components/site-header";

const executives = [
  { name: "Oluremi Matthew Olukunle", position: "President", image: "/images/executives/president.webp", number: "01" },
  { name: "Abimiku O. Awazi", position: "Vice President", image: "/images/executives/vice-president.webp", number: "02" },
  { name: "James Jocelyn Tari", position: "General Secretary", image: "/images/executives/general-secretary.webp", number: "03" },
  { name: "Mike Sunday Onoja", position: "Assistant Secretary General", image: "/images/executives/assistant-secretary-general.webp", number: "04" },
  { name: "Nomeh Faith Chinenye", position: "Public Relations Officer", image: "/images/executives/public-relations-officer.webp", number: "05" },
  { name: "Kenneth B. Somtochukwu", position: "Financial Secretary", image: "/images/executives/Financial%20Secretary.webp", number: "06" },
  { name: "Danbong F. Tenirat", position: "Treasurer", image: "/images/executives/Treasurer.webp", number: "07" },
  { name: "Anene S. Onyeka", position: "Welfare Secretary", image: "/images/executives/welfare-secretary.webp", number: "08" },
  { name: "Shindai I. Danladi", position: "Director of Socials", image: "/images/executives/director-of-socials.webp", number: "09" },
  { name: "Agada E. Ojochegbe", position: "Director of Sports", image: "/images/executives/director-of-sports.webp", number: "10" },
];

export default function ExecutivesPage() {
  return (
    <main className="min-h-screen bg-[var(--background)]">
      <SiteHeader />
      <section className="mx-auto w-full max-w-7xl px-5 pb-20 pt-14 sm:px-8 lg:px-12">
        <div className="mb-10 max-w-3xl">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent)]">NIMechE-NSF · University of Jos</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Meet the <span className="text-[var(--accent)]">executives.</span></h1>
          <p className="mt-5 max-w-2xl text-base leading-7 opacity-75 sm:text-lg">The student leaders serving our chapter, working together to represent members and move the engineering community forward.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {executives.map((person) => (
            <article key={person.number} className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="relative aspect-[4/4.5] overflow-hidden bg-[var(--muted)]">
                {person.image ? (
                  <img src={person.image} alt={person.name} className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.035]" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 opacity-45">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-current text-3xl font-semibold">{person.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>
                    <span className="text-xs font-semibold uppercase tracking-widest">Portrait coming soon</span>
                  </div>
                )}
                <span className="absolute left-4 top-4 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold tracking-widest text-white">{person.number}</span>
              </div>
              <div className="p-5">
                <h2 className="text-lg font-bold leading-snug">{person.name}</h2>
                <p className="mt-2 text-sm font-semibold text-[var(--accent)]">{person.position}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
