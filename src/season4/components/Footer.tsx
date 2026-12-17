import { APP_VERSION } from "@/season4/lib/owner";


const Footer = () => {
  return (
    <>
      {/* Spacer to prevent content from being hidden behind fixed footer */}
      <div className="h-14" />
      <footer className="s4-credit-bar fixed bottom-0 left-0 right-0 z-40 py-3">
        <div className="container mx-auto px-4">
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm font-medium tracking-wide text-white/85">
            Designed & Developed by
            <span className="s4-credit-name font-bold">Aryan Pol</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white">v{APP_VERSION}</span>
          </p>
        </div>
      </footer>
    </>
  );
};

export default Footer;

