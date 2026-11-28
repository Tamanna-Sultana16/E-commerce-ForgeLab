import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSafeImageLocation } from "@/lib/image-storage";

const schema = z.object({
  title: z.string().trim().min(3).max(120), slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(20).max(3000), category: z.string().trim().min(2).max(60),
  projectType: z.string().trim().min(2).max(80), image: z.string().refine(isSafeImageLocation), gallery:z.array(z.string().refine(isSafeImageLocation)).max(8).default([]),
  price: z.number().int().positive().max(100000000), estimatedDelivery: z.number().int().positive().max(365), vendorId:z.string().optional(),
});
async function adminUser() { const user = await currentUser(); return user?.role === "ADMIN" ? user : null; }
export async function POST(req: NextRequest) {
  const admin = await adminUser(); if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: "Please check the project details." }, { status: 400 });
  const vendor = await db.vendor.findFirst({ where: { id:parsed.data.vendorId, status: "ACTIVE" }, orderBy: { createdAt: "asc" } });
  if (!vendor) return NextResponse.json({ error: "Create an active vendor before publishing projects." }, { status: 409 });
  try { const {vendorId: _vendorId,gallery,...productData}=parsed.data;void _vendorId;const product = await db.$transaction(async tx=>{const created=await tx.product.create({data:{...productData,vendorId:vendor.id}});if(gallery.length)await tx.productImage.createMany({data:gallery.map((url,position)=>({productId:created.id,url,position}))});await tx.auditLog.create({data:{actorId:admin.id,action:"PRODUCT_CREATED",entity:"Product",entityId:created.id}});return tx.product.findUniqueOrThrow({where:{id:created.id},include:{gallery:true}});});return NextResponse.json({ product }, { status: 201 }); }
  catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That project URL is already in use." }, { status: 409 }); return NextResponse.json({ error: "Could not create the project." }, { status: 500 }); }
}
export async function PATCH(req: NextRequest) {
  const admin = await adminUser(); if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = z.object({ id: z.string(), isActive: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid project update." }, { status: 400 });
  const product = await db.product.update({ where: { id: parsed.data.id }, data: { isActive: parsed.data.isActive } });
  await db.auditLog.create({ data: { actorId: admin.id, action: parsed.data.isActive ? "PRODUCT_ACTIVATED" : "PRODUCT_ARCHIVED", entity: "Product", entityId: product.id } });
  return NextResponse.json({ ok: true });
}
