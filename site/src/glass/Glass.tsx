import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { makeDisplacementMap } from "./displacement";
export function supportsBackdropSvg() {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("-webkit-app-region", "inherit") &&
    !window.matchMedia("(prefers-reduced-transparency: reduce)").matches &&
    !window.matchMedia("(prefers-contrast: more)").matches
  );
}
export function Glass({
  children,
  className = "",
  refract = false,
}: {
  children: ReactNode;
  className?: string;
  refract?: boolean;
}) {
  const id = "glass-" + useId().replace(/:/g, "");
  const [enabled, setEnabled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState("");
  useEffect(() => {
    const queries = [
      "(prefers-reduced-transparency: reduce)",
      "(prefers-contrast: more)",
    ].map((q) => window.matchMedia(q));
    const update = () => setEnabled(refract && supportsBackdropSvg());
    update();
    queries.forEach((q) => q.addEventListener("change", update));
    return () =>
      queries.forEach((q) => q.removeEventListener("change", update));
  }, [refract]);
  useEffect(() => {
    if (!enabled || !ref.current) return;
    const element = ref.current;
    const update = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(width);
      canvas.height = Math.ceil(height);
      const context = canvas.getContext("2d");
      if (!context) return;
      const radius = parseFloat(getComputedStyle(element).borderRadius) || 16;
      context.putImageData(
        makeDisplacementMap(canvas.width, canvas.height, radius, 10),
        0,
        0,
      );
      setMap(canvas.toDataURL());
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled]);
  return (
    <div
      ref={ref}
      className={"glass " + className}
      style={
        enabled && map
          ? { backdropFilter: `url(#${id}) blur(8px) saturate(140%)` }
          : undefined
      }
    >
      {enabled && map && (
        <svg width="0" height="0" aria-hidden="true" className="glass-filter">
          <filter id={id} colorInterpolationFilters="sRGB">
            <feImage
              href={map}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale="8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
