import { useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { whatsappLink } from "@/season4/lib/shareCard";
import { scorecardBlob, type ScorecardPicture } from "@/season4/lib/scorecardPicture";
import { cn } from "@/lib/utils";

const button =
  "flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60";

/**
 * "Save full scorecard": WhatsApp sends the full scorecard picture (on phones that can share
 * pictures; elsewhere it sends the score as text), and Download saves the picture.
 */
export const ScorecardSave = ({
  picture,
  fileName,
  text,
  className,
}: {
  /** Built when a button is pressed, so it always has the latest score */
  picture: () => ScorecardPicture;
  fileName: string;
  /** Text for WhatsApp when the phone can't share a picture */
  text: string;
  className?: string;
}) => {
  const [busy, setBusy] = useState<null | "share" | "save">(null);

  const makeFile = async () => {
    const blob = await scorecardBlob(picture());
    return { blob, file: new File([blob], fileName, { type: "image/png" }) };
  };

  const download = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const share = async () => {
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    const wa = whatsappLink(`${text}\n\nFull scorecard: https://lbplofficial.com`);
    // Without picture sharing, open WhatsApp at once (a later window.open can be blocked)
    const phone = /android|iphone|ipad/i.test(navigator.userAgent);
    if (!phone || !nav.canShare) {
      window.open(wa, "_blank", "noopener,noreferrer");
      return;
    }
    setBusy("share");
    try {
      const { file } = await makeFile();
      if (nav.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else window.open(wa, "_blank", "noopener,noreferrer");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Couldn't share the scorecard. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy("save");
    try {
      const { blob } = await makeFile();
      download(blob);
      toast.success("Scorecard saved to your downloads");
    } catch {
      toast.error("Couldn't make the picture. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn("flex gap-2", className)}>
      <button type="button" onClick={share} disabled={!!busy} className={cn(button, "bg-[#1FA855] text-white hover:bg-[#1b9a4d]")}>
        <MessageCircle size={22} aria-hidden="true" /> {busy === "share" ? "Making…" : "WhatsApp"}
      </button>
      <button type="button" onClick={save} disabled={!!busy} className={cn(button, "border border-white/25 bg-white/10 text-white hover:bg-white/15")}>
        <Download size={22} aria-hidden="true" /> {busy === "save" ? "Making…" : "Download"}
      </button>
    </div>
  );
};
