import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import DashboardPanel from "@/components/dashboard-panel";
export const dynamic="force-dynamic";
export default async function EngineerPage(){const user=await requireRole("ENGINEER");const [orders,profile]=await Promise.all([db.order.findMany({where:{assignedEngineerId:user.id},include:{product:true,client:{select:{fullName:true,email:true}},assignedEngineer:{select:{id:true,fullName:true,profileImage:true,engineerProfile:{select:{designation:true,specialization:true}}}},project:true},orderBy:{updatedAt:"desc"}}),db.engineerProfile.findUnique({where:{userId:user.id},include:{portfolioImages:{orderBy:{position:"asc"}}}})]);return <DashboardPanel role="ENGINEER" name={user.fullName} profileImage={user.profileImage} portfolioImages={profile?.portfolioImages??[]} orders={orders} engineers={[]}/>;}
