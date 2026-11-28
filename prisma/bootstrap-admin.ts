import "dotenv/config";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main(){
 const email=process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();const password=process.env.ADMIN_BOOTSTRAP_PASSWORD;
 if(!email||!password||password.length<14)throw new Error("Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD (at least 14 characters) in the environment.");
 if(await db.user.count({where:{role:"ADMIN"}})>0)throw new Error("An admin account already exists. Bootstrap only works for the first admin.");
 const existing=await db.user.findUnique({where:{email}});if(existing)throw new Error("That email is already registered. Use a new email for the first admin.");
 const user=await db.user.create({data:{email,fullName:process.env.ADMIN_BOOTSTRAP_NAME?.trim()||"ForgeLab Administrator",passwordHash:await argon2.hash(password,{type:argon2.argon2id}),role:"ADMIN",emailVerified:true}});
 console.log(`Created first admin account: ${user.email}`);
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1}).finally(()=>db.$disconnect());
