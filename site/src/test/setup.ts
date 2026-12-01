import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
HTMLElement.prototype.scrollTo = function () {};
afterEach(cleanup);
