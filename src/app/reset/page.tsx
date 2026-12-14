import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { ResetForm } from "@/components/ResetForm";

export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Set a new password">
      {token ? (
        <ResetForm token={token} />
      ) : (
        <p className="err">This reset link is missing a token.</p>
      )}
      <div className="auth-links">
        <Link href="/forgot">Request a new link</Link>
      </div>
    </AuthCard>
  );
}
