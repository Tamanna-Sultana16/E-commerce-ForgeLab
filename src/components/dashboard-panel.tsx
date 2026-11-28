"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Bell, Box, BriefcaseBusiness, ChevronDown, CircleUserRound, ExternalLink, LogOut, Plus, Settings2, ShieldCheck } from "lucide-react";
import AdminTools from "@/components/admin-tools";
import { ProgressEditor, ProjectRoom } from "@/components/project-room";
import ProfileSettings from "@/components/profile-settings";

type Profile={designation:string;specialization:string}|null;
type PortfolioImage={id:string;url:string;caption:string|null;position:number};
type Order={
 id:string;orderNumber:string;requirements:string;status:string;budget:number|null;createdAt:Date;
 product:{title:string;category:string;image:string;price:number};
 client?:{fullName:string;email:string};
 assignedEngineer?:{id:string;fullName:string;profileImage?:string|null;engineerProfile:Profile}|null;
 project?:{id:string;progress:number;status:string}|null;
};
type Engineer={id:string;fullName:string;engineerProfile:Profile};
type Product={id:string;title:string;slug:string;price:number;estimatedDelivery:number;isActive:boolean};
type Vendor={id:string;name:string;logo:string|null;contactEmail:string;status:string;_count:{products:number;engineers:number;orders:number}};
type ManagedUser={id:string;fullName:string;profileImage:string|null;email:string;role:string;isActive:boolean;createdAt:Date};

