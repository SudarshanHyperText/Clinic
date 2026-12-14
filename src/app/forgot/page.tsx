import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { ForgotForm } from "@/components/ForgotForm";

export default function ForgotPage() {
  return (
    <AuthCard title="Forgot password" lede="Works for email accounts. Google accounts stay on Continue with Google.">
      <ForgotForm />
      <div className="auth-links">
        <Link href="/login">Back to sign in</Link>
      </div>
    </AuthCard>
  );
}
