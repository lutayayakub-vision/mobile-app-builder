import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useAppColorScheme, useThemeColors } from "@/lib/theme";

/** The soft light behind every screen, which the glass panels blur. Drawn edge to edge, under the content. */
export function Backdrop() {
  const c = useThemeColors();
  const strength = useAppColorScheme() === "dark" ? 0.75 : 0.9;
  const glows = [
    { id: "a", color: c.glowA, cx: "8%", cy: "22%", r: "62%" },
    { id: "b", color: c.glowB, cx: "98%", cy: "48%", r: "58%" },
    { id: "c", color: c.glowC, cx: "22%", cy: "92%", r: "60%" },
  ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}>
      <Svg width="100%" height="100%">
        <Defs>
          {glows.map((g) => (
            <RadialGradient key={g.id} id={`glow-${g.id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={g.color} stopOpacity={strength} />
              <Stop offset="1" stopColor={g.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {glows.map((g) => (
          <Circle key={g.id} cx={g.cx} cy={g.cy} r={g.r} fill={`url(#glow-${g.id})`} />
        ))}
      </Svg>
    </View>
  );
}
