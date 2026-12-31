import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Facebook, Twitter } from "lucide-react";
import { cn } from "@/lib/utils";
import { readSavedBasePace } from "@/lib/basePace";

interface ShareLinkBoxProps {
  /** Pretty path segment, e.g. "boston-marathon-a3f9c". Preferred. */
  path?: string;
  /** Legacy fallback: raw Firestore doc id. */
  docId?: string;
  className?: string;
}

export function ShareLinkBox({ path, docId, className }: ShareLinkBoxProps) {
  const { toast } = useToast();
  const segment = path || docId || "";
  // Carry the sender's base pace (saved by RouteDashboard) so the link opens
  // with the same time estimates instead of resetting to 5:00/km.
  const pace = readSavedBasePace();
  const paceQuery = pace !== null && pace !== 5 ? `?pace=${pace}` : "";
  const shareUrl = `https://trainpace.com/elevationfinder/${segment}${paceQuery}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link copied!",
        description: "Share link has been copied to your clipboard.",
      });
    } catch (err) {
      console.error("Failed to copy: ", err);
      toast({
        title: "Copy failed",
        description: "There was a problem copying the link.",
        variant: "destructive",
      });
    }
  };

  const shareLinks = [
    {
      name: "Twitter",
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(
        shareUrl
      )}&text=${encodeURIComponent(
        "Check out this elevation profile on TrainPace!"
      )}`,
      icon: Twitter,
      className: "hover:bg-emerald-50 hover:text-emerald-600",
    },
    {
      name: "Facebook",
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        shareUrl
      )}`,
      icon: Facebook,
      className: "hover:bg-emerald-50 hover:text-emerald-600",
    },
  ];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2 mb-3">
        <Input
          type="text"
          value={shareUrl}
          readOnly
          aria-label="Share link"
          className="flex-1 text-sm bg-white overflow-x-auto whitespace-nowrap"
        />
        <Button onClick={handleCopy} size="sm" className="shrink-0" aria-label="Copy link">
          <Copy className="h-4 w-4 sm:mr-1" aria-hidden="true" />
          <span className="hidden sm:inline">Copy</span>
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {shareLinks.map((link) => {
          const IconComponent = link.icon;
          return (
            <Button
              key={link.name}
              asChild
              variant="ghost"
              size="sm"
              className={cn("p-2", link.className)}
            >
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share on ${link.name}`}
              >
                <IconComponent className="h-4 w-4" />
              </a>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
