import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getSessionUser } from "@/lib/session";

export default async function RegisterPage() {
  if (await getSessionUser()) redirect("/account");
  return <RegisterForm />;
}
