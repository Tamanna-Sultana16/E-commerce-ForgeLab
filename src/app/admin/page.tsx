import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import DashboardPanel from "@/components/dashboard-panel";
export const dynamic="force-dynamic";
export default async function AdminPage(){
 const user=await requireRole("ADMIN");
 const [orders,engineers,products,vendorsList,usersList,userCount,clients,engineerCount,vendorCount,productCount,orderCount,activeProjects,completedProjects,pendingAssignments,revenue]=await Promise.all([
  db.order.findMany({include:{product:true,client:{select:{fullName:true,email:true}},assignedEngineer:{select:{id:true,fullName:true,profileImage:true,engineerProfile:{select:{designation:true,specialization:true}}}},project:true},orderBy:{createdAt:"desc"}}),
  db.user.findMany({where:{role:"ENGINEER",isActive:true,engineerProfile:{availability:true}},select:{id:true,fullName:true,engineerProfile:{select:{designation:true,specialization:true}}}}),
  db.product.findMany({orderBy:{createdAt:"desc"},select:{id:true,title:true,slug:true,price:true,estimatedDelivery:true,isActive:true}}),
  db.vendor.findMany({include:{_count:{select:{products:true,engineers:true,orders:true}}},orderBy:{createdAt:"desc"}}),
  db.user.findMany({select:{id:true,fullName:true,profileImage:true,email:true,role:true,isActive:true,createdAt:true},orderBy:{createdAt:"desc"}}),
  db.user.count(),db.user.count({where:{role:"CLIENT"}}),db.user.count({where:{role:"ENGINEER"}}),db.vendor.count(),db.product.count(),db.order.count(),
  db.project.count({where:{status:{in:["ASSIGNED","IN_PROGRESS","REVIEW"]}}}),db.project.count({where:{status:"COMPLETED"}}),db.order.count({where:{assignedEngineerId:null,status:{not:"CANCELLED"}}}),db.order.aggregate({_sum:{budget:true},where:{status:{in:["ASSIGNED","IN_PROGRESS","COMPLETED"]}}})
 ]);
 return <DashboardPanel role="ADMIN" name={user.fullName} profileImage={user.profileImage} orders={orders} engineers={engineers} products={products} vendors={vendorsList} users={usersList} stats={{users:userCount,clients,engineers:engineerCount,vendors:vendorCount,products:productCount,orders:orderCount,activeProjects,completedProjects,pendingAssignments,revenue:revenue._sum.budget??0}}/>;
}
