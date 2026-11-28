import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
export default async function DashboardRedirect(){const user=await currentUser();if(!user)redirect("/login");if(user.role==="ADMIN")redirect("/admin");if(user.role==="ENGINEER")redirect("/engineer");redirect("/client");}