export default function DashboardPanel({role,name,profileImage,portfolioImages,orders,engineers,stats,products,vendors,users}:{
 role:string;name:string;profileImage:string|null;portfolioImages?:PortfolioImage[];orders:Order[];engineers:Engineer[];stats?:Record<string,number>;products?:Product[];vendors?:Vendor[];users?:ManagedUser[];
}){
 const [busy,setBusy]=useState(""); const [notice,setNotice]=useState(""); const router=useRouter();
 const admin=role==="ADMIN", engineer=role==="ENGINEER";
 async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.push("/");}
 async function assign(orderId:string,engineerId:string){setBusy(orderId);setNotice("");const res=await fetch("/api/admin/assign",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,engineerId})});const data=await res.json();setNotice(res.ok?"Engineer assigned and notifications sent.":data.error);setBusy("");if(res.ok)router.refresh();}
 const metrics:[[string,string|number],...Array<[string,string|number]>]=[["Total users",stats?.users??0],["Clients",stats?.clients??0],["Engineers",stats?.engineers??0],["Vendors",stats?.vendors??0],["Marketplace products",stats?.products??0],["Total orders",stats?.orders??0],["Active projects",stats?.activeProjects??0],["Pending assignments",stats?.pendingAssignments??0],["Completed projects",stats?.completedProjects??0],["Revenue overview",`৳${(stats?.revenue??0).toLocaleString("en-BD")}`]];
 return <main className="dashboard-shell">
  <aside className="dash-sidebar">
   <Link href="/" className="brand"><span className="brand-mark"><span/></span><span className="brand-name">forge<span>lab</span></span></Link>
   <div className="dash-workspace"><div className="workspace-icon">{admin?<ShieldCheck size={16}/>:<BriefcaseBusiness size={16}/>}</div><div><strong>{admin?"Admin workspace":engineer?"Engineering":"Client workspace"}</strong><small>{admin?"GLOBAL MANAGEMENT":engineer?"ENGINEER PORTAL":"PROJECT PORTAL"}</small></div><ChevronDown size={14}/></div>
   <div className="dash-nav-label">WORKSPACE</div><nav className="dash-nav"><a className="selected" href="#overview"><Box size={16}/> Overview</a><a href="#orders"><BriefcaseBusiness size={16}/> {admin?"All orders":engineer?"My projects":"My orders"}<span>{orders.length}</span></a><a href="#account"><CircleUserRound size={16}/> Account</a></nav>
   <div className="dash-sidebar-bottom"><div className="dash-profile"><span className="avatar">{profileImage?<Image src={profileImage} alt="" fill sizes="29px" unoptimized/>:name.slice(0,1).toUpperCase()}</span><div><strong>{name}</strong><small>{role}</small></div><Settings2 size={16}/></div><button onClick={()=>void logout()}><LogOut size={16}/> Sign out</button></div>
  </aside>
  <section className="dash-content">
   <header className="dash-topbar"><div><span>FORGELAB /</span> {admin?"ADMINISTRATION":engineer?"ENGINEERING":"CLIENT PORTAL"}</div><div><button className="icon-button" aria-label="Notifications"><Bell size={17}/></button><span className="avatar">{profileImage?<Image src={profileImage} alt="Profile" fill sizes="29px" unoptimized/>:name.slice(0,1).toUpperCase()}</span></div></header>
   <div className="dash-body" id="overview">
    <div className="dash-welcome"><div><div className="eyebrow"><span className="eyebrow-dot"/> {admin?"SYSTEM OVERVIEW":"YOUR WORKSPACE"}</div><h1>{admin?"Workspace overview":engineer?`Welcome back, ${name.split(" ")[0]}.`:`Your projects, ${name.split(" ")[0]}.`}</h1><p>{admin?"Track platform activity and manage incoming engineering work.":engineer?"Pick up where you left off with your active assignments.":"Everything you need to move your ideas forward."}</p></div>{!admin&&<Link href="/#work" className="button button-primary">Explore projects <Plus size={16}/></Link>}</div>
    {notice&&<div className="notice-banner" role="status">{notice}</div>}
    {admin&&stats&&<div className="stat-grid">{metrics.map(([label,value])=><div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong><small>LIVE DATABASE</small></div>)}</div>}
    <div className="dash-section-head" id="orders"><div><div className="eyebrow"><span className="eyebrow-dot"/> {admin?"INCOMING WORK":engineer?"ASSIGNED WORK":"YOUR PROJECTS"}</div><h2>{admin?"Order management":engineer?"Assigned projects":"Your orders"}</h2></div><span className="order-count">{orders.length} RECORDS</span></div>
    {orders.length===0?<div className="dash-empty"><div className="empty-icon"><BriefcaseBusiness/></div><h3>No projects yet</h3><p>{admin?"New client requests will appear here.":engineer?"When an admin assigns work to you, you’ll see it here.":"Browse the marketplace and start with an idea."}</p>{!admin&&!engineer&&<Link className="text-action" href="/#work">Explore projects <ArrowRight size={15}/></Link>}</div>:
     <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>PROJECT / ORDER</th>{admin&&<th>CLIENT</th>}<th>STATUS</th><th>VALUE</th><th>ENGINEER / PROGRESS</th>{admin&&<th>ASSIGN</th>}{!admin&&<th>PROJECT ROOM</th>}</tr></thead><tbody>
      {orders.map(o=><tr key={o.id}>
       <td><div className="order-project"><Image src={o.product.image} alt="" width={49} height={39} unoptimized/><div><strong>{o.product.title}</strong><small>{o.orderNumber} · {new Date(o.createdAt).toLocaleDateString()}</small></div></div></td>
       {admin&&<td>{o.client?.fullName||"Client"}</td>}
       <td><span className={`status-pill ${o.status.toLowerCase()}`}>{o.status.replaceAll("_"," ")}</span></td>
       <td>{o.budget?`৳${o.budget.toLocaleString("en-BD")}`:`৳${o.product.price.toLocaleString("en-BD")}`}</td>
       <td>{o.assignedEngineer?<div className="member-identity"><span className="member-avatar">{o.assignedEngineer.profileImage?<Image src={o.assignedEngineer.profileImage} alt="" fill sizes="30px" unoptimized/>:o.assignedEngineer.fullName.slice(0,1).toUpperCase()}</span><div><strong>{o.assignedEngineer.fullName}</strong><small className="progress-label">{o.project?.progress??0}% complete</small></div></div>:<span className="waiting-label">Waiting for engineer</span>}</td>
       {admin&&<td><select aria-label={`Assign engineer for ${o.orderNumber}`} defaultValue={o.assignedEngineer?.id||""} disabled={busy===o.id} onChange={e=>e.target.value&&void assign(o.id,e.target.value)}><option value="" disabled>{busy===o.id?"Assigning…":"Assign engineer"}</option>{engineers.map(en=><option value={en.id} key={en.id}>{en.fullName} · {en.engineerProfile?.specialization||"General"}</option>)}</select></td>}
       {!admin&&<td>{o.project?<><ProjectRoom projectId={o.project.id}/>{engineer&&<ProgressEditor projectId={o.project.id} progress={o.project.progress} status={o.project.status}/>}</>:<span className="waiting-label">Waiting for assignment</span>}</td>}
      </tr>)}
     </tbody></table></div>}
    <div className="dash-footer-note"><ShieldCheck size={16}/> Project information is visible only to authorized workspace members.<Link href="/">Return to marketplace <ExternalLink size={13}/></Link></div>
    <ProfileSettings role={role} profileImage={profileImage} portfolioImages={portfolioImages}/>
    {admin&&products&&vendors&&users&&<AdminTools products={products} vendors={vendors} users={users}/>}
   </div>
  </section>
 </main>;
}
