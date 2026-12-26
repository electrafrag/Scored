import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export type Shot = { id: number; points: number; side: 1 | -1 }; // points 0 is a miss

const H = 210;
const POST = { x: 0.08, top: 18, bottom: 130 };

/** Where the ball ends up: the rarer the answer, the closer to the top corner. x is a share of the half goal. */
function target(points: number) {
  if (points >= 100) return { x: 0.9, y: 31 };
  if (points >= 75) return { x: 0.82, y: 48 };
  if (points >= 50) return { x: 0.68, y: 74 };
  if (points >= 25) return { x: 0.55, y: 106 };
  if (points > 0) return { x: 0.34, y: 114 };
  return { x: 0.12, y: 100 }; // straight at the keeper
}

/** A penalty seen from behind the taker. Runs on the native driver. */
export function Penalty({ width, shot, accent }: { width: number; shot: Shot | null; accent: string }) {
  const t = useRef(new Animated.Value(0)).current;
  const after = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    after.setValue(0);
    if (!shot) return;
    const a = Animated.sequence([
      Animated.delay(150),
      Animated.timing(t, { toValue: 1, duration: shot.points >= 75 ? 620 : 540, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(after, { toValue: 1, duration: 260, useNativeDriver: true }),
    ]);
    a.start();
    return () => a.stop();
  }, [shot, t, after]);

  const half = width * (0.5 - POST.x);
  const spot = { x: width / 2, y: 184 };
  const end = shot ? target(shot.points) : null;
  const side = shot?.side ?? 1;
  const dx = end ? end.x * half * side : 0;
  const dy = end ? end.y - spot.y : 0;
  const goal = !!shot && shot.points > 0;
  // the keeper guesses wrong for a great shot, gets close for an ordinary one and catches a miss
  const dive = !shot ? 0 : shot.points >= 75 ? -side * half * 0.55 : shot.points >= 25 ? side * half * 0.28 : shot.points > 0 ? -side * half * 0.3 : dx;
  const path = (from: number, to: number) => t.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const arc = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, dy * 0.62, dy] });
  const left = width * POST.x;
  const right = width - left;

  return (
    <View style={{ width, height: H }}>
      <Svg width={width} height={H} style={{ position: 'absolute' }}>
        {Array.from({ length: 13 }, (_, i) => left + ((right - left) * i) / 12).map((x) => <Line key={x} x1={x} y1={POST.top} x2={x} y2={POST.bottom} stroke="#FFFFFF" strokeOpacity={0.13} />)}
        {Array.from({ length: 8 }, (_, i) => POST.top + i * 16).map((y) => <Line key={y} x1={left} y1={y} x2={right} y2={y} stroke="#FFFFFF" strokeOpacity={0.13} />)}
        <Rect x={0} y={POST.bottom} width={width} height={H - POST.bottom} fill="#1F6B3A" fillOpacity={0.45} />
        <Line x1={0} y1={POST.bottom} x2={width} y2={POST.bottom} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={2} />
        <Path d={`M${left} ${POST.bottom} V${POST.top} H${right} V${POST.bottom}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
        <Circle cx={spot.x} cy={spot.y} r={3} fill="#FFFFFF" fillOpacity={0.6} />
      </Svg>

      {/* keeper */}
      <Animated.View style={{ position: 'absolute', left: width / 2 - 30, top: 58, width: 60, height: 72, transform: [{ translateX: path(0, dive) }, { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${Math.sign(dive) * (Math.abs(dive) > 30 ? 62 : 8)}deg`] }) }] }}>
        <Svg width={60} height={72}>
          <Circle cx={30} cy={12} r={9} fill="#F2C9A0" />
          <Path d="M8 14 L22 26 H38 L52 14" stroke={accent} strokeWidth={7} strokeLinecap="round" fill="none" />
          <Path d="M20 24 H40 L38 48 H22 Z" fill={accent} />
          <Path d="M26 48 L21 69 M34 48 L39 69" stroke="#E9ECF5" strokeWidth={7} strokeLinecap="round" />
          <Circle cx={7} cy={13} r={5} fill="#FFFFFF" />
          <Circle cx={53} cy={13} r={5} fill="#FFFFFF" />
        </Svg>
      </Animated.View>

      {/* net flash where the ball lands */}
      {goal && end ? (
        <Animated.View style={{ position: 'absolute', left: spot.x + dx - 26, top: end.y - 26, width: 52, height: 52, borderRadius: 26, borderWidth: 3, borderColor: shot!.points >= 100 ? '#FFD54A' : '#FFFFFF', opacity: after.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.9, 0] }), transform: [{ scale: after.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.7] }) }] }} />
      ) : null}

      <Animated.View style={{ position: 'absolute', left: spot.x - 14, top: spot.y - 14, width: 28, height: 28, transform: [{ translateX: path(0, dx) }, { translateY: arc }, { scale: path(1, 0.62) }, { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${side * 540}deg`] }) }] }}>
        <Svg width={28} height={28}>
          <Circle cx={14} cy={14} r={13} fill="#FFFFFF" stroke="#20242E" strokeWidth={1.2} />
          <Path d="M14 8 L19 12 L17 18 H11 L9 12 Z M14 8 V2 M19 12 L25 10 M17 18 L21 24 M11 18 L7 24 M9 12 L3 10" fill="#20242E" stroke="#20242E" strokeWidth={1.2} />
        </Svg>
      </Animated.View>
    </View>
  );
}
