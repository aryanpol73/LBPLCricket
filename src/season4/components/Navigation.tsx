import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { Sheet, SheetContent, SheetTrigger } from "@/season4/components/ui/sheet";
import { Button } from "@/season4/components/ui/button";
import season4Logo from "@/season4/assets/lbpl-season4-logo.webp";
import season3Logo from "@/assets/lbpl-logo-new.jpg";
import { ACTIVE_YEAR, SEASON } from "@/season4/config/season";

const lbplLogo = ACTIVE_YEAR === 2026 ? season3Logo : season4Logo;
import { FEATURES } from "@/season4/config/features";
import { isInstalledApp } from "@/season4/lib/installedApp";

const allNavLinks = [
  { href: "#home", label: "Home" },
  { href: "#pointsTable", label: "Points Table" },
  { href: "#results", label: "Match Results" },
  { href: "#playerStats", label: "Player Statistics" },
  { href: "#matches", label: "Matches" },
  { href: "#teams", label: "Teams" },
  { href: "#community", label: "Community" },
  { href: "#sponsors", label: "Sponsors" },
  { href: "#gallery", label: "Gallery" },
];

const HIDDEN: Record<string, boolean> = {
  "#community": !FEATURES.community,
  "#sponsors": !FEATURES.sponsors,
  "#gallery": !FEATURES.gallery,
};
const navLinks = allNavLinks.filter((l) => !HIDDEN[l.href]);

// Pages with no section on Home. The installed app reaches them from More and Settings,
// so its side menu stays as it is; on the website this menu is the way in.
const websiteLinks = [
  { href: "/players", label: "Players" },
  { href: "/awards", label: "Season awards" },
  { href: "/rules", label: "Rules" },
];

export const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const menuLinks = isInstalledApp() ? navLinks : [...navLinks, ...websiteLinks];

  const handleNavClick = (href: string) => {
    setIsOpen(false);
    if (href.startsWith("/")) {
      navigate(href);
      return;
    }
    const targetId = href.replace("#", "");
    
    // If not on homepage, navigate to homepage with hash
    if (location.pathname !== "/") {
      navigate("/" + href);
      return;
    }
    
    // If on homepage, scroll to section
    const element = document.getElementById(targetId);
    if (element) {
      const navHeight = 64;
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition - navHeight,
        behavior: "smooth"
      });
    }
  };

  const handleLogoClick = () => {
    if (location.pathname !== "/") {
      navigate("/");
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <nav 
      className="fixed top-0 left-0 right-0 z-50 bg-s4-ground/85 shadow-lg backdrop-blur-md after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-aurora after:opacity-70"
      style={{ 
        WebkitTransform: 'translateZ(0)',
        transform: 'translateZ(0)',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden'
      }}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left Side - Hamburger Menu + Logo + Text */}
          <div className="flex items-center gap-3">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 rounded-full"
                  aria-label="Open menu"
                >
                  {isOpen ? <X size={24} /> : <Menu size={24} />}
                </Button>
              </SheetTrigger>
              <SheetContent 
                side="left" 
                className="w-72 border-r border-secondary/20 s4-page-glow"
              >
                <div className="flex flex-col h-full">
                  <div className="flex flex-col gap-2 mt-8 flex-1 min-h-0 overflow-y-auto">
                    {menuLinks.map((link) => (
                      <button
                        key={link.href}
                        onClick={() => handleNavClick(link.href)}
                        className="px-4 py-3 rounded-lg font-medium text-white hover:bg-s4-raised hover:text-secondary transition-all duration-300 text-left"
                      >
                        {link.label}
                      </button>
                    ))}
                  </div>
                  <div className="pb-6 pt-4 border-t border-secondary/20">
                    <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-center text-sm font-medium tracking-wide text-s4-lilac/80">
                      Designed & Developed by
                      <span className="s4-credit-name font-bold">Aryan Pol</span>
                    </p>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <button 
              onClick={handleLogoClick}
              className="flex items-center gap-2 group"
            >
              <img 
                src={lbplLogo} 
                alt={`LBPL ${SEASON.label} logo`}
                width={59}
                height={45}
                className="h-11 w-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
              />
              <div className="flex flex-col items-center text-center">
                <span className="text-lg md:text-xl font-bold text-white group-hover:text-secondary transition-colors leading-tight">
                  LBPL
                </span>
                <span className="text-xs text-secondary font-medium leading-tight">
                  {SEASON.label} • {SEASON.year}
                </span>
              </div>
            </button>
          </div>

          {/* Right Side - season switch (2026 = Season 3, 2027 = Season 4) and the official tag */}
          <div className="flex items-center gap-2">
            <span className="s4-tag hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-aurora" aria-hidden="true" />
              Official App
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
};
