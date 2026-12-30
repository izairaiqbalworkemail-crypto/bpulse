import {TrackOnMount} from "@/components/analytics/TrackOnMount";
import {metadataFor,seoCopy} from "@/content/seo-copy";
import {listOpenings} from "@/lib/careers/registry";
import {rolePath,statuses} from "@/lib/careers/roles";
import {Skyline,Work,Culture,Process} from "@/components/careers/Story";
import {Apply} from "@/components/careers/Apply";
import s from "@/components/careers/talent.module.css";
export const metadata=metadataFor("/careers");
export const dynamic="force-dynamic";
export default async function Careers(){
 const roles=await listOpenings().catch(()=>null);
 const available=roles?.filter(r=>r.status==="open")??[];
 return <div className={s.page}>
 <TrackOnMount event="careers.started" props={{surface:"careers"}}/>
 <header className={s.hero}>
 <Skyline/>
 <div className={s.wrap}><div className={s.lead}>
 <p className={s.kicker}><span className={s.pin}/>Careers · Lahore, Pakistan</p>
 <h1>Come build what<br/><em>doesn’t exist yet.</em></h1>
 <p>{seoCopy["/careers"].intro}</p>
 <div className={s.actions}><a className={s.primary} href="#roles">{available.length?"Explore open roles":"Explore roles"} <span>↓</span></a>
 <a className={s.text} href="#culture">Discover our culture</a></div>
 </div></div>
 </header>
 <section id="roles" className={s.roles}><div className={s.wrap}>
 <div className={s.inline}><h2>Opportunities</h2><a className={s.text} href="/careers/application">Check my application ↗</a></div>
 {!roles?<p>We can’t load positions right now. Please try again or email <a className={s.text} href="mailto:hr@bpulse.dev">hr@bpulse.dev</a>.</p>:!available.length&&<p>We’re currently between openings.</p>}
 {roles?.filter(r=>r.status!=="closed").map(r=>
 <a className={s.role} href={rolePath(r)} key={r.id} data-open={r.status==="open"}>
 <small><i/>{statuses[r.status as keyof typeof statuses]}</small>
 <div><h3>{r.title}</h3><p>{r.pod} · {r.location}</p></div><strong>{r.band.replace("-"," – ")}</strong><span aria-hidden="true">↗</span></a>)}
 </div></section>
 <Work/><Culture/><Process/>
 {available.length===1?<section className={s.apply} id="apply"><div className={s.wrap}><div className={s.split}>
 <div><p className={s.kicker}>Apply · {available[0].pod}</p><h2>{available[0].title}</h2><p>{available[0].band} · {available[0].location}</p><a href={rolePath(available[0])} className={s.text}>Read the job description ↗</a></div>
 <Apply id={available[0].id} title={available[0].title}/></div></div></section>:<div className={s.wrap} id="apply"><a className={s.primary} href="#roles">Choose a role ↑</a></div>}
 </div>
}
