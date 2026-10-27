import type { CSSProperties } from "react";
import { Fish, Dumbbell, Utensils, Camera, Gamepad2, Palette, Music, BookOpen, Dog, Plane, Wallet, Sparkles, Leaf, Car, Baby, Laptop, Shirt, Hammer, Heart, Mic, Play } from "lucide-react";
import { resolvePreview } from "@/lib/report-contract";

export const previewIconMap = {
  fish: Fish, dumbbell: Dumbbell, utensils: Utensils, camera: Camera,
  gamepad: Gamepad2, palette: Palette, music: Music, book: BookOpen,
  dog: Dog, plane: Plane, wallet: Wallet, sparkles: Sparkles,
  leaf: Leaf, car: Car, baby: Baby, laptop: Laptop, shirt: Shirt,
  hammer: Hammer, heart: Heart, mic: Mic,
};

export function getPreviewIcon(name: string) {
  return Object.prototype.hasOwnProperty.call(previewIconMap, name)
    ? previewIconMap[name as keyof typeof previewIconMap]
    : Sparkles;
}

type Props = {
  name: string;
  preview?: unknown;
  bestPlatforms: string[];
  firstVideos: { hook: string; idea: string }[];
  postingPlan: string;
};

export function NichePreview({ name, preview, bestPlatforms, firstVideos, postingPlan }: Props) {
  const data = resolvePreview(preview, name);
  const Icon = getPreviewIcon(data.icon);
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
              <div key={index} className="niche-preview-tile flex min-h-0 items-center gap-2 overflow-hidden rounded-md px-2 py-1.5">
                <Play className="size-3 shrink-0" />
                <span className="line-clamp-3 min-w-0 break-words text-[10px] font-bold leading-[1.3]">{video.hook}</span>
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