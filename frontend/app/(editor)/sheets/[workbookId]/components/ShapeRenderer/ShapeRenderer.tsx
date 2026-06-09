"use client";

import type { Shape, ShapeKind } from "@/sheets/types/Shape";

const COL_WIDTH = 70;
const ROW_HEIGHT = 18;

interface ShapeRendererProps {
  shapes: Shape[];
}

function computePoints(kind: ShapeKind, w: number, h: number): string {
  switch (kind) {
    case "triangle":
      return `${w / 2},0 ${w},${h} 0,${h}`;
    case "diamond":
      return `${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`;
    case "pentagon": {
      const cx = w / 2;
      const cy = h / 2;
      const rx = w / 2;
      const ry = h / 2;
      const pts = Array.from({ length: 5 }, (_, i) => {
        const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        return `${cx + rx * Math.cos(angle)},${cy + ry * Math.sin(angle)}`;
      });
      return pts.join(" ");
    }
    case "hexagon": {
      const cx = w / 2;
      const cy = h / 2;
      const rx = w / 2;
      const ry = h / 2;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const angle = (i * 2 * Math.PI) / 6;
        return `${cx + rx * Math.cos(angle)},${cy + ry * Math.sin(angle)}`;
      });
      return pts.join(" ");
    }
    case "star": {
      const cx = w / 2;
      const cy = h / 2;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.4;
      const pts = Array.from({ length: 10 }, (_, i) => {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      });
      return pts.join(" ");
    }
    case "callout":
      return `0,0 ${w},0 ${w},${h * 0.75} ${w * 0.6},${h * 0.75} ${w * 0.4},${h} ${w * 0.3},${h * 0.75} 0,${h * 0.75}`;
    case "speech_bubble":
      return `0,0 ${w},0 ${w},${h * 0.75} ${w * 0.65},${h * 0.75} ${w * 0.5},${h} ${w * 0.35},${h * 0.75} 0,${h * 0.75}`;
    case "flowchart_decision":
      return `${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`;
    default:
      return "";
  }
}

function ShapeSvgElement({ shape }: { shape: Shape }) {
  const w = shape.width_px;
  const h = shape.height_px;
  const fill = shape.fill_color ?? "none";
  const fillOpacity = shape.fill_opacity;
  const stroke = shape.stroke_color;
  const strokeWidth = shape.stroke_width_px;
  const strokeDasharray =
    shape.stroke_style === "dashed"
      ? "6,3"
      : shape.stroke_style === "dotted"
        ? "2,2"
        : undefined;

  const sharedProps = {
    fill,
    fillOpacity,
    stroke,
    strokeWidth,
    strokeDasharray,
  };

  const markerId = `arrow-${shape.id}`;

  const svgContent = (() => {
    switch (shape.kind) {
      case "rectangle":
      case "flowchart_process":
        return <rect width={w} height={h} rx={0} ry={0} {...sharedProps} />;

      case "rounded_rectangle":
        return <rect width={w} height={h} rx={8} ry={8} {...sharedProps} />;

      case "flowchart_terminator":
        return (
          <rect width={w} height={h} rx={h / 2} ry={h / 2} {...sharedProps} />
        );

      case "ellipse":
        return (
          <ellipse
            cx={w / 2}
            cy={h / 2}
            rx={w / 2}
            ry={h / 2}
            {...sharedProps}
          />
        );

      case "line":
        return (
          <line
            x1={0}
            y1={h / 2}
            x2={w}
            y2={h / 2}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
          />
        );

      case "arrow":
        return (
          <>
            <defs>
              <marker
                id={markerId}
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L8,3 z" fill={stroke} />
              </marker>
            </defs>
            <line
              x1={0}
              y1={h / 2}
              x2={w - 8}
              y2={h / 2}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              markerEnd={`url(#${markerId})`}
            />
          </>
        );

      case "double_arrow": {
        const startId = `arrow-start-${shape.id}`;
        return (
          <>
            <defs>
              <marker
                id={markerId}
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L0,6 L8,3 z" fill={stroke} />
              </marker>
              <marker
                id={startId}
                markerWidth="8"
                markerHeight="8"
                refX="2"
                refY="3"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L0,6 L8,3 z" fill={stroke} />
              </marker>
            </defs>
            <line
              x1={8}
              y1={h / 2}
              x2={w - 8}
              y2={h / 2}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              markerEnd={`url(#${markerId})`}
              markerStart={`url(#${startId})`}
            />
          </>
        );
      }

      case "triangle":
      case "diamond":
      case "pentagon":
      case "hexagon":
      case "star":
      case "callout":
      case "speech_bubble":
      case "flowchart_decision":
        return (
          <polygon points={computePoints(shape.kind, w, h)} {...sharedProps} />
        );

      case "freeform": {
        if (shape.path_json) {
          let d = "";
          try {
            const parsed = JSON.parse(shape.path_json) as string;
            d = typeof parsed === "string" ? parsed : shape.path_json;
          } catch {
            d = shape.path_json;
          }
          return <path d={d} {...sharedProps} />;
        }
        return <rect width={w} height={h} {...sharedProps} />;
      }

      default:
        return <rect width={w} height={h} {...sharedProps} />;
    }
  })();

  return (
    <svg
      width={w}
      height={h}
      overflow="visible"
      xmlns="http://www.w3.org/2000/svg"
    >
      {svgContent}
      {shape.text && (
        <foreignObject x={4} y={4} width={Math.max(w - 8, 1)} height={Math.max(h - 8, 1)}>
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent:
                shape.text_align === "left"
                  ? "flex-start"
                  : shape.text_align === "right"
                    ? "flex-end"
                    : "center",
              color: shape.text_color ?? "#000000",
              fontFamily: shape.font_family ?? "inherit",
              fontSize: shape.font_size ? `${shape.font_size}px` : "12px",
              fontWeight: shape.font_bold ? "bold" : "normal",
              fontStyle: shape.font_italic ? "italic" : "normal",
              overflow: "hidden",
              wordBreak: "break-word",
            }}
          >
            {shape.text}
          </div>
        </foreignObject>
      )}
    </svg>
  );
}

export function ShapeRenderer({ shapes }: ShapeRendererProps) {
  if (shapes.length === 0) return null;

  return (
    <>
      {shapes.map((shape) => {
        const left = (shape.anchor_col - 1) * COL_WIDTH + shape.offset_x_px;
        const top = (shape.anchor_row - 1) * ROW_HEIGHT + shape.offset_y_px;

        return (
          <div
            key={shape.id}
            style={{
              position: "absolute",
              left,
              top,
              width: shape.width_px,
              height: shape.height_px,
              zIndex: shape.z_index + 10,
              transform:
                shape.rotation_deg !== 0
                  ? `rotate(${shape.rotation_deg}deg)`
                  : undefined,
              pointerEvents: "none",
            }}
          >
            <ShapeSvgElement shape={shape} />
          </div>
        );
      })}
    </>
  );
}
