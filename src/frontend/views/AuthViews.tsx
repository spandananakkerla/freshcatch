import Link from "next/link";
import { LoginForm, SignupForm } from "@/frontend/components/auth/AuthForms";

export function LoginView({ next }: { next?: string }) {
  return (
    <div className="in page">
      <div className="auth">
        <h1>Log in</h1>
        <div className="card"><LoginForm next={next} /></div>
        <p className="fine"><Link href="/forgot-password" className="lk">Forgot your password?</Link></p>
        <p className="fine">New to FreshCatch? <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="lk">Create an account</Link>.</p>
      </div>
    </div>
  );
}

export function SignupView({ next }: { next?: string }) {
  return (
    <div className="in page">
      <div className="auth">
        <h1>Create your account</h1>
        <div className="card"><SignupForm next={next} /></div>
        <p className="fine">Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="lk">Log in</Link>.</p>
      </div>
    </div>
  );
}
