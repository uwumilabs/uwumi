// Drawn on the design canvas's Onboarding page (Onboarding · artwork board): keep the two in step.
import React from 'react';
import {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import type { Layer, SceneId } from './OnboardingArt';

export const ARTWORK: Record<SceneId, Layer[]> = {
  welcome: [
    {
      box: [4, -2, 312, 212],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.24} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.084} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={104} rx={150} ry={100} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [22, 47, 108, 122],
      at: [0.08, 0.55],
      dx: -28,
      dy: 6,
      spin: -14,
      draw: () => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="pages" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#f7f2e8" stopOpacity={1} />
              <Stop offset={1} stopColor="#d9d1c2" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="spine" x1={0} y1={0} x2={1} y2={0}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.35} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={80} cy={158} rx={40} ry={5} fill="url(#soft)" />
          <G transform="rotate(-12 80 108)">
            <Rect x={50} y={64} width={64} height={88} rx={5} fill="url(#pages)" />
            <Path d="M112 70V146M109 68V149" stroke="#b9b0a0" strokeWidth={0.8} />
            <Defs>
              <ClipPath id="cvc">
                <Rect x={44} y={60} width={64} height={88} rx={5} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#cvc)">
              <Defs>
                <LinearGradient id="cvs" x1={0} y1={0} x2={1} y2={1}>
                  <Stop offset={0} stopColor="#ffd66b" stopOpacity={1} />
                  <Stop offset={0.5} stopColor="#ff7d55" stopOpacity={1} />
                  <Stop offset={1} stopColor="#d8336a" stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect x={44} y={60} width={64} height={88} fill="url(#cvs)" />
              <Path
                d="M83.7 97L37.6 62.6M83.7 97L37.6 78.7M83.7 97L37.6 94.7M83.7 97L114.4 122.1M83.7 97L114.4 138.1M83.7 97L114.4 154.2"
                stroke="#ffffff"
                strokeOpacity={0.35}
                strokeWidth={1.2}
              />
              <Circle cx={83.7} cy={97} r={15.4} fill="#fff4dc" fillOpacity={0.95} />
              <Circle cx={83.7} cy={97} r={15.4} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.5} />
            </G>
            <Rect x={44.5} y={60.5} width={63} height={87} rx={4.5} fill="none" stroke="#ffffff" strokeOpacity={0.16} />
            <Rect x={44} y={60} width={9} height={88} rx={4} fill="url(#spine)" />
            <Rect x={58} y={68} width={38} height={9} rx={2} fill="#ffffff" fillOpacity={0.92} />
            <Rect x={62} y={71} width={22} height={3} rx={1.5} fill="#d8336a" />
            <Rect x={58} y={134} width={24} height={4} rx={2} fill="#ffffff" fillOpacity={0.85} />
          </G>
        </>
      ),
    },
    {
      box: [195, 42, 117, 129],
      at: [0.14, 0.6],
      dx: 28,
      dy: 6,
      spin: 14,
      draw: () => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="body" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#3b3a44" stopOpacity={1} />
              <Stop offset={1} stopColor="#1b1a20" stopOpacity={1} />
            </LinearGradient>
            <ClipPath id="arm">
              <Rect x={0} y={-12} width={72} height={12} rx={2.5} />
            </ClipPath>
            <ClipPath id="top">
              <Rect x={0} y={0} width={72} height={12} rx={0} />
            </ClipPath>
          </Defs>
          <Ellipse cx={250} cy={160} rx={38} ry={5} fill="url(#soft)" />
          <G transform="translate(214 90) rotate(10 36 30)">
            <Rect x={0} y={0} width={72} height={58} rx={6} fill="url(#body)" />
            <G clipPath="url(#top)">
              <Rect x={0} y={0} width={72} height={12} fill="#f4f3f7" />
              <Path d="M-4 12L4 0H11L3 12Z" fill="#1b1a20" />
              <Path d="M10 12L18 0H25L17 12Z" fill="#1b1a20" />
              <Path d="M24 12L32 0H39L31 12Z" fill="#1b1a20" />
              <Path d="M38 12L46 0H53L45 12Z" fill="#1b1a20" />
              <Path d="M52 12L60 0H67L59 12Z" fill="#1b1a20" />
              <Path d="M66 12L74 0H81L73 12Z" fill="#1b1a20" />
            </G>
            <Path
              d="M8 22H64M8 34H40M8 46H52"
              stroke="#ffffff"
              strokeOpacity={0.28}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Circle cx={56} cy={40} r={6} fill="none" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={2} />
            <Rect x={0.5} y={0.5} width={71} height={57} rx={5.5} fill="none" stroke="#ffffff" strokeOpacity={0.12} />
            <G transform="rotate(-18 3 0)">
              <G clipPath="url(#arm)">
                <Rect x={0} y={-12} width={72} height={12} fill="#f4f3f7" />
                <Path d="M3 0L-5 -12H2L10 0Z" fill="#1b1a20" />
                <Path d="M17 0L9 -12H16L24 0Z" fill="#1b1a20" />
                <Path d="M31 0L23 -12H30L38 0Z" fill="#1b1a20" />
                <Path d="M45 0L37 -12H44L52 0Z" fill="#1b1a20" />
                <Path d="M59 0L51 -12H58L66 0Z" fill="#1b1a20" />
                <Path d="M73 0L65 -12H72L80 0Z" fill="#1b1a20" />
              </G>
            </G>
            <Circle cx={3.5} cy={0} r={3} fill="#8d8c96" />
          </G>
        </>
      ),
    },
    {
      box: [80, 36, 164, 137],
      at: [0.2, 0.7],
      dy: 18,
      from: 0.88,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={162} cy={160} rx={74} ry={7} fill="url(#soft)" />
          <Rect x={86} y={42} width={152} height={108} rx={16} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Rect
            x={86.75}
            y={42.75}
            width={150.5}
            height={106.5}
            rx={15.25}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.06}
          />
          <Defs>
            <ClipPath id="heroc">
              <Rect x={92} y={48} width={140} height={90} rx={10} />
            </ClipPath>
          </Defs>
          <G clipPath="url(#heroc)">
            <Defs>
              <LinearGradient id="heros" x1={0} y1={0} x2={0} y2={1}>
                <Stop offset={0} stopColor="#7086ff" stopOpacity={1} />
                <Stop offset={0.55} stopColor="#3a3db4" stopOpacity={1} />
                <Stop offset={1} stopColor="#1a1b5a" stopOpacity={1} />
              </LinearGradient>
              <RadialGradient id="herom" cx={0.5} cy={0.5} r={0.5}>
                <Stop offset={0} stopColor="#fff4cc" stopOpacity={0.75} />
                <Stop offset={1} stopColor="#fff4cc" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x={92} y={48} width={140} height={90} fill="url(#heros)" />
            <Circle cx={192.8} cy={75} r={30.8} fill="url(#herom)" />
            <Circle cx={192.8} cy={75} r={12.6} fill="#fff4cc" />
            <Circle cx={117.2} cy={66} r={0.9} fill="#ffffff" fillOpacity={0.9} />
            <Circle cx={142.4} cy={58.8} r={0.7} fill="#ffffff" fillOpacity={0.7} />
            <Circle cx={162} cy={76.8} r={0.8} fill="#ffffff" fillOpacity={0.8} />
            <Circle cx={218} cy={97.5} r={0.7} fill="#ffffff" fillOpacity={0.6} />
            <Circle cx={131.2} cy={84} r={0.6} fill="#ffffff" fillOpacity={0.6} />
            <Path d="M92 114.6Q122.8 93 156.4 111T232 102V138H92Z" fill="#2c2e8c" />
            <Path d="M92 125.4Q142.4 109.2 184.4 123.6T232 120V138H92Z" fill="#15174d" />
          </G>
          <Rect x={92.5} y={48.5} width={139} height={89} rx={9.5} fill="none" stroke="#ffffff" strokeOpacity={0.16} />
          <Rect x={100} y={128} width={124} height={3} rx={1.5} fill="#ffffff" fillOpacity={0.3} />
          <Rect x={100} y={128} width={78} height={3} rx={1.5} fill={t.accent} />
          <Circle cx={178} cy={129.5} r={4} fill={t.accent} />
          <Rect x={100} y={141} width={60} height={3} rx={1.5} fill={t.foreground} fillOpacity={0.7} />
          <Rect x={100} y={145} width={36} height={3} rx={1.5} fill={t.foreground} fillOpacity={0.3} />
        </>
      ),
    },
    {
      box: [129, 55, 66, 66],
      at: [0.45, 0.85],
      dy: 0,
      from: 0.3,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Circle cx={162} cy={88} r={27} fill={t.accent} fillOpacity={0.22} />
          <Circle cx={162} cy={88} r={19} fill={t.accent} />
          <Circle cx={162} cy={88} r={19} fill="url(#shade)" />
          <Circle cx={162} cy={88} r={19} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(152.5 77) scale(0.9167)"
            d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.6-6.2c.6-.4.6-1.4 0-1.8L10.1 4.9c-.7-.4-1.6.1-1.6.9z"
            fill={t.accentForeground}
          />
        </>
      ),
    },
    {
      box: [69, 23, 191, 143],
      at: [0.6, 0.95],
      dy: 8,
      from: 0.4,
      draw: (t) => (
        <>
          <Circle cx={90} cy={44} r={15} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path
            transform="translate(81.5 36) scale(0.7083)"
            d="M12 20.3s-8-4.9-8-11A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9c0 6.1-8 11-8 11z"
            fill="#ff5d8f"
          />
          <Circle cx={240} cy={146} r={14} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path
            transform="translate(231.5 137.5) scale(0.7083)"
            d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.5l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"
            fill="#ffc94d"
          />
        </>
      ),
    },
    {
      box: [22, 14, 280, 184],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(58 28) scale(6)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
          />
          <Path
            transform="translate(278 36) scale(4.5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.8}
          />
          <Path
            transform="translate(292 178) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.9}
          />
          <Circle cx={30} cy={174} r={2} fill={t.accent} fillOpacity={0.7} />
          <Circle cx={128} cy={22} r={1.6} fill={t.foreground} fillOpacity={0.6} />
          <Circle cx={206} cy={190} r={1.8} fill={t.foreground} fillOpacity={0.5} />
        </>
      ),
    },
  ],
  restore: [
    {
      box: [4, 8, 312, 204],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.18} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.063} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={110} rx={150} ry={96} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [22, 31, 99, 165],
      at: [0, 0.45],
      dx: -26,
      dy: 0,
      spin: -6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={72} cy={186} rx={34} ry={4} fill="url(#soft)" />
          <G transform="rotate(-8 72 110)">
            <Rect
              x={38}
              y={42}
              width={68}
              height={134}
              rx={14}
              fill={t.surfaceTertiary}
              stroke={t.border}
              strokeWidth={1.5}
            />
            <Rect x={42.5} y={46.5} width={59} height={125} rx={9.5} fill={t.screenBackground} />
            <Rect x={63} y={52} width={18} height={4} rx={2} fill={t.border} />
            <G opacity={0.55}>
              <Defs>
                <ClipPath id="opp0c">
                  <Rect x={49} y={66} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#opp0c)">
                <Defs>
                  <LinearGradient id="opp0s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#ffc1dc" stopOpacity={1} />
                    <Stop offset={0.5} stopColor="#c084ee" stopOpacity={1} />
                    <Stop offset={1} stopColor="#5a3cc2" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={49} y={66} width={16} height={22} fill="url(#opp0s)" />
                <Circle cx={57} cy={75.2} r={4.2} fill="#ffe1ee" fillOpacity={0.55} />
                <Path d="M50.6 73.9Q57 72.4 63.4 73.9L62.8 75.2Q57 74.1 51.2 75.2Z" fill="#2c1552" />
                <Rect x={52.2} y={77} width={9.6} height={1} fill="#2c1552" />
                <Rect x={53.3} y={74.8} width={1.2} height={13.2} fill="#2c1552" />
                <Rect x={59.5} y={74.8} width={1.2} height={13.2} fill="#2c1552" />
                <Path d="M49 85.8Q57 84 65 85.8V88H49Z" fill="#241046" />
                <Ellipse cx={51.6} cy={70} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(30 51.6 70)" />
                <Ellipse cx={62.4} cy={79.6} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(-20 62.4 79.6)" />
                <Ellipse cx={63.4} cy={69.5} rx={1.4} ry={0.9} fill="#ffe3f0" transform="rotate(60 63.4 69.5)" />
              </G>
              <Rect
                x={49.5}
                y={66.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={70} y={71} width={22} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Rect x={70} y={78} width={13.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.18} />
              <Defs>
                <ClipPath id="opp1c">
                  <Rect x={49} y={95} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#opp1c)">
                <Defs>
                  <LinearGradient id="opp1s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#b4f5e6" stopOpacity={1} />
                    <Stop offset={0.5} stopColor="#56c6c8" stopOpacity={1} />
                    <Stop offset={1} stopColor="#2a78ad" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={49} y={95} width={16} height={22} fill="url(#opp1s)" />
                <Circle cx={60.5} cy={101.2} r={1.9} fill="#fff8d6" />
                <Path d="M49 108.6Q50.9 106.9 53 108.6T57 108.6T61 108.6T65 108.6V117H49Z" fill="#1f73a0" />
                <Path d="M49 112.2Q50.9 110.4 53 112.2T57 112.2T61 112.2T65 112.2V117H49Z" fill="#164c78" />
              </G>
              <Rect
                x={49.5}
                y={95.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={70} y={100} width={22} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Rect x={70} y={107} width={13.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.18} />
              <Defs>
                <ClipPath id="opp2c">
                  <Rect x={49} y={124} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#opp2c)">
                <Defs>
                  <LinearGradient id="opp2s" x1={0} y1={0} x2={1} y2={1}>
                    <Stop offset={0} stopColor="#ffd66b" stopOpacity={1} />
                    <Stop offset={0.5} stopColor="#ff7d55" stopOpacity={1} />
                    <Stop offset={1} stopColor="#d8336a" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={49} y={124} width={16} height={22} fill="url(#opp2s)" />
                <Path
                  d="M58.9 133.2L47.4 124.7M58.9 133.2L47.4 128.7M58.9 133.2L47.4 132.7M58.9 133.2L66.6 139.5M58.9 133.2L66.6 143.5M58.9 133.2L66.6 147.5"
                  stroke="#ffffff"
                  strokeOpacity={0.35}
                  strokeWidth={1.2}
                />
                <Circle cx={58.9} cy={133.2} r={3.8} fill="#fff4dc" fillOpacity={0.95} />
                <Circle
                  cx={58.9}
                  cy={133.2}
                  r={3.8}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.6}
                  strokeWidth={1.5}
                />
              </G>
              <Rect
                x={49.5}
                y={124.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={70} y={129} width={22} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Rect x={70} y={136} width={13.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.18} />
              <Defs>
                <ClipPath id="opp3c">
                  <Rect x={49} y={153} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#opp3c)">
                <Defs>
                  <LinearGradient id="opp3s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#7086ff" stopOpacity={1} />
                    <Stop offset={0.55} stopColor="#3a3db4" stopOpacity={1} />
                    <Stop offset={1} stopColor="#1a1b5a" stopOpacity={1} />
                  </LinearGradient>
                  <RadialGradient id="opp3m" cx={0.5} cy={0.5} r={0.5}>
                    <Stop offset={0} stopColor="#fff4cc" stopOpacity={0.75} />
                    <Stop offset={1} stopColor="#fff4cc" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect x={49} y={153} width={16} height={22} fill="url(#opp3s)" />
                <Circle cx={60.5} cy={159.6} r={3.5} fill="url(#opp3m)" />
                <Circle cx={60.5} cy={159.6} r={1.4} fill="#fff4cc" />
                <Circle cx={51.9} cy={157.4} r={0.9} fill="#ffffff" fillOpacity={0.9} />
                <Circle cx={54.8} cy={155.6} r={0.7} fill="#ffffff" fillOpacity={0.7} />
                <Circle cx={57} cy={160} r={0.8} fill="#ffffff" fillOpacity={0.8} />
                <Circle cx={63.4} cy={165.1} r={0.7} fill="#ffffff" fillOpacity={0.6} />
                <Circle cx={53.5} cy={161.8} r={0.6} fill="#ffffff" fillOpacity={0.6} />
                <Path d="M49 169.3Q52.5 164 56.4 168.4T65 166.2V175H49Z" fill="#2c2e8c" />
                <Path d="M49 171.9Q54.8 168 59.6 171.5T65 170.6V175H49Z" fill="#15174d" />
              </G>
              <Rect
                x={49.5}
                y={153.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={70} y={158} width={22} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Rect x={70} y={165} width={13.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.18} />
            </G>
          </G>
        </>
      ),
    },
    {
      box: [200, 20, 104, 185],
      at: [0.12, 0.58],
      dx: 26,
      dy: 0,
      spin: 6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={252} cy={194} rx={38} ry={4.5} fill="url(#soft)" />
          <G transform="rotate(6 252 108)">
            <Rect x={214} y={30} width={76} height={152} rx={14} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
            <Rect x={218.5} y={34.5} width={67} height={143} rx={9.5} fill={t.screenBackground} />
            <Rect x={243} y={40} width={18} height={4} rx={2} fill={t.border} />
            <G opacity={1}>
              <Defs>
                <ClipPath id="npp0c">
                  <Rect x={225} y={54} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#npp0c)">
                <Defs>
                  <LinearGradient id="npp0s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#7086ff" stopOpacity={1} />
                    <Stop offset={0.55} stopColor="#3a3db4" stopOpacity={1} />
                    <Stop offset={1} stopColor="#1a1b5a" stopOpacity={1} />
                  </LinearGradient>
                  <RadialGradient id="npp0m" cx={0.5} cy={0.5} r={0.5}>
                    <Stop offset={0} stopColor="#fff4cc" stopOpacity={0.75} />
                    <Stop offset={1} stopColor="#fff4cc" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect x={225} y={54} width={16} height={22} fill="url(#npp0s)" />
                <Circle cx={236.5} cy={60.6} r={3.5} fill="url(#npp0m)" />
                <Circle cx={236.5} cy={60.6} r={1.4} fill="#fff4cc" />
                <Circle cx={227.9} cy={58.4} r={0.9} fill="#ffffff" fillOpacity={0.9} />
                <Circle cx={230.8} cy={56.6} r={0.7} fill="#ffffff" fillOpacity={0.7} />
                <Circle cx={233} cy={61} r={0.8} fill="#ffffff" fillOpacity={0.8} />
                <Circle cx={239.4} cy={66.1} r={0.7} fill="#ffffff" fillOpacity={0.6} />
                <Circle cx={229.5} cy={62.8} r={0.6} fill="#ffffff" fillOpacity={0.6} />
                <Path d="M225 70.3Q228.5 65 232.4 69.4T241 67.2V76H225Z" fill="#2c2e8c" />
                <Path d="M225 72.9Q230.8 69 235.6 72.5T241 71.6V76H225Z" fill="#15174d" />
              </G>
              <Rect
                x={225.5}
                y={54.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={246} y={59} width={30} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
              <Rect x={246} y={66} width={18} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Defs>
                <ClipPath id="npp1c">
                  <Rect x={225} y={83} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#npp1c)">
                <Defs>
                  <LinearGradient id="npp1s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#ffcf8f" stopOpacity={1} />
                    <Stop offset={0.45} stopColor="#ff8576" stopOpacity={1} />
                    <Stop offset={1} stopColor="#a63d84" stopOpacity={1} />
                  </LinearGradient>
                  <RadialGradient id="npp1g" cx={0.5} cy={0.5} r={0.5}>
                    <Stop offset={0} stopColor="#fff2c7" stopOpacity={0.85} />
                    <Stop offset={1} stopColor="#fff2c7" stopOpacity={0} />
                  </RadialGradient>
                  <LinearGradient id="npp1l" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#5b2a77" stopOpacity={1} />
                    <Stop offset={1} stopColor="#2b1440" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={225} y={83} width={16} height={22} fill="url(#npp1s)" />
                <Circle cx={233} cy={95.3} r={4.8} fill="url(#npp1g)" />
                <Circle cx={233} cy={95.3} r={1.8} fill="#fff0c2" />
                <Path
                  d="M225 98.4L228.2 93.1L230.8 96.6L234.6 91.4L238.4 97.1L241 94.9V100.6H225Z"
                  fill="#8a3f8f"
                  fillOpacity={0.9}
                />
                <Path d="M225 100.6L229.5 95.8L233 99.7L236.8 96.2L241 99.7V100.6H225Z" fill="#4a2068" />
                <Rect x={225} y={100.6} width={16} height={4.4} fill="url(#npp1l)" />
              </G>
              <Rect
                x={225.5}
                y={83.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={246} y={88} width={30} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
              <Rect x={246} y={95} width={18} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Defs>
                <ClipPath id="npp2c">
                  <Rect x={225} y={112} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#npp2c)">
                <Defs>
                  <LinearGradient id="npp2s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#ffc1dc" stopOpacity={1} />
                    <Stop offset={0.5} stopColor="#c084ee" stopOpacity={1} />
                    <Stop offset={1} stopColor="#5a3cc2" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={225} y={112} width={16} height={22} fill="url(#npp2s)" />
                <Circle cx={233} cy={121.2} r={4.2} fill="#ffe1ee" fillOpacity={0.55} />
                <Path d="M226.6 119.9Q233 118.4 239.4 119.9L238.8 121.2Q233 120.1 227.2 121.2Z" fill="#2c1552" />
                <Rect x={228.2} y={123} width={9.6} height={1} fill="#2c1552" />
                <Rect x={229.3} y={120.8} width={1.2} height={13.2} fill="#2c1552" />
                <Rect x={235.5} y={120.8} width={1.2} height={13.2} fill="#2c1552" />
                <Path d="M225 131.8Q233 130 241 131.8V134H225Z" fill="#241046" />
                <Ellipse cx={227.6} cy={116} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(30 227.6 116)" />
                <Ellipse cx={238.4} cy={125.6} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(-20 238.4 125.6)" />
                <Ellipse cx={239.4} cy={115.5} rx={1.4} ry={0.9} fill="#ffe3f0" transform="rotate(60 239.4 115.5)" />
              </G>
              <Rect
                x={225.5}
                y={112.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={246} y={117} width={30} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
              <Rect x={246} y={124} width={18} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
              <Defs>
                <ClipPath id="npp3c">
                  <Rect x={225} y={141} width={16} height={22} rx={4} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#npp3c)">
                <Defs>
                  <LinearGradient id="npp3s" x1={0} y1={0} x2={0} y2={1}>
                    <Stop offset={0} stopColor="#b4f5e6" stopOpacity={1} />
                    <Stop offset={0.5} stopColor="#56c6c8" stopOpacity={1} />
                    <Stop offset={1} stopColor="#2a78ad" stopOpacity={1} />
                  </LinearGradient>
                </Defs>
                <Rect x={225} y={141} width={16} height={22} fill="url(#npp3s)" />
                <Circle cx={236.5} cy={147.2} r={1.9} fill="#fff8d6" />
                <Path d="M225 154.6Q226.9 152.9 229 154.6T233 154.6T237 154.6T241 154.6V163H225Z" fill="#1f73a0" />
                <Path d="M225 158.2Q226.9 156.4 229 158.2T233 158.2T237 158.2T241 158.2V163H225Z" fill="#164c78" />
              </G>
              <Rect
                x={225.5}
                y={141.5}
                width={15}
                height={21}
                rx={3.5}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.16}
              />
              <Rect x={246} y={146} width={30} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
              <Rect x={246} y={153} width={18} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
            </G>
          </G>
        </>
      ),
    },
    {
      box: [98, 20, 125, 64],
      at: [0.3, 0.75],
      dy: 0,
      from: 0.92,
      draw: (t) => (
        <>
          <Path
            d="M104 78C126 16 192 8 216 62"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.6}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="0.1 7"
          />
          <Path
            d="M208 59l8 4 1-9"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.75}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [101, 13, 119, 48],
      at: [0.45, 0.9],
      dy: 6,
      from: 0.5,
      draw: (t) => (
        <>
          <Circle cx={118} cy={44} r={11} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path
            transform="translate(111.5 38) scale(0.5417)"
            d="M12 20.3s-8-4.9-8-11A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9c0 6.1-8 11-8 11z"
            fill="#ff5d8f"
          />
          <Circle cx={203} cy={30} r={11} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path
            transform="translate(196 23) scale(0.5833)"
            d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 7.5V12l3 2"
            fill="none"
            stroke={t.accent}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [123, 38, 74, 104],
      at: [0.35, 0.85],
      dy: -16,
      from: 0.7,
      spin: 10,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={162} cy={132} rx={28} ry={4} fill="url(#soft)" />
          <G transform="rotate(8 160 84)">
            <Path
              d="M142 48H170L186 64V112A8 8 0 0 1 178 120H142A8 8 0 0 1 134 112V56A8 8 0 0 1 142 48Z"
              fill={t.accent}
            />
            <Path
              d="M142 48H170L186 64V112A8 8 0 0 1 178 120H142A8 8 0 0 1 134 112V56A8 8 0 0 1 142 48Z"
              fill="url(#shade)"
            />
            <Path
              d="M142 48H170L186 64V112A8 8 0 0 1 178 120H142A8 8 0 0 1 134 112V56A8 8 0 0 1 142 48Z"
              fill="none"
              stroke="url(#edge)"
              strokeWidth={1.5}
            />
            <Path d="M170 48V58A6 6 0 0 0 176 64H186Z" fill="#ffffff" fillOpacity={0.45} />
            <SvgText x={160} y={94} textAnchor="middle" fontSize={22} fontWeight="700" fill={t.accentForeground}>
              {'{ }'}
            </SvgText>
            <Rect x={146} y={104} width={28} height={3.5} rx={1.75} fill={t.accentForeground} fillOpacity={0.5} />
          </G>
        </>
      ),
    },
    {
      box: [265, 17, 42, 42],
      at: [0.6, 1],
      dy: 0,
      from: 0.4,
      show: (s) => s.restore === 'busy',
      draw: (t) => (
        <>
          <Circle cx={286} cy={38} r={14.5} fill={t.screenBackground} />
          <Circle cx={286} cy={38} r={12} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path d="M286 31a7 7 0 1 1-7 7" fill="none" stroke={t.accent} strokeWidth={2.6} strokeLinecap="round" />
        </>
      ),
    },
    {
      box: [265, 17, 42, 42],
      at: [0.6, 1],
      dy: 0,
      from: 0.4,
      show: (s) => s.restore === 'done',
      draw: (t) => (
        <>
          <Circle cx={286} cy={38} r={14.5} fill={t.screenBackground} />
          <Circle cx={286} cy={38} r={12} fill={t.success} />
          <Path
            transform="translate(277 29) scale(0.75)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke={t.successForeground}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [166, 32, 40, 40],
      at: [0.6, 1],
      dy: 0,
      from: 0.4,
      show: (s) => s.restore === 'failed',
      draw: (t) => (
        <>
          <Circle cx={186} cy={52} r={13.5} fill={t.screenBackground} />
          <Circle cx={186} cy={52} r={11} fill={t.danger} />
          <Path
            transform="translate(177.8 43.8) scale(0.6875)"
            d="M7.5 7.5l9 9M16.5 7.5l-9 9"
            fill="none"
            stroke={t.dangerForeground}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [20, 20, 288, 174],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(150 160) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.9}
          />
          <Path
            transform="translate(30 30) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.7}
          />
          <Circle cx={300} cy={120} r={1.8} fill={t.accent} fillOpacity={0.7} />
          <Circle cx={170} cy={186} r={1.5} fill={t.foreground} fillOpacity={0.5} />
        </>
      ),
    },
  ],
  repository: [
    {
      box: [20, 2, 292, 204],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.2} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.07} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={166} cy={104} rx={140} ry={96} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [6, 73, 95, 62],
      at: [0.15, 0.6],
      dx: -34,
      dy: 0,
      spin: -20,
      draw: (t) => (
        <>
          <Path
            d="M18 90H34M12 104H30M20 118H34"
            stroke={t.accent}
            strokeOpacity={0.4}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <G transform="rotate(-35 66 104)">
            <Rect x={38} y={94} width={34} height={20} rx={10} fill="none" stroke={t.accent} strokeWidth={5.5} />
            <Rect x={60} y={94} width={34} height={20} rx={10} fill="none" stroke={t.accent} strokeWidth={5.5} />
            <Path d="M60 104H72" stroke={t.screenBackground} strokeWidth={2} />
            <Rect
              x={60}
              y={94}
              width={34}
              height={20}
              rx={10}
              fill="none"
              stroke={t.accent}
              strokeWidth={5.5}
              strokeDasharray="40 200"
              strokeDashoffset={-30}
            />
          </G>
        </>
      ),
    },
    {
      box: [92, 20, 144, 178],
      at: [0.05, 0.55],
      dy: 18,
      from: 0.92,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={164} cy={186} rx={66} ry={6} fill="url(#soft)" />
          <Rect x={102} y={26} width={124} height={154} rx={16} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Rect
            x={102.75}
            y={26.75}
            width={122.5}
            height={152.5}
            rx={15.25}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.06}
          />
          <Rect x={114} y={38} width={26} height={26} rx={8} fill={t.accent} />
          <Rect x={114} y={38} width={26} height={26} rx={8} fill="url(#shade)" />
          <Rect x={114} y={38} width={26} height={26} rx={8} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(118.5 42.5) scale(0.7083)"
            d="M12 3.2l7.8 4.4v8.8L12 20.8l-7.8-4.4V7.6zM4.2 7.6L12 12l7.8-4.4M12 12v8.8"
            fill="none"
            stroke={t.accentForeground}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Rect x={148} y={42} width={56} height={5} rx={2.5} fill={t.foreground} fillOpacity={0.85} />
          <Rect x={148} y={51} width={33.6} height={5} rx={2.5} fill={t.foreground} fillOpacity={0.4} />
          <Path d="M114 74H214" stroke={t.separator} strokeWidth={1.5} />
        </>
      ),
    },
    {
      box: [108, 78, 112, 36],
      at: [0.3, 0.65],
      dx: 14,
      dy: 0,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="t" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#ff9e7a" stopOpacity={1} />
              <Stop offset={1} stopColor="#e8496d" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={114} y={84} width={24} height={24} rx={7} fill="url(#t)" />
          <Rect x={114.5} y={84.5} width={23} height={23} rx={6.5} fill="none" stroke="#ffffff" strokeOpacity={0.25} />
          <Path
            transform="translate(118.5 88.5) scale(0.625)"
            d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.6-6.2c.6-.4.6-1.4 0-1.8L10.1 4.9c-.7-.4-1.6.1-1.6.9z"
            fill="#ffffff"
          />
          <Rect x={146} y={89} width={50} height={4} rx={2} fill={t.foreground} fillOpacity={0.75} />
          <Rect x={146} y={96} width={30} height={4} rx={2} fill={t.foreground} fillOpacity={0.32} />
          <Rect x={196} y={90} width={18} height={12} rx={6} fill={t.accent} fillOpacity={1} />
          <Circle cx={208} cy={96} r={4} fill={t.accentForeground} />
        </>
      ),
    },
    {
      box: [108, 108, 112, 36],
      at: [0.38, 0.73],
      dx: 14,
      dy: 0,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="t" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#c39bff" stopOpacity={1} />
              <Stop offset={1} stopColor="#6c43d8" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={114} y={114} width={24} height={24} rx={7} fill="url(#t)" />
          <Rect x={114.5} y={114.5} width={23} height={23} rx={6.5} fill="none" stroke="#ffffff" strokeOpacity={0.25} />
          <Path
            transform="translate(118.5 118.5) scale(0.625)"
            d="M3 6.2C5.6 4.8 8.6 4.9 12 7c3.4-2.1 6.4-2.2 9-.8v12.6c-2.6-1.4-5.6-1.3-9 .8-3.4-2.1-6.4-2.2-9-.8zM12 7v12.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Rect x={146} y={119} width={42} height={4} rx={2} fill={t.foreground} fillOpacity={0.75} />
          <Rect x={146} y={126} width={25.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.32} />
          <Rect x={196} y={120} width={18} height={12} rx={6} fill={t.accent} fillOpacity={1} />
          <Circle cx={208} cy={126} r={4} fill={t.accentForeground} />
        </>
      ),
    },
    {
      box: [108, 138, 112, 36],
      at: [0.46, 0.81],
      dx: 14,
      dy: 0,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="t" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#6fe3cc" stopOpacity={1} />
              <Stop offset={1} stopColor="#1f8aa0" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={114} y={144} width={24} height={24} rx={7} fill="url(#t)" />
          <Rect x={114.5} y={144.5} width={23} height={23} rx={6.5} fill="none" stroke="#ffffff" strokeOpacity={0.25} />
          <Path
            transform="translate(118.5 148.5) scale(0.625)"
            d="M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM8 3.5v17M16 3.5v17M3.5 9H8M3.5 15H8M16 9h4.5M16 15h4.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Rect x={146} y={149} width={34} height={4} rx={2} fill={t.foreground} fillOpacity={0.75} />
          <Rect x={146} y={156} width={20.4} height={4} rx={2} fill={t.foreground} fillOpacity={0.32} />
          <Rect x={196} y={150} width={18} height={12} rx={6} fill={t.accent} fillOpacity={0.25} />
          <Circle cx={202} cy={156} r={4} fill={t.foreground} />
        </>
      ),
    },
    {
      box: [198, 138, 56, 56],
      at: [0.55, 1],
      dy: 0,
      from: 0.5,
      show: (s) => !s.repository || s.repository === 'idle' || s.repository === 'checking',
      draw: (t) => (
        <>
          <Circle cx={226} cy={166} r={22} fill={t.screenBackground} />
          <Circle
            cx={226}
            cy={166}
            r={19}
            fill={t.overlay}
            stroke={t.subtle}
            strokeOpacity={0.8}
            strokeWidth={2}
            strokeDasharray="4 4.5"
          />
          <Path
            transform="translate(217 157) scale(0.75)"
            d="M7.5 11h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18.5v-6A1.5 1.5 0 0 1 7.5 11zM9 11V8.5a3 3 0 0 1 6 0V11"
            fill="none"
            stroke={t.subtle}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [220, 141, 31, 31],
      at: [0.55, 1],
      dy: 0,
      from: 0.5,
      show: (s) => s.repository === 'checking',
      draw: (t) => (
        <>
          <Path d="M226 147a19 19 0 0 1 19 19" fill="none" stroke={t.accent} strokeWidth={3.5} strokeLinecap="round" />
        </>
      ),
    },
    {
      box: [193, 133, 66, 81],
      at: [0.55, 1],
      dy: 0,
      from: 0.3,
      spin: -30,
      show: (s) => s.repository === 'verified',
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill={t.success} />
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill="#000000" fillOpacity={0.3} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill={t.success} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill="#000000" fillOpacity={0.2} />
          <Circle cx={226} cy={166} r={27} fill={t.screenBackground} />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill={t.success}
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="url(#shade)"
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="none"
            stroke="url(#edge)"
            strokeWidth={1.5}
          />
          <Circle cx={226} cy={166} r={16} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} />
          <Path
            transform="translate(215 155) scale(0.9167)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke={t.successForeground}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [193, 133, 66, 81],
      at: [0.55, 1],
      dy: 0,
      from: 0.3,
      spin: -30,
      show: (s) => s.repository === 'untrusted',
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill={t.warning} />
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill="#000000" fillOpacity={0.3} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill={t.warning} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill="#000000" fillOpacity={0.2} />
          <Circle cx={226} cy={166} r={27} fill={t.screenBackground} />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill={t.warning}
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="url(#shade)"
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="none"
            stroke="url(#edge)"
            strokeWidth={1.5}
          />
          <Circle cx={226} cy={166} r={16} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} />
          <Path
            transform="translate(215 155) scale(0.9167)"
            d="M12 6.5v7M12 17.4v.1"
            fill="none"
            stroke={t.warningForeground}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [193, 133, 66, 81],
      at: [0.55, 1],
      dy: 0,
      from: 0.3,
      spin: -30,
      show: (s) => s.repository === 'failed',
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill={t.danger} />
          <Path d="M214 178L208 204L218 199L223 208L228 184Z" fill="#000000" fillOpacity={0.3} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill={t.danger} />
          <Path d="M238 178L244 204L234 199L229 208L224 184Z" fill="#000000" fillOpacity={0.2} />
          <Circle cx={226} cy={166} r={27} fill={t.screenBackground} />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill={t.danger}
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="url(#shade)"
          />
          <Path
            d="M226 145.5Q232.5 141.9 236.3 148.2Q243.7 148.3 243.8 155.8Q250.1 159.5 246.5 166Q250.1 172.5 243.8 176.3Q243.7 183.7 236.3 183.8Q232.5 190.1 226 186.5Q219.5 190.1 215.8 183.8Q208.3 183.7 208.2 176.3Q201.9 172.5 205.5 166Q201.9 159.5 208.2 155.8Q208.3 148.3 215.8 148.2Q219.5 141.9 226 145.5Z"
            fill="none"
            stroke="url(#edge)"
            strokeWidth={1.5}
          />
          <Circle cx={226} cy={166} r={16} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} />
          <Path
            transform="translate(215 155) scale(0.9167)"
            d="M7.5 7.5l9 9M16.5 7.5l-9 9"
            fill="none"
            stroke={t.dangerForeground}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [62, 22, 228, 158],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(250 34) scale(5.5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
          />
          <Path
            transform="translate(84 40) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.75}
          />
          <Circle cx={70} cy={172} r={2} fill={t.accent} fillOpacity={0.7} />
          <Circle cx={282} cy={110} r={1.6} fill={t.foreground} fillOpacity={0.55} />
        </>
      ),
    },
  ],
  extensions: [
    {
      box: [4, 4, 312, 212],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.16} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.056} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={110} rx={150} ry={100} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [44, 34, 76, 76],
      at: [0.05, 0.5],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={50} y={40} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(68 58) scale(1.1667)"
            d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.6-6.2c.6-.4.6-1.4 0-1.8L10.1 4.9c-.7-.4-1.6.1-1.6.9z"
            fill={t.foreground}
            fillOpacity={0.32}
          />
        </>
      ),
    },
    {
      box: [30, 28, 104, 98],
      at: [0.45, 0.8],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 0,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#e8496d" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#e8496d" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#ff9e7a" stopOpacity={1} />
              <Stop offset={1} stopColor="#e8496d" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={82} cy={80} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={50} y={40} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={50} y={40} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(68 58) scale(1.1667)"
            d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.6-6.2c.6-.4.6-1.4 0-1.8L10.1 4.9c-.7-.4-1.6.1-1.6.9z"
            fill="#ffffff"
          />
          <Circle cx={108} cy={46} r={11.5} fill={t.screenBackground} />
          <Circle cx={108} cy={46} r={9} fill="#ffffff" />
          <Path
            transform="translate(101.3 39.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#e8496d"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [122, 34, 76, 76],
      at: [0.11, 0.56],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={128} y={40} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(146 58) scale(1.1667)"
            d="M3 6.2C5.6 4.8 8.6 4.9 12 7c3.4-2.1 6.4-2.2 9-.8v12.6c-2.6-1.4-5.6-1.3-9 .8-3.4-2.1-6.4-2.2-9-.8zM12 7v12.6"
            fill="none"
            stroke={t.foreground}
            strokeOpacity={0.32}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [108, 28, 104, 98],
      at: [0.5, 0.84],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 1,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#6c43d8" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#6c43d8" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#c39bff" stopOpacity={1} />
              <Stop offset={1} stopColor="#6c43d8" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={160} cy={80} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={128} y={40} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={128} y={40} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(146 58) scale(1.1667)"
            d="M3 6.2C5.6 4.8 8.6 4.9 12 7c3.4-2.1 6.4-2.2 9-.8v12.6c-2.6-1.4-5.6-1.3-9 .8-3.4-2.1-6.4-2.2-9-.8zM12 7v12.6"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={186} cy={46} r={11.5} fill={t.screenBackground} />
          <Circle cx={186} cy={46} r={9} fill="#ffffff" />
          <Path
            transform="translate(179.3 39.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#6c43d8"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [200, 34, 76, 76],
      at: [0.17, 0.62],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={206} y={40} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(224 58) scale(1.1667)"
            d="M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM8 3.5v17M16 3.5v17M3.5 9H8M3.5 15H8M16 9h4.5M16 15h4.5"
            fill="none"
            stroke={t.foreground}
            strokeOpacity={0.32}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [186, 28, 104, 98],
      at: [0.55, 0.88],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 2,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#1f8aa0" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#1f8aa0" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#6fe3cc" stopOpacity={1} />
              <Stop offset={1} stopColor="#1f8aa0" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={238} cy={80} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={206} y={40} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={206} y={40} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(224 58) scale(1.1667)"
            d="M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM8 3.5v17M16 3.5v17M3.5 9H8M3.5 15H8M16 9h4.5M16 15h4.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={264} cy={46} r={11.5} fill={t.screenBackground} />
          <Circle cx={264} cy={46} r={9} fill="#ffffff" />
          <Path
            transform="translate(257.3 39.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#1f8aa0"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [44, 112, 76, 76],
      at: [0.23, 0.68],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={50} y={118} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(68 136) scale(1.1667)"
            d="M5 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8.5 3l3.5 4 3.5-4"
            fill="none"
            stroke={t.foreground}
            strokeOpacity={0.32}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [30, 106, 104, 98],
      at: [0.6, 0.92],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 3,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#e8496d" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#e8496d" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#ff9e7a" stopOpacity={1} />
              <Stop offset={1} stopColor="#e8496d" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={82} cy={158} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={50} y={118} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={50} y={118} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(68 136) scale(1.1667)"
            d="M5 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8.5 3l3.5 4 3.5-4"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={108} cy={124} r={11.5} fill={t.screenBackground} />
          <Circle cx={108} cy={124} r={9} fill="#ffffff" />
          <Path
            transform="translate(101.3 117.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#e8496d"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [122, 112, 76, 76],
      at: [0.29, 0.74],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={128} y={118} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(146 136) scale(1.1667)"
            d="M7 3.5h10a1 1 0 0 1 1 1v15.5l-6-4-6 4V4.5a1 1 0 0 1 1-1z"
            fill="none"
            stroke={t.foreground}
            strokeOpacity={0.32}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [108, 106, 104, 98],
      at: [0.65, 0.96],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 4,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#6c43d8" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#6c43d8" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#c39bff" stopOpacity={1} />
              <Stop offset={1} stopColor="#6c43d8" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={160} cy={158} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={128} y={118} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={128} y={118} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(146 136) scale(1.1667)"
            d="M7 3.5h10a1 1 0 0 1 1 1v15.5l-6-4-6 4V4.5a1 1 0 0 1 1-1z"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={186} cy={124} r={11.5} fill={t.screenBackground} />
          <Circle cx={186} cy={124} r={9} fill="#ffffff" />
          <Path
            transform="translate(179.3 117.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#6c43d8"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [200, 112, 76, 76],
      at: [0.35, 0.8],
      dy: 14,
      from: 0.8,
      draw: (t) => (
        <>
          <Rect x={206} y={118} width={64} height={64} rx={18} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Path
            transform="translate(224 136) scale(1.1667)"
            d="M5 6.5h14A1.5 1.5 0 0 1 20.5 8v2.3a1.9 1.9 0 0 0 0 3.4V16a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16v-2.3a1.9 1.9 0 0 0 0-3.4V8A1.5 1.5 0 0 1 5 6.5zM14.5 6.5v2M14.5 11v2M14.5 15.5v2"
            fill="none"
            stroke={t.foreground}
            strokeOpacity={0.32}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [186, 106, 104, 98],
      at: [0.7, 1],
      dy: 0,
      from: 0.85,
      show: (s) => (s.extensions?.picked ?? 4) > 5,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="halo" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#1f8aa0" stopOpacity={0.55} />
              <Stop offset={1} stopColor="#1f8aa0" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="fill" x1={0} y1={0} x2={1} y2={1}>
              <Stop offset={0} stopColor="#6fe3cc" stopOpacity={1} />
              <Stop offset={1} stopColor="#1f8aa0" stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={238} cy={158} rx={46} ry={40} fill="url(#halo)" />
          <Rect x={206} y={118} width={64} height={64} rx={18} fill="url(#fill)" />
          <Rect x={206} y={118} width={64} height={64} rx={18} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(224 136) scale(1.1667)"
            d="M5 6.5h14A1.5 1.5 0 0 1 20.5 8v2.3a1.9 1.9 0 0 0 0 3.4V16a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16v-2.3a1.9 1.9 0 0 0 0-3.4V8A1.5 1.5 0 0 1 5 6.5zM14.5 6.5v2M14.5 11v2M14.5 15.5v2"
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={264} cy={124} r={11.5} fill={t.screenBackground} />
          <Circle cx={264} cy={124} r={9} fill="#ffffff" />
          <Path
            transform="translate(257.3 117.3) scale(0.5625)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke="#1f8aa0"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [16, 22, 288, 175],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(36 40) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
          />
          <Path
            transform="translate(292 186) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.85}
          />
          <Circle cx={296} cy={30} r={2} fill={t.foreground} fillOpacity={0.6} />
          <Circle cx={24} cy={176} r={1.8} fill={t.foreground} fillOpacity={0.5} />
        </>
      ),
    },
  ],
  preferences: [
    {
      box: [-6, -6, 312, 212],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: () => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#ff8576" stopOpacity={0.16} />
              <Stop offset={0.55} stopColor="#ff8576" stopOpacity={0.056} />
              <Stop offset={1} stopColor="#ff8576" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={150} cy={100} rx={150} ry={100} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [16, 16, 212, 146],
      at: [0, 0.5],
      dy: 16,
      from: 0.9,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={122} cy={150} rx={100} ry={6} fill="url(#soft)" />
          <Rect x={22} y={22} width={200} height={124} rx={16} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Defs>
            <ClipPath id="sunc">
              <Rect x={28} y={28} width={188} height={112} rx={10} />
            </ClipPath>
          </Defs>
          <G clipPath="url(#sunc)">
            <Defs>
              <LinearGradient id="suns" x1={0} y1={0} x2={0} y2={1}>
                <Stop offset={0} stopColor="#ffcf8f" stopOpacity={1} />
                <Stop offset={0.45} stopColor="#ff8576" stopOpacity={1} />
                <Stop offset={1} stopColor="#a63d84" stopOpacity={1} />
              </LinearGradient>
              <RadialGradient id="sung" cx={0.5} cy={0.5} r={0.5}>
                <Stop offset={0} stopColor="#fff2c7" stopOpacity={0.85} />
                <Stop offset={1} stopColor="#fff2c7" stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id="sunl" x1={0} y1={0} x2={0} y2={1}>
                <Stop offset={0} stopColor="#5b2a77" stopOpacity={1} />
                <Stop offset={1} stopColor="#2b1440" stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={28} y={28} width={188} height={112} fill="url(#suns)" />
            <Circle cx={122} cy={90.7} r={56.4} fill="url(#sung)" />
            <Circle cx={122} cy={90.7} r={20.7} fill="#fff0c2" />
            <Path
              d="M28 106.4L65.6 79.5L95.7 97.4L140.8 70.6L185.9 99.7L216 88.5V117.6H28Z"
              fill="#8a3f8f"
              fillOpacity={0.9}
            />
            <Path d="M28 117.6L80.6 93L122 113.1L167.1 95.2L216 113.1V117.6H28Z" fill="#4a2068" />
            <Rect x={28} y={117.6} width={188} height={22.4} fill="url(#sunl)" />
          </G>
          <Rect x={28.5} y={28.5} width={187} height={111} rx={9.5} fill="none" stroke="#ffffff" strokeOpacity={0.16} />
          <Rect x={38} y={132} width={168} height={2.5} rx={1.25} fill="#ffffff" fillOpacity={0.35} />
          <Rect x={38} y={132} width={64} height={2.5} rx={1.25} fill={t.accent} />
        </>
      ),
    },
    {
      box: [56, 102, 132, 31],
      at: [0.35, 0.75],
      dy: 8,
      from: 0.9,
      draw: () => (
        <>
          <Rect x={62} y={108} width={120} height={19} rx={5} fill="#000000" fillOpacity={0.62} />
          <SvgText x={122} y={121.5} textAnchor="middle" fontSize={10.5} fontWeight="600" fill="#ffffff">
            {'Shall we begin?'}
          </SvgText>
        </>
      ),
    },
    {
      box: [230, 12, 72, 53],
      at: [0.3, 0.7],
      dx: 18,
      dy: 0,
      spin: 8,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M248 18H284A12 12 0 0 1 296 30V40A12 12 0 0 1 284 52H258L246 59L250 52H248A12 12 0 0 1 236 40V30A12 12 0 0 1 248 18Z"
            fill={t.accent}
          />
          <Path
            d="M248 18H284A12 12 0 0 1 296 30V40A12 12 0 0 1 284 52H258L246 59L250 52H248A12 12 0 0 1 236 40V30A12 12 0 0 1 248 18Z"
            fill="url(#shade)"
          />
          <Path
            d="M248 18H284A12 12 0 0 1 296 30V40A12 12 0 0 1 284 52H258L246 59L250 52H248A12 12 0 0 1 236 40V30A12 12 0 0 1 248 18Z"
            fill="none"
            stroke="url(#edge)"
            strokeWidth={1.5}
          />
          <SvgText x={266} y={40.5} textAnchor="middle" fontSize={16} fontWeight="700" fill={t.accentForeground}>
            {'Aa'}
          </SvgText>
        </>
      ),
    },
    {
      box: [240, 58, 66, 53],
      at: [0.38, 0.78],
      dx: 18,
      dy: 0,
      spin: 8,
      draw: (t) => (
        <>
          <Path
            d="M258 64H288A12 12 0 0 1 300 76V86A12 12 0 0 1 288 98H286L290 105L278 98H258A12 12 0 0 1 246 86V76A12 12 0 0 1 258 64Z"
            fill={t.overlay}
            stroke={t.border}
            strokeWidth={1.2}
          />
          <SvgText x={273} y={86.5} textAnchor="middle" fontSize={16} fontWeight="700" fill={t.foreground}>
            {'あ'}
          </SvgText>
        </>
      ),
    },
    {
      box: [228, 102, 70, 53],
      at: [0.46, 0.86],
      dx: 18,
      dy: 0,
      spin: 8,
      draw: (t) => (
        <>
          <Path
            d="M246 108H280A12 12 0 0 1 292 120V130A12 12 0 0 1 280 142H256L244 149L248 142H246A12 12 0 0 1 234 130V120A12 12 0 0 1 246 108Z"
            fill={t.overlay}
            stroke={t.border}
            strokeWidth={1.2}
          />
          <SvgText x={263} y={130.5} textAnchor="middle" fontSize={16} fontWeight="700" fill={t.foreground}>
            {'文'}
          </SvgText>
        </>
      ),
    },
    {
      box: [16, 152, 234, 60],
      at: [0.45, 0.95],
      dy: 14,
      draw: (t, texts) => (
        <>
          <Rect x={22} y={158} width={222} height={48} rx={14} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Defs>
            <ClipPath id="thc">
              <Rect x={30} y={164} width={26} height={36} rx={6} />
            </ClipPath>
          </Defs>
          <G clipPath="url(#thc)">
            <Defs>
              <LinearGradient id="ths" x1={0} y1={0} x2={0} y2={1}>
                <Stop offset={0} stopColor="#ffc1dc" stopOpacity={1} />
                <Stop offset={0.5} stopColor="#c084ee" stopOpacity={1} />
                <Stop offset={1} stopColor="#5a3cc2" stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={30} y={164} width={26} height={36} fill="url(#ths)" />
            <Circle cx={43} cy={179.1} r={6.8} fill="#ffe1ee" fillOpacity={0.55} />
            <Path d="M32.6 177Q43 174.4 53.4 177L52.4 179.1Q43 177.3 33.6 179.1Z" fill="#2c1552" />
            <Rect x={35.2} y={182} width={15.6} height={1.6} fill="#2c1552" />
            <Rect x={37} y={178.4} width={2} height={21.6} fill="#2c1552" />
            <Rect x={47} y={178.4} width={2} height={21.6} fill="#2c1552" />
            <Path d="M30 196.4Q43 193.5 56 196.4V200H30Z" fill="#241046" />
            <Ellipse cx={34.2} cy={170.5} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(30 34.2 170.5)" />
            <Ellipse cx={51.8} cy={186.3} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(-20 51.8 186.3)" />
            <Ellipse cx={53.4} cy={169.8} rx={1.4} ry={0.9} fill="#ffe3f0" transform="rotate(60 53.4 169.8)" />
          </G>
          <Rect x={30.5} y={164.5} width={25} height={35} rx={5.5} fill="none" stroke="#ffffff" strokeOpacity={0.16} />
          <SvgText x={66} y={179} fontSize={12.5} fontWeight="700" fill={t.foreground}>
            {texts.titleMain}
          </SvgText>
          <SvgText x={66} y={195} fontSize={10.5} fill={t.subtle}>
            {texts.titleAlt}
          </SvgText>
        </>
      ),
    },
    {
      box: [4, 60, 307, 154],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(300 168) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.9}
          />
          <Path
            transform="translate(14 70) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill="#ffcf8f"
            fillOpacity={0.9}
          />
          <Circle cx={268} cy={206} r={1.8} fill={t.foreground} fillOpacity={0.5} />
        </>
      ),
    },
  ],
  backup: [
    {
      box: [14, -2, 292, 204],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.2} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.07} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={100} rx={140} ry={96} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [72, 27, 176, 134],
      at: [0.3, 0.8],
      dy: 0,
      from: 0.85,
      spin: -40,
      draw: (t) => (
        <>
          <Path
            d="M86 132A80 80 0 0 1 112 34"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.45}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeDasharray="0.1 6.5"
          />
          <Path
            d="M106 36l7-3-1 8"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.6}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M234 56A80 80 0 0 1 208 154"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.45}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeDasharray="0.1 6.5"
          />
          <Path
            d="M214 152l-7 3 1-8"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.6}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [94, 32, 132, 140],
      at: [0, 0.5],
      dy: 16,
      from: 0.9,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="vb" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor={t.overlay} stopOpacity={1} />
              <Stop offset={1} stopColor={t.surfaceTertiary} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={160} cy={160} rx={60} ry={6} fill="url(#soft)" />
          <Rect x={118} y={146} width={14} height={10} rx={3} fill={t.border} />
          <Rect x={188} y={146} width={14} height={10} rx={3} fill={t.border} />
          <Rect x={108} y={38} width={104} height={112} rx={20} fill="url(#vb)" stroke={t.border} strokeWidth={1.5} />
          <Rect
            x={108.75}
            y={38.75}
            width={102.5}
            height={110.5}
            rx={19.25}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.07}
          />
          <Rect x={116} y={46} width={88} height={96} rx={12} fill="none" stroke={t.separator} strokeWidth={1.5} />
          <Rect x={103} y={58} width={9} height={18} rx={3} fill={t.border} />
          <Rect x={103} y={112} width={9} height={18} rx={3} fill={t.border} />
          <Circle cx={160} cy={94} r={32} fill={t.surface} stroke={t.border} strokeWidth={2} />
        </>
      ),
    },
    {
      box: [130, 63, 60, 61],
      at: [0.25, 0.72],
      dy: 0,
      from: 0.9,
      spin: -120,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Circle
            cx={160}
            cy={94}
            r={24}
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.5}
            strokeWidth={2}
            strokeDasharray="2 4.3"
          />
          <Path
            d="M160 94L160 74M160 94L142.7 104M160 94L177.3 104"
            stroke={t.accent}
            strokeWidth={3.4}
            strokeLinecap="round"
          />
          <Circle cx={160} cy={74} r={4.2} fill={t.accent} />
          <Circle cx={142.7} cy={104} r={4.2} fill={t.accent} />
          <Circle cx={177.3} cy={104} r={4.2} fill={t.accent} />
          <Circle cx={160} cy={94} r={8} fill={t.accent} />
          <Circle cx={160} cy={94} r={8} fill="url(#shade)" />
          <Circle cx={160} cy={94} r={8} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
        </>
      ),
    },
    {
      box: [10, 47, 90, 56],
      at: [0.15, 0.6],
      dx: -26,
      dy: 0,
      spin: -7,
      draw: (t) => (
        <>
          <G transform="rotate(-7 55 75)">
            <Rect x={18} y={58} width={74} height={34} rx={10} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
            <Circle cx={35} cy={75} r={10} fill={t.accent} fillOpacity={0.16} />
            <Path
              transform="translate(28.5 69) scale(0.5417)"
              d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 7.5V12l3 2"
              fill="none"
              stroke={t.accent}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Rect x={50} y={69} width={32} height={4} rx={2} fill={t.foreground} fillOpacity={0.75} />
            <Rect x={50} y={76} width={19.2} height={4} rx={2} fill={t.foreground} fillOpacity={0.32} />
          </G>
        </>
      ),
    },
    {
      box: [220, 30, 92, 54],
      at: [0.22, 0.67],
      dx: 26,
      dy: 0,
      spin: 6,
      draw: (t) => (
        <>
          <G transform="rotate(6 266 57)">
            <Rect x={228} y={40} width={76} height={34} rx={10} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
            <Circle cx={245} cy={57} r={10} fill="#ff5d8f" fillOpacity={0.16} />
            <Path
              transform="translate(238.5 51) scale(0.5417)"
              d="M12 20.3s-8-4.9-8-11A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9c0 6.1-8 11-8 11z"
              fill="#ff5d8f"
            />
            <Rect x={260} y={51} width={34} height={4} rx={2} fill={t.foreground} fillOpacity={0.75} />
            <Rect x={260} y={58} width={20.4} height={4} rx={2} fill={t.foreground} fillOpacity={0.32} />
          </G>
        </>
      ),
    },
    {
      box: [180, 98, 64, 76],
      at: [0.5, 0.92],
      dy: 0,
      from: 0.4,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M212 104L238 114V132C238 150 226 162 212 168C198 162 186 150 186 132V114Z"
            fill={t.screenBackground}
            stroke={t.screenBackground}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <Path d="M212 104L238 114V132C238 150 226 162 212 168C198 162 186 150 186 132V114Z" fill={t.accent} />
          <Path d="M212 104L238 114V132C238 150 226 162 212 168C198 162 186 150 186 132V114Z" fill="url(#shade)" />
          <Path
            d="M212 104L238 114V132C238 150 226 162 212 168C198 162 186 150 186 132V114Z"
            fill="none"
            stroke="url(#edge)"
            strokeWidth={1.5}
          />
          <Path
            transform="translate(200 122) scale(1)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke={t.accentForeground}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [106, 170, 108, 40],
      at: [0.6, 1],
      dy: 10,
      draw: (t, texts) => (
        <>
          <Rect x={112} y={176} width={96} height={28} rx={14} fill={t.overlay} stroke={t.border} strokeWidth={1.2} />
          <Path
            transform="translate(122.5 182.5) scale(0.625)"
            d="M6 5.5h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2zM4 10h16M8.5 3.5v4M15.5 3.5v4"
            fill="none"
            stroke={t.accent}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <SvgText x={142} y={194} fontSize={11.5} fontWeight="700" fill={t.foreground}>
            {texts.backup}
          </SvgText>
        </>
      ),
    },
    {
      box: [32, 19, 269, 185],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(56 30) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.9}
          />
          <Path
            transform="translate(290 120) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.7}
          />
          <Circle cx={40} cy={156} r={1.8} fill={t.accent} fillOpacity={0.7} />
          <Circle cx={262} cy={196} r={1.6} fill={t.foreground} fillOpacity={0.5} />
        </>
      ),
    },
  ],
  network: [
    {
      box: [4, 10, 312, 204],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.16} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.056} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={112} rx={150} ry={96} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [22, 56, 72, 132],
      at: [0, 0.45],
      dx: -24,
      dy: 0,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={58} cy={178} rx={30} ry={4} fill="url(#soft)" />
          <Rect x={28} y={62} width={60} height={110} rx={14} fill={t.surface} stroke={t.border} strokeWidth={1.5} />
          <Rect x={32.5} y={66.5} width={51} height={101} rx={9.5} fill={t.screenBackground} />
          <Rect x={49} y={72} width={18} height={4} rx={2} fill={t.border} />
          <G opacity={1}>
            <Defs>
              <ClipPath id="php0c">
                <Rect x={39} y={86} width={16} height={22} rx={4} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#php0c)">
              <Defs>
                <LinearGradient id="php0s" x1={0} y1={0} x2={0} y2={1}>
                  <Stop offset={0} stopColor="#7086ff" stopOpacity={1} />
                  <Stop offset={0.55} stopColor="#3a3db4" stopOpacity={1} />
                  <Stop offset={1} stopColor="#1a1b5a" stopOpacity={1} />
                </LinearGradient>
                <RadialGradient id="php0m" cx={0.5} cy={0.5} r={0.5}>
                  <Stop offset={0} stopColor="#fff4cc" stopOpacity={0.75} />
                  <Stop offset={1} stopColor="#fff4cc" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x={39} y={86} width={16} height={22} fill="url(#php0s)" />
              <Circle cx={50.5} cy={92.6} r={3.5} fill="url(#php0m)" />
              <Circle cx={50.5} cy={92.6} r={1.4} fill="#fff4cc" />
              <Circle cx={41.9} cy={90.4} r={0.9} fill="#ffffff" fillOpacity={0.9} />
              <Circle cx={44.8} cy={88.6} r={0.7} fill="#ffffff" fillOpacity={0.7} />
              <Circle cx={47} cy={93} r={0.8} fill="#ffffff" fillOpacity={0.8} />
              <Circle cx={53.4} cy={98.1} r={0.7} fill="#ffffff" fillOpacity={0.6} />
              <Circle cx={43.5} cy={94.8} r={0.6} fill="#ffffff" fillOpacity={0.6} />
              <Path d="M39 102.3Q42.5 97 46.4 101.4T55 99.2V108H39Z" fill="#2c2e8c" />
              <Path d="M39 104.9Q44.8 101 49.6 104.5T55 103.6V108H39Z" fill="#15174d" />
            </G>
            <Rect x={39.5} y={86.5} width={15} height={21} rx={3.5} fill="none" stroke="#ffffff" strokeOpacity={0.16} />
            <Rect x={60} y={91} width={14} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
            <Rect x={60} y={98} width={8.4} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
            <Defs>
              <ClipPath id="php1c">
                <Rect x={39} y={115} width={16} height={22} rx={4} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#php1c)">
              <Defs>
                <LinearGradient id="php1s" x1={0} y1={0} x2={0} y2={1}>
                  <Stop offset={0} stopColor="#ffcf8f" stopOpacity={1} />
                  <Stop offset={0.45} stopColor="#ff8576" stopOpacity={1} />
                  <Stop offset={1} stopColor="#a63d84" stopOpacity={1} />
                </LinearGradient>
                <RadialGradient id="php1g" cx={0.5} cy={0.5} r={0.5}>
                  <Stop offset={0} stopColor="#fff2c7" stopOpacity={0.85} />
                  <Stop offset={1} stopColor="#fff2c7" stopOpacity={0} />
                </RadialGradient>
                <LinearGradient id="php1l" x1={0} y1={0} x2={0} y2={1}>
                  <Stop offset={0} stopColor="#5b2a77" stopOpacity={1} />
                  <Stop offset={1} stopColor="#2b1440" stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect x={39} y={115} width={16} height={22} fill="url(#php1s)" />
              <Circle cx={47} cy={127.3} r={4.8} fill="url(#php1g)" />
              <Circle cx={47} cy={127.3} r={1.8} fill="#fff0c2" />
              <Path
                d="M39 130.4L42.2 125.1L44.8 128.6L48.6 123.4L52.4 129.1L55 126.9V132.6H39Z"
                fill="#8a3f8f"
                fillOpacity={0.9}
              />
              <Path d="M39 132.6L43.5 127.8L47 131.7L50.8 128.2L55 131.7V132.6H39Z" fill="#4a2068" />
              <Rect x={39} y={132.6} width={16} height={4.4} fill="url(#php1l)" />
            </G>
            <Rect
              x={39.5}
              y={115.5}
              width={15}
              height={21}
              rx={3.5}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.16}
            />
            <Rect x={60} y={120} width={14} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
            <Rect x={60} y={127} width={8.4} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
            <Defs>
              <ClipPath id="php2c">
                <Rect x={39} y={144} width={16} height={22} rx={4} />
              </ClipPath>
            </Defs>
            <G clipPath="url(#php2c)">
              <Defs>
                <LinearGradient id="php2s" x1={0} y1={0} x2={0} y2={1}>
                  <Stop offset={0} stopColor="#ffc1dc" stopOpacity={1} />
                  <Stop offset={0.5} stopColor="#c084ee" stopOpacity={1} />
                  <Stop offset={1} stopColor="#5a3cc2" stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect x={39} y={144} width={16} height={22} fill="url(#php2s)" />
              <Circle cx={47} cy={153.2} r={4.2} fill="#ffe1ee" fillOpacity={0.55} />
              <Path d="M40.6 151.9Q47 150.4 53.4 151.9L52.8 153.2Q47 152.1 41.2 153.2Z" fill="#2c1552" />
              <Rect x={42.2} y={155} width={9.6} height={1} fill="#2c1552" />
              <Rect x={43.3} y={152.8} width={1.2} height={13.2} fill="#2c1552" />
              <Rect x={49.5} y={152.8} width={1.2} height={13.2} fill="#2c1552" />
              <Path d="M39 163.8Q47 162 55 163.8V166H39Z" fill="#241046" />
              <Ellipse cx={41.6} cy={148} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(30 41.6 148)" />
              <Ellipse cx={52.4} cy={157.6} rx={1.6} ry={1} fill="#ffe3f0" transform="rotate(-20 52.4 157.6)" />
              <Ellipse cx={53.4} cy={147.5} rx={1.4} ry={0.9} fill="#ffe3f0" transform="rotate(60 53.4 147.5)" />
            </G>
            <Rect
              x={39.5}
              y={144.5}
              width={15}
              height={21}
              rx={3.5}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.16}
            />
            <Rect x={60} y={149} width={14} height={4} rx={2} fill={t.foreground} fillOpacity={0.8} />
            <Rect x={60} y={156} width={8.4} height={4} rx={2} fill={t.foreground} fillOpacity={0.35} />
          </G>
        </>
      ),
    },
    {
      box: [220, 74, 84, 84],
      at: [0.08, 0.53],
      dx: 24,
      dy: 0,
      spin: 30,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="gl" cx={252} cy={104} r={46} gradientUnits="userSpaceOnUse">
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.32} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0.08} />
            </RadialGradient>
          </Defs>
          <Circle cx={262} cy={116} r={36} fill="url(#gl)" stroke={t.accent} strokeWidth={2.6} />
          <Ellipse
            cx={262}
            cy={116}
            rx={14}
            ry={36}
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.7}
            strokeWidth={1.8}
          />
          <Path d="M226 116H298M231 98H293M231 134H293" stroke={t.accent} strokeOpacity={0.7} strokeWidth={1.8} />
          <Path d="M262 80V152" stroke={t.accent} strokeOpacity={0.7} strokeWidth={1.8} />
          <Path
            d="M240 92A32 32 0 0 1 258 83"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.5}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </>
      ),
    },
    {
      box: [122, 78, 76, 110],
      at: [0.2, 0.62],
      dy: -18,
      from: 0.92,
      draw: () => (
        <>
          <Defs>
            <RadialGradient id="soft" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0.5} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="br" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ec8a6c" stopOpacity={1} />
              <Stop offset={1} stopColor="#b9503b" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={160} cy={178} rx={32} ry={4} fill="url(#soft)" />
          <Rect x={136} y={84} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={85} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={160} y={84} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={161.5} y={85} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={136} y={99} width={11} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={100} width={8} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={149} y={99} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={150.5} y={100} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={173} y={99} width={13} height={13} rx={3} fill="url(#br)" />
          <Rect x={174.5} y={100} width={10} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={136} y={114} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={115} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={160} y={114} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={161.5} y={115} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={136} y={129} width={11} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={130} width={8} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={149} y={129} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={150.5} y={130} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={173} y={129} width={13} height={13} rx={3} fill="url(#br)" />
          <Rect x={174.5} y={130} width={10} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={136} y={144} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={145} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={160} y={144} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={161.5} y={145} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={136} y={159} width={11} height={13} rx={3} fill="url(#br)" />
          <Rect x={137.5} y={160} width={8} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={149} y={159} width={22} height={13} rx={3} fill="url(#br)" />
          <Rect x={150.5} y={160} width={19} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
          <Rect x={173} y={159} width={13} height={13} rx={3} fill="url(#br)" />
          <Rect x={174.5} y={160} width={10} height={2} rx={1} fill="#ffffff" fillOpacity={0.25} />
        </>
      ),
    },
    {
      box: [86, 93, 51, 45],
      at: [0.4, 0.8],
      dy: 0,
      from: 0.3,
      show: (s) => s.network !== 'working',
      draw: (t) => (
        <>
          <Path
            d="M92 132H128"
            stroke={t.danger}
            strokeOpacity={0.7}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="0.1 6"
          />
          <Circle cx={118} cy={112} r={12.5} fill={t.screenBackground} />
          <Circle cx={118} cy={112} r={10} fill={t.danger} />
          <Path
            transform="translate(110.5 104.5) scale(0.625)"
            d="M7.5 7.5l9 9M16.5 7.5l-9 9"
            fill="none"
            stroke={t.dangerForeground}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [78, 33, 176, 69],
      at: [0.45, 0.9],
      dy: 8,
      from: 0.9,
      show: (s) => s.network !== 'working',
      draw: (t) => (
        <>
          <Path
            d="M84 96C104 26 222 22 248 80"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.18}
            strokeWidth={12}
            strokeLinecap="round"
          />
          <Path
            d="M84 96C104 26 222 22 248 80"
            fill="none"
            stroke={t.accent}
            strokeOpacity={0.55}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="0.1 7"
          />
        </>
      ),
    },
    {
      box: [78, 33, 176, 69],
      at: [0.45, 0.9],
      dy: 8,
      from: 0.9,
      show: (s) => s.network === 'working',
      draw: (t) => (
        <>
          <Path
            d="M84 96C104 26 222 22 248 80"
            fill="none"
            stroke={t.success}
            strokeOpacity={0.18}
            strokeWidth={12}
            strokeLinecap="round"
          />
          <Path
            d="M84 96C104 26 222 22 248 80"
            fill="none"
            stroke={t.success}
            strokeOpacity={1}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray="10 6"
          />
        </>
      ),
    },
    {
      box: [141, 17, 46, 46],
      at: [0.6, 1],
      dy: 0,
      from: 0.4,
      show: (s) => s.network !== 'working',
      draw: (t) => (
        <>
          <Circle cx={164} cy={40} r={17} fill={t.screenBackground} />
          <Circle cx={164} cy={40} r={14.5} fill={t.overlay} stroke={t.accent} strokeWidth={1.6} />
          <Path
            transform="translate(155.5 31.5) scale(0.7083)"
            d="M7.5 11h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18.5v-6A1.5 1.5 0 0 1 7.5 11zM9 11V8.5a3 3 0 0 1 6 0V11"
            fill="none"
            stroke={t.accent}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [141, 17, 46, 46],
      at: [0.6, 1],
      dy: 0,
      from: 0.4,
      show: (s) => s.network === 'working',
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Circle cx={164} cy={40} r={17} fill={t.screenBackground} />
          <Circle cx={164} cy={40} r={14.5} fill={t.success} />
          <Circle cx={164} cy={40} r={14.5} fill="url(#shade)" />
          <Circle cx={164} cy={40} r={14.5} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Path
            transform="translate(155.5 31.5) scale(0.7083)"
            d="M7.5 11h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18.5v-6A1.5 1.5 0 0 1 7.5 11zM9 11V8.5a3 3 0 0 1 6 0V11"
            fill="none"
            stroke={t.successForeground}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [12, 30, 299, 168],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(300 54) scale(4.5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
            fillOpacity={0.9}
          />
          <Path
            transform="translate(22 40) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.7}
          />
          <Circle cx={214} cy={190} r={1.8} fill={t.accent} fillOpacity={0.6} />
        </>
      ),
    },
  ],
  done: [
    {
      box: [57, -5, 206, 206],
      at: [0, 0.6],
      dy: 0,
      from: 0.5,
      spin: -30,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="ray" cx={160} cy={98} r={100} gradientUnits="userSpaceOnUse">
              <Stop offset={0.3} stopColor={t.accent} stopOpacity={0.3} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path
            d="M193.6 103.3L257 122.2L256.1 125.6L191.7 110.2ZM186.4 119.4L231.9 167.5L229.5 169.9L181.4 124.4ZM172.2 129.7L187.6 194.1L184.2 195L165.3 131.6ZM154.7 131.6L135.8 195L132.4 194.1L147.8 129.7ZM138.6 124.4L90.5 169.9L88.1 167.5L133.6 119.4ZM128.3 110.2L63.9 125.6L63 122.2L126.4 103.3ZM126.4 92.7L63 73.8L63.9 70.4L128.3 85.8ZM133.6 76.6L88.1 28.5L90.5 26.1L138.6 71.6ZM147.8 66.3L132.4 1.9L135.8 1L154.7 64.4ZM165.3 64.4L184.2 1L187.6 1.9L172.2 66.3ZM181.4 71.6L229.5 26.1L231.9 28.5L186.4 76.6ZM191.7 85.8L256.1 70.4L257 73.8L193.6 92.7Z"
            fill="url(#ray)"
          />
        </>
      ),
    },
    {
      box: [64, 12, 192, 172],
      at: [0, 0.5],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Defs>
            <RadialGradient id="glow" cx={0.5} cy={0.5} r={0.5}>
              <Stop offset={0} stopColor={t.accent} stopOpacity={0.3} />
              <Stop offset={0.55} stopColor={t.accent} stopOpacity={0.105} />
              <Stop offset={1} stopColor={t.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={160} cy={98} rx={90} ry={80} fill="url(#glow)" />
        </>
      ),
    },
    {
      box: [122, 116, 76, 78],
      at: [0.25, 0.7],
      dy: -12,
      draw: () => (
        <>
          <Path d="M142 122L128 184L141 177L151 188L162 132Z" fill="#ff8a65" />
          <Path d="M142 122L128 184L141 177L151 188L162 132Z" fill="#000000" fillOpacity={0.18} />
          <Path d="M178 122L192 184L179 177L169 188L158 132Z" fill="#ff6b8b" />
          <Path d="M178 122L192 184L179 177L169 188L158 132Z" fill="#000000" fillOpacity={0.1} />
        </>
      ),
    },
    {
      box: [102, 40, 116, 116],
      at: [0.1, 0.6],
      dy: 0,
      from: 0.4,
      draw: (t) => (
        <>
          <Defs>
            <LinearGradient id="shade" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#000000" stopOpacity={0} />
              <Stop offset={1} stopColor="#000000" stopOpacity={0.28} />
            </LinearGradient>
            <LinearGradient id="edge" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset={0.45} stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Circle cx={160} cy={98} r={52} fill="none" stroke={t.accent} strokeOpacity={0.35} strokeWidth={3} />
          <Circle cx={160} cy={98} r={44} fill={t.accent} />
          <Circle cx={160} cy={98} r={44} fill="url(#shade)" />
          <Circle cx={160} cy={98} r={44} fill="none" stroke="url(#edge)" strokeWidth={1.5} />
          <Circle cx={160} cy={98} r={36} fill="none" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.5} />
        </>
      ),
    },
    {
      box: [139, 84, 42, 32],
      at: [0.4, 0.8],
      dy: 0,
      from: 0.6,
      draw: (t) => (
        <>
          <Path
            transform="translate(134 73) scale(2.1667)"
            d="M5.5 12.5l4.2 4.2L18.5 8"
            fill="none"
            stroke={t.accentForeground}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ),
    },
    {
      box: [70, 15, 192, 162],
      at: [0.45, 0.9],
      dy: 0,
      from: 0.35,
      draw: (t) => (
        <>
          <Rect x={91.5} y={42} width={9} height={4} rx={1.2} fill="#ff8a65" transform="rotate(24 96 44)" />
          <Circle cx={224} cy={40} r={3} fill="#ffd54f" />
          <Path
            d="M77 128q1.75 -4 3.5 0t3.5 0t3.5 0t3.5 0"
            fill="none"
            stroke={t.accent}
            strokeWidth={2.2}
            strokeLinecap="round"
            transform="rotate(20 84 128)"
          />
          <Rect x={231.5} y={138} width={9} height={4} rx={1.2} fill="#5ee0c8" transform="rotate(-30 236 140)" />
          <Circle cx={118} cy={24} r={3} fill="#b388ff" />
          <Circle cx={206} cy={168} r={3} fill="#ff6b8b" />
          <Rect x={111.5} y={164} width={9} height={4} rx={1.2} fill="#ffd54f" transform="rotate(60 116 166)" />
          <Path
            d="M241 96q1.75 -4 3.5 0t3.5 0t3.5 0t3.5 0"
            fill="none"
            stroke="#ff6b8b"
            strokeWidth={2.2}
            strokeLinecap="round"
            transform="rotate(-20 248 96)"
          />
        </>
      ),
    },
    {
      box: [19, 3, 284, 213],
      at: [0.55, 1],
      dy: 0,
      from: 0.5,
      draw: (t) => (
        <>
          <Rect x={35.5} y={38} width={9} height={4} rx={1.2} fill="#5ee0c8" transform="rotate(-24 40 40)" />
          <Circle cx={62} cy={96} r={3} fill="#ff6b8b" />
          <Path
            d="M25 152q1.75 -4 3.5 0t3.5 0t3.5 0t3.5 0"
            fill="none"
            stroke="#ffd54f"
            strokeWidth={2.2}
            strokeLinecap="round"
            transform="rotate(40 32 152)"
          />
          <Rect x={67.5} y={194} width={9} height={4} rx={1.2} fill="#b388ff" transform="rotate(10 72 196)" />
          <Path
            d="M273 34q1.75 -4 3.5 0t3.5 0t3.5 0t3.5 0"
            fill="none"
            stroke={t.accent}
            strokeWidth={2.2}
            strokeLinecap="round"
            transform="rotate(-40 280 34)"
          />
          <Rect x={287.5} y={88} width={9} height={4} rx={1.2} fill="#ff8a65" transform="rotate(30 292 90)" />
          <Circle cx={270} cy={154} r={3} fill={t.success} />
          <Rect x={281.5} y={198} width={9} height={4} rx={1.2} fill="#ffd54f" transform="rotate(-50 286 200)" />
          <Rect x={171.5} y={12} width={9} height={4} rx={1.2} fill={t.success} transform="rotate(70 176 14)" />
          <Circle cx={154} cy={206} r={3} fill="#5ee0c8" />
        </>
      ),
    },
    {
      box: [88, 59, 149, 35],
      at: [0.7, 1],
      dy: 0,
      from: 0.2,
      draw: (t) => (
        <>
          <Path
            transform="translate(226 70) scale(5)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.accent}
          />
          <Path
            transform="translate(98 84) scale(4)"
            d="M0 -1C0.14 -0.14 0.14 -0.14 1 0C0.14 0.14 0.14 0.14 0 1C-0.14 0.14 -0.14 0.14 -1 0C-0.14 -0.14 -0.14 -0.14 0 -1Z"
            fill={t.foreground}
            fillOpacity={0.8}
          />
        </>
      ),
    },
  ],
};
