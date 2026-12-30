import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon, OpenIcon } from "./icons";
import {
  serviceTiles,
  servicesAll,
  servicesQuiet,
  workAll,
  workQuiet,
  workTiles,
  type NavLink,
} from "./model";

const order = (index: number) => ({ "--i": index }) as CSSProperties;

const BLUE = "#3545ee";
const INK = "#171923";
const CORAL = "#ff6547";

/** A small coded drawing for each service. Decorative: the name says it. */
function ServiceGlyph({ id }: { id: string }) {
  const props = {
    viewBox: "0 0 64 64",
    className: "bp-nav-service-glyph",
    "aria-hidden": true,
    focusable: false,
  } as const;
  if (id === "ai")
    return (
      <svg {...props}>
        <g stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="1 4.5">
          <path d="M32 32 12 15M32 32l21-16M32 32l18 19M32 32 15 50" />
        </g>
        <circle cx="32" cy="32" r="11" fill={BLUE} />
        <path
          d="M32 26.500v11M26.500 32h11"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="15" r="4.500" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <circle cx="50" cy="51" r="4.500" fill={INK} />
        <circle cx="15" cy="50" r="3.500" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <circle cx="53" cy="16" r="5.500" fill={CORAL} data-float />
      </svg>
    );
  if (id === "web")
    return (
      <svg {...props}>
        <rect x="6" y="12" width="52" height="40" rx="7" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <path d="M6 23h52" stroke={INK} strokeWidth="1.6" />
        <circle cx="13" cy="17.500" r="1.700" fill={CORAL} />
        <circle cx="19" cy="17.500" r="1.700" fill={INK} />
        <rect x="12" y="29" width="20" height="17" rx="3.500" fill={BLUE} data-float />
        <path
          d="M38 31h14M38 37.500h14M38 44h8"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  if (id === "mobile")
    return (
      <svg {...props}>
        <rect x="8" y="20" width="26" height="38" rx="6" fill="#fff" stroke={INK} strokeWidth="1.6" />
        <path d="M14 30h14M14 36h9" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="27" y="6" width="28" height="50" rx="7" fill={INK} data-float />
        <rect x="31" y="11" width="20" height="36" rx="3.500" fill={BLUE} data-float />
        <circle cx="41" cy="51.500" r="1.800" fill="#fff" data-float />
        <circle cx="41" cy="29" r="5" fill={CORAL} data-float />
      </svg>
    );
  if (id === "cloud")
    return (
      <svg {...props}>
        <path d="M32 34 56 46 32 58 8 46Z" fill={INK} />
        <path d="M32 22 56 34 32 46 8 34Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M32 8 56 20 32 32 8 20Z" fill={BLUE} data-float />
        <circle cx="32" cy="20" r="4" fill={CORAL} data-float />
      </svg>
    );
  if (id === "cleanup")
    return (
      <svg {...props}>
        <rect x="20" y="6" width="30" height="42" rx="5" fill="#c9d2ff" />
        <rect x="12" y="12" width="30" height="42" rx="5" fill="#fff" stroke={INK} strokeWidth="1.6" data-float />
        <rect x="18" y="22" width="16" height="3" rx="1.5" fill={INK} />
        <rect x="18" y="29" width="12" height="3" rx="1.5" fill={INK} />
        <rect x="18" y="36" width="14" height="3" rx="1.5" fill={INK} />
        <rect x="18" y="45" width="8" height="4" rx="1.5" fill={CORAL} data-float />
      </svg>
    );
  return (
    <svg {...props}>
      <rect x="10" y="26" width="28" height="28" rx="6" fill={INK} />
      <rect x="26" y="10" width="28" height="28" rx="6" fill={BLUE} data-float />
      <circle cx="40" cy="24" r="5" fill={CORAL} data-float />
    </svg>
  );
}

function Quiet({ links, onNavigate }: { links: NavLink[]; onNavigate: () => void }) {
  return (
    <ul className="bp-nav-quiet">
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} onClick={onNavigate}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Work: three covers and one tile to all of it. */
export function WorkPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <>
      <div className="bp-nav-tiles">
        {workTiles.map((tile, index) => (
          <Link
            key={tile.id}
            href={tile.href}
            onClick={onNavigate}
            className="bp-nav-tile bp-nav-cover"
            style={order(index)}
          >
            <span className="bp-nav-cover-art">
              <Image src={tile.src} alt="" fill sizes="220px" />
              <span className="bp-nav-cover-open" aria-hidden="true">
                <OpenIcon />
              </span>
            </span>
            <span className="bp-nav-tile-name">{tile.label}</span>
            <span className="bp-nav-tile-note">{tile.note}</span>
          </Link>
        ))}
        <Link
          href={workAll.href}
          onClick={onNavigate}
          className="bp-nav-tile bp-nav-all"
          style={order(workTiles.length)}
        >
          <i aria-hidden="true">
            <OpenIcon />
          </i>
          <span>
            <span className="bp-nav-all-count">{workAll.count}</span>
            <span className="bp-nav-all-label">{workAll.label}</span>
          </span>
        </Link>
      </div>
      <div className="bp-nav-sheet-foot">
        <p>Studies show how a pattern gets built, not a client claim.</p>
        <Quiet links={workQuiet} onNavigate={onNavigate} />
      </div>
    </>
  );
}

/** Services: four capabilities, each with its glyph, then the rest. */
export function ServicesPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <>
      <div className="bp-nav-tiles bp-nav-tiles-services">
        {serviceTiles.map((tile, index) => (
          <Link
            key={tile.id}
            href={tile.href}
            onClick={onNavigate}
            className="bp-nav-tile bp-nav-service"
            data-tone={tile.tone}
            style={order(index)}
          >
            <ServiceGlyph id={tile.id} />
            <span className="bp-nav-service-name">
              {tile.label}
              <OpenIcon />
            </span>
          </Link>
        ))}
      </div>
      <div className="bp-nav-sheet-foot">
        <Link href={servicesAll.href} onClick={onNavigate} className="bp-nav-sheet-all">
          {servicesAll.label}
          <ArrowIcon />
        </Link>
        <Quiet links={servicesQuiet} onNavigate={onNavigate} />
      </div>
    </>
  );
}
