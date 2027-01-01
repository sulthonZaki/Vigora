import Svg, { Circle, Path } from "react-native-svg";
import { useColors } from "../../theme/tokens";

const regions: Record<string, string> = {
  Dada: "M28 30H52V39H28Z",
  Punggung: "M29 30H51L47 52H33Z",
  Bahu: "M23 29H31V36H23Z M49 29H57V36H49Z",
  Bisep: "M24 37L21 46 M56 37L59 46",
  Trisep: "M23 37L20 46 M57 37L60 46",
  "Lengan bawah": "M19 50L15 62 M61 50L65 62",
  "Otot inti": "M34 43H46V56H34Z",
  Bokong: "M30 58H50V67H30Z",
  "Paha depan": "M33 69L31 86 M47 69L49 86",
  "Paha belakang": "M33 69L31 86 M47 69L49 86",
  Betis: "M31 93L29 108 M49 93L51 108",
};
export function MuscleMap({ muscle }: { muscle: string }) {
  const c = useColors();
  return (
    <Svg
      width={76}
      height={112}
      viewBox="0 0 80 120"
      accessible
      accessibilityLabel={"Otot utama " + muscle}
    >
      <Circle cx="40" cy="14" r="9" fill={c.border} />
      <Path
        d="M40 23V29 M15 63L26 32H54L65 63 M34 61L29 111 M46 61L51 111"
        stroke={c.border}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path d="M25 29H55L49 52L52 67H28L31 52Z" fill={c.border} />
      <Path
        d={regions[muscle] ?? ""}
        fill={c.tealText}
        stroke={c.tealText}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
