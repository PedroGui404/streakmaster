import Svg, { Circle, Line, Path } from "react-native-svg";

type IconProps = {
  size?: number;
};

export function CheckStatusIcon({ size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="11" fill="#E8F7EE" />
      <Path
        d="M7.8 12.3L10.6 15.1L16.3 9.4"
        stroke="#14A44D"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FailStatusIcon({ size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="11" fill="#FDECEC" />
      <Line
        x1="8"
        y1="8"
        x2="16"
        y2="16"
        stroke="#D93025"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <Line
        x1="16"
        y1="8"
        x2="8"
        y2="16"
        stroke="#D93025"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </Svg>
  );
}
