import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/features/auth/AuthContext";
import { LoginButton } from "@/features/auth/LoginButton";
import { AuthDivider } from "@/features/auth/AuthDivider";
import {
  EXISTING_EMAIL_PATTERN,
  getAuthErrorMessage,
  INVALID_EMAIL_MESSAGE,
} from "@/features/auth/authErrors";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { isValidRedirect } from "@/lib/utils";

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

// No minimum length here: it applies to new passwords, not existing ones.
const loginSchema = z.object({
  email: z.string().regex(EXISTING_EMAIL_PATTERN, INVALID_EMAIL_MESSAGE),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { isSubmitting } = form.formState;

  // Redirect authenticated users away from login page
  useEffect(() => {
    if (user) {
      const returnTo = searchParams.get("returnTo");
      if (returnTo && isValidRedirect(returnTo)) {
        navigate(returnTo, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [user, navigate, searchParams]);

  const onSubmit = async ({ email, password }: z.infer<typeof loginSchema>) => {
    setError("");

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      toast({
        title: "Signed in",
        description: `Welcome back, ${
          result.user.displayName || result.user.email || "runner"
        }!`,
      });
      // Don't manually navigate here - let the useEffect handle it
    } catch (err) {
      console.error("Login error:", (err as { code?: string })?.code || err);
      setError(getAuthErrorMessage(err, "Unable to sign in. Please try again."));
    }
  };

  // Show loading state while auth is being determined
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div data-testid="login-page" className="flex flex-col items-center justify-center min-h-[70vh] px-4 py-8 w-full">
      <h1 className="text-2xl font-bold mb-6">Welcome back</h1>

      <div className="w-full max-w-sm mb-6">
        <LoginButton />
      </div>

      <AuthDivider />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          aria-describedby={error ? "login-error" : undefined}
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
                    data-testid="login-email"
                    placeholder="you@example.com"
                    readOnly={isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    data-testid="login-password"
                    placeholder="••••••••"
                    readOnly={isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
                <div className="text-right">
                  <Link
                    to={`/reset-password${location.search}`}
                    className="text-sm text-emerald-700 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </FormItem>
            )}
          />

          {error && (
            <p id="login-error" role="alert" data-testid="login-error" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" data-testid="login-submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in with Email"}
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-sm text-gray-600">
        Don&apos;t have an account?{" "}
        <Link to={`/register${location.search}`} className="text-emerald-700 hover:underline">
          Register here
        </Link>
      </p>
    </div>
  );
}
