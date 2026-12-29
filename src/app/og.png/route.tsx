import { ImageResponse } from "next/og";
import { profile } from "@/data";
import { mark, markSvg, svgUri } from "@/lib/mark";

export const dynamic = "force-static";

const size = { width: 1200, height: 630 };

/** The DevOps loop from the hero, drawn as a still. */
function loopSvg() {
  const path = (a: number) => {
    const d = 1 + Math.sin(a) ** 2;
    return [
      (Math.cos(a) / d) * 245 + 320,
      ((Math.sin(a) * Math.cos(a)) / d) * 330 + 200,
    ];
  };
  const strands = Array.from({ length: 64 }, (_, strand) => {
    const points = Array.from({ length: 121 }, (_, step) => {
      const a = (step / 120) * Math.PI * 2;
      const [x, y] = path(a);
      const [nextX, nextY] = path(a + 0.01);
      const length = Math.hypot(nextX - x, nextY - y);
      const offset = Math.cos(strand * 2.4 + a * 2) * (8 + (strand % 3) * 14);
      return [
        x - ((nextY - y) / length) * offset,
        y + ((nextX - x) / length) * offset,
      ]
        .map((value) => value.toFixed(1))
        .join(" ");
    });
    const bright = strand % 7 === 0;
    return `<path d="M${points.join("L")}Z" stroke="${bright ? "#fff" : "#9fb4ff"}" stroke-opacity="${bright ? 0.75 : 0.34}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><g fill="none" stroke-width="1.3">${strands.join("")}</g></svg>`;
}

/** The picture shown when the site is shared, built once into out/og.png. */
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 68,
        color: "#fff",
        backgroundColor: "#060918",
        backgroundImage:
          "radial-gradient(circle at 78% 50%, #1c40c9 0%, #0f2174 30%, #060918 68%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={svgUri(loopSvg())}
        width={640}
        height={400}
        alt=""
        style={{ position: "absolute", right: -20, top: 115 }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            display: "flex",
            borderRadius: 15,
            background: mark.tile,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svgUri(markSvg)} width={64} height={64} alt="" />
        </div>
        <div style={{ fontSize: 36 }}>{profile.name}</div>
      </div>
      <div style={{ fontSize: 66, lineHeight: 1.1, width: 560 }}>
        {profile.headline}
      </div>
      <div style={{ fontSize: 30 }}>{profile.role}</div>
    </div>,
    size,
  );
}
