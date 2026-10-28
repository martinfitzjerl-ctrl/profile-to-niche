import { useId } from "react";

export function DevelopingSamMark({ size = 32 }: { size?: 32 | 64 }) {
  const id = useId().replace(/:/g, "");
  return <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="DevelopingSam LLC" className="shrink-0">
    <defs>
      <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--brand-teal)" /><stop offset="1" stopColor="var(--brand-violet)" /></linearGradient>
      <linearGradient id={`${id}-person`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--brand-orange)" /><stop offset="1" stopColor="var(--brand-magenta)" /></linearGradient>
    </defs>
    <rect width="64" height="64" rx="12" fill="var(--brand-purple)" />
    <path d="M16 9h32a7 7 0 0 1 7 7v27a7 7 0 0 1-7 7H29L17 57v-7h-1a7 7 0 0 1-7-7V16a7 7 0 0 1 7-7Z" fill="none" stroke={`url(#${id}-frame)`} strokeWidth="3" />
    <g fill={`url(#${id}-person)`}><circle cx="32" cy="24" r="7" /><path d="M19 43v-2a13 13 0 0 1 26 0v2Z" /></g>
  </svg>;
}