import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import argon2 from "argon2";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { createSession, safeUser } from "@/lib/auth";
const schema = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) });
const hash = (value:string) => createHash("sha256").update(value).digest("hex");
function rateKeys(req:NextRequest,email?:string){const ip=(req.headers.get("x-forwarded-for")||req.headers.get("x-real-ip")||"local").split(",")[0].trim().slice(0,80);return [`ip:${hash(ip)}`,...(email?[`email:${hash(email)}`]:[])];}
async function isLimited(keys:string[]){const now=new Date();const rows=await db.loginRateLimit.findMany({where:{key:{in:keys}}});return rows.some(r=>!!r.lockedUntil&&r.lockedUntil>now||r.attempts>=5&&r.windowStart.getTime()>now.getTime()-15*60*1000);}
async function recordFailure(keys:string[]){const now=new Date(),cutoff=new Date(now.getTime()-15*60*1000),lock=new Date(now.getTime()+15*60*1000);await db.$transaction(async tx=>{for(const key of keys){const row=await tx.loginRateLimit.findUnique({where:{key}});if(!row)await tx.loginRateLimit.create({data:{key,attempts:1,windowStart:now}});else if(row.windowStart<cutoff)await tx.loginRateLimit.update({where:{key},data:{attempts:1,windowStart:now,lockedUntil:null}});else{const attempts=row.attempts+1;await tx.loginRateLimit.update({where:{key},data:{attempts,lockedUntil:attempts>=5?lock:null}});}}});}
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  const normalizedEmail=parsed.success?parsed.data.email.toLowerCase().trim():undefined;
  const keys=rateKeys(req,normalizedEmail);
  if(await isLimited(keys))return NextResponse.json({error:"Too many sign-in attempts. Try again in 15 minutes."},{status:429});
  if (!parsed.success) { await recordFailure(rateKeys(req)); return NextResponse.json({ error: "Email or password is incorrect." }, { status: 400 }); }
  const user = await db.user.findUnique({ where: { email: normalizedEmail } });
  const valid = user && user.isActive && await argon2.verify(user.passwordHash, parsed.data.password).catch(() => false);
  if (!valid || !user) { await recordFailure(keys); return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 }); }
  await db.loginRateLimit.deleteMany({where:{key:{in:keys}}});
  await createSession(user.id);
  return NextResponse.json({ user: safeUser(user) });
}
