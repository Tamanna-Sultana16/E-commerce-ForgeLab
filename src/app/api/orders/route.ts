import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
const schema = z.object({ productId: z.string().min(1), requirements: z.string().trim().min(20).max(4000), budget: z.number().int().positive().optional() });
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user || user.role !== "CLIENT") return NextResponse.json({ error: "Please sign in as a client to place an order." }, { status: 401 });
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success) return NextResponse.json({ error: "Add at least 20 characters describing your requirements." }, { status: 400 });
  const product = await db.product.findFirst({ where: { id: data.data.productId, isActive: true } });
  if (!product) return NextResponse.json({ error: "This project is no longer available." }, { status: 404 });
  const orderNumber = `ENG-${Date.now().toString().slice(-6)}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const order = await db.$transaction(async (tx) => {
    const created = await tx.order.create({ data: { orderNumber, clientId: user.id, productId: product.id, vendorId: product.vendorId, requirements: data.data.requirements, budget: data.data.budget } });
    await tx.notification.create({ data: { userId: user.id, title: "Request received", message: `Order ${orderNumber} is waiting for engineer assignment.` } });
    const admins = await tx.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { id: true } });
    if (admins.length) await tx.notification.createMany({ data: admins.map((admin) => ({ userId: admin.id, title: "New project request", message: `Order ${orderNumber} needs review.` })) });
    return created;
  });
  return NextResponse.json({ orderNumber: order.orderNumber }, { status: 201 });
}
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const where = user.role === "ADMIN" ? {} : user.role === "ENGINEER" ? { assignedEngineerId: user.id } : { clientId: user.id };
  const orders = await db.order.findMany({ where, include: { product: true, project: true, assignedEngineer: { select: { id: true, fullName: true, profileImage: true, engineerProfile: true } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ orders });
}
