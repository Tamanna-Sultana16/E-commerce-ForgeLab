import { NextResponse } from "next/server";
export function errorResponse(error: unknown) {
  if (error && typeof error === "object" && "issues" in error) return NextResponse.json({ error: "Please check the submitted information." }, { status: 400 });
  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
