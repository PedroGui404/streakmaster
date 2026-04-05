import type { FC } from "react";
import Svg, { Path } from "react-native-svg";

/** Props alinhadas ao uso anterior (lucide-react-native). */
export type GamificationIconProps = {
  size?: number;
  color?: string;
  strokeWidth?: number;
  fill?: string;
};

const STAR_PATH =
  "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

const FLAME_PATH =
  "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4";

function resolveFill(fill: string | undefined): string {
  if (!fill || fill === "transparent" || fill === "none") {
    return "none";
  }
  return fill;
}

export const GamificationStarIcon: FC<GamificationIconProps> = ({
  size = 24,
  color = "#000",
  strokeWidth = 2,
  fill = "none",
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d={STAR_PATH}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={resolveFill(fill)}
    />
  </Svg>
);

export const GamificationFlameIcon: FC<GamificationIconProps> = ({
  size = 24,
  color = "#000",
  strokeWidth = 2,
  fill = "none",
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d={FLAME_PATH}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={resolveFill(fill)}
    />
  </Svg>
);
