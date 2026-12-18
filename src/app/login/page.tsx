import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { safeNext } from "@/lib/http";
import { getSessionUser } from "@/lib/session";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getSessionUser()) redirect(safeNext(next, "/account"));
  return <LoginForm next={safeNext(next, "")|| undefined} />;
}
