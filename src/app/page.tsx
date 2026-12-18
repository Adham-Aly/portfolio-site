import type { Metadata } from "next";
import { Highlights } from "@/components/highlights";
import { JsonLd } from "@/components/json-ld";
import { Landscape } from "@/components/landscape";
import { siteConfig } from "@/lib/site";
import { homeJsonLd } from "@/lib/structured-data";

// Title, description, openGraph and twitter are all inherited from the root
// layout, which already describes the site as a whole. Only the canonical is
// page-specific.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="home">
      <JsonLd data={homeJsonLd()} />
      <div className="page">
        <p className="text-pretty">{siteConfig.tagline}</p>
        <Highlights />
      </div>
      <Landscape />
    </div>
  );
}
