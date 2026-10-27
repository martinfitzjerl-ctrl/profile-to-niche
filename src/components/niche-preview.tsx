import type { CSSProperties } from "react";
import { Play } from "lucide-react";
import { resolvePreview } from "@/lib/report-contract";
import { getPreviewIcon } from "./niche-illustration";
export { getPreviewIcon, previewIconMap } from "./niche-illustration";

type Props = {
  name: string;
  preview?: unknown;
  bestPlatforms: string[];
  firstVideos: { hook: string; idea: string }[];
  postingPlan: string;
};

export function NichePreview({ name, preview, bestPlatforms, firstVideos, postingPlan }: Props) {
  const data = resolvePreview(preview, name);
  const Icon = getPreviewIcon(data.primaryIcon);
  return (
    <div className="niche-preview" role="img" aria-label={`Preview of a ${name} channel: 3 starter videos`}
      style={{ "--preview-hue": data.accentHue } as CSSProperties}>
      <div aria-hidden="true">
        <div className="niche-preview-phone">
          <div className="flex min-w-0 flex-col items-center gap-1">
            <span className="niche-preview-avatar flex size-9 shrink-0 items-center justify-center rounded-full"><Icon className="size-5" /></span>
            <span className="max-w-full truncate text-[10px] font-bold">@{data.handle}</span>
            <span className="max-w-full truncate text-[9px] text-muted-foreground">{bestPlatforms[0] || ""}</span>
          </div>
          <div className="grid min-h-0 grid-rows-3 gap-1.5">
            {firstVideos.slice(0, 3).map((video, index) => (
              <div key={index} className="niche-preview-tile relative flex min-h-0 items-center gap-2 overflow-hidden rounded-md px-2 py-1.5">
                <Icon className="absolute right-1 size-12 opacity-10" />
                <Play className="relative size-3 shrink-0" />
                <span className="relative line-clamp-3 min-w-0 break-words text-[10px] font-bold leading-[1.3]">{video.hook}</span>
              </div>
            ))}
          </div>
          <p className="truncate text-[9px] text-muted-foreground" title={postingPlan}>{postingPlan}</p>
        </div>
        <p className="mt-2 text-center text-[10px] leading-relaxed text-muted-foreground">Illustration — what your page could look like</p>
      </div>
    </div>
  );
}