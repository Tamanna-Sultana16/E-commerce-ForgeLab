import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import DashboardPanel from "@/components/dashboard-panel";
export const dynamic="force-dynamic";
export default async function ClientPage(){const user=await requireRole("CLIENT");const orders=await db.order.findMany({where:{clientId:user.id},include:{product:true,assignedEngineer:{select:{id:true,fullName:true,profileImage:true,engineerProfile:{select:{designation:true,specialization:true}}}},project:true},orderBy:{createdAt:"desc"}});return <DashboardPanel role="CLIENT" name={user.fullName} profileImage={user.profileImage} orders={orders} engineers={[]}/>;}
