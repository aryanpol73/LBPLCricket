import { setSeasonYear } from "./config/season";

/**
 * The only thing added to the Season 3 (2026) view: a small button back to Season 4.
 * Styled inline so it needs nothing from, and changes nothing in, the Season 3 styles.
 */
const BackToSeason4 = () => {
  if (window.location.pathname.startsWith("/widget")) return null;
  return (
    <button
      type="button"
      onClick={() => setSeasonYear(2027, "/")}
      style={{
        position: "fixed",
        right: 12,
        bottom: "calc(104px + env(safe-area-inset-bottom, 0px))",
        zIndex: 45,
        minHeight: 44,
        padding: "0 18px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.35)",
        background: "#0D0B2A",
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: 700,
        boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
      }}
    >
      Go to Season 4
    </button>
  );
};

export default BackToSeason4;
