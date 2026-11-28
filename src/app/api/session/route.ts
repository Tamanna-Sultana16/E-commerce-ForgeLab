import { NextResponse } from "next/server";
import { currentUser, safeUser } from "@/lib/auth";
export async function GET() { const user = await currentUser(); return NextResponse.json({ user: user ? safeUser(user) : null }); }
