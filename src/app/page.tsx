import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import Marketplace from "@/components/marketplace";

export const dynamic = "force-dynamic";
export default async function Home() {
  const [products, user] = await Promise.all([
    db.product.findMany({ where: { isActive: true }, include: { vendor: true }, orderBy: { createdAt: "desc" }, take: 100 }).catch(() => []),
    currentUser().catch(() => null),
  ]);
  return <Marketplace products={products} user={user ? { id: user.id, fullName: user.fullName, role: user.role } : null} />;
}
