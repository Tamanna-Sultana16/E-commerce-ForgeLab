import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [users, clients, engineers, vendors, products, orders, activeProjects, completedProjects, pendingAssignments, revenue] = await Promise.all([
    db.user.count(), db.user.count({ where: { role: "CLIENT" } }), db.user.count({ where: { role: "ENGINEER" } }), db.vendor.count(), db.product.count(), db.order.count(), db.project.count({ where: { status: { in: ["ASSIGNED", "IN_PROGRESS", "REVIEW"] } } }), db.project.count({ where: { status: "COMPLETED" } }), db.order.count({ where: { assignedEngineerId: null, status: { not: "CANCELLED" } } }), db.order.aggregate({ _sum: { budget: true }, where: { status: { in: ["ASSIGNED", "IN_PROGRESS", "COMPLETED"] } } })
  ]);
  return NextResponse.json({ users, clients, engineers, vendors, products, orders, activeProjects, completedProjects, pendingAssignments, revenue: revenue._sum.budget ?? 0 });
}
