import { mark } from "@/lib/mark";

/** The R mark. The ring redraws itself when its link is hovered. */
export default function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="15" fill={mark.tile} />
      <g
        fill="none"
        stroke="#fff"
        strokeWidth={mark.stroke}
        strokeLinecap="round"
      >
        <path d={mark.stem} />
        <path d={mark.leg} />
        <circle {...mark.ring} pathLength={1} className="mark-ring" />
      </g>
    </svg>
  );
}
