import { NextRequest,NextResponse } from "next/server";
import { createHash } from "node:crypto";
import argon2 from "argon2";
import { z } from "zod";
import { db } from "@/lib/db";
const schema=z.object({token:z.string().min(20).max(200),password:z.string().min(10).max(128)});const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export async function POST(req:NextRequest){const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"The reset link is invalid or expired."},{status:400});const record=await db.passwordResetToken.findUnique({where:{tokenHash:hash(parsed.data.token)}});if(!record||record.usedAt||record.expiresAt<new Date())return NextResponse.json({error:"The reset link is invalid or expired."},{status:400});const passwordHash=await argon2.hash(parsed.data.password,{type:argon2.argon2id});await db.$transaction(async tx=>{await tx.user.update({where:{id:record.userId},data:{passwordHash}});await tx.passwordResetToken.update({where:{id:record.id},data:{usedAt:new Date()}});await tx.session.deleteMany({where:{userId:record.userId}});});return NextResponse.json({ok:true});}
