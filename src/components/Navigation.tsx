import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import lbplLogo from "@/assets/lbpl-logo-new.jpg";

const navLinks = [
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

export const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavClick = (href: string) => {
    setIsOpen(false);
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
                className="w-72 bg-s4-ground border-r border-secondary/20"
              >
                <div className="flex flex-col h-full">
                  <div className="flex flex-col gap-2 mt-8 flex-1">
                    {navLinks.map((link) => (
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
                    <p className="text-center text-sm text-white/70">
                      Designed & Developed by{" "}
                      <span className="text-secondary font-medium">Aryan Pol</span>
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
                alt="LBPL Logo" 
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover border-2 border-secondary/50"
              />
              <div className="flex flex-col items-center text-center">
                <span className="text-lg md:text-xl font-bold text-white group-hover:text-secondary transition-colors leading-tight">
                  LBPL
                </span>
                <span className="text-xs text-secondary font-medium leading-tight">
                  Season 3 • 2026
                </span>
              </div>
            </button>
          </div>

          {/* Right Side - live season tag (Season 4 is dark only, so no theme toggle) */}
          <div className="flex items-center gap-2">
            <span className="s4-tag hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-aurora" aria-hidden="true" />
              Official App
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
};
