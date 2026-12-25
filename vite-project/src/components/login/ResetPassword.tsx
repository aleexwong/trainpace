import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";

// Helper to get friendly error messages
const getResetErrorMessage = (code: string): string => {
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-not-found":
      return "No account found with this email.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many requests. Please wait a moment and try again.";
    default:
      return "Failed to send reset email. Please try again.";
  }
};

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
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
      console.error("Password reset error:", err);
      
      const errCode = (err as { code?: string })?.code;
      const errorMessage = errCode 
        ? getResetErrorMessage(errCode)
        : "Something went wrong. Please try again.";
      
      setError(errorMessage);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] py-10 px-4 text-center">
      <h1 className="text-2xl font-bold mb-4">Reset Password</h1>

      {sent ? (
        <div className="space-y-3">
          <p className="text-green-600">
            ✅ Password reset email sent!
          </p>
          <p className="text-sm text-gray-600">
            Check your inbox and spam folder for the reset link.
          </p>
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-6">
            Enter your email to receive reset instructions.
          </p>

          <form onSubmit={handleReset} className="w-full max-w-xs space-y-3">
            <input
              type="email"
              placeholder="Email"
              className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && (
              <p className="text-red-500 text-sm text-left">{error}</p>
            )}
            <button
              type="submit"
              className="w-full bg-emerald-500 text-white py-2 rounded hover:bg-emerald-600 transition-colors"
            >
              Send Reset Email
            </button>
          </form>
        </>
      )}
    </div>
  );
}
