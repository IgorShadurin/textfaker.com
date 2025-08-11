import { Zap } from "lucide-react";
import { PRICING_DISPLAY } from "@/lib/pricing-constants";
import { cn } from "@/lib/utils";

interface DiscountBadgeProps {
  /** Additional CSS classes */
  className?: string;
  /** Size variant of the badge */
  size?: "sm" | "md" | "lg";
  /** Whether to show the lightning icon */
  showIcon?: boolean;
}

/**
 * Reusable discount badge component showing the current discount percentage
 * @param className - Additional CSS classes to apply
 * @param size - Size variant (sm, md, lg)
 * @param showIcon - Whether to show the lightning bolt icon
 */
export function DiscountBadge({
  className,
  size = "md",
  showIcon = true,
}: DiscountBadgeProps) {
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-xs px-2 py-1",
    lg: "text-sm px-3 py-1.5",
  };

  const iconSizes = {
    sm: "h-2.5 w-2.5",
    md: "h-3 w-3",
    lg: "h-4 w-4",
  };

  return (
    <div
      className={cn(
        "bg-green-500 text-white font-bold rounded-full flex items-center gap-1",
        sizeClasses[size],
        className,
      )}
    >
      {showIcon && <Zap className={iconSizes[size]} />}
      {PRICING_DISPLAY.DISCOUNT_DISPLAY} OFF
    </div>
  );
}
