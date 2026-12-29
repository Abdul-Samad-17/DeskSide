import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";

interface VerifyPageProps {
  searchParams: Promise<{
    email?: string | string[];
    sent?: string | string[];
  }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const params = await searchParams;
  const rawEmail = params.email;
  const email = Array.isArray(rawEmail) ? rawEmail[0] ?? "" : rawEmail ?? "";
  const sent = Array.isArray(params.sent) ? params.sent[0] : params.sent;

  return <VerifyEmailForm email={email} initialCooldown={sent === "1"} />;
}
