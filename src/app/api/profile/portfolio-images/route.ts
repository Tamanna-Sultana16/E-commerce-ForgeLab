import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteStoredImage, saveImageUpload } from "@/lib/image-storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "ENGINEER") return NextResponse.json({ error: "Only engineers can manage portfolio images." }, { status: 403 });
  const profile = await db.engineerProfile.findUnique({ where: { userId: user.id }, include: { _count: { select: { portfolioImages: true } } } });
  if (!profile) return NextResponse.json({ error: "Engineer profile not found." }, { status: 404 });
  if (profile._count.portfolioImages >= 12) return NextResponse.json({ error: "You can add up to 12 portfolio pictures." }, { status: 409 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  const captionResult = z.string().trim().max(160).optional().safeParse(form?.get("caption")?.toString());
  if (!captionResult.success) return NextResponse.json({ error: "Captions must be 160 characters or less." }, { status: 400 });
  let image: string;
  try { image = await saveImageUpload(file, "portfolio"); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not upload that image." }, { status: 400 }); }
  try {
    const record = await db.$transaction(async tx => {
      const last = await tx.engineerPortfolioImage.findFirst({ where: { engineerProfileId: profile.id }, orderBy: { position: "desc" }, select: { position: true } });
      return tx.engineerPortfolioImage.create({ data: { engineerProfileId: profile.id, url: image, caption: captionResult.data || null, position: (last?.position ?? -1) + 1 } });
    });
    return NextResponse.json({ image: record }, { status: 201 });
  } catch {
    await deleteStoredImage(image);
    return NextResponse.json({ error: "Could not save this portfolio picture." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "ENGINEER") return NextResponse.json({ error: "Only engineers can manage portfolio images." }, { status: 403 });
  const body = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid portfolio image." }, { status: 400 });
  const profile = await db.engineerProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!profile) return NextResponse.json({ error: "Engineer profile not found." }, { status: 404 });
  const image = await db.engineerPortfolioImage.findFirst({ where: { id: body.data.id, engineerProfileId: profile.id } });
  if (!image) return NextResponse.json({ error: "Portfolio image not found." }, { status: 404 });
  await db.engineerPortfolioImage.delete({ where: { id: image.id } });
  await deleteStoredImage(image.url);
  return NextResponse.json({ ok: true });
}
