import { ResetForm } from "@/components/AuthForms";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <main className="p-8 text-center text-muted">Missing reset token. Request a new link from the sign-in page.</main>;
  return <ResetForm token={token} />;
}
