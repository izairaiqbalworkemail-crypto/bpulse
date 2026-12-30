import {notFound} from "next/navigation";
import {findOpening} from "@/lib/careers/registry";
import {description,jobPosting,rolePath,statuses} from "@/lib/careers/roles";
import {buildMetadata} from "@/lib/seo";
import {Apply} from "@/components/careers/Apply";
import {Process} from "@/components/careers/Story";
import s from "@/components/careers/talent.module.css";
export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
 const role=await findOpening((await params).slug);
 if(!role)notFound();
 return buildMetadata({title:role.title+" | Careers",path:rolePath(role),image:rolePath(role)+"/opengraph-image",robots:role.status==="open"?undefined:"noindex, follow",description:[role.title,role.location,role.band,statuses[role.status as keyof typeof statuses],"See the work, hiring process and application details at Breakthrough Pulse."].join(" · ")});
}
export default async function Opening({params}:Props){
 const r=await findOpening((await params).slug);
 if(!r)notFound();
 const p=r.profile,open=r.status==="open",job=jobPosting(r);
 const facts=[["Department",r.pod],["Location",r.location],["Monthly pay",r.band],["Hours",p.hours],["Hiring in",p.country],["Engagement",p.employment?.replaceAll("_"," ").toLowerCase()],["Level",p.seniority],["Published",p.published],["Closes",p.closes],["Reference",r.id]];
 return <div className={s.page}>
 {job&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(job).replaceAll("<","\\u003c")}}/>}
 <div className={s.detail}><div className={s.wrap}>
 <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/careers">Careers</a> / {r.title}</nav>
 <div className={s.split}><div><p className={s.kicker}>{statuses[r.status as keyof typeof statuses]} · Breakthrough Pulse</p>
 <h1>{r.title}</h1><p>{r.id==="fd-001"?"Sometimes a product works in a demo and falls apart on release day. Your job is to find out why and get the fix into people’s hands.":r.status==="pipeline"?"We’re planning this position. Applications haven’t opened yet.":r.summary}</p>
 <div className={s.actions}>{open?<a className={s.primary} href="#apply">Apply for this role ↓</a>:<a className={s.primary} href="/careers#roles">See other roles →</a>}
 <a href="/careers/application" className={s.text}>Check my application</a></div></div>
 <dl>{facts.map(([label,value])=>value&&<div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div></div></div>
 {open&&<><div className={s.section}><div className={s.wrap}><div className={s.split}>
 <div><p className={s.kicker}>The role</p><h2>Inside the work.</h2><a className={s.text} href="/work">Explore our engineering studies ↗</a></div>
 <div>{description(r).map(([heading,text])=><article key={heading}><h3>{heading}</h3><p>{text}</p></article>)}</div>
 </div></div></div><Process/>
 <section className={s.apply} id="apply"><div className={s.wrap}><div className={s.split}><div><p className={s.kicker}>Apply for this role</p><h2>{r.title}</h2><p>No account needed. We’ll send private access to the email you use here.</p></div><Apply id={r.id} title={r.title}/></div></div></section></>}
 </div>
}
