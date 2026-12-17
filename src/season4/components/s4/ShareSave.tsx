import { useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { cardBlob, fileName, whatsappLink, type CardContent } from "@/season4/lib/shareCard";
import { cn } from "@/lib/utils";

const button =
  "flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60";

/**
 * Two big buttons: "Share on WhatsApp" (opens WhatsApp with the text and the app link) and
 * "Save as picture" (a share card in the phone's gallery / downloads).
 */
export const ShareSave = ({ text, card, className }: { text: string; card: CardContent; className?: string }) => {
  const [busy, setBusy] = useState(false);
  const message = `${text}\n\nFull scorecard: https://lbplofficial.com`;

  const save = async () => {
    setBusy(true);
    try {
      const blob = await cardBlob(card);
      const name = fileName(card.title);
      const file = new File([blob], name, { type: "image/png" });
      // Phones that can share pictures show "Save image" / WhatsApp / etc. in their share menu
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
        try {
          await navigator.share({ files: [file], title: card.title });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast.success("Picture saved to your downloads");
    } catch {
      toast.error("Couldn't make the picture. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("flex gap-2", className)}>
      <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className={cn(button, "bg-[#1FA855] text-white hover:bg-[#1b9a4d]")}>
        <MessageCircle size={22} aria-hidden="true" /> WhatsApp
      </a>
      <button type="button" onClick={save} disabled={busy} className={cn(button, "border border-white/25 bg-white/10 text-white hover:bg-white/15")}>
        <Download size={22} aria-hidden="true" /> {busy ? "Making…" : "Save picture"}
      </button>
    </div>
  );
};
