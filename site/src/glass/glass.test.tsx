import { vi } from "vitest";
import { render } from "@testing-library/react";
import { Glass, supportsBackdropSvg } from "./Glass";
afterEach(() => vi.unstubAllGlobals());
test("refraction is disabled for reduced transparency and high contrast", () => {
  vi.stubGlobal("CSS", { supports: () => true });
  for (const preference of ["reduced-transparency", "prefers-contrast"]) {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes(preference),
    }));
    expect(supportsBackdropSvg()).toBe(false);
  }
});
test("non-Chromium never receives SVG backdrop", () => {
  vi.stubGlobal("CSS", { supports: () => false });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const { container } = render(<Glass refract>Readable fallback</Glass>);
  expect(container.querySelector(".glass")).toHaveTextContent(
    "Readable fallback",
  );
  expect(container.querySelector("filter")).toBeNull();
});
