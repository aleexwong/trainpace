import { Button } from "@/components/ui/button";

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
}

/** Shown in place of a dashboard list that could not be loaded. */
export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className="text-center py-12">
      <p className="text-gray-800 mb-4">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
