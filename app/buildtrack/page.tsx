"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../supabase/client";
import { ArrowLeft, CarFront, CheckCircle2, Circle, ClipboardList, Coins, Package, Plus, Trash2, Wrench } from "lucide-react";

type Project = { id:string; name:string; make:string|null; model:string|null; year:number|null; budget:number; target_date:string|null };
type Task = { id:string; project_id:string; title:string; category:string; notes:string|null; is_done:boolean };
type Part = { id:string; project_id:string; name:string; quantity:number; status:string; cost_each:number; supplier:string|null };
type Expense = { id:string; project_id:string; description:string; amount:number; spent_on:string; category:string };
type Journal = { id:string; project_id:string; title:string; notes:string|null; created_at:string };

const ORG_ID = "e6ec8064-0f6a-4dee-9a87-4d672d6a659d";
const money = (n:number) => new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR",maximumFractionDigits:0}).format(Number(n||0));
const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-orange-400";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50";
const panel = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";

export default function BuildTrackPage() {
  const [loading,setLoading] = useState(true);
  const [allowed,setAllowed] = useState(false);
  const [role,setRole] = useState("");
  const [tab,setTab] = useState("Overview");
  const [projects,setProjects] = useState<Project[]>([]);
  const [active,setActive] = useState("");
  const [tasks,setTasks] = useState<Task[]>([]);
  const [parts,setParts] = useState<Part[]>([]);
  const [expenses,setExpenses] = useState<Expense[]>([]);
  const [journal,setJournal] = useState<Journal[]>([]);
  const [error,setError] = useState("");
  const [projectForm,setProjectForm] = useState(false);
  const [taskForm,setTaskForm] = useState(false);
  const [partForm,setPartForm] = useState(false);
  const [expenseForm,setExpenseForm] = useState(false);
  const [journalForm,setJournalForm] = useState(false);
  const [busy,setBusy] = useState(false);
  const [p,setP] = useState({name:"",make:"Volkswagen",model:"Golf 1",year:"",budget:"",target_date:""});
  const [t,setT] = useState({title:"",category:"Engine",notes:""});
  const [part,setPart] = useState({name:"",quantity:"1",status:"Needed",cost_each:"0",supplier:""});
  const [expense,setExpense] = useState({description:"",amount:"",spent_on:new Date().toISOString().slice(0,10),category:"Parts"});
  const [entry,setEntry] = useState({title:"",notes:""});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const {data:{user}} = await supabase.auth.getUser();
    if (!user) { setError("Please sign in to WorkforceIQ first."); setLoading(false); return; }
    const {data:profile,error:profileError} = await supabase.from("user_profiles").select("org_id,organization_id,role").eq("id",user.id).maybeSingle();
    if (profileError) { setError(profileError.message); setLoading(false); return; }
    const org = profile?.org_id || profile?.organization_id;
    if (org !== ORG_ID) { setAllowed(false); setLoading(false); return; }
    setAllowed(true); setRole(profile?.role || "");
    const {data:rows,error:projectError} = await supabase.from("buildtrack_projects").select("*").eq("org_id",ORG_ID).order("created_at",{ascending:false});
    if (projectError) { setError(projectError.message); setLoading(false); return; }
    const list = (rows||[]) as Project[]; setProjects(list);
    setActive(old => old && list.some(x=>x.id===old) ? old : list[0]?.id || "");
    setLoading(false);
  },[]);

  const loadRecords = useCallback(async () => {
    if (!active) { setTasks([]);setParts([]);setExpenses([]);setJournal([]);return; }
    const [a,b,c,d] = await Promise.all([
      supabase.from("buildtrack_tasks").select("*").eq("project_id",active).order("created_at",{ascending:false}),
      supabase.from("buildtrack_parts").select("*").eq("project_id",active).order("created_at",{ascending:false}),
      supabase.from("buildtrack_expenses").select("*").eq("project_id",active).order("spent_on",{ascending:false}),
      supabase.from("buildtrack_journal").select("*").eq("project_id",active).order("created_at",{ascending:false})
    ]);
    for (const e of [a.error,b.error,c.error,d.error]) if(e) setError(e.message);
    setTasks((a.data||[]) as Task[]);setParts((b.data||[]) as Part[]);setExpenses((c.data||[]) as Expense[]);setJournal((d.data||[]) as Journal[]);
  },[active]);

  useEffect(()=>{void load()},[load]);
  useEffect(()=>{if(allowed) void loadRecords()},[allowed,loadRecords]);

  const current = projects.find(x=>x.id===active);
  const done = tasks.filter(x=>x.is_done).length;
  const progress = tasks.length ? Math.round(done/tasks.length*100) : 0;
  const spent = expenses.reduce((s,x)=>s+Number(x.amount),0);
  const canEdit = ["Employee","Administrator","Supervisor","Team Leader","Super Admin","Platform Super Admin"].includes(role);
  const canDelete = ["Employee","Administrator","Supervisor","Team Leader","Super Admin","Platform Super Admin"].includes(role);
  const tabs = ["Overview","Projects","Tasks","Parts","Expenses","Journal"];

  async function insert(table:string,values:Record<string,unknown>) {
    setBusy(true);setError("");
    const {data:{user}}=await supabase.auth.getUser();
    const {error:e}=await supabase.from(table).insert({...values,org_id:ORG_ID,created_by:user?.id});
    if(e) setError(e.message); else {await load();await loadRecords();}
    setBusy(false);
    return !e;
  }
  async function remove(table:string,id:string) {
    if(!confirm("Delete this record? This cannot be undone.")) return;
    setError("");
    const {error:e}=await supabase.from(table).delete().eq("id",id);
    if(e) {
      setError(e.message);
    } else if(table==="buildtrack_projects") {
      await load();
    } else {
      await loadRecords();
    }
  }
  async function toggleTask(x:Task) {
    const {error:e}=await supabase.from("buildtrack_tasks").update({is_done:!x.is_done}).eq("id",x.id);
    if(e) setError(e.message); else await loadRecords();
  }

  const nav = useMemo(()=>tabs.map(x=>({name:x,icon:x==="Overview"?CarFront:x==="Projects"?Wrench:x==="Tasks"?ClipboardList:x==="Parts"?Package:x==="Expenses"?Coins:ClipboardList})),[]);
  if(loading) return <main className="min-h-screen bg-slate-50 p-8 text-slate-600">Loading BUILDTRACK…</main>;
  if(!allowed) return <main className="min-h-screen bg-slate-50 p-6"><div className={panel+" mx-auto mt-16 max-w-lg text-center"}><CarFront className="mx-auto mb-3 text-orange-500" size={36}/><h1 className="text-xl font-black text-slate-900">BUILDTRACK is tenant-restricted</h1><p className="mt-2 text-sm text-slate-500">This module is currently enabled for the Lemon Tree tenant only.</p><Link className="mt-5 inline-flex text-sm font-bold text-orange-600" href="/">Return to WorkforceIQ</Link></div></main>;

  return <main className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3"><div><Link href="/" className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-slate-500"><ArrowLeft size={14}/> WorkforceIQ</Link><div className="flex items-center gap-2"><CarFront className="text-orange-500" size={26}/><h1 className="text-2xl font-black tracking-tight">BUILD<span className="text-orange-500">TRACK</span></h1></div><p className="text-xs text-slate-500">Lemon Tree · Garage Control Centre</p></div><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">Tenant module</span></div></header>
    <div className="mx-auto max-w-6xl p-4 sm:p-8">
      {error&&<div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1">{nav.map(({name,icon:Icon})=><button key={name} onClick={()=>setTab(name)} className={"inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold "+(tab===name?"bg-slate-900 text-white":"bg-white text-slate-600 border border-slate-200")}><Icon size={16}/>{name}</button>)}</nav>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-orange-500">Active vehicle build</p><h2 className="mt-1 text-xl font-black">{current?.name||"No vehicle projects yet"}</h2><p className="text-sm text-slate-500">{[current?.make,current?.model,current?.year].filter(Boolean).join(" · ")}</p></div>{canEdit&&<button className={btn} onClick={()=>setProjectForm(v=>!v)}><Plus size={16}/> New project</button>}</div>
      {tab==="Overview"&&<><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div className={panel}><p className="text-xs font-bold text-slate-500">BUILD PROGRESS</p><p className="mt-2 text-3xl font-black">{progress}%</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-500" style={{width:progress+"%"}}/></div><p className="mt-2 text-xs text-slate-500">{done} of {tasks.length} tasks complete</p></div><div className={panel}><p className="text-xs font-bold text-slate-500">PARTS RECORDED</p><p className="mt-2 text-3xl font-black">{parts.length}</p></div><div className={panel}><p className="text-xs font-bold text-slate-500">TOTAL SPENT</p><p className="mt-2 text-3xl font-black">{money(spent)}</p></div><div className={panel}><p className="text-xs font-bold text-slate-500">BUDGET LEFT</p><p className="mt-2 text-3xl font-black">{current?.budget?money(Number(current.budget)-spent):"Not set"}</p></div></div><div className={panel+" mt-4"}><h3 className="font-black">Latest build updates</h3>{journal.slice(0,4).map(x=><div key={x.id} className="border-b border-slate-100 py-3"><b className="text-sm">{x.title}</b><p className="text-xs text-slate-500">{x.notes}</p></div>)}{journal.length===0&&<p className="mt-2 text-sm text-slate-500">No updates recorded yet.</p>}</div></>}
      {tab==="Projects"&&<div className="grid gap-3 md:grid-cols-2">{projects.map(x=><div key={x.id} className={panel}><div className="flex items-start justify-between gap-3"><div><h3 className="font-black">{x.name}</h3><p className="text-sm text-slate-500">{[x.make,x.model,x.year].filter(Boolean).join(" · ")}</p><p className="mt-2 text-xs text-slate-500">Budget: {x.budget?money(x.budget):"Not set"} · Target: {x.target_date||"Not set"}</p></div><div className="flex items-center gap-2"><button onClick={()=>setActive(x.id)} className={btn}>{x.id===active?"Selected":"Open"}</button>{canDelete&&<button type="button" onClick={()=>remove("buildtrack_projects",x.id)} className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${x.name}`} title="Delete project"><Trash2 size={16}/></button>}</div></div></div>)}{projects.length===0&&<p className="text-sm text-slate-500">Create your first vehicle project.</p>}</div>}
      {tab==="Tasks"&&<section className={panel}><div className="mb-3 flex justify-between"><h3 className="font-black">Build checklist</h3>{canEdit&&<button className={btn} onClick={()=>setTaskForm(v=>!v)}><Plus size={15}/> Task</button>}</div>{tasks.map(x=><div key={x.id} className="flex items-center justify-between gap-3 border-t border-slate-100 py-3"><button onClick={()=>canEdit&&toggleTask(x)} className="flex min-w-0 items-center gap-3 text-left">{x.is_done?<CheckCircle2 className="shrink-0 text-emerald-500"/>:<Circle className="shrink-0 text-slate-300"/>}<span><b className={"block text-sm "+(x.is_done?"line-through text-slate-400":"")}>{x.title}</b><small className="text-slate-500">{x.category} · {x.notes}</small></span></button>{canDelete&&<button onClick={()=>remove("buildtrack_tasks",x.id)} className="text-red-500"><Trash2 size={16}/></button>}</div>)}{tasks.length===0&&<p className="text-sm text-slate-500">No tasks added yet.</p>}</section>}
      {tab==="Parts"&&<section className={panel}><div className="mb-3 flex justify-between"><h3 className="font-black">Parts inventory</h3>{canEdit&&<button className={btn} onClick={()=>setPartForm(v=>!v)}><Plus size={15}/> Part</button>}</div>{parts.map(x=><div key={x.id} className="flex items-center justify-between border-t border-slate-100 py-3"><div><b className="text-sm">{x.name}</b><p className="text-xs text-slate-500">Qty {x.quantity} · {x.status} · {money(x.cost_each)} each</p></div>{canDelete&&<button onClick={()=>remove("buildtrack_parts",x.id)} className="text-red-500"><Trash2 size={16}/></button>}</div>)}</section>}
      {tab==="Expenses"&&<section className={panel}><div className="mb-3 flex justify-between"><h3 className="font-black">Build expenses</h3>{canEdit&&<button className={btn} onClick={()=>setExpenseForm(v=>!v)}><Plus size={15}/> Expense</button>}</div>{expenses.map(x=><div key={x.id} className="flex items-center justify-between border-t border-slate-100 py-3"><div><b className="text-sm">{x.description}</b><p className="text-xs text-slate-500">{x.spent_on} · {x.category}</p></div><div className="flex items-center gap-3"><b>{money(x.amount)}</b>{canDelete&&<button onClick={()=>remove("buildtrack_expenses",x.id)} className="text-red-500"><Trash2 size={16}/></button>}</div></div>)}</section>}
      {tab==="Journal"&&<section className={panel}><div className="mb-3 flex justify-between"><h3 className="font-black">Build journal</h3>{canEdit&&<button className={btn} onClick={()=>setJournalForm(v=>!v)}><Plus size={15}/> Update</button>}</div>{journal.map(x=><div key={x.id} className="border-t border-slate-100 py-3"><b className="text-sm">{x.title}</b><p className="text-sm text-slate-600">{x.notes}</p><p className="mt-1 text-xs text-slate-400">{new Date(x.created_at).toLocaleString()}</p>{canDelete&&<button onClick={()=>remove("buildtrack_journal",x.id)} className="mt-2 text-xs font-bold text-red-500">Delete</button>}</div>)}</section>}
      {projectForm&&<form className={panel+" mt-5 grid gap-3 sm:grid-cols-2"} onSubmit={async e=>{e.preventDefault();if(await insert("buildtrack_projects",{name:p.name,make:p.make,model:p.model,year:p.year?Number(p.year):null,budget:Number(p.budget)||0,target_date:p.target_date||null})){setP({name:"",make:"Volkswagen",model:"Golf 1",year:"",budget:"",target_date:""});setProjectForm(false)}}}><h3 className="sm:col-span-2 font-black">New vehicle project</h3><input className={input} placeholder="Project name" required value={p.name} onChange={e=>setP({...p,name:e.target.value})}/><input className={input} placeholder="Make" value={p.make} onChange={e=>setP({...p,make:e.target.value})}/><input className={input} placeholder="Model" value={p.model} onChange={e=>setP({...p,model:e.target.value})}/><input className={input} placeholder="Year" type="number" value={p.year} onChange={e=>setP({...p,year:e.target.value})}/><input className={input} placeholder="Budget (R)" type="number" value={p.budget} onChange={e=>setP({...p,budget:e.target.value})}/><input className={input} type="date" value={p.target_date} onChange={e=>setP({...p,target_date:e.target.value})}/><button disabled={busy} className={btn}>Save project</button></form>}
      {taskForm&&<form className={panel+" mt-4 grid gap-3"} onSubmit={async e=>{e.preventDefault();if(await insert("buildtrack_tasks",{project_id:active,title:t.title,category:t.category,notes:t.notes,is_done:false})){setT({title:"",category:"Engine",notes:""});setTaskForm(false)}}}><h3 className="font-black">Add build task</h3><input className={input} required placeholder="Task name" value={t.title} onChange={e=>setT({...t,title:e.target.value})}/><select className={input} value={t.category} onChange={e=>setT({...t,category:e.target.value})}>{["Engine","Fuel system","Cooling","Brakes","Electrical","Body & paint","Interior","Suspension","Roadworthy","Other"].map(x=><option key={x}>{x}</option>)}</select><textarea className={input} placeholder="Notes" value={t.notes} onChange={e=>setT({...t,notes:e.target.value})}/><button disabled={busy||!active} className={btn}>Save task</button></form>}
      {partForm&&<form className={panel+" mt-4 grid gap-3 sm:grid-cols-2"} onSubmit={async e=>{e.preventDefault();if(await insert("buildtrack_parts",{project_id:active,name:part.name,quantity:Number(part.quantity)||1,status:part.status,cost_each:Number(part.cost_each)||0,supplier:part.supplier})){setPart({name:"",quantity:"1",status:"Needed",cost_each:"0",supplier:""});setPartForm(false)}}}><h3 className="sm:col-span-2 font-black">Add part</h3><input className={input} required placeholder="Part name" value={part.name} onChange={e=>setPart({...part,name:e.target.value})}/><input className={input} type="number" min="1" placeholder="Quantity" value={part.quantity} onChange={e=>setPart({...part,quantity:e.target.value})}/><select className={input} value={part.status} onChange={e=>setPart({...part,status:e.target.value})}>{["In stock","Ordered","Needed","Installed"].map(x=><option key={x}>{x}</option>)}</select><input className={input} type="number" placeholder="Cost each (R)" value={part.cost_each} onChange={e=>setPart({...part,cost_each:e.target.value})}/><input className={input} placeholder="Supplier" value={part.supplier} onChange={e=>setPart({...part,supplier:e.target.value})}/><button disabled={busy||!active} className={btn}>Save part</button></form>}
      {expenseForm&&<form className={panel+" mt-4 grid gap-3 sm:grid-cols-2"} onSubmit={async e=>{e.preventDefault();if(await insert("buildtrack_expenses",{project_id:active,description:expense.description,amount:Number(expense.amount),spent_on:expense.spent_on,category:expense.category})){setExpense({description:"",amount:"",spent_on:new Date().toISOString().slice(0,10),category:"Parts"});setExpenseForm(false)}}}><h3 className="sm:col-span-2 font-black">Record expense</h3><input className={input} required placeholder="Description" value={expense.description} onChange={e=>setExpense({...expense,description:e.target.value})}/><input className={input} required type="number" min="0.01" step="0.01" placeholder="Amount (R)" value={expense.amount} onChange={e=>setExpense({...expense,amount:e.target.value})}/><input className={input} required type="date" value={expense.spent_on} onChange={e=>setExpense({...expense,spent_on:e.target.value})}/><select className={input} value={expense.category} onChange={e=>setExpense({...expense,category:e.target.value})}>{["Parts","Labour","Tools","Transport","Other"].map(x=><option key={x}>{x}</option>)}</select><button disabled={busy||!active} className={btn}>Save expense</button></form>}
      {journalForm&&<form className={panel+" mt-4 grid gap-3"} onSubmit={async e=>{e.preventDefault();if(await insert("buildtrack_journal",{project_id:active,title:entry.title,notes:entry.notes})){setEntry({title:"",notes:""});setJournalForm(false)}}}><h3 className="font-black">New build update</h3><input className={input} required placeholder="Update title" value={entry.title} onChange={e=>setEntry({...entry,title:e.target.value})}/><textarea className={input} placeholder="Notes" value={entry.notes} onChange={e=>setEntry({...entry,notes:e.target.value})}/><button disabled={busy||!active} className={btn}>Save update</button></form>}
    </div>
  </main>;
}
