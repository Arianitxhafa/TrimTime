import Svg, { Circle, G, Path } from "react-native-svg";

type Props = {
  madhesia?: number;
};

// Tetë dhëmbët e krehrit, majtas shkronjës. E njëjta shenjë si te assets/logo/.
const DHEMBET = Array.from({ length: 8 }, (_, i) => `M86 ${36 + i * 17}H46.5a4.5 4.5 0 0 0 0 9H86z`).join("");
const SHKRONJA_B =
  "M84 36H112a35 35 0 0 1 28.5 55.3A40 40 0 0 1 118 164H84a5 5 0 0 1-5-5V41a5 5 0 0 1 5-5z" +
  "M101 58V84H112a13 13 0 0 0 0-26zM101 106V142H118a18 18 0 0 0 0-36z";

// Logoja e Studio Burimit: shkronja B me krehër, në rreth të zi.
// Unaza e bardhë e mban të dukshme edhe mbi sfondin e zi.
export default function LogoStudio({ madhesia = 88 }: Props) {
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 200 200" accessibilityLabel="Studio Burimi">
      <Circle cx={100} cy={100} r={97} fill="#121212" stroke="#F6F4EF" strokeWidth={4} />
      <G transform="translate(22 22) scale(0.78)">
        <Path d={DHEMBET} fill="#E03A3A" />
        <Path d={SHKRONJA_B} fill="#F6F4EF" fillRule="evenodd" />
      </G>
    </Svg>
  );
}
