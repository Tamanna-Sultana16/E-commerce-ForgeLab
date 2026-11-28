import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import argon2 from "argon2";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const schema = z.object({
  fullName: z.string().trim().min(2).max(80), email: z.email().max(254),
  password: z.string().min(12).max(128), designation: z.string().trim().min(2).max(80),
  specialization: z.string().trim().min(2).max(100), skills: z.string().trim().max(500),
  experience: z.number().int().min(0).max(60),
});

export async function POST(req: NextRequest) {
  const admin = await currentUser();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the engineer details and use a password with at least 12 characters." }, { status: 400 });
  const d = parsed.data;
  try {
    const created = await db.$transaction(async tx => {
      const engineer = await tx.user.create({ data: { fullName: d.fullName, email: d.email.trim().toLowerCase(), passwordHash: await argon2.hash(d.password, { type: argon2.argon2id }), role: "ENGINEER", emailVerified: true, engineerProfile: { create: { designation: d.designation, specialization: d.specialization, skills: d.skills, experience: d.experience } } } });
      await tx.auditLog.create({ data: { actorId: admin.id, action: "ENGINEER_CREATED", entity: "User", entityId: engineer.id } });
      return engineer;
    });
    return NextResponse.json({ id: created.id, fullName: created.fullName }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That email is already registered." }, { status: 409 });
    console.error(error); return NextResponse.json({ error: "Could not create the engineer account." }, { status: 500 });
  }
}
