/** Separates Google sign-in from the email form. */
export function AuthDivider() {
  return (
    <div className="flex items-center w-full max-w-sm mb-6 text-sm text-gray-500">
      <div className="flex-1 border-t border-gray-300" />
      <span className="px-2">Or continue with email</span>
      <div className="flex-1 border-t border-gray-300" />
    </div>
  );
}
