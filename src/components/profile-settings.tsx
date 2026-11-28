"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Camera, Trash2, UserRound, UserRoundCog } from "lucide-react";

type PortfolioImage = { id: string; url: string; caption: string | null; position: number };
export default function ProfileSettings({ role, profileImage, portfolioImages = [] }: { role: string; profileImage: string | null; portfolioImages?: PortfolioImage[] }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageUrl, setImageUrl] = useState(profileImage || "");
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState(portfolioImages);
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [portfolioPreview, setPortfolioPreview] = useState("");
  const [portfolioCaption, setPortfolioCaption] = useState("");
  const router = useRouter();
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); if (portfolioPreview) URL.revokeObjectURL(portfolioPreview); }, [previewUrl, portfolioPreview]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, string | number | boolean> = Object.fromEntries([...fd.entries()].filter(([, v]) => String(v).trim() !== "")) as Record<string, string>;
    if (fd.has("experience")) body.experience = Number(fd.get("experience"));
    if (fd.has("availability")) body.availability = fd.get("availability") === "true";
    setBusy(true);
    try {
      const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      setMessage(res.ok ? "Profile saved." : data.error || "Could not save your profile.");
      if (res.ok) router.refresh();
    } catch { setMessage("Could not save your profile. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  async function uploadPicture() {
    if (!selectedFile) { setMessage("Choose a picture from your device first."); return; }
    setBusy(true); setMessage("");
    try {
      const form = new FormData(); form.set("image", selectedFile);
      const response = await fetch("/api/profile/image", { method: "POST", body: form });
      const data: { profileImage?: string; error?: string } = await response.json();
      if (!response.ok || !data.profileImage) throw new Error(data.error || "Could not upload your picture.");
      setImageUrl(data.profileImage); setPreviewUrl(""); setSelectedFile(null);
      const input = document.getElementById("profile-picture-input") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Profile picture updated."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not upload your picture."); }
    finally { setBusy(false); }
  }

  async function removePicture() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/profile/image", { method: "DELETE" });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove your picture.");
      setImageUrl(""); setPreviewUrl(""); setSelectedFile(null);
      const input = document.getElementById("profile-picture-input") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Profile picture removed."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not remove your picture."); }
    finally { setBusy(false); }
  }

  async function uploadPortfolioImage() {
    if (!portfolioFile) { setMessage("Choose a portfolio image first."); return; }
    if (portfolio.length >= 12) { setMessage("Portfolio limit is 12 pictures."); return; }
    setBusy(true); setMessage("");
    try {
      const form = new FormData(); form.set("image", portfolioFile); form.set("caption", portfolioCaption);
      const response = await fetch("/api/profile/portfolio-images", { method: "POST", body: form });
      const data: { image?: PortfolioImage; error?: string } = await response.json();
      if (!response.ok || !data.image) throw new Error(data.error || "Could not upload the portfolio image.");
      setPortfolio(current => [...current, data.image!]); setPortfolioFile(null); setPortfolioPreview(""); setPortfolioCaption("");
      const input = document.getElementById("portfolio-image-input") as HTMLInputElement | null;
      if (input) input.value = "";
      setMessage("Portfolio image added."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not upload the portfolio image."); }
    finally { setBusy(false); }
  }

  async function removePortfolioImage(id: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/profile/portfolio-images", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove the portfolio image.");
      setPortfolio(current => current.filter(image => image.id !== id)); setMessage("Portfolio image removed."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not remove the portfolio image."); }
    finally { setBusy(false); }
  }

  return <details className="profile-settings" id="account">
    <summary><span><UserRoundCog size={17} /> Personal profile</span><ArrowRight size={15} /></summary>
    <form onSubmit={save}>
      <div className="profile-picture-settings">
        <div className="profile-picture-preview">{previewUrl || imageUrl ? <Image src={previewUrl || imageUrl} alt="Profile picture preview" fill sizes="96px" unoptimized/> : <UserRound size={32}/>}</div>
        <div className="profile-picture-controls">
          <strong>Profile picture</strong>
          <small>JPG, PNG or WebP · up to 4 MB</small>
          <label className="profile-picture-picker" htmlFor="profile-picture-input"><Camera size={15}/>{selectedFile ? "Choose a different picture" : "Choose picture"}</label>
          <input className="profile-picture-input" id="profile-picture-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const file = e.currentTarget.files?.[0] || null; setSelectedFile(file); setPreviewUrl(file ? URL.createObjectURL(file) : ""); setMessage(""); }}/>
          <div className="profile-picture-actions">
            <button type="button" className="button button-primary" disabled={busy || !selectedFile} onClick={() => void uploadPicture()}>{busy ? "Saving…" : "Upload picture"}<ArrowRight size={14}/></button>
            {imageUrl && <button type="button" className="profile-remove-picture" disabled={busy} onClick={() => void removePicture()}><Trash2 size={14}/> Remove</button>}
          </div>
        </div>
      </div>
      <div className="profile-fields">
        <label>Full name<input name="fullName" maxLength={80} placeholder="Your name" /></label>
        <label>Phone<input name="phone" maxLength={30} placeholder="Phone number" /></label>
        <label>Address<input name="address" maxLength={240} placeholder="City, country" /></label>
        {role === "CLIENT" && <label>Organization<input name="organizationName" maxLength={120} placeholder="Organization or team" /></label>}
        {role === "ENGINEER" && <>
          <label>Designation<input name="designation" maxLength={80} placeholder="Engineering specialist" /></label>
          <label>Specialization<input name="specialization" maxLength={100} placeholder="Robotics, IoT…" /></label>
          <label>Skills<input name="skills" maxLength={500} placeholder="Python, C++, CAD" /></label>
          <label>Experience (years)<input name="experience" type="number" min="0" max="60" /></label>
          <label className="profile-wide">Bio<textarea name="bio" maxLength={1200} placeholder="A short introduction" /></label>
          <label>Availability<select name="availability" defaultValue=""><option value="" disabled>Leave unchanged</option><option value="true">Available</option><option value="false">Unavailable</option></select></label>
        </>}
      </div>
      {role === "ENGINEER" && <section className="portfolio-manager"><div className="portfolio-manager-head"><div><strong>Portfolio images</strong><small>Show examples of your engineering work · up to 12 images</small></div><span>{portfolio.length}/12</span></div><div className="portfolio-upload-row"><label className="profile-picture-picker" htmlFor="portfolio-image-input"><Camera size={15}/>{portfolioFile ? portfolioFile.name : "Choose portfolio image"}</label><input className="profile-picture-input" id="portfolio-image-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0]||null;setPortfolioFile(file);setPortfolioPreview(file?URL.createObjectURL(file):"");}}/><input className="portfolio-caption" value={portfolioCaption} onChange={e=>setPortfolioCaption(e.target.value)} maxLength={160} placeholder="Caption (optional)"/><button type="button" className="button button-primary" disabled={busy||!portfolioFile||portfolio.length>=12} onClick={()=>void uploadPortfolioImage()}>{busy?"Uploading…":"Add image"}<ArrowRight size={14}/></button></div>{portfolioPreview&&<Image className="upload-preview portfolio-single-preview" src={portfolioPreview} alt="Selected portfolio preview" width={600} height={400} unoptimized/>}{portfolio.length>0&&<div className="portfolio-image-grid">{portfolio.map(image=><article key={image.id}><div><Image src={image.url} alt={image.caption||"Engineering portfolio image"} fill sizes="(max-width: 620px) 45vw, 220px" unoptimized/><button type="button" onClick={()=>void removePortfolioImage(image.id)} disabled={busy} aria-label="Remove portfolio image"><Trash2 size={14}/></button></div>{image.caption&&<small>{image.caption}</small>}</article>)}</div>}</section>}
      <button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save profile details"}<ArrowRight size={15}/></button>
      {message && <small className="profile-status" role="status">{message}</small>}
    </form>
  </details>;
}
