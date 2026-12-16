import "./index.css";

// Season 4 fonts and browser bar colour. Set here so index.html stays as it was for Season 3.
const addLink = (rel: string, href: string, crossOrigin?: string) => {
  const link = document.createElement("link");
  link.rel = rel;
  link.href = href;
  if (crossOrigin !== undefined) link.crossOrigin = crossOrigin;
  document.head.appendChild(link);
};
addLink("preconnect", "https://fonts.gstatic.com", "");
addLink(
  "stylesheet",
  "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
);
document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", "#0D0B2A"));

export { default } from "./App";
