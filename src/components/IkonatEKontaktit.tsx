import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

type Props = {
  madhesia?: number;
  ngjyra: string;
};

// Ikonat e kontaktit te Ballina, me vijë, njësoj në iPhone dhe Android: telefoni, logoja e
// Instagram-it dhe gjilpëra e vendit (SF Symbols s'ka logon e Instagram-it).
const VIJA = 1.9;

export function IkonaETelefonit({ madhesia = 26, ngjyra }: Props) {
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"
        stroke={ngjyra}
        strokeWidth={VIJA}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IkonaEInstagramit({ madhesia = 26, ngjyra }: Props) {
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 24 24" fill="none">
      <Rect x={2.5} y={2.5} width={19} height={19} rx={5.5} stroke={ngjyra} strokeWidth={VIJA} />
      <Circle cx={12} cy={12} r={4.2} stroke={ngjyra} strokeWidth={VIJA} />
      <Line x1={17.4} y1={6.6} x2={17.41} y2={6.6} stroke={ngjyra} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}

export function IkonaEVendit({ madhesia = 26, ngjyra }: Props) {
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"
        stroke={ngjyra}
        strokeWidth={VIJA}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={10} r={3} stroke={ngjyra} strokeWidth={VIJA} />
    </Svg>
  );
}
