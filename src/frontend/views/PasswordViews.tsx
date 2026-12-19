import Link from "next/link";
import { ForgotForm, ResetForm } from "@/frontend/components/auth/PasswordForms";

export function ForgotView() {
  return (
    <div className="in page"><div className="auth">
      <h1>Forgot your password?</h1>
      <ForgotForm />
      <p className="fine"><Link href="/login" className="lk">Back to log in</Link></p>
    </div></div>
  );
}

export function ResetView({ token, valid }: { token: string; valid: boolean }) {
  return (
    <div className="in page"><div className="auth">
      <h1>Choose a new password</h1>
      {valid ? <ResetForm token={token} /> : (
        <div className="card" role="alert"><p>This link is not valid any more. It may have expired (links last one hour) or been used already.</p><p style={{ marginTop: 8 }}><Link href="/forgot-password" className="btn">Ask for a new link</Link></p></div>
      )}
    </div></div>
  );
}
