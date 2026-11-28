import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/password-forms";
export default function ResetPage(){return <Suspense fallback={<main className="password-page">Loading…</main>}><ResetPasswordForm/></Suspense>;}
