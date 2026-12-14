import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { SignupForm } from "@/components/SignupForm";

export default function SignupPage() {
  return (
    <AuthCard title="Create your clinic" lede="Email sign-up starts an empty practice. You can also use Google.">
      <a className="btn btn-ghost" href="/api/auth/google">
        Continue with Google
      </a>
      <p className="hint" style={{ margin: "14px 0 0" }}>
        or email
      </p>
      <SignupForm />
      <div className="auth-links">
        <Link href="/login">Already have an account</Link>
      </div>
    </AuthCard>
  );
}
