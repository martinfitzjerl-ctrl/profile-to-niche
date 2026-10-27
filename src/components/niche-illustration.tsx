import type { CSSProperties } from "react";
import { Camera, Aperture, Video, Film, Clapperboard, Mic, Headphones, Music, Guitar, Palette, Brush, PenTool, BookOpen, GraduationCap, Brain, Laptop, Code, Cpu, Smartphone, Gamepad, Dumbbell, Bike, Footprints, Trophy, HeartPulse, Apple, Salad, ChefHat, Utensils, Coffee, Cake, Fish, Dog, Cat, PawPrint, Leaf, Flower, Trees, Mountain, Tent, Plane, MapPin, Globe, Car, Wrench, Hammer, Home, Sofa, Baby, Shirt, Scissors, Gem, Sparkles, Wallet, PiggyBank, TrendingUp, Briefcase, Megaphone, Church, Sun, Waves, Anchor } from "lucide-react";
import { resolvePreview, type NichePreviewData } from "@/lib/report-contract";

export const previewIconMap = {
  camera: Camera, aperture: Aperture, video: Video, film: Film, clapperboard: Clapperboard,
  mic: Mic, headphones: Headphones, music: Music, guitar: Guitar, palette: Palette,
  brush: Brush, "pen-tool": PenTool, "book-open": BookOpen, "graduation-cap": GraduationCap,
  brain: Brain, laptop: Laptop, code: Code, cpu: Cpu, smartphone: Smartphone, gamepad: Gamepad,
  dumbbell: Dumbbell, bike: Bike, footprints: Footprints, trophy: Trophy, "heart-pulse": HeartPulse,
  apple: Apple, salad: Salad, "chef-hat": ChefHat, utensils: Utensils, coffee: Coffee, cake: Cake,
  fish: Fish, dog: Dog, cat: Cat, "paw-print": PawPrint, leaf: Leaf, flower: Flower, trees: Trees,
  mountain: Mountain, tent: Tent, plane: Plane, "map-pin": MapPin, globe: Globe, car: Car,
  wrench: Wrench, hammer: Hammer, home: Home, sofa: Sofa, baby: Baby, shirt: Shirt,
  scissors: Scissors, gem: Gem, sparkles: Sparkles, wallet: Wallet, "piggy-bank": PiggyBank,
  "trending-up": TrendingUp, briefcase: Briefcase, megaphone: Megaphone, church: Church,
  sun: Sun, waves: Waves, anchor: Anchor,
} satisfies Record<NichePreviewData["primaryIcon"], typeof Sparkles>;

export function getPreviewIcon(name: string) {
  return Object.prototype.hasOwnProperty.call(previewIconMap, name)
    ? previewIconMap[name as keyof typeof previewIconMap] : Sparkles;
}

export function NicheIllustration({ name, tagline, preview }: { name: string; tagline: string; preview?: unknown }) {
  const data = resolvePreview(preview, name);
  const Primary = getPreviewIcon(data.primaryIcon);
  const Secondary = getPreviewIcon(data.secondaryIcon);
  return (
    <div className="niche-illustration" role="img"
      aria-label={`Illustration: ${data.primaryIcon} and ${data.secondaryIcon} for ${name}`}
      style={{ "--preview-hue": data.accentHue } as CSSProperties}>
      <div className="niche-illustration-inner" aria-hidden="true">
        <div className="niche-illustration-subject">
          <span className="niche-illustration-plate"><Primary size={72} strokeWidth={1.7} /></span>
          <span className="niche-illustration-badge"><Secondary size={32} strokeWidth={2} /></span>
        </div>
        <div className="niche-illustration-copy min-w-0">
          <p className="line-clamp-2 break-words text-lg font-bold leading-tight">{name}</p>
          <p className="mt-1 line-clamp-2 break-words text-sm leading-snug">{tagline}</p>
        </div>
        <span className="niche-illustration-dot niche-illustration-dot-one" />
        <span className="niche-illustration-dot niche-illustration-dot-two" />
        <span className="niche-illustration-dot niche-illustration-dot-three" />
      </div>
    </div>
  );
}