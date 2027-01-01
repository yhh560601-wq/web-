import {
  Compass,
  Feather,
  Flower2,
  Heart,
  Landmark,
  MoonStar,
  Mountain,
  Send,
  Shield,
  Sparkles,
  Sprout,
  Swords,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  mountain: Mountain,
  sprout: Sprout,
  moon: MoonStar,
  send: Send,
  compass: Compass,
  shield: Shield,
  heart: Heart,
  flower: Flower2,
  swords: Swords,
  landmark: Landmark,
  sparkles: Sparkles,
  feather: Feather,
};

interface ThemeIconProps {
  name: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function ThemeIcon({
  name,
  size = 18,
  strokeWidth = 1.65,
  className,
}: ThemeIconProps) {
  const Icon = iconMap[name] ?? Feather;
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden="true"
    />
  );
}
