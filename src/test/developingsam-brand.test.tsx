import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { DevelopingSamBrand, MODAL_DISMISSED_KEY, SYSTEM_URL } from "@/components/developingsam-brand";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
const mount = (resultsReady = true) => render(<DevelopingSamBrand resultsReady={resultsReady}><main>Report</main></DevelopingSamBrand>);

describe("DevelopingSam promotion", () => {
  it("waits two seconds after results and remembers dismissal across mounts", () => {
    const first = mount(false);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    first.rerender(<DevelopingSamBrand resultsReady={true}><main>Report</main></DevelopingSamBrand>);
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Maybe later" }));
    expect(localStorage.getItem(MODAL_DISMISSED_KEY)).toBe("true");
    first.unmount(); mount();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("reopens from the header after dismissal and links to the System", () => {
    localStorage.setItem(MODAL_DISMISSED_KEY, "true");
    mount(false);
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: "Built by DevelopingSam" }));
    const link = within(screen.getByRole("dialog")).getByRole("link", { name: "Get the System" });
    expect(link).toHaveAttribute("href", "https://developingsamllc.com/premium-content-creator-system");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
    expect(SYSTEM_URL).toBe(link.getAttribute("href"));
  });
  it("persists dismissal through the close X", () => {
    mount(); act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(localStorage.getItem(MODAL_DISMISSED_KEY)).toBe("true");
  });
  it("still opens and closes when browser storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    mount(); act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(screen.getByRole("button", { name: "Maybe later" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("defines orange and navy primary button contrast tokens", () => {
    const css = readFileSync("src/styles.css", "utf8");
    expect(css).toContain("--cta: var(--brand-orange)");
    expect(css).toContain("--cta-foreground: var(--brand-navy)");
    const luminance = (rgb: number[]) => rgb.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
    expect((luminance([255, 142, 16]) + 0.05) / (luminance([20, 58, 131]) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});