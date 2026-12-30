import Image from "next/image";
import {products,releaseLabel} from "@/content/products";
import {crewGates} from "@/content/process";
import {getSpecialist,affiliationOf} from "@/content/specialists";
import {diagnosticRubric} from "@/lib/careers/store";
import s from "./talent.module.css";

export function Skyline(){
 return <>
 <input className={s.pause} type="checkbox" aria-label="Pause skyline motion" id="still"/>
 <div className={s.scene} aria-hidden="true">
 <svg viewBox="0 0 1440 670" fill="none">
 <g className={s.kite}>
 <path d="M775 526Q982 340 1012 128" stroke="#263597" strokeWidth="1.25" opacity=".65"/>
 <g transform="translate(1012 128) rotate(20)">
 <path d="M0-42L39-5Q6 19 0 47Q-9 16-39-5Z" fill="#3646ef"/>
 <path d="M0-42L39-5Q6 19 0 47Z" fill="#2332b9"/>
 <path d="M-39-5Q0-28 39-5M0-42V47" stroke="white" strokeWidth="1.3"/>
 <path d="M0 43l7 14-16-2Z" fill="#ff633f"/>
 <path d="M-26-18L0-42L24-20Q0-30-26-18" fill="#ff714e"/>
 </g></g>
 <g className={s.birds} fill="#192073">
 <defs><path id="swift" d="M0 0Q11-3 16 4Q20-7 34-9Q22-5 17 9Q9 1 0 0"/></defs>
 <use href="#swift" x="1234" y="154"/><use href="#swift" transform="translate(1304 119) scale(.64)"/>
 <use href="#swift" transform="translate(1165 195) scale(.52)"/><use href="#swift" transform="translate(1271 188) scale(.48)"/>
 <use href="#swift" transform="translate(1343 130) scale(.36)"/><use href="#swift" transform="translate(1199 222) scale(.36)"/>
 <use href="#swift" transform="translate(757 390) scale(.65)"/><use href="#swift" transform="translate(800 362) scale(.43)"/>
 </g></svg>
 </div>
 <label className={s.play} htmlFor="still"><span aria-hidden="true"/></label>
 </>
}
const notes:Record<string,string>={
 relay:"When a model drafts a sales reply, which decision should stay with the person who sends it?",
 kept:"How do you turn a week of engineering activity into an update a client can act on?",
 clipdesk:"How can a creator tell which sources actually support an idea for a video?",
 perkly:"How do you help someone learn while giving them control of their attention?"
};
export function Work(){
 return <section className={s.section} id="work">
 <div className={s.wrap}><p className={s.kicker}>Inside the products</p>
 <h2>Problems with people in them.</h2>
 <div className={s.work}>
 {products.map((p,i)=>{
 const view=p.slug==="relay"?p.views[2]:p.views[0];
 return <details key={p.slug} name="projects" open={i===0}>
 <summary><span>{p.name}</span><small>{releaseLabel[p.release]}</small></summary>
 <p>{notes[p.slug]||p.purpose}</p>
 <a href={"/products/"+p.slug} className={s.text}>Inside {p.name} ↗</a>
 <a href={"/work/"+p.slug} className={s.shot}>
 <Image src={view.src} width={1200} height={800} sizes="(max-width: 760px) 94vw, 54vw" alt={view.alt}/>
 <span>Engineering study ↗</span></a>
 </details>
 })}
 </div>
 <p className={s.links}>Explore <a href="/products">Products</a><a href="/services">Services</a><a href="/lab">Proof lab</a><a href="/work">Engineering studies</a></p>
 </div></section>
}
const culture=[
 ["Before writing code","Agree on the scope in writing. If a request changes halfway through, write down what it changes for the people doing the work and the person paying for it."],
 ["While building","The engineers who scope the work also ship it. Take Relay. AI can prepare a reply, but a person decides what to send. That decision has to be clear in the interface and tested in the code."],
 ["After release","Write the handover for someone who wasn’t in the room. What shipped? How do you run it? What still needs attention? Quarterly reviews look at work that actually went out."]
];
export function Culture(){
 return <section id="culture" className={s.culture}><div className={s.wrap}><div className={s.split}>
 <div><p className={s.kicker}>How we work</p><h2>We finish<br/>what starts.</h2><a className={s.text} href="/how-it-works">Read our process ↗</a></div>
 <div>{culture.map(([h,t])=><article key={h}><h3>{h}</h3><p>{t}</p></article>)}</div>
 </div>
 <div className={s.people} id="team">
 <div className={s.inline}><h2>Meet the network.</h2><a href="/team" className={s.text}>All profiles ↗</a></div>
 <div className={s.strip}>
 {["aneeb","fizza","hamza","madiha"].map(id=>{const p=getSpecialist(id);return <article key={id}>
 <a href={"/team/"+id}><div><Image src={p.photo!} alt="" fill sizes="(max-width: 760px) 70vw, 24vw"/></div>
 <small>{affiliationOf(p)}</small><h3>{p.name} ↗</h3><strong>{p.role}</strong></a><p>{p.bio}</p></article>})}
 </div>
 <details><summary>How different disciplines work together</summary>
 <p>Business development brings a question from a customer. Product operations clarifies the handover. Design maps the interaction, engineering builds it and QA tries the awkward cases. AI research checks the model’s answers against evidence. Marketing helps the right people find the product.</p></details>
 </div></div></section>
}
const steps=[
 ["Application","Send your name, email and a short introduction. A link to your work is optional. Your private application page shows what comes next."],
 ["Written diagnostic","Once invited, open a sample repository and logs to start your 48 hours. Write a condition report with three to five findings, evidence, an estimate and the limits of what you know. A reviewer reads it before the interview stage."],
 ["Technical interview","Work through a problem with a senior engineer for about 90 minutes. Explain what you’d check first and why. Everyone uses the same rubric. The next step is a paid sample."],
 ["Paid work sample","Agree the fee and scope first. Deliver a small piece of real engineering work from a sanitized brief. We pay you for the submitted sample whatever the hiring decision."],
 ["Independent blind review","Two peers review the sample independently. Both must agree before you move forward. There’s nothing else to prepare while they read it."],
 ["90 days of supervised work","This is client work under a separate agreement. Confirm compensation, working status, scope and review workload in writing before starting. A senior engineer supervises the work for 90 days before you can take a client-facing role."]
];
export function Process(){
 return <section className={s.section} id="process"><div className={s.wrap}><div className={s.split}>
 <div><p className={s.kicker}>Hiring process</p><h2>Five gates.<br/>No candidate fee.</h2>
 <p>We pay for the work sample even if you don’t join. For accommodations or a different assessment format, contact <a className={s.text} href="mailto:hr@bpulse.dev">hr@bpulse.dev</a> before opening a timed brief.</p>
 <a href="/standard" className={s.text}>Read the full standard ↗</a></div>
 <div className={s.gates}>{steps.map(([label,copy],i)=><div key={label}>
 {i===5&&<small>Separate work agreement</small>}
 <details><summary><small>{i===0?"Start":"Gate "+Number(crewGates[i-1].n)}</small>{label}</summary>
 <p>{copy}</p>{i===1&&<p>Review criteria include {diagnosticRubric.map(r=>r.label.toLowerCase()).join(", ")}.</p>}</details>
 </div>)}</div></div></div></section>
}
