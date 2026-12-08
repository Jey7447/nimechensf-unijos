import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found">
      <span className="eyebrow">NIMECH E · UNIVERSITY OF JOS</span>
      <h1>That page is still under construction.</h1>
      <p>We haven&apos;t opened this part of the engineering community yet.</p>
      <Link href="/" className="button button-orange"><ArrowLeft size={16} /> Back to homepage</Link>
    </main>
  );
}
