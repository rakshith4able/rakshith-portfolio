/** The R mark on a 64 by 64 grid. Its bowl is the gateway ring from the hero. */
export const mark = {
  stem: "M18 10.5v43",
  leg: "M39.5 38l10 15.5",
  ring: { cx: 34, cy: 24.5, r: 13.5 },
  stroke: 8,
  tile: "#1c40c9",
};

/** The mark as standalone SVG, for places that cannot render React. */
export const markSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="none" stroke="#fff" stroke-width="${mark.stroke}" stroke-linecap="round"><path d="${mark.stem}"/><path d="${mark.leg}"/><circle cx="${mark.ring.cx}" cy="${mark.ring.cy}" r="${mark.ring.r}"/></g></svg>`;

export const svgUri = (svg: string) =>
  `data:image/svg+xml,${encodeURIComponent(svg)}`;
