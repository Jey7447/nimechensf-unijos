# NIMechE-NSF University of Jos Chapter

The official digital community platform for the Nigerian Institution of Mechanical Engineers, Nigerian Universities Student Federation, University of Jos Chapter.

## Technology

- Next.js App Router
- React + TypeScript
- Custom responsive CSS
- Lucide icons

## Getting started

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Brand system

| Token | Value | Use |
|---|---|---|
| Institutional green | `#115C31` | Primary identity |
| Engineering orange | `#F5660A` | Actions and highlights |
| Warm ivory | `#F8F3EB` | Main background |
| Sandstone | `#EBD4B9` | Supporting surfaces |
| Copper gold | `#E29438` | Secondary highlights |
| Sage green | `#7EA28B` | Supporting accent |

Typography: Space Grotesk for headings, Inter for body text.

## Project status

Milestone 1: frontend foundation and homepage.

The first release contains the brand system, responsive public homepage, placeholder content sections and navigation links. Student authentication, Supabase, payments and administration will be added in later milestones.

## Logo

Place the official chapter emblem at `public/images/nimeche-logo.png`. The application includes a typographic fallback until the image is added.

## Development

Use feature branches for substantial changes. Do not commit secrets or service-role keys. Keep payment verification server-side.
