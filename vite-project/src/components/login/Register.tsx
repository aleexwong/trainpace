"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { LoginButton } from "@/features/auth/LoginButton";
import { isValidRedirect } from "@/lib/utils";
import { AuthDivider } from "@/features/auth/AuthDivider";
import {
  getAuthErrorMessage,
  INVALID_EMAIL_MESSAGE,
  MIN_PASSWORD_LENGTH,
} from "@/features/auth/authErrors";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const registerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email(INVALID_EMAIL_MESSAGE),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
});

export default function Register() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  // Stays true during the short wait before the redirect.
  const [created, setCreated] = useState(false);

  const passwordMeetsMinimum = form.watch("password").length >= MIN_PASSWORD_LENGTH;

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      const { name, email, password } = data;

      const userCred = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      setCreated(true);
      await updateProfile(userCred.user, { displayName: name });

      toast({
        title: "account created 🎉",
        description: `welcome, ${name}! you're all set.`,
        variant: "default",
      });

      // Handle redirect after registration (validate to prevent open redirects)
      const returnTo = searchParams.get("returnTo");

      setTimeout(() => {
        if (returnTo && isValidRedirect(returnTo)) {
          navigate(returnTo);
        } else {
          // First-run: send new accounts to goal onboarding
          navigate("/onboarding");
        }
      }, 1500);
    } catch (err) {
      console.error("Registration error:", err);
      
      toast({
        title: "registration failed",
        description: getAuthErrorMessage(err, "Registration failed. Please try again."),
        variant: "destructive",
      });
    }
  };

  return (
    <div data-testid="register-page" className="flex flex-col items-center justify-center min-h-[70vh] px-4 py-8 w-full">
      <h1 className="text-2xl font-bold mb-4">Create an Account</h1>
      <p className="text-gray-600 mb-6">
        Sign up to save your fuel plans and track your routes.
      </p>

      {/* Google Sign In Button */}
      <div className="w-full max-w-sm mb-6">
        <LoginButton />
      </div>

      <AuthDivider />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="w-full max-w-sm space-y-4 text-left"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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
                  <Input type="password" autoComplete="new-password" placeholder="••••••••" {...field} />
                </FormControl>
                <FormDescription
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                    passwordMeetsMinimum
                      ? "border-green-600 bg-green-50 text-green-800"
                      : "border-border bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <span aria-hidden="true" className="text-base leading-none">
                    {passwordMeetsMinimum ? "✓" : "○"}
                  </span>
                  <span>
                    At least {MIN_PASSWORD_LENGTH} characters
                    <span className="sr-only">
                      {passwordMeetsMinimum ? " — requirement met" : " — requirement not met"}
                    </span>
                  </span>
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" data-testid="register-submit" className="w-full" disabled={form.formState.isSubmitting || created}>
            Create account
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-sm text-gray-600">
        Already have an account?{" "}
        <Link to={`/login${location.search}`} className="text-emerald-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
