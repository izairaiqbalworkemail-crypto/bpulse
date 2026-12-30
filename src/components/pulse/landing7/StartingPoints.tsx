import Image from "next/image";
import Link from "next/link";
import { cleanupPrice } from "@/content/cleanup";
import { prices } from "./data";
import { Seen } from "./Seen";
import rocket from "./layers/rocket.webp";
import dial from "./layers/dial.webp";
import chip from "./layers/compute.webp";
import s from "./paths.module.css";

export function StartingPoints({ now }: { now: Date }) {
  const { rows } = prices(now);
  const slice = rows.find((row) => row.id === "slice")!;
  const check = rows.find((row) => row.id === "check")!;
  const startingPoints = [
    {
      title: "I have an app idea",
      benefit: "Build one feature your customers can use.",
      image: rocket,
      next: `Pick a first task, like booking an appointment. Your customers can try it in ${slice.meter.toLowerCase()}.`,
      cost: `First feature ${slice.price}`,
      href: "/first-slice#slice",
      example: "See the scope",
    },
    {
      title: "My app isn’t working",
      benefit: "Find out what’s broken and how to fix it.",
      image: dial,
      next: `An engineer inspects your code and explains what to keep, repair or rebuild in ${check.meter.toLowerCase()}.`,
      cost: `Code review ${check.price}`,
      href: "/check#p2-deliverable",
      example: "Sample report",
    },
    {
      title: "I built a prototype with AI",
      benefit: "Check for bugs and security gaps before launch.",
      image: chip,
      next: "Get a list of issues and a repair plan. See how a checkout error left customers with a bill after they’d paid.",
      cost: `Audit ${cleanupPrice("audit").toLowerCase()}`,
      href: "/vibe-code-cleanup#audit",
      example: "See the example",
    },
  ];

  return (
    <Seen as="section" className={s.section} labelledBy="choose-heading">
      <div className={s.choose}>
        <h2 id="choose-heading">
          Where do you
          <br /> need a hand?
        </h2>
        <Link href="/services">Explore all services ↗</Link>
      </div>
      <div className={s.paths}>
        {startingPoints.map(({ title, benefit, image, next, cost, href, example }) => (
          <details name="starting-point" key={href}>
            <summary>
              <span className={s.instrument} aria-hidden="true">
                <Image src={image} alt="" loading="eager" sizes="(max-width:680px) 94px, 158px" />
                {image === dial && (
                  <svg viewBox="0 0 510 357" className={s.needle}>
                    <path fill="#ff5935" d="M227 155L357 171Q363 174 357 177L227 190Z" />
                    <circle cx="255" cy="172" r="22" fill="#3545ee" stroke="#7e98ff" strokeWidth="2" />
                    <circle cx="255" cy="172" r="10" fill="#fff" />
                  </svg>
                )}
              </span>
              <span>
                <b>{title}</b>
                <span className={s.benefit}>{benefit}</span>
              </span>
              <svg
                className={s.toggle}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M2 12H22" />
                <path d="M12 2V22" />
              </svg>
            </summary>
            <div className={s.answer}>
              <p>{next}</p>
              <div>
                <b>{cost}</b>
                <Link href={href}>{example}</Link>
              </div>
            </div>
          </details>
        ))}
      </div>
    </Seen>
  );
}
