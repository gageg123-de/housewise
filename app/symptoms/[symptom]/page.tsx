import type { Metadata } from "next";
import { SiteLink as Link } from "@/components/SiteLink";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { GuideCard } from "@/components/GuideCard";
import { articles, symptoms, titleCase } from "@/lib/site-data";
import { canonicalUrl } from "@/lib/site-config";
const guidance: Record<string, string> = {
  "moisture": "Start where the dampness appears. Compare condensation on a window or AC vent with a wall or ceiling that gets wet after rain. For water under a heater or frost inside a freezer, use the equipment guide.",
  "discoloration": "Is the color in the water itself, or on a surface? Choose a sediment guide for particles in tap or bath water. For a ceiling stain, note recent rain. For marks around windows, check where the moisture appears.",
  "clogging": "A gurgle alone can’t confirm a blockage. Look for the fixture that reacts when a toilet flushes or a washer drains. If several drains back up, stop water use and call a plumber promptly.",
  "drainage": "Start with what the water does. Compare a dishwasher that holds water, a sink drain that leaks, and a toilet flush that makes another fixture bubble. Stop water use and seek urgent help for sewage backup.",
  "electrical-behavior": "Match the symptom to the device. Compare a dead outlet with a room-wide outage, or a tripping breaker with a GFCI that won’t reset. Stay clear of wet or damaged equipment. For smoke, fire, or active arcing, leave and call emergency services.",
  "heat": "Does something feel unusually hot, or is a room or appliance failing to cool? Choose by equipment and timing. Stop using a hot outlet or equipment with a burning odor. For smoke or fire, leave and call emergency services.",
};

function descriptionFor(symptom: string) {
  return guidance[symptom] ?? `Browse homeowner guides connected to ${titleCase(symptom).toLowerCase()} symptoms.`;
}

export async function generateStaticParams() { return symptoms.map((symptom) => ({ symptom })); }

export async function generateMetadata({ params }: { params: Promise<{ symptom: string }> }): Promise<Metadata> {
  const { symptom } = await params;
  const title = `${titleCase(symptom)} Problems Around the Home`;
  const description = descriptionFor(symptom);
  const url = canonicalUrl(`/symptoms/${symptom}/`);
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, images: [] }, twitter: { title, description, images: [] } };
}

export default async function SymptomPage({ params }: { params: Promise<{ symptom: string }> }) {
  const { symptom } = await params;
  if (!symptoms.includes(symptom)) notFound();
  const matches = articles.filter((article) => article.symptoms.includes(symptom));
  if (!matches.length) notFound();
  return <SiteShell>
    <header className="page-hero compact">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Symptoms</span><span>/</span><span aria-current="page">{titleCase(symptom)}</span></nav>
      <p className="eyebrow">Browse by symptom</p>
      <h1>{titleCase(symptom)} problems</h1>
      <p>{guidance[symptom] ?? "These guides connect the symptom you notice with relevant home systems. Similar clues can have different causes, so compare timing, location, and related changes."}</p>
    </header>
    <section className="page-wrap"><div className="guide-grid">{matches.map((article) => <GuideCard key={article.slug} article={article} context="symptom"/>)}</div></section>
  </SiteShell>;
}
