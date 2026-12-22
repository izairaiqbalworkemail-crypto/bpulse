import { Hero } from "./Hero";
import { Work } from "./Work";
import { People } from "./People";
import { Capabilities } from "./Capabilities";
import { Path } from "./Path";
import { Enquiry } from "./Enquiry";

/**
 * The homepage of an open product studio. The claim is that great products
 * begin with the right people, so every section pairs the two: projects with
 * the faces that built them, people with the projects they have been on,
 * capabilities with who does them and where.
 */
export function HomePage() {
  return (
    <div className="bp-home">
      <noscript>
        <style>{`.bp-in,.bp-mask{opacity:1!important;transform:none!important;clip-path:none!important}`}</style>
      </noscript>
      <Hero />
      <Work />
      <People />
      <Capabilities />
      <Path />
      <Enquiry />
    </div>
  );
}
