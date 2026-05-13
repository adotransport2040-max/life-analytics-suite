import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { AuthShell, Field } from "./login";
import { MailCheck } from "lucide-react";

export const Route = createFileRoute("/signup")({ component: SignupPage });

function SignupPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => { if (user) nav({ to: "/dashboard" }); }, [user, nav]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: { display_name: name },
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin + "/dashboard" : undefined,
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);

    // If session is immediately available (email confirmation disabled), go to dashboard
    if (data.session) {
      toast.success("Account created! Welcome!");
      nav({ to: "/dashboard" });
    } else {
      // Email confirmation required — show confirmation message
      setConfirmed(true);
    }
  };

  if (confirmed) {
    return (
      <AuthShell title="Check your inbox" subtitle="One more step before you get started">
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <MailCheck className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">We sent a confirmation link to</p>
            <p className="text-sm font-semibold text-primary">{email}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Click the link in the email to confirm your account, then come back to sign in.
          </p>
          <Link
            to="/login"
            className="mt-2 w-full rounded-xl bg-gradient-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground shadow-glow"
          >
            Go to sign in
          </Link>
          <button
            onClick={() => {
              supabase.auth.resend({ type: "signup", email });
              toast.success("Confirmation email resent!");
            }}
            className="text-sm text-muted-foreground underline-offset-2 hover:underline"
          >
            Resend email
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create account" subtitle="Start your life analytics journey">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" value={name} onChange={setName} required />
        <Field label="Email" type="email" value={email} onChange={setEmail} required />
        <Field label="Password" type="password" value={password} onChange={setPassword} required />
        <button disabled={busy} className="w-full rounded-xl bg-gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-50">
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/login" className="font-medium text-primary">Sign in</Link>
      </p>
    </AuthShell>
  );
}
