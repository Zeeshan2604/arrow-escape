import React from 'react';
import { ASSETS, BUBBLE_URI } from './oceanAssets';
import './ocean.css';

type Props = {
  asset: keyof typeof ASSETS;
  width: number;            // px, e.g. 60-110
  top: string;              // e.g. '8%'
  duration: number;         // seconds per crossing
  delay: number;            // seconds (used as negative delay)
  direction: 'ltr' | 'rtl';
  opacity?: number;
};

export function SwimmingFish({ asset, width, top, duration, delay, direction, opacity = 1 }: Props) {
  const a = ASSETS[asset];
  const h = width / a.ratio;
  return (
    <div
      className={`swim ${direction}`}
      style={{ top, opacity, width, height: h, animationDuration: `${duration}s`, animationDelay: `-${delay}s` }}
    >
      <img
        src={a.uri} width={width} height={h} alt="" draggable={false}
        style={{ display: 'block', transform: direction === 'rtl' ? 'scaleX(-1)' : undefined }}
      />
    </div>
  );
}

export function RisingBubble({ left, size, duration, delay }:
  { left: string; size: number; duration: number; delay: number }) {
  return (
    <img
      className="bubble" src={BUBBLE_URI} alt="" draggable={false}
      style={{ left, width: size, height: size, animationDuration: `${duration}s`, animationDelay: `-${delay}s` }}
    />
  );
}

export function OceanLayer() {
  return (
    <div className="ocean-layer" aria-hidden="true">
      <SwimmingFish asset="goldfish" width={88} top="9%" duration={18} delay={3} direction="ltr" />
      <SwimmingFish asset="clownfish" width={92} top="72%" duration={20} delay={8} direction="rtl" />
      <SwimmingFish asset="bluetang" width={96} top="28%" duration={22} delay={14} direction="ltr" />
      <SwimmingFish asset="pinkfish" width={84} top="46%" duration={19} delay={5} direction="rtl" />
      <SwimmingFish asset="goldfish" width={72} top="84%" duration={25} delay={12} direction="ltr" opacity={0.85} />

      <RisingBubble left="8%" size={22} duration={7.5} delay={1.2} />
      <RisingBubble left="16%" size={16} duration={9.2} delay={4.5} />
      <RisingBubble left="24%" size={28} duration={6.8} delay={2.8} />
      <RisingBubble left="32%" size={18} duration={8.5} delay={5.1} />
      <RisingBubble left="40%" size={14} duration={10.0} delay={7.0} />
      <RisingBubble left="48%" size={26} duration={7.2} delay={3.4} />
      <RisingBubble left="56%" size={18} duration={8.8} delay={6.2} />
      <RisingBubble left="64%" size={30} duration={6.5} delay={1.9} />
      <RisingBubble left="72%" size={16} duration={9.0} delay={4.0} />
      <RisingBubble left="80%" size={24} duration={7.8} delay={6.8} />
      <RisingBubble left="88%" size={15} duration={10.2} delay={2.3} />
      <RisingBubble left="94%" size={26} duration={7.0} delay={5.5} />
      <RisingBubble left="12%" size={20} duration={8.4} delay={3.9} />
      <RisingBubble left="60%" size={22} duration={9.5} delay={7.8} />
    </div>
  );
}
