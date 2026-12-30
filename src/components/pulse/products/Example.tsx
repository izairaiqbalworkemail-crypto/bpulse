"use client";

import { useState } from "react";
import { SymbolIcon as Icon, type SymbolName } from "./SymbolIcon";
import s from "./example.module.css";

const leads = [
  {
    initials: "ML",
    name: "Mira Lee",
    task: "Reply to proposal",
    time: "9:12 am",
    note: "Mira asked about timing. Send the launch schedule before her planning call.",
  },
  {
    initials: "SK",
    name: "Sam Khan",
    task: "Schedule a demo",
    time: "8:47 am",
    note: "Sam wants to see the team view. Offer two times for a short walkthrough.",
  },
  {
    initials: "JO",
    name: "Jo Ortiz",
    task: "Follow up",
    time: "Yesterday",
    note: "Jo opened the estimate. Ask which part of the scope still needs work.",
  },
];
const tasks = [
  "Share checkout prototype",
  "Review payment flow",
  "Test mobile layout",
  "Send client update",
];
const scenes = [
  {
    time: "00:00",
    label: "Hook",
    text: "Why does coffee from the same bag taste different every morning?",
  },
  {
    time: "00:08",
    label: "Demo",
    text: "Use the same beans and water. This time, change only the grind size.",
  },
  { time: "00:22", label: "Takeaway", text: "Try one step finer tomorrow and compare the two cups." },
];
const prompts = [
  {
    role: "Student",
    draft: "Help me study.",
    result:
      "Plan ten days of economics revision. I have two hours a day. Include one practice question per session.",
  },
  {
    role: "Developer",
    draft: "Fix my slow API.",
    result:
      "My orders endpoint takes four seconds. Suggest three likely causes and one test to confirm each.",
  },
  {
    role: "Designer",
    draft: "Review my site.",
    result:
      "Review this bakery homepage on mobile. Rank three changes by how much they help a new visitor place an order.",
  },
];

function Title({ icon, children }: { icon: SymbolName; children: string }) {
  return (
    <div className={s.title}>
      <Icon name={icon} />
      {children}
    </div>
  );
}

function Relay() {
  const [active, setActive] = useState(0);
  return (
    <>
      <Title icon="mail">Today’s follow-ups</Title>
      <div className={s.rows}>
        {leads.map((lead, i) => (
          <button key={lead.name} type="button" aria-pressed={active === i} onClick={() => setActive(i)}>
            <b>{lead.initials}</b>
            <span>
              {lead.name}
              <small>{lead.task}</small>
            </span>
            <small>{lead.time}</small>
          </button>
        ))}
      </div>
      <p className={s.note} aria-live="polite">
        <Icon name="spark" />
        {leads[active].note}
      </p>
    </>
  );
}

function Kept() {
  const [done, setDone] = useState([true, true, false, false]);
  const total = done.filter(Boolean).length;
  return (
    <>
      <Title icon="calendar">This week</Title>
      <div className={s.progress}>
        <span>Storefront launch</span>
        <strong aria-live="polite">
          {total} of {tasks.length}
        </strong>
        <progress value={total} max={tasks.length} aria-label="Completed tasks" />
      </div>
      {tasks.map((task, i) => (
        <label key={task} className={s.task}>
          <input
            type="checkbox"
            checked={done[i]}
            onChange={() => setDone(done.map((value, j) => (i === j ? !value : value)))}
          />
          <span>{task}</span>
        </label>
      ))}
    </>
  );
}

function Clipdesk() {
  const [scene, setScene] = useState(0);
  return (
    <>
      <Title icon="play">Script studio</Title>
      <div className={s.script} aria-live="polite">
        <small>
          {scenes[scene].time} &nbsp; / &nbsp; {scenes[scene].label}
        </small>
        <p>{scenes[scene].text}</p>
      </div>
      <div className={s.timeline} aria-hidden="true">
        {Array.from({ length: 72 }, (_, i) => (
          <i
            key={i}
            data-on={Math.floor(i / 24) === scene}
            style={{ height: 10 + ((i * 19) % 30) + "%", scale: `1 ${i % 3 === 0 ? 1.4 : 2.1}` }}
          />
        ))}
      </div>
      <div className={s.tabs}>
        {scenes.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={scene === i} onClick={() => setScene(i)}>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

function Perkly() {
  const [index, setIndex] = useState(0);
  return (
    <>
      <Title icon="spark">Prompt improver</Title>
      <div className={s.tabs}>
        {prompts.map(({ role }, i) => (
          <button key={role} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>
            {role}
          </button>
        ))}
      </div>
      <div className={s.prompt} aria-live="polite">
        <small>Draft</small>
        <p>{prompts[index].draft}</p>
        <div>
          <small>Improved prompt</small>
          <p>{prompts[index].result}</p>
        </div>
      </div>
    </>
  );
}

const examples: Record<string, typeof Relay> = {
  relay: Relay,
  kept: Kept,
  clipdesk: Clipdesk,
  perkly: Perkly,
};

export function Example({ slug, name }: { slug: string; name: string }) {
  const Demo = examples[slug];
  if (!Demo) return null;
  return (
    <section className={s.stage} aria-label={`${name} interactive example`} data-product={slug}>
      <div className={s.frame}>
        <div className={s.bar}>
          <i />
          <i />
          <i />
          <span>Interactive example</span>
        </div>
        <div className={s.demo}>
          <Demo />
        </div>
      </div>
    </section>
  );
}
