"use client";
import {useEffect,useRef,useState} from "react";
import s from "./talent.module.css";

export function Apply({id,title}:{id:string;title:string}) {
 const key="bp-apply-"+id;
 const form=useRef<HTMLFormElement>(null);
 const [status,setStatus]=useState<"idle"|"saving"|"done">("idle");
 const [error,setError]=useState("");
 const [hint,setHint]=useState("");
 const receipt=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  try{
   const draft=JSON.parse(sessionStorage.getItem(key)||"null");
   if(!draft)return;
   if(Date.now()-draft.time>3600000){sessionStorage.removeItem(key);return}
   for(const field of ["name","email","link","detail"]){
    const node=form.current?.elements.namedItem(field) as HTMLInputElement;
    if(node && !node.value)node.value=draft.fields[field]||"";
   }
   setHint("Draft restored in this tab.");
  }catch{}
 },[key]);
 useEffect(()=>{if(status==="done")receipt.current?.focus()},[status]);
 function save(){
  if(!form.current)return;
  try{
   sessionStorage.setItem(key,JSON.stringify({time:Date.now(),fields:Object.fromEntries(new FormData(form.current))}));
   setHint("Draft saved in this tab for up to an hour.");
  }catch{setHint("Draft saving is unavailable in this browser.")}
 }
 if(status==="done")return <div className={s.receipt} role="status">
 <h3 ref={receipt} tabIndex={-1}>Thank you for applying.</h3>
 <p>We have an application for {title} under that email. If you applied before, we kept your original submission.</p>
 <p>Check your inbox for private access. If a link hasn’t arrived or has expired, you can request a new one.</p>
 <a className={s.primary} href="/careers/application">Check my application →</a></div>;
 return <form ref={form} className={s.form} onInput={save} method="post" action="/api/careers/apply" onSubmit={async e=>{
  e.preventDefault();
  if(status==="saving")return;
  const fields=Object.fromEntries(new FormData(e.currentTarget));
  setStatus("saving");setError("");
  try{
   const res=await fetch("/api/careers/apply",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fields),signal:AbortSignal.timeout(20000)});
   const data=await res.json();
   if(!res.ok||!data.ok){setError(res.status===429?"Please wait a minute before trying again.":data.error);setStatus("idle");return}
   setStatus("done");try{sessionStorage.removeItem(key)}catch{}
  }catch{setError("We lost the connection. Your answers are here and it’s safe to retry.");setStatus("idle")}
 }}>
 <input type="hidden" name="roleId" value={id}/><input hidden tabIndex={-1} autoComplete="off" name="website"/>
 <fieldset disabled={status==="saving"}>
 <label>Your name<input autoComplete="name" name="name" required maxLength={120}/></label>
 <label>Email for private updates<input type="email" autoComplete="email" name="email" required maxLength={254}/></label>
 <label>Portfolio, GitHub or CV link <span>Optional</span><input type="url" pattern="https://.+" title="Start with https://" name="link" maxLength={1024} placeholder="https://"/></label>
 <label>What’s something you’ve worked on that fits this role?<textarea required name="detail" rows={5} maxLength={1500} placeholder="A few sentences about what you did and what you learned."/></label>
 <div className={s.inline}><small>{hint||"Up to 1,500 characters"}</small><button className={s.text} type="reset" onClick={()=>{try{sessionStorage.removeItem(key)}catch{}setHint("");setError("")}}>Clear draft</button></div>
 <p>We’ll use your details for recruitment. <a className={s.text} href="/legal/data">Data policy</a></p>
 {error&&<p role="alert">{error}</p>}
 <button className={s.primary}>{status==="saving"?"Submitting…":"Submit application →"}</button>
 </fieldset>
 </form>
}
