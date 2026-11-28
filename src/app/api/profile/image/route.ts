import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteStoredImage, saveImageUpload } from "@/lib/image-storage";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a profile picture." }, { status: 400 });
  try {
    const imagePath = await saveImageUpload(file, "profiles");
    const updated = await db.user.update({ where: { id: user.id }, data: { profileImage: imagePath }, select: { profileImage: true } });
    await deleteStoredImage(user.profileImage);
    return NextResponse.json({ profileImage: updated.profileImage }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read or save that picture. Choose a different file." }, { status: 400 });
  }
}

export async function DELETE() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  await db.user.update({ where: { id: user.id }, data: { profileImage: null } });
  await deleteStoredImage(user.profileImage);
  return NextResponse.json({ ok: true });
}
