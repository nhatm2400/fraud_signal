import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// The Taste kit owns entrances and pointer feedback; React owns interactive state.
export function MotionLayer() {
  const { pathname } = useLocation();
  useEffect(() => {
    document
      .querySelectorAll(".button,.phone-button,.reset-button")
      .forEach((el) => el.classList.add("btn"));
    const script = document.createElement("script");
    script.type = "module";
    script.textContent =
      "import {refresh} from '/taste/motion.js'; import {mount} from '/taste/moments/moments.js'; refresh(); document.querySelectorAll('[data-moment]').forEach(mount);";
    // jsdom does not load public ES modules; browser integration is covered by e2e.
    if (import.meta.env.MODE !== "test") document.body.append(script);
    return () => script.remove();
  }, [pathname]);
  return null;
}
