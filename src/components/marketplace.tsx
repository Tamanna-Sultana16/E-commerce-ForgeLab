"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight, Box, ChevronDown, Cpu, Menu, Search, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import type { Product, Vendor, User } from "@prisma/client";

type Item = Product & { vendor: Vendor };
type Viewer = Pick<User, "id" | "fullName" | "role">;
const categories = ["All projects", "Robotics", "IoT", "Software", "Web development", "Machine learning", "Embedded systems"];
const pretty = (s: string) => s.replaceAll("_", " ");
const money = (n: number) => `৳${n.toLocaleString("en-BD")}`;
export default function Marketplace({ products, user }: { products: Item[]; user: Viewer | null }) {
  const [filter, setFilter] = useState("All projects");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [price, setPrice] = useState("all");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState(false);
  const visible = useMemo(() => {
    let rows = products.filter((p) => (filter === "All projects" || p.category.toLowerCase().includes(filter.toLowerCase().split(" ")[0])) && (price === "all" || price === "25" && p.price < 25000 || price === "50" && p.price < 50000) && `${p.title} ${p.description} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
    if (sort === "price-low") rows = [...rows].sort((a,b)=>a.price-b.price);
    if (sort === "price-high") rows = [...rows].sort((a,b)=>b.price-a.price);
    return rows;
  }, [products, filter, query, sort, price]);
  const pageSize=6, pageCount=Math.max(1,Math.ceil(visible.length/pageSize));
  const pageRows=visible.slice((page-1)*pageSize,page*pageSize);
  return <>
    <header className="site-header">
      <Link href="/" className="brand" aria-label="ForgeLab home"><span className="brand-mark"><span /></span><span className="brand-name">forge<span>lab</span></span></Link>
      <button className="mobile-toggle" onClick={()=>setMenu(!menu)} aria-label="Toggle navigation">{menu?<X/>:<Menu/>}</button>
      <nav className={menu?"nav-links open":"nav-links"}>
        <a href="#work" onClick={()=>setMenu(false)}>Projects</a><a href="#disciplines" onClick={()=>setMenu(false)}>Disciplines</a><a href="#process" onClick={()=>setMenu(false)}>How it works</a><a href="#about" onClick={()=>setMenu(false)}>About</a>
      </nav>
      <div className="header-actions">{user?<Link className="header-login" href="/dashboard">Dashboard <ArrowUpRight size={14}/></Link>:<Link className="header-login" href="/login">Log in</Link>}<Link className="button button-small button-outline" href={user?"#work":"/register"}>{user?"Explore projects":"Start a project"}<ArrowRight size={15}/></Link></div>
    </header>
    <main>
      <section className="hero">
        <div className="hero-image" />
        <div className="hero-grid" />
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-dot"/> BUILT BY ENGINEERS. MADE FOR WHAT&apos;S NEXT.</div>
          <h1>Big ideas.<br/><span>Real engineering.</span></h1>
          <p className="hero-copy">A marketplace for ambitious projects in robotics, electronics, and software. Find your next build—or find the people to build it with.</p>
          <div className="hero-actions"><a className="button button-primary" href="#work">Explore projects <ArrowRight size={17}/></a><a className="hero-link" href="#process">How it works <ArrowDown size={15}/></a></div>
        </div>
        <div className="hero-caption"><span>01 / 03</span><i /> ENGINEERING IN MOTION</div>
        <div className="hero-scroll"><span>SCROLL TO EXPLORE</span><ArrowDown size={14}/></div>
        <div className="hero-coordinates">23°48′ N &nbsp; 90°24′ E</div>
      </section>
      <div className="trust-strip"><div className="trust-label">A BETTER WAY TO BUILD</div><div><ShieldCheck size={17}/> Vetted engineering teams</div><div><Zap size={17}/> Clear milestones</div><div><Box size={17}/> Ideas to working prototypes</div><div className="trust-live"><span/> OPEN FOR NEW PROJECTS</div></div>
      <section className="section disciplines" id="disciplines">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> WHAT WE BUILD</div><h2>Good ideas deserve<br/>good engineering.</h2></div><p>From a first prototype to a production-ready system, find the right expertise to move your idea forward.</p></div>
        <div className="discipline-grid">
          {[{n:"01",t:"Robotics & automation",d:"Autonomous systems, robotic arms, and intelligent machines.",i:"↗",icon:<Cpu/>},{n:"02",t:"IoT & embedded",d:"Connected devices that make the physical world smarter.",i:"↗",icon:<Zap/>},{n:"03",t:"Software & AI",d:"Purpose-built applications, ML models, and data systems.",i:"↗",icon:<Sparkles/>}].map((x)=><a key={x.n} href="#work" className="discipline-card"><div className="discipline-top"><span>{x.n} / DISCIPLINE</span><span className="discipline-icon">{x.icon}</span></div><div><h3>{x.t}</h3><p>{x.d}</p></div><span className="discipline-arrow">{x.i}</span></a>)}
        </div>
      </section>
      <section className="section projects" id="work">
        <div className="section-heading project-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> THE MARKETPLACE</div><h2>Selected projects<span className="blue-period">.</span></h2></div><p>Explore ready-to-build concepts or commission a custom solution with a team that knows how to make it real.</p></div>
        <div className="project-toolbar"><div className="filter-row">{categories.map((c)=><button key={c} onClick={()=>{setFilter(c);setPage(1)}} className={filter===c?"filter-chip active":"filter-chip"}>{c}</button>)}</div><div className="select-filters"><label className="sort-control"><span>Budget</span><select value={price} onChange={e=>{setPrice(e.target.value);setPage(1)}}><option value="all">Any price</option><option value="25">Under ৳25k</option><option value="50">Under ৳50k</option></select><ChevronDown size={14}/></label><label className="sort-control"><span>Sort by</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><ChevronDown size={14}/></label></div></div>
        <div className="search-wrap"><Search size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Search projects, skills, or technologies"/><span>⌘ K</span></div>
        {visible.length ? <div className="project-grid">{pageRows.map((p, index)=><article className="project-card" key={p.id}>
          <Link className="project-photo" href={`/projects/${p.slug}`}><Image src={p.image} alt={p.title} fill sizes="(max-width: 620px) 90vw, 45vw" unoptimized/><span className="photo-index">{String(index+1).padStart(2,"0")} / PROJECT</span><span className="photo-arrow"><ArrowUpRight size={18}/></span></Link>
          <div className="project-info"><div className="project-meta"><span>{pretty(p.category)} · REF {p.id.slice(0,8).toUpperCase()}</span><span>{p.estimatedDelivery} DAYS</span></div><Link href={`/projects/${p.slug}`}><h3>{p.title}</h3></Link><div className="project-type">{p.projectType}</div><p>{p.description}</p><div className="project-bottom"><div><small>STARTING AT</small><strong>{money(p.price)}</strong></div><div className="project-actions"><Link className="text-action" href={`/projects/${p.slug}`}>View project <ArrowRight size={15}/></Link><Link className="text-action order-now" href={`/projects/${p.slug}#order`}>Order now <ArrowUpRight size={14}/></Link></div></div></div>
        </article>)}</div>:<div className="empty-state"><div className="empty-icon"><Search/></div><h3>No matching projects yet</h3><p>Try another search or browse all disciplines.</p><button className="text-action" onClick={()=>{setQuery("");setFilter("All projects")}}>Clear filters <ArrowRight size={15}/></button></div>}
        {visible.length>pageSize&&<div className="pagination"><button disabled={page===1} onClick={()=>setPage(page-1)}>← Previous</button><span>PAGE {page} / {pageCount}</span><button disabled={page===pageCount} onClick={()=>setPage(page+1)}>Next →</button></div>}
        <div className="market-footer"><span>SHOWING {Math.min(page*pageSize,visible.length)} OF {visible.length} PROJECTS</span><a className="text-action" href="#contact">Need something custom? Let’s talk <ArrowRight size={15}/></a></div>
      </section>
      <section className="feature-band" id="about"><div className="feature-image"><Image src="/images/robotics-car.webp" alt="A custom-built autonomous robotics project" fill sizes="50vw" unoptimized/><span>FIELD NOTES&nbsp; / &nbsp;ROBOTICS LAB</span></div><div className="feature-copy"><div className="eyebrow"><span className="eyebrow-dot"/> FROM FIRST SKETCH TO FINAL BUILD</div><h2>Engineered with<br/>intention. <span>Built to work.</span></h2><p>ForgeLab brings clients and independent engineering teams into one clear workspace. Every project starts with a real conversation, a transparent scope, and a plan you can follow.</p><a href="#process" className="text-action">Meet the process <ArrowRight size={15}/></a><div className="feature-stat"><strong>01</strong><span>IDEA TO WORKING PROTOTYPE<br/>ONE CLEAR STEP AT A TIME</span></div></div></section>
      <section className="section process" id="process"><div className="eyebrow"><span className="eyebrow-dot"/> SIMPLE BY DESIGN</div><div className="section-heading"><h2>Make the next move<br/>your best one.</h2><p>Every great project starts somewhere. Here&apos;s how we take the guesswork out of getting started.</p></div><div className="process-grid">{[{n:"01",title:"Find your direction",desc:"Browse ready-to-build projects, or tell us what you have in mind."},{n:"02",title:"Meet your team",desc:"We connect you with the right engineering talent for your project."},{n:"03",title:"Build with clarity",desc:"Follow progress, share feedback, and bring your idea to life."}].map(x=><div className="process-card" key={x.n}><span>{x.n}</span><h3>{x.title}</h3><p>{x.desc}</p><ArrowUpRight size={18}/></div>)}</div></section>
      <section className="contact-band" id="contact"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR NEXT PROJECT STARTS HERE</div><div className="contact-inner"><h2>Have a problem<br/>worth solving<span className="blue-period">?</span></h2><Link href={user?"#work":"/register"} className="button button-primary">Let’s build something <ArrowUpRight size={17}/></Link></div><div className="contact-rule"/></section>
    </main>
    <footer className="site-footer"><div className="footer-main"><Link href="/" className="brand"><span className="brand-mark"><span/></span><span className="brand-name">forge<span>lab</span></span></Link><p>Better engineering starts<br/>with the right people.</p><div className="footer-links"><div><span>EXPLORE</span><a href="#work">Projects</a><a href="#disciplines">Disciplines</a><a href="#process">How it works</a></div><div><span>FOR YOU</span><Link href="/register">Create an account</Link><Link href="/login">Log in</Link><a href="#contact">Contact</a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} FORGELAB ENGINEERING MARKETPLACE</span><span>BUILT FOR THE BOLD IDEAS.</span><a href="#top">BACK TO TOP ↑</a></div></footer>
  </>;
}
