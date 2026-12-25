import { useState, useEffect } from "react";
import { useAuth } from "@/features/auth/AuthContext";
import { LoginButton } from "@/features/auth/LoginButton";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { isValidRedirect } from "@/lib/utils";

// Security-conscious error messages that don't reveal account existence
const getLoginErrorMessage = (code: string): string => {
  switch (code) {
    // Group these together to prevent account enumeration
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/invalid-email":
      return "Invalid email or password. Please try again.";
    
    case "auth/user-disabled":
      return "This account has been disabled. Contact support for help.";
    
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    
    case "auth/too-many-requests":
      return "Too many failed attempts. Please try again later or reset your password.";
    
    default:
      return "Unable to sign in. Please try again.";
  }
};

export default function Login() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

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

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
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
      const errCode = (err as { code?: string })?.code;
      console.error("Login error:", errCode || err);

      const errorMessage = errCode
        ? getLoginErrorMessage(errCode)
        : "Unable to sign in. Please try again.";
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading state while auth is being determined
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div data-testid="login-page" className="flex flex-col items-center justify-center min-h-[70vh] py-10 text-center w-full px-4">
      <h1 className="text-2xl font-bold mb-4">Welcome back</h1>
      <p className="text-gray-600 mb-6">
        Sign in with Google or email to get started.
      </p>

      <div className="w-full max-w-xs flex flex-col items-center gap-4">
        {/* Google Login - moved to top */}
        <LoginButton />

        <div className="flex items-center w-full my-2">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="px-4 text-sm text-gray-500">or</span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        <form onSubmit={handleEmailLogin} className="w-full space-y-3">
          <label htmlFor="login-email" className="block text-left text-sm font-medium text-gray-700 -mb-2">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            data-testid="login-email"
            className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
          <label htmlFor="login-password" className="block text-left text-sm font-medium text-gray-700 -mb-2">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            data-testid="login-password"
            className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
          {error && <p data-testid="login-error" className="text-red-500 text-sm text-left">{error}</p>}
          <button
            type="submit"
            data-testid="login-submit"
            className="w-full bg-emerald-700 text-white py-2 rounded hover:bg-emerald-800 disabled:opacity-50 transition-colors"
            disabled={isLoading}
          >
            {isLoading ? "Signing in..." : "Sign in with Email"}
          </button>
        </form>

        <Link
          to={`/reset-password${location.search}`}
          className="text-sm text-emerald-700 hover:underline"
        >
          Forgot password?
        </Link>

        <Link to={`/register${location.search}`} className="text-emerald-700 hover:underline">
          Register here
        </Link>
      </div>
    </div>
  );
}
