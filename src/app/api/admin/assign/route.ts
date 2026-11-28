import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
const schema = z.object({ orderId: z.string(), engineerId: z.string() });
export async function POST(req: NextRequest) {
  const actor = await currentUser();
  if (!actor || actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid assignment." }, { status: 400 });
  const { orderId, engineerId } = parsed.data;
  const [order, engineer] = await Promise.all([db.order.findUnique({ where: { id: orderId }, include: { project: true, product: true } }), db.user.findFirst({ where: { id: engineerId, role: "ENGINEER", isActive: true, engineerProfile: { availability: true } }, include: { engineerProfile: true } })]);
  if (!order || !engineer) return NextResponse.json({ error: "Order or available engineer not found." }, { status: 404 });
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { assignedEngineerId: engineerId, status: "ASSIGNED" } });
    const project = await tx.project.upsert({ where: { orderId }, create: { orderId, clientId: order.clientId, engineerId, projectTitle: order.product.title, description: order.requirements, status: "ASSIGNED" }, update: { engineerId, status: "ASSIGNED" } });
    await tx.projectStatusHistory.create({ data: { projectId: project.id, status: "ASSIGNED", note: `Assigned by ${actor.fullName}.` } });
    await tx.notification.createMany({ data: [{ userId: engineerId, title: "Project assigned", message: `You've been assigned order ${order.orderNumber}.` }, { userId: order.clientId, title: "Engineer assigned", message: `${engineer.fullName} has been assigned to your order ${order.orderNumber}.` }] });
    await tx.auditLog.create({ data: { actorId: actor.id, action: "ENGINEER_ASSIGNED", entity: "Order", entityId: order.id, metadata: JSON.stringify({ engineerId }) } });
  });
  return NextResponse.json({ ok: true });
}
