import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";

const ERRORS: Record<string, string> = {
  google_not_configured: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env, then restart the server.",
  google_denied: "Google sign-in was cancelled.",
  google_failed:
    "Google sign-in failed. On the Clinic OAuth client, add redirect http://localhost:3000/api/auth/google/callback, then restart the server.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const googleError = error ? ERRORS[error] : null;
  return (
    <AuthCard title="Sign in" lede="Use Google to open or create your clinic.">
      {googleError ? <p className="err">{googleError}</p> : null}
      <a className="btn btn-solid" href="/api/auth/google">
        Continue with Google
      </a>
      <div className="auth-links">
        <Link href="/signup">Sign up with email</Link>
        <Link href="/login/email">Sign in with email</Link>
        <Link href="/forgot">Forgot password</Link>
      </div>
    </AuthCard>
  );
}
