"use client";

// Parametric conditional-formatting icon renderer. Given an icon-set id, the
// icon index (0 = best) and the set's icon count, it draws the matching glyph
// as a 16×16 SVG. Covers every family in ICON_SET_CONFIGS so it's shared by
// both the grid cell and the panel picker. Replaces rl_excel's canvas sprites.

const C = {
  green: "#107c10",
  yellowGreen: "#84bd00",
  yellow: "#ffb900",
  amber: "#ff8c00",
  red: "#d13438",
  gray: "#a19f9d",
  black: "#323130",
};

/** Green→red severity ramp for `n` icons (index 0 = best/green). */
function ramp(n: number, redToBlack = false): string[] {
  if (redToBlack) return [C.green, C.yellow, C.red, C.black];
  if (n <= 3) return [C.green, C.amber, C.red];
  if (n === 4) return [C.green, C.yellow, C.amber, C.red];
  return [C.green, C.yellowGreen, C.yellow, C.amber, C.red];
}

interface Props {
  setId: string;
  index: number;
  count: number;
  size?: number;
}

export function CFIconGlyph({ setId, index, count, size = 14 }: Props) {
  const t = count > 1 ? index / (count - 1) : 0; // 0 best → 1 worst
  const bestFirst = count - 1 - index; // how many "filled" (best = max)
  const svg = (children: React.ReactNode) => (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden focusable="false">
      {children}
    </svg>
  );

  // ── Arrows / triangles: rotate an up-arrow up(0)→right(90)→down(180) ──
  if (setId.includes("arrows") || setId.includes("triangles")) {
    const gray = setId.includes("gray");
    const color = gray ? C.gray : ramp(count)[index];
    const rot = t * 180;
    if (setId.includes("triangles")) {
      // up triangle / flat dash / down triangle
      const shape = t < 0.34
        ? <path d="M8 3l4 7H4z" fill={color} />
        : t > 0.66
          ? <path d="M8 13L4 6h8z" fill={color} />
          : <rect x="3" y="7" width="10" height="2.5" fill={color} />;
      return svg(shape);
    }
    return svg(
      <g transform={`rotate(${rot} 8 8)`}>
        <path d="M8 2.5l3.2 4.2H9.4v6.8H6.6V6.7H4.8z" fill={color} />
      </g>,
    );
  }

  // ── Traffic lights / red-to-black: filled circle ──
  if (setId.includes("traffic") || setId.includes("red-to-black")) {
    const colors = ramp(count, setId.includes("red-to-black"));
    const rimmed = setId.includes("rimmed");
    return svg(
      <circle cx="8" cy="8" r="5.5" fill={colors[index]} stroke={rimmed ? "#5c5c5c" : "none"} strokeWidth={rimmed ? 1 : 0} />,
    );
  }

  // ── Signs: triangle(red) / diamond(amber) / circle(green) by severity ──
  if (setId.includes("signs")) {
    const color = ramp(count)[index];
    if (t < 0.34) return svg(<circle cx="8" cy="8" r="5.5" fill={color} />);
    if (t > 0.66) return svg(<path d="M8 2.5l6 11H2z" fill={color} />);
    return svg(<path d="M8 2l6 6-6 6-6-6z" fill={color} />);
  }

  // ── Symbols: check / exclamation / cross (optionally circled) ──
  if (setId.includes("symbols")) {
    const color = ramp(count)[index];
    const circled = setId.includes("circled") && !setId.includes("uncircled");
    const mark = t < 0.34
      ? <path d="M4.5 8.2l2.2 2.3L11.5 5.5" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      : t > 0.66
        ? <path d="M5 5l6 6M11 5l-6 6" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        : <g><rect x="7" y="4" width="2" height="5" rx="1" fill={color} /><circle cx="8" cy="11.5" r="1.2" fill={color} /></g>;
    return svg(<>{circled && <circle cx="8" cy="8" r="6.5" fill="none" stroke={color} strokeWidth="1" />}{mark}</>);
  }

  // ── Flags ──
  if (setId.includes("flags")) {
    const color = ramp(count)[index];
    return svg(<><rect x="3.5" y="2" width="1.4" height="12" fill="#5c5c5c" /><path d="M5 3h7l-1.6 2.5L12 8H5z" fill={color} /></>);
  }

  // ── Stars: fill fraction = bestFirst/(count-1) ──
  if (setId.includes("stars")) {
    const frac = count > 1 ? bestFirst / (count - 1) : 1;
    const star = "M8 1.5l1.9 4 4.3.5-3.2 2.9.9 4.3L8 11l-3.8 2.2.9-4.3L1.9 6l4.3-.5z";
    const clipId = `star-${setId}-${index}`;
    return svg(
      <>
        <path d={star} fill="none" stroke={C.amber} strokeWidth="0.8" />
        <clipPath id={clipId}><rect x="0" y="0" width={16 * frac} height="16" /></clipPath>
        <path d={star} fill={C.amber} clipPath={`url(#${clipId})`} />
      </>,
    );
  }

  // ── Quarters: pie filled = bestFirst/(count-1) ──
  if (setId.includes("quarters")) {
    const frac = count > 1 ? bestFirst / (count - 1) : 1;
    const angle = frac * 2 * Math.PI;
    const x = 8 + 5.5 * Math.sin(angle);
    const y = 8 - 5.5 * Math.cos(angle);
    const large = frac > 0.5 ? 1 : 0;
    return svg(
      <>
        <circle cx="8" cy="8" r="5.8" fill="none" stroke="#5c5c5c" strokeWidth="1" />
        {frac > 0 && (
          frac >= 1
            ? <circle cx="8" cy="8" r="5.5" fill={C.black} />
            : <path d={`M8 8 L8 2.5 A5.5 5.5 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`} fill={C.black} />
        )}
      </>,
    );
  }

  // ── Boxes / ratings: fill `bestFirst` of (count-1) segments ──
  const total = count - 1;
  const filled = bestFirst;
  const segW = 16 / total;
  const isBoxes = setId.includes("boxes");
  return svg(
    <g>
      {Array.from({ length: total }, (_, i) => (
        <rect
          key={i}
          x={i * segW + 0.6}
          y={isBoxes ? 4 : 12 - (i + 1) * (8 / total)}
          width={segW - 1.2}
          height={isBoxes ? 8 : (i + 1) * (8 / total)}
          rx="0.5"
          fill={i < filled ? C.black : "#d6d6d6"}
        />
      ))}
    </g>,
  );
}
