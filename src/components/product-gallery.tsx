"use client";

import { useState } from "react";
import Image from "next/image";

type GalleryItem = { id: string; url: string; altText: string | null };
export default function ProductGallery({ cover, title, productId, gallery }: { cover: string; title: string; productId: string; gallery: GalleryItem[] }) {
  const images = [{ id: "cover", url: cover, altText: title }, ...gallery];
  const [active, setActive] = useState(0);
  const selected = images[active] || images[0];
  return <div className="product-gallery">
    <div className="detail-photo"><Image src={selected.url} alt={selected.altText || title} fill sizes="(max-width: 800px) 100vw, 65vw" unoptimized/><span>PROJECT ID / {productId.slice(0, 8).toUpperCase()}</span></div>
    {images.length > 1 && <div className="product-gallery-thumbs" aria-label="Project images">{images.map((image, index) => <button type="button" key={image.id} className={index === active ? "selected" : ""} onClick={() => setActive(index)} aria-label={`Show project image ${index + 1}`} aria-pressed={index === active}><Image src={image.url} alt="" fill sizes="90px" unoptimized/></button>)}</div>}
  </div>;
}
