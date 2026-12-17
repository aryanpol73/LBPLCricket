import { OwnerBadge } from "@/season4/components/s4/OwnerBadge";
import { APP_VERSION } from "@/season4/lib/owner";


const Footer = () => {
  return (
    <>
      {/* Spacer to prevent content from being hidden behind fixed footer */}
      <div className="h-14" />
      <footer className="fixed bottom-0 left-0 right-0 z-40 py-3 border-t border-border/30 bg-background/95 backdrop-blur-md">
        <div className="container mx-auto px-4">
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm font-medium tracking-wide text-s4-lilac/80">
            Designed & Developed by
            <span className="s4-credit-name font-bold">Aryan Pol</span>
            <OwnerBadge />
            <span className="rounded-full border border-s4-violet/50 bg-s4-violet/20 px-2 py-0.5 text-[11px] font-bold text-s4-lilac">v{APP_VERSION}</span>
          </p>
        </div>
      </footer>
    </>
  );
};

export default Footer;

