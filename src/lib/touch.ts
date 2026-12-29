/** How long a click ripple stays visible. */
export const RIPPLE_SECONDS = 2.5;

/** What the visitor is doing, written by pointer events and read every frame. */
export type Touch = {
  x: number;
  y: number;
  over: boolean;
  dragging: boolean;
  spin: number;
  spinSpeed: number;
  rippleX: number;
  rippleY: number;
  rippleAge: number;
};

export const createTouch = (): Touch => ({
  x: 0,
  y: 0,
  over: false,
  dragging: false,
  spin: 0,
  spinSpeed: 0,
  rippleX: 0,
  rippleY: 0,
  rippleAge: RIPPLE_SECONDS,
});
