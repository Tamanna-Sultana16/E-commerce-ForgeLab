import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { createSession, safeUser } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
const schema = z.object({ fullName: z.string().trim().min(2).max(80), email: z.email().max(254), password: z.string().min(10).max(128) });
export async function POST(req: NextRequest) {
  try {
    const data = schema.parse(await req.json());
    const email = data.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });
    const user = await db.user.create({ data: { fullName: data.fullName, email, passwordHash, role: "CLIENT", clientProfile: { create: {} } } });
    await createSession(user.id);
    return NextResponse.json({ user: safeUser(user) }, { status: 201 });
  } catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 }); return errorResponse(error); }
}
