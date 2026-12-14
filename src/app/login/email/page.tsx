import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { LoginForm } from "@/components/LoginForm";

export default function EmailLoginPage() {
  return (
    <AuthCard title="Sign in with email" lede="For staff and owners who set a password.">
      <LoginForm />
      <div className="auth-links">
        <Link href="/forgot">Forgot password</Link>
        <Link href="/login">Continue with Google</Link>
        <Link href="/signup">Create a clinic</Link>
      </div>
    </AuthCard>
  );
}
