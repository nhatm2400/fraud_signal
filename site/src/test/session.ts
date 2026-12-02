import { act } from "@testing-library/react";
import { vi } from "vitest";
import { login, logout } from "../demo/live";

type Routes = Record<string, unknown>;

/** Giả máy chủ: trả JSON theo đuôi đường dẫn; đường dẫn lạ trả []. */
export function stubApi(routes: Routes = {}) {
  const all: Routes = { "/api/login": { user: "an", token: "tok" }, ...routes };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = Object.keys(all).find((k) => url.endsWith(k));
      return new Response(JSON.stringify(key ? all[key] : []), { status: 200 });
    }),
  );
}

export async function signIn(routes?: Routes) {
  stubApi(routes);
  await act(() => login("an", "pw"));
}

export const signOut = () => act(() => logout());

/** jsdom không có matchMedia; khung kính (Glass) cần nó. */
export const stubMatchMedia = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
