import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, CalendarDays, Check, CircleDollarSign, FileSignature, Headphones, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Users, X } from "lucide-react";
import { authClient, getStaffAccessToken } from "./lib/auth";

type Section = "Overview" | "Bookings" | "Customers";
type Booking = { id:string; reference_code:string; customer:string; email:string; phone:string; event_type:string; event_date:string; start_time:string; end_time:string; venue_name:string; venue_address:string; guest_count:number; indoor_outdoor:string; music_preferences:string|null; equipment_needs:string|null; special_requests:string|null; status:string; created_at:string };
type Staff = { id:string; displayName:string; role:string };
const statusLabels:Record<string,string>={new_request:"New request",under_review:"Under review",awaiting_quote:"Awaiting quote",quote_sent:"Quote sent",awaiting_agreement:"Awaiting agreement",awaiting_deposit:"Awaiting deposit",confirmed:"Confirmed",upcoming:"Upcoming",in_progress:"In progress",completed:"Completed",declined:"Declined",cancelled:"Cancelled"};
const statuses=Object.keys(statusLabels);

export default function ControlCenter({onExit}:{onExit:()=>void}) {
  const [section,setSection]=useState<Section>("Overview");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [name,setName]=useState("");
  const signupEnabled=(import.meta as any).env?.VITE_STAFF_SIGNUP==="true";
  const resetToken=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("token"):null;
  const linkProblem=typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("error")?"That reset link is invalid or has expired. Request a new one.":"";
  const [mode,setMode]=useState<"signin"|"signup"|"forgot"|"reset">(resetToken?"reset":"signin");
  const [staff,setStaff]=useState<Staff|null>(null);
  const [signedIn,setSignedIn]=useState(false);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [customers,setCustomers]=useState<any[]>([]);
  const [metrics,setMetrics]=useState<any>({});
  const [search,setSearch]=useState("");
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(linkProblem);
  const [message,setMessage]=useState("");
  const [mobileNav,setMobileNav]=useState(false);

  const api=useCallback(async(path:string,options:RequestInit={})=>{
    const tokenResult=await getStaffAccessToken();
    if(!tokenResult)throw new Error("Your sign-in session could not be verified. Please sign in again.");
    const response=await fetch(path,{...options,headers:{"Content-Type":"application/json","Authorization":"Bearer "+tokenResult,...(options.headers||{})}});
    const data=await response.json().catch(()=>({error:"Unexpected server response."}));
    if(!response.ok)throw new Error(data.error||"Request failed.");
    return data;
  },[]);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const data=await api("/api/admin/overview");
      setStaff(data.staff);setMetrics(data.metrics||{});
      const [bookingData,customerData]=await Promise.all([
        api("/api/admin/bookings"),api("/api/admin/customers")
      ]);
      setBookings(bookingData.bookings||[]);setCustomers(customerData.customers||[]);
    }catch(e){setError(e instanceof Error?e.message:"Unable to load your workspace.");}
    finally{setLoading(false);}
  },[api]);

  useEffect(()=>{
    let active=true;
    authClient.getSession().then(async result=>{
      if(!active)return;
      if(result.data?.user){setSignedIn(true);await load();}
      else setLoading(false);
    }).catch(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[load]);

  async function submitAuth(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      if(mode==="forgot"){
        const result=await authClient.requestPasswordReset({email,redirectTo:window.location.origin+"/staff"});
        if(result.error)throw new Error(result.error.message||"Could not send the reset email.");
        setMessage("If that email belongs to a DJ AP staff account, a reset link is on its way. Check your inbox.");
        setMode("signin");
        return;
      }
      if(mode==="reset"){
        if(!resetToken)throw new Error("This reset link is missing its token. Request a new one.");
        const result=await authClient.resetPassword({newPassword:password,token:resetToken});
        if(result.error)throw new Error(result.error.message||"Password reset failed.");
        window.history.replaceState({},"","/staff");
        setPassword("");
        setMessage("Password updated. Sign in with your new password.");
        setMode("signin");
        return;
      }
      if(mode==="signup"){
        const result=await authClient.signUp.email({email,password,name});
        if(result.error)throw new Error(result.error.message||"Account creation failed.");
        setMessage("Account created. Sign in to check whether DJ AP staff access has been assigned.");
        setMode("signin");
      }else{
        const result=await authClient.signIn.email({email,password});
        if(result.error)throw new Error(result.error.message||"Sign-in failed.");
        setSignedIn(true);await load();
      }
    }catch(e){setError(e instanceof Error?e.message:"Authentication failed.");}
    finally{setBusy(false);}
  }

  async function signOut(){
    await authClient.signOut();setSignedIn(false);setStaff(null);setBookings([]);setCustomers([]);setPassword("");setSection("Overview");setError("");setMessage("Signed out.");
  }

  async function changeStatus(id:string,status:string){
    setError("");setMessage("");
    try{await api("/api/admin/bookings",{method:"PATCH",body:JSON.stringify({id,status})});setBookings(old=>old.map(b=>b.id===id?{...b,status}:b));setMessage("Booking status updated.");}
    catch(e){setError(e instanceof Error?e.message:"Unable to update booking.");}
  }

  const filtered=bookings.filter(b=>[b.reference_code,b.customer,b.email,b.event_type,b.venue_name,b.status].join(" ").toLowerCase().includes(search.toLowerCase()));
  const today=new Date();
  const dateLabel=today.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});

  if(!signedIn){
    return <main className="cc-auth-page">
      <div className="cc-auth-card">
        <div className="cc-brand-mark"><Headphones size={22}/></div>
        <div className="cc-auth-kicker">DJ AP / PRIVATE WORKSPACE</div>
        <h1>{mode==="signin"?"Welcome back.":mode==="signup"?"Create your account.":mode==="forgot"?"Reset your password.":"Choose a new password."}</h1>
        <p>{mode==="forgot"?"Enter your staff email and we'll send you a reset link.":mode==="reset"?"Pick a new password for your DJ AP staff account.":"Sign in to access booking operations. Staff accounts are created by the DJ AP owner."}</p>
        {error&&<div className="cc-auth-error" role="alert">{error}</div>}
        {message&&<div className="cc-auth-message" role="status">{message}</div>}
        <form onSubmit={submitAuth}>
          {mode==="signup"&&<label>Display name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
          {mode!=="reset"&&<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>}
          {mode!=="forgot"&&<label>{mode==="reset"?"New password":"Password"}<input required type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signin"?"current-password":"new-password"}/></label>}
          <button className="cc-primary cc-auth-submit" disabled={busy}>{busy?"Please wait...":mode==="signin"?"Sign in securely":mode==="signup"?"Create account":mode==="forgot"?"Send reset link":"Save new password"} <ArrowRight size={16}/></button>
        </form>
        {mode==="signin"&&<button className="cc-auth-switch" onClick={()=>{setMode("forgot");setError("");setMessage("");}}>Forgot password?</button>}
        {(mode==="forgot"||mode==="reset")&&<button className="cc-auth-switch" onClick={()=>{if(mode==="reset")window.history.replaceState({},"","/staff");setMode("signin");setError("");setMessage("");}}>Back to sign in</button>}
        {signupEnabled&&(mode==="signin"||mode==="signup")&&<button className="cc-auth-switch" onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");setMessage("");}}>{mode==="signin"?"Need an account? Create one":"Already registered? Sign in"}</button>}
        <button className="cc-auth-back" onClick={onExit}>Return to DJ AP website</button>
        <div className="cc-auth-foot"><ShieldCheck size={15}/> Protected staff access · Neon Auth</div>
      </div>
    </main>;
  }

  if(signedIn&&!staff){return <main className="cc-auth-page"><div className="cc-auth-card"><div className="cc-brand-mark"><ShieldCheck size={22}/></div><div className="cc-auth-kicker">DJ AP / ACCESS CONTROL</div><h1>Access pending.</h1><p>{error||"Your account is signed in, but it has not been added to the DJ AP staff directory yet. Ask the owner to assign your role."}</p><button className="cc-primary cc-auth-submit" onClick={signOut}>Sign out <LogOut size={16}/></button><button className="cc-auth-back" onClick={onExit}>Return to public website</button></div></main>;}

  if(!staff)return null;
  const nav=[{name:"Overview" as const,icon:LayoutDashboard},{name:"Bookings" as const,icon:CalendarDays},{name:"Customers" as const,icon:Users}];
  return <div className="cc-root">
    <aside className={mobileNav?"cc-sidebar mobile-open":"cc-sidebar"}>
      <div className="cc-brand"><span className="cc-brand-mark"><Headphones size={20}/></span><span>DJ AP<small>CONTROL CENTER</small></span><button className="cc-mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
      <div className="cc-workspace"><span className="cc-avatar">AP</span><span><b>{staff.displayName}</b><small>{staff.role.replaceAll("_"," ")}</small></span></div>
      <div className="cc-nav-label">WORKSPACE</div>
      <nav>{nav.map(item=><button key={item.name} className={section===item.name?"active":""} onClick={()=>{setSection(item.name);setMobileNav(false)}}><item.icon size={17}/>{item.name}{item.name==="Bookings"&&bookings.length>0&&<span className="cc-nav-count">{bookings.length}</span>}</button>)}</nav>
      <div className="cc-sidebar-bottom"><div className="cc-help"><ShieldCheck size={18}/><b>Secure workspace</b><p>Your access is controlled by your assigned staff role.</p></div><button className="cc-exit" onClick={signOut}><LogOut size={16}/> Sign out</button><button className="cc-exit" onClick={onExit}>Back to public website</button><span className="cc-version">DJ AP PRIVATE OPERATIONS</span></div>
    </aside>
    <main className="cc-main">
      <header className="cc-topbar"><button className="cc-mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={19}/></button><div className="cc-crumb">Workspace <span>/</span> <b>{section}</b></div><div className="cc-top-actions"><span className="cc-live"><i/> Live database</span><span className="cc-user-avatar">AP</span></div></header>
      <div className="cc-content">
        <div className="cc-page-head"><div><div className="cc-date">{dateLabel}</div><h1>{section==="Overview"?"Welcome, "+staff.displayName+".":section}</h1><p>{section==="Overview"?"Here's the latest across DJ AP bookings and event operations.":section==="Bookings"?"Review inquiries and move each event through the booking process.":"Customer records created from booking inquiries."}</p></div><button className="cc-secondary" onClick={load}>Refresh data</button></div>
        {error&&<div className="cc-notice cc-notice-error" role="alert">{error}</div>}
        {message&&<div className="cc-notice"><Check size={16}/>{message}<button onClick={()=>setMessage("")}><X size={15}/></button></div>}
        {loading?<div className="cc-empty-state">Loading secure workspace...</div>:<>
          {section==="Overview"&&<><div className="cc-metrics"><article className="cc-metric"><div className="cc-metric-top"><span>New requests</span><Activity size={17}/></div><strong>{metrics.new_requests??0}</strong><small>Needs your attention</small></article><article className="cc-metric"><div className="cc-metric-top"><span>Upcoming events</span><CalendarDays size={17}/></div><strong>{metrics.upcoming_events??0}</strong><small>Confirmed bookings</small></article><article className="cc-metric"><div className="cc-metric-top"><span>Quotes to follow up</span><FileSignature size={17}/></div><strong>{metrics.quotes_to_follow_up??0}</strong><small>In the quote pipeline</small></article><article className="cc-metric"><div className="cc-metric-top"><span>Deposits received</span><CircleDollarSign size={17}/></div><strong>${((metrics.deposits_received_cents??0)/100).toFixed(2)}</strong><small>Verified recorded payments</small></article></div><section className="cc-panel cc-list-panel"><div className="cc-panel-head"><div><h2>Recent booking requests</h2><p>Latest customer inquiries from the public website</p></div><button className="cc-text-button" onClick={()=>setSection("Bookings")}>All bookings <ArrowRight size={14}/></button></div><BookingRows rows={bookings.slice(0,8)} onStatus={changeStatus}/></section></>}
          {section==="Bookings"&&<section className="cc-panel cc-list-panel"><div className="cc-panel-head"><div><h2>Booking requests</h2><p>{bookings.length} records</p></div></div><label className="cc-search"><Search size={16}/><input placeholder="Search reference, customer, event or venue..." value={search} onChange={e=>setSearch(e.target.value)}/></label><BookingRows rows={filtered} onStatus={changeStatus}/></section>}
          {section==="Customers"&&<section className="cc-panel cc-list-panel"><div className="cc-panel-head"><div><h2>Customer directory</h2><p>{customers.length} customer records</p></div></div>{customers.length?<div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>CUSTOMER</th><th>EMAIL</th><th>PHONE</th><th>BOOKINGS</th><th>LATEST EVENT</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><b>{c.full_name}</b></td><td>{c.email}</td><td>{c.phone}</td><td>{c.booking_count}</td><td>{c.latest_event||"—"}</td></tr>)}</tbody></table></div>:<div className="cc-table-empty"><Users size={25}/><b>No customer records yet</b><span>New booking inquiries will create customer records here.</span></div>}</section>}
        </>}
        <footer className="cc-footer"><span>DJ AP CONTROL CENTER</span><span>PRIVATE STAFF WORKSPACE</span></footer>
      </div>
    </main>
  </div>;
}

function BookingRows({rows,onStatus}:{rows:Booking[];onStatus:(id:string,status:string)=>void}){
  if(!rows.length)return <div className="cc-table-empty"><CalendarDays size={25}/><b>No booking requests yet</b><span>New customer inquiries will appear here.</span></div>;
  return <div className="cc-table-wrap"><table className="cc-table"><thead><tr><th>REFERENCE</th><th>CUSTOMER</th><th>EVENT</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>{rows.map(b=><tr key={b.id}><td><b>{b.reference_code}</b></td><td>{b.customer}<small>{b.email}</small></td><td>{b.event_type}<small>{b.venue_name}</small></td><td>{new Date(b.event_date+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</td><td><select aria-label={"Status for "+b.reference_code} value={b.status} onChange={e=>onStatus(b.id,e.target.value)}>{statuses.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select></td></tr>)}</tbody></table></div>;
}
