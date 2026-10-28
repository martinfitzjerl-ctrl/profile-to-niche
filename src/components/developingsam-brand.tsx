import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DevelopingSamMark } from "./developingsam-mark";

export const SYSTEM_URL = "https://developingsamllc.com/premium-content-creator-system";
export const MODAL_DISMISSED_KEY = "developingsam-system-dismissed-v1";

export function DevelopingSamBrand({ resultsReady, children }: { resultsReady: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dismissed = useRef(false);
  const shown = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const headerButton = useRef<HTMLButtonElement>(null);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      dismissed.current = true;
      try { localStorage.setItem(MODAL_DISMISSED_KEY, "true"); } catch { /* Storage may be unavailable. */ }
    }
  }
  function openModal() {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    shown.current = true;
    setOpen(true);
  }
  useEffect(() => {
    try { dismissed.current = localStorage.getItem(MODAL_DISMISSED_KEY) === "true"; } catch { /* Still work without storage. */ }
  }, []);
  useEffect(() => {
    if (!resultsReady || dismissed.current || shown.current) return;
    const timer = window.setTimeout(() => {
      if (dismissed.current || shown.current) return;
      openModal();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [resultsReady]);

  return <>
    <header className="brand-header">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3"><DevelopingSamMark /><div><p className="text-xl font-bold">NicheFinder</p><p className="brand-label text-[10px]">BY DEVELOPINGSAM LLC</p></div></div>
        <Button ref={headerButton} variant="link" className="brand-header-link" onClick={openModal}>Built by DevelopingSam</Button>
      </div>
    </header>
    {children}
    {resultsReady && <a className="brand-cta-bar block px-5 py-5 text-center font-bold" href={SYSTEM_URL} target="_blank" rel="noopener">Templates + scripts | developingsamllc.com</a>}
    <footer className="flex flex-wrap items-center justify-center gap-2 px-5 py-6 text-sm text-muted-foreground">
      <span>NicheFinder by DevelopingSam LLC</span><Button variant="link" onClick={openModal}>Built by DevelopingSam</Button>
    </footer>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="brand-modal gap-0 overflow-hidden bg-card p-0" onCloseAutoFocus={(event) => {
        event.preventDefault();
        const target = returnFocus.current;
        if (target?.isConnected && target !== document.body) target.focus(); else headerButton.current?.focus();
      }}>
        <div className="brand-modal-band flex justify-center px-6 py-7"><DevelopingSamMark size={64} /></div>
        <div className="space-y-5 p-6 sm:p-8">
          <DialogTitle className="text-2xl font-bold leading-tight">Turn your niche into a content system</DialogTitle>
          <DialogDescription className="text-base leading-relaxed">You found your niche. Now get the templates, scripts and weekly plan to post with confidence, built for creators by DevelopingSam.</DialogDescription>
          <ul className="space-y-3 text-sm">{["Hook & script templates for your niche", "Weekly posting planner", "Creator-to-creator coaching tips"].map((item) => <li key={item} className="flex gap-3"><Check className="size-5 shrink-0 text-link" /><span>{item}</span></li>)}</ul>
          <div className="flex flex-col gap-3 sm:flex-row"><Button asChild size="lg" className="shrink-0 sm:flex-1"><a href={SYSTEM_URL} target="_blank" rel="noopener">Get the System</a></Button><Button size="lg" variant="secondary" onClick={() => changeOpen(false)}>Maybe later</Button></div>
          <p className="text-center text-xs text-muted-foreground">developingsamllc.com</p>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}