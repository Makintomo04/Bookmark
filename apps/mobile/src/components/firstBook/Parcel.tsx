import { useEffect, useId, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text as RNText, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Image, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { StarterBook } from "@bookmark/shared/firstBook";
import { BookCover } from "@/components/books/BookCover";
import { fonts } from "@/lib/theme";

// A book in brown paper with its themes written on it (the web's components/first-book/Parcel.tsx). Opened, the
// string drops, the paper tears down the middle and the cover's underneath.

export const PARCEL_WIDTH = 250;
export const PARCEL_HEIGHT = PARCEL_WIDTH * 1.5;

// Everything on the paper is drawn on a sheet of 200 by 300, as on the web.
const W = 200;
const H = 300;
const SCALE = PARCEL_WIDTH / W;

// The parcel's own colours: brown paper looks the same in light and dark.
const PAPER = "#BE9767";
const FOLD = "#3C2610";
const CATCH = "#FFF0D6";
const INK = "#2B1B0E";
const TWINE = "#E6CC9F";
const STRAND = "#8D6A3C";
const CAST = "rgba(50, 28, 8, 0.42)";
const WAX = { base: "#C22626", lit: "#EE6A60", deep: "#7E1414" };

// The texture is laid on half as big again as the parcel, so each one can be cut from a different part of it.
const SHEET = { width: 300, height: 400 };

// No two are tied quite alike: where the twine crosses, how the writing leans, which part of the sheet it was cut
// from and how the seal was pressed.
const TIES = [
  { x: 166, y: 196, lean: -1.6, sheet: { x: 0, y: 0 }, press: -12 },
  { x: 158, y: 205, lean: 1.1, sheet: { x: -100, y: -30 }, press: 9 },
  { x: 170, y: 190, lean: -0.8, sheet: { x: -40, y: -100 }, press: 20 },
  { x: 162, y: 201, lean: -2.2, sheet: { x: -80, y: -65 }, press: -4 },
];
type Tie = (typeof TIES)[number];

// The torn edge, the same line for both halves. The right one runs a little under the left, so the join never shows
// while it's shut.
const TEAR = [[128, 0], [122, 27], [130, 63], [120, 102], [126, 141], [116, 180], [122, 222], [112, 261], [116, 300]];
const UNDER = 3;
const edge = (shift: number) => TEAR.map(([x, y]) => `${x - shift},${y}`).join(" ");
const HALVES = { left: `0,0 ${edge(0)} 0,${H}`, right: `${W},0 ${edge(UNDER)} ${W},${H}` };

const PEN = { size: 27, line: 32.4, left: 18, top: 21, indent: 16.7, baseline: 24 };
// As wide as the paper up to the string, so a long theme takes a second line instead of running under it.
const writingWidth = (tie: Tie) => tie.x - 22 - PEN.indent;
// A fifth line reaches the bow, so a longer list is tied lower down, with the seal still on the paper.
const tiedBelow = (tie: Tie, lines: number) => ({ ...tie, y: Math.min(Math.max(tie.y, PEN.top + lines * PEN.line + 31), 262) });

// The string goes first, then the paper.
const STRING_MS = 350;
const TEAR_DELAY_MS = 150;
const TEAR_MS = 900;

export function Parcel({ book, themes, place, open }: {
  book: StarterBook;
  themes: string[];
  // Its place in the row, which decides how it's tied.
  place: number;
  open: boolean;
}) {
  const tie = TIES[place % TIES.length];
  const string = useRef(new Animated.Value(0)).current;
  const paper = useRef(new Animated.Value(0)).current;
  // Once the paper's off there's only the cover. One that was already open when it came into view starts that way.
  const [off, setOff] = useState(open);
  const room = writingWidth(tie);
  const { lines, measured } = useWriting(themes, room);

  useEffect(() => {
    if (!open || off) return;
    let running: Animated.CompositeAnimation | undefined;
    let left = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (left) return;
      if (reduce) return setOff(true);
      running = Animated.parallel([
        Animated.timing(string, { toValue: 1, duration: STRING_MS, easing: Easing.in(Easing.ease), useNativeDriver: true }),
        Animated.timing(paper, { toValue: 1, delay: TEAR_DELAY_MS, duration: TEAR_MS, easing: Easing.bezier(0.45, 0, 0.25, 1), useNativeDriver: true }),
      ]);
      running.start(({ finished }) => { if (finished) setOff(true); });
    });
    return () => {
      left = true;
      running?.stop();
    };
  }, [open, off, string, paper]);

  const pull = (side: "left" | "right") => {
    const way = side === "left" ? -1 : 1;
    return {
      transform: [
        { translateX: paper.interpolate({ inputRange: [0, 1], outputRange: [0, way * PARCEL_WIDTH * 1.04] }) },
        { rotate: paper.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${way * 5}deg`] }) },
      ],
    };
  };

  return (
    <View style={styles.parcel}>
      <View style={styles.inside}>
        {/* Already there under the paper, so it never opens on an empty cover. */}
        <BookCover book={{ title: book.title, author: book.author, coverImage: book.coverUrl }} width={PARCEL_WIDTH} style={styles.square} />
        {!off && (
          <>
            {/* The writing is drawn on both halves, so a word across the tear parts with the paper. */}
            <Animated.View style={[StyleSheet.absoluteFill, pull("right")]}><Half side="right" tie={tie} lines={lines} /></Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, pull("left")]}>
              <Half side="left" tie={tie} lines={lines} />
              {!!book.pages && <RNText allowFontScaling={false} style={styles.pages}>{book.pages.toLocaleString("en-GB")} pages</RNText>}
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: string.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: string.interpolate({ inputRange: [0, 1], outputRange: [0, PARCEL_HEIGHT * 0.14] }) }] }]}>
              <TwineAndSeal tie={tiedBelow(tie, lines.length)} />
            </Animated.View>
            <View aria-hidden style={styles.measure}>
              {themes.map((theme, i) => <RNText key={theme} allowFontScaling={false} onTextLayout={(e) => measured(i, e.nativeEvent.lines)} style={[styles.pen, !oneWord(theme) && { width: room * SCALE }]}>{theme}</RNText>)}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

// A line of the writing: whether it starts a theme, and how much smaller it's written.
type Line = { text: string; first: boolean; fit: number };
const oneWord = (theme: string) => !theme.includes(" ");

// Text drawn in an SVG doesn't wrap, so the themes are laid out as ordinary text nobody sees, and drawn on the
// paper line by line as that broke them. A single word too long for the paper ("Relationships") is written smaller
// instead of broken. Until they're laid out (and on the web build, which can't say), it's one line each.
function useWriting(themes: string[], room: number) {
  const [laidOut, setLaidOut] = useState<Record<number, Line[]>>({});
  const measured = (index: number, lines: { text: string; width: number }[]) => {
    if (!lines.length) return;
    const fit = oneWord(themes[index]) ? Math.min(1, (room * SCALE) / lines[0].width) : 1;
    setLaidOut((l) => ({ ...l, [index]: lines.map(({ text }, n) => ({ text: text.trim(), first: n === 0, fit })) }));
  };
  return { lines: themes.flatMap((text, i) => laidOut[i] ?? [{ text, first: true, fit: 1 }]), measured };
}

const useSvgId = (name: string) => `${name}${useId().replace(/\W/g, "")}`;

function Half({ side, tie, lines }: { side: "left" | "right"; tie: Tie; lines: Line[] }) {
  const tear = useSvgId("tear");
  const across = useSvgId("across");
  const down = useSvgId("down");
  return (
    <Svg width={PARCEL_WIDTH} height={PARCEL_HEIGHT} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <ClipPath id={tear}><Polygon points={HALVES[side]} /></ClipPath>
        <LinearGradient id={across} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={FOLD} stopOpacity={0.38} />
          <Stop offset="0.05" stopColor={FOLD} stopOpacity={0} />
          <Stop offset="0.94" stopColor={FOLD} stopOpacity={0} />
          <Stop offset="1" stopColor={FOLD} stopOpacity={0.38} />
        </LinearGradient>
        <LinearGradient id={down} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={CATCH} stopOpacity={0.4} />
          <Stop offset="0.03" stopColor={CATCH} stopOpacity={0} />
          <Stop offset="0.96" stopColor={FOLD} stopOpacity={0} />
          <Stop offset="1" stopColor={FOLD} stopOpacity={0.38} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${tear})`}>
        {/* Plain paper first: the texture loads a moment later, and the cover mustn't show through meanwhile. */}
        <Rect width={W} height={H} fill={PAPER} />
        <Image href={require("@/assets/blind-date/kraft.webp")} x={tie.sheet.x} y={tie.sheet.y} width={SHEET.width} height={SHEET.height} preserveAspectRatio="none" />
        <Rect width={W} height={H} fill={`url(#${down})`} />
        <Rect width={W} height={H} fill={`url(#${across})`} />
        <G rotation={tie.lean} origin={`${PEN.left}, ${PEN.top}`}>
          {lines.map(({ text, first, fit }, i) => (
            <G key={i}>
              {first && <SvgText x={PEN.left} y={PEN.top + PEN.baseline + i * PEN.line} fill={INK} fontFamily={fonts.pen} fontSize={PEN.size}>–</SvgText>}
              <SvgText x={PEN.left + PEN.indent} y={PEN.top + PEN.baseline + i * PEN.line} fill={INK} fontFamily={fonts.pen} fontSize={PEN.size * fit}>{text}</SvgText>
            </G>
          ))}
        </G>
      </G>
    </Svg>
  );
}

const Twine = ({ d }: { d: string }) => (
  <G fill="none" strokeWidth={2.5}>
    <Path d={d} stroke={CAST} strokeWidth={3.4} strokeLinecap="round" transform="translate(1.2 1.8)" />
    <Path d={d} stroke={TWINE} strokeLinecap="round" />
    <Path d={d} stroke={STRAND} strokeDasharray="0.9 1.7" opacity={0.6} />
  </G>
);

const BLOB = "M-3 -19C5 -22 15 -17 18 -9C23 -3 20 7 16 12C12 20 2 21 -5 19C-14 20 -20 12 -19 4C-23 -4 -17 -12 -12 -15C-9 -18 -7 -18 -3 -19Z";
// The logo's own shape, stood upright.
const MARK = "M2 0h18a2 2 0 0 1 2 2l-5 9 5 9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2z";

function TwineAndSeal({ tie: { x, y, press } }: { tie: Tie }) {
  const wax = useSvgId("wax");
  return (
    <Svg width={PARCEL_WIDTH} height={PARCEL_HEIGHT} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <RadialGradient id={wax} cx="0.34" cy="0.28" r="0.85">
          <Stop offset="0" stopColor={WAX.lit} />
          <Stop offset="0.42" stopColor={WAX.base} />
          <Stop offset="1" stopColor={WAX.deep} />
        </RadialGradient>
      </Defs>
      <Twine d={`M${x} 0Q${x - 1.5} ${y / 2} ${x} ${y}T${x} ${H}`} />
      <Twine d={`M0 ${y + 2}Q${x / 2} ${y - 1.5} ${x} ${y}T${W} ${y + 1}`} />
      <G transform={`translate(${x} ${y})`}>
        <Twine d="M0 0C-12 -20 -44 -34 -46 -20C-48 -8 -20 -2 0 0" />
        <Twine d="M0 0C2 -22 14 -46 24 -38C32 -30 12 -8 0 0" />
        <Twine d="M0 0C-8 14 -26 20 -22 44C-20 52 -27 56 -30 61" />
        <Twine d="M0 0C8 16 12 30 6 46C4 54 10 60 8 67" />
        <G transform={`rotate(${press})`}>
          <Path d={BLOB} fill={CAST} transform="translate(1.6 2.6)" />
          <Path d={BLOB} fill={`url(#${wax})`} />
        </G>
        <Circle r={13} fill={WAX.base} stroke={WAX.deep} strokeWidth={1.1} />
        <G transform="rotate(90) scale(0.62) translate(-11 -11)">
          <Path d={MARK} fill={WAX.deep} transform="translate(-1.2 1.2)" />
          <Path d={MARK} fill={WAX.lit} />
        </G>
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  parcel: { width: PARCEL_WIDTH, height: PARCEL_HEIGHT, borderRadius: 4, boxShadow: "0px 14px 28px rgba(8, 11, 16, 0.45)" },
  inside: { flex: 1, borderRadius: 4, overflow: "hidden" },
  square: { borderRadius: 0 },
  pages: { position: "absolute", left: "9%", bottom: "6.5%", color: INK, fontFamily: fonts.sansSemibold, fontSize: 14, lineHeight: 20 },
  measure: { position: "absolute", left: 0, top: 0, right: 0, alignItems: "flex-start", opacity: 0 },
  pen: { fontFamily: fonts.pen, fontSize: PEN.size * SCALE, lineHeight: PEN.line * SCALE },
});
