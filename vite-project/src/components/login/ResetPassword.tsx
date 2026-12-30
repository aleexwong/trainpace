import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { Link, useLocation } from "react-router-dom";
import { auth } from "@/lib/firebase";
import {
  EXISTING_EMAIL_PATTERN,
  getAuthErrorMessage,
  INVALID_EMAIL_MESSAGE,
} from "@/features/auth/authErrors";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const resetSchema = z.object({
  email: z.string().regex(EXISTING_EMAIL_PATTERN, INVALID_EMAIL_MESSAGE),
});

// Errors that would tell a visitor whether an account exists. They get the same
// confirmation as a sent email.
const ACCOUNT_ERRORS = ["auth/user-not-found", "auth/user-disabled"];

export default function ResetPassword() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const location = useLocation();

  const form = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: "" },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = async ({ email }: z.infer<typeof resetSchema>) => {
    setError("");

    try {
      // Carry the runner's place (returnTo) through the emailed link's
      // "Continue" button. A host Firebase hasn't authorised (a preview
      // deploy) rejects the continue URL, so fall back to a plain reset.
      const continueUrl = `${window.location.origin}/login${window.location.search}`;
      try {
        await sendPasswordResetEmail(auth, email, { url: continueUrl });
      } catch (err) {
        if ((err as { code?: string })?.code !== "auth/unauthorized-continue-uri") throw err;
        await sendPasswordResetEmail(auth, email);
      }
      setSent(true);
    } catch (err) {
      const errCode = (err as { code?: string })?.code;
      if (errCode && ACCOUNT_ERRORS.includes(errCode)) {
        setSent(true);
        return;
      }
      console.error("Password reset error:", err);
      setError(getAuthErrorMessage(err, "Failed to send reset email. Please try again."));
    }
  };

  return (
    <div data-testid="reset-password-page" className="flex flex-col items-center justify-center min-h-[70vh] px-4 py-8 w-full">
      <h1 className="text-2xl font-bold mb-6">Reset Password</h1>

      {/* Always mounted: screen readers skip a status that appears with its text. */}
      <div role="status" className="w-full max-w-sm text-center">
        {sent && (
          <div className="space-y-2">
            <p>If an account uses this email, we sent a reset link.</p>
            <p className="text-sm text-gray-600">Check your inbox and spam folder.</p>
          </div>
        )}
      </div>

      {!sent && (
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            aria-describedby={error ? "reset-error" : undefined}
            className="w-full max-w-sm space-y-4 text-left"
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      readOnly={isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && (
              <p id="reset-error" role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send reset link"}
            </Button>
          </form>
        </Form>
      )}

      <p className="mt-6 text-sm">
        <Link to={`/login${location.search}`} className="text-emerald-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
