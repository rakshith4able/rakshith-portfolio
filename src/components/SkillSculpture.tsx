"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HELLO_POINTS, helloPath } from "@/lib/hello";
import { shapes, type Place, type Reel, type Shape } from "@/lib/stage";
import { RIPPLE_SECONDS, type Touch } from "@/lib/touch";

/**
 * One set of fine strands that rearranges into a shape for each part of the
 * page. All strand movement happens in the vertex shader, so the CPU stays idle.
 */

const SEGMENTS = 88;
/** The top of the gateway curves and needs detail; below the ring it is straight. */
const CURVED_SEGMENTS = 72;
const CURVED_SHARE = 0.6;
const RING_SEGMENTS = 160;
const RING_RADIUS = 2.12;
const SHELLS = [1.05, 1.5, 1.95];
const REJECTED_SHARE = 0.05;
const GOLDEN_ANGLE = 2.39996323;

const FOV = 34;
const CAMERA_DISTANCE = 12;
/** Half the height the camera sees at a distance of 1. */
const HALF_VIEW = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const REVEAL_SECONDS = 2.6;
/** Between two sections on a phone the strands draw out, then in again. */
const LEAVE_SECONDS = 0.2;
const ENTER_SECONDS = 1.2;
const MORPH_SECONDS = 1.9;
/** The hello is written, held for a moment, then becomes the gateway. */
const WRITE_SECONDS = 2;
const GREETING_SECONDS = 3.1;

type Pose = {
  rotation: [number, number, number];
  /** Width and height once turned. Phones scale this to fit the section's view. */
  size: [number, number];
  wideScale?: number;
  /** Moves a shape right on wide screens, as a share of half the width. */
  shift?: number;
};
const poses: Record<Shape, Pose> = {
  gateway: { rotation: [0.3, 0, -0.16], size: [6, 4.2] },
  cluster: { rotation: [0.22, -0.35, 0.06], size: [5.6, 5.3] },
  monitoring: { rotation: [0.5, -0.42, 0], size: [6.2, 4.2] },
  loop: { rotation: [0.3, -0.2, -0.08], size: [5.9, 3.6], wideScale: 0.9 },
  code: { rotation: [0.1, -0.16, 0], size: [5.8, 4.1] },
  fleet: { rotation: [0.72, -0.5, 0.06], size: [6.3, 4], wideScale: 0.9 },
  mark: { rotation: [0.06, -0.34, 0], size: [5, 5.7] },
  hello: {
    rotation: [0.04, -0.2, 0.05],
    size: [5.7, 2.5],
    wideScale: 0.84,
    shift: 0.035,
  },
  network: { rotation: [0.16, -0.46, 0.03], size: [5.8, 5], wideScale: 0.9 },
};

/** Strands fade above `top` and below `bottom` (screen height, -1 to 1). */
const CLEAR = { top: 3, bottom: -3 };
/** Where the shape sits beside the text. Phones use the section's view instead. */
type Layout = { y: number; top: number; bottom: number };
const layouts: Record<Place, Layout> = {
  hero: { y: 0.1, ...CLEAR },
  work: { y: 0.1, top: CLEAR.top, bottom: -0.86 },
  contact: { y: 0, ...CLEAR },
};

/** Cursor push and click ripple, shared by the strands and the ring. */
const touchShader = /* glsl */ `
  uniform vec3 uPointer;    // xy on the view plane, z strength
  uniform vec3 uRipple;     // xy on the view plane, z age in seconds

  float ripple(vec2 ray) {
    float front = distance(ray, uRipple.xy) - uRipple.z * 0.34;
    return exp(-front * front * 900.0) * exp(-uRipple.z * 1.7);
  }

  vec4 touch(vec4 view) {
    vec2 ray = view.xy / -view.z;
    vec2 away = ray - uPointer.xy;
    float near = exp(-dot(away, away) * 130.0) * uPointer.z;
    vec2 push = normalize(away + 1e-5) * near * 0.04;
    push += normalize(ray - uRipple.xy + 1e-5) * ripple(ray) * 0.022;
    view.xy += push * -view.z;
    return view;
  }
`;

const strandShader = /* glsl */ `
  attribute vec2 aRibbon;   // x: position along the strand, y: side (-1 or 1)
  attribute vec4 aSeed;     // random values
  attribute vec4 aStrand;   // angle, radius, rejected, id

  uniform float uTime;
  uniform float uReveal;
  uniform float uScroll;
  uniform float uPixel;     // world size of one pixel at distance 1
  uniform vec2 uClear;      // strands fade above x and below y
  uniform float uCount;
  uniform float uWrite;     // how much of the hello is written
  uniform vec2 uHello[${HELLO_POINTS}];
  uniform float uMorph;
  uniform int uFrom;
  uniform int uTo;
  uniform int uSamples;     // 2, or 4 while changing shape

  varying float vSide;
  varying float vAlpha;
  varying float vPulse;
  varying float vWarn;

  const float TAU = 6.28318530718;
  const float TOP = 7.5;
  const float LENGTH = 15.0;

  ${touchShader}

  // xyz is the position. alpha and warn (orange) come out alongside it.
  vec3 gateway(float t, out float alpha, out float warn) {
    float y = TOP - t * LENGTH;
    float loose = smoothstep(0.0, 6.5, y);
    float drift = uTime * 0.16;

    float angle = aStrand.x + uTime * 0.035 + y * 0.05 + uScroll * 0.9;
    angle += loose * (aSeed.x - 0.5) * 2.6;
    angle += loose * 0.55 * sin(y * 0.55 + drift * 2.0 + aSeed.y * TAU);

    float radius = aStrand.y;
    radius += loose * loose * (aSeed.z * 4.2 - 0.6);
    radius += loose * 0.4 * sin(y * 0.8 - drift * 2.6 + aSeed.w * TAU);

    // Rejected strands peel away just before the ring.
    float peel = aStrand.z * smoothstep(2.6, -1.4, y);
    radius += peel * peel * 3.4;

    alpha = smoothstep(0.0, 0.22, t) * smoothstep(1.0, 0.62, t);
    alpha *= 1.0 - aStrand.z * smoothstep(1.2, -1.0, y);
    warn = aStrand.z;
    return vec3(cos(angle) * radius, y + peel * peel * 1.5, sin(angle) * radius);
  }

  vec3 nodeCenter(float node) {
    if (node < 0.5) return vec3(0.0);
    float angle = (node - 1.0) * TAU / 6.0 + TAU / 12.0;
    return vec3(cos(angle), sin(angle), 0.0) * 2.0;
  }

  // Seven nodes, wound from loops, joined by spokes and a rim.
  vec3 cluster(float u, out float alpha, out float warn) {
    float node = mod(aStrand.w, 7.0);
    float role = mod(floor(aStrand.w / 7.0), 6.0);
    vec3 center = nodeCenter(node);
    warn = 0.0;

    if (role < 1.5 && node > 0.5) {
      vec3 start = role < 0.5 ? vec3(0.0) : nodeCenter(mod(node, 6.0) + 1.0);
      vec3 bow = (aSeed.xyz - 0.5) * 0.7 * sin(u * TAU * 0.5);
      alpha = 0.9;
      return mix(start, center, u) + bow;
    }

    float size = node < 0.5 ? 0.78 : 0.56;
    float turn = u * TAU + aSeed.w * TAU;
    vec3 loop = vec3(cos(turn), sin(turn), 0.0) * size;
    float tilt = acos(2.0 * aSeed.x - 1.0);
    float heading = aSeed.y * TAU + uTime * (node < 0.5 ? 0.22 : -0.16);
    loop = vec3(loop.x, loop.y * cos(tilt), loop.y * sin(tilt));
    loop = vec3(
      loop.x * cos(heading) + loop.z * sin(heading),
      loop.y,
      loop.z * cos(heading) - loop.x * sin(heading)
    );
    alpha = 0.8;
    return center + loop;
  }

  // Rows of live signals. A few rows carry a spike, shown in orange.
  vec3 monitoring(float u, out float alpha, out float warn) {
    const float ROWS = 30.0;
    float row = mod(aStrand.w, ROWS);
    float x = (u - 0.5) * 5.4;
    float level = mix(0.18, 1.0, aSeed.x * aSeed.x);

    float wave = 0.5 + 0.5 * sin(x * 2.3 + row * 0.62 + uTime * 0.7 + sin(x * 2.9 - uTime * 0.45));
    float signal = wave * wave * wave * 0.95 + 0.12 * sin(x * 7.0 - uTime * 1.3 + row);

    float alert = step(abs(mod(row, 10.0) - 4.0), 0.1);
    float at = (fract(uTime * 0.045 + row * 0.137) - 0.5) * 4.6;
    float spike = alert * exp(-(x - at) * (x - at) * 16.0);
    signal = signal * exp(-x * x * 0.16) + spike * 1.7;

    warn = smoothstep(0.02, 0.4, spike);
    alpha = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);
    return vec3(x, signal * level - 0.45, (row / (ROWS - 1.0) - 0.5) * 4.4);
  }

  vec3 loopPath(float a) {
    float d = 1.0 + sin(a) * sin(a);
    return vec3(2.45 * cos(a) / d, 3.3 * sin(a) * cos(a) / d, 0.62 * sin(a));
  }

  // The DevOps loop: a twisted cable in a figure of eight.
  vec3 devops(float u, out float alpha, out float warn) {
    float a = u * TAU;
    vec3 here = loopPath(a);
    vec3 along = normalize(loopPath(a + 0.02) - here);
    vec3 across = normalize(vec3(-along.y, along.x, 0.0) + vec3(0.0, 0.0, 1e-4));
    vec3 up = cross(along, across);
    float twist = aStrand.x + a * 2.0 + uTime * 0.25;
    float size = 0.1 + (aStrand.y - 1.05) * 0.36;
    alpha = 0.72;
    warn = 0.0;
    return here + (across * cos(twist) + up * sin(twist)) * size;
  }

  // A code tag, </>, drawn as three twisted cables.
  vec3 code(float u, out float alpha, out float warn) {
    float glyph = mod(aStrand.w, 3.0);
    float v = u * 2.0 - 1.0;
    vec3 here;
    vec2 along;
    if (glyph < 1.5) {
      float side = glyph < 0.5 ? -1.0 : 1.0;
      float bend = sqrt(v * v + 0.012);
      here = vec3(side * (2.65 - 1.4 * bend), -v * 1.45, 0.0);
      along = vec2(-side * 1.4 * v / bend, -1.45);
    } else {
      here = vec3(-v * 0.55, -v * 1.85, 0.0);
      along = vec2(-0.55, -1.85);
    }
    along = normalize(along);
    float twist = aStrand.x + v * 3.0 + uTime * 0.3;
    float size = 0.05 + (aStrand.y - 1.05) * 0.2;
    vec3 across = vec3(-along.y, along.x, 0.0);
    alpha = 0.8 * smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
    warn = 0.0;
    return here + across * cos(twist) * size + vec3(0.0, 0.0, sin(twist) * size);
  }

  // One tile per server. A patch sweeps across and clears the orange ones.
  vec3 fleet(float u, out float alpha, out float warn) {
    const float COLUMNS = 20.0;
    float rows = ceil(uCount / COLUMNS);
    vec2 cell = vec2(mod(aStrand.w, COLUMNS), floor(aStrand.w / COLUMNS));
    vec2 middle = (cell - vec2(COLUMNS - 1.0, rows - 1.0) * 0.5) * vec2(0.29, 0.3);

    float front = fract(uTime * 0.085) * 1.6 - 0.3;
    float since = front - cell.x / COLUMNS * 0.75 - cell.y / rows * 0.25;
    float lift = exp(-since * since * 260.0);
    float needsPatch = step(aSeed.x, 0.42) * smoothstep(-0.3, -0.12, front);

    vec2 corner = vec2(cos(u * TAU), sin(u * TAU));
    corner = sign(corner) * pow(abs(corner), vec2(0.45)) * vec2(0.108, 0.112);

    warn = needsPatch * (1.0 - smoothstep(-0.01, 0.03, since));
    alpha = 1.5 + lift * 3.0;
    return vec3(middle.x + corner.x, lift * 0.42, middle.y + corner.y);
  }

  // The R from the site's mark: a stem, a leg and the gateway ring as its bowl.
  vec3 markShape(float u, out float alpha, out float warn) {
    float part = mod(aStrand.w, 10.0);
    vec2 here;
    vec2 along;
    alpha = 0.75;
    warn = 0.0;
    if (part < 4.5) {
      float a = u * TAU;
      here = vec2(34.0, 24.5) + vec2(cos(a), sin(a)) * 13.5;
      along = vec2(-sin(a), cos(a));
    } else {
      vec2 start = part < 7.5 ? vec2(18.0, 9.0) : vec2(39.0, 37.0);
      vec2 end = part < 7.5 ? vec2(18.0, 55.0) : vec2(50.5, 55.0);
      here = mix(start, end, u);
      along = normalize(end - start);
      alpha *= smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
    }
    vec3 point = vec3((here - vec2(34.0, 32.0)) * vec2(1.0, -1.0) * 0.108, 0.0);
    vec3 across = vec3(along.y, along.x, 0.0);
    float twist = aStrand.x + u * TAU * (part < 4.5 ? 2.0 : 0.8) + uTime * 0.25;
    float size = 0.05 + (aStrand.y - 1.05) * 0.38;
    return point + across * cos(twist) * size + vec3(0.0, 0.0, sin(twist) * size);
  }

  vec2 helloPoint(float p) {
    const int LAST = ${HELLO_POINTS - 1};
    float x = clamp(p, 0.0, 1.0) * float(LAST);
    int i = min(int(x), LAST - 1);
    float f = x - float(i);
    vec2 a = uHello[max(i - 1, 0)];
    vec2 b = uHello[i];
    vec2 c = uHello[i + 1];
    vec2 d = uHello[min(i + 2, LAST)];
    return b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a)));
  }

  // Handwriting: every strand covers part of the stroke, like bristles.
  vec3 hello(float u, out float alpha, out float warn) {
    const float SPAN = 0.26;
    float p = fract(aStrand.w * 0.61803399) * (1.0 + SPAN) - SPAN + u * SPAN;
    vec2 here = helloPoint(p);
    vec2 along = normalize(helloPoint(p + 0.004) - helloPoint(p - 0.004) + 1e-6);
    float twist = aStrand.x + p * 30.0 + uTime * 0.4;
    float size = 0.012 + (aStrand.y - 1.05) * 0.085;
    alpha = smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u);
    alpha *= smoothstep(-0.004, 0.004, p) * smoothstep(1.004, 0.996, p);
    alpha *= smoothstep(p, p + 0.03, uWrite * 1.04);
    warn = 0.0;
    return vec3(here + vec2(-along.y, along.x) * cos(twist) * size, sin(twist) * size);
  }

  // A small neural network: four layers of nodes, and signals running across.
  float layerSize(float layer) {
    return layer < 0.5 ? 4.0 : layer < 2.5 ? 6.0 : 3.0;
  }

  vec3 networkNode(float layer, float pick) {
    float nodes = layerSize(layer);
    float node = min(floor(pick * nodes), nodes - 1.0);
    return vec3(
      (layer - 1.5) * 1.62,
      (node - (nodes - 1.0) * 0.5) * 0.84,
      sin(node * 2.1 + layer * 1.7) * 0.42
    );
  }

  vec3 network(float u, out float alpha, out float warn) {
    warn = 0.0;
    alpha = 0.62;
    float along = clamp(u, 0.0, 1.0) * 3.0;
    float layer = min(floor(along), 2.0);
    float f = along - layer;
    float from = layer < 0.5 ? aSeed.x : layer < 1.5 ? aSeed.y : aSeed.z;
    float to = layer < 0.5 ? aSeed.y : layer < 1.5 ? aSeed.z : aSeed.w;
    vec3 a = networkNode(layer, from);
    vec3 b = networkNode(layer + 1.0, to);
    vec3 point = vec3(mix(a.x, b.x, f), mix(a.yz, b.yz, f * f * (3.0 - 2.0 * f)));

    // Rings mark the nodes, shared out evenly.
    if (mod(aStrand.w, 5.0) < 1.5) {
      float id = mod(floor(aStrand.w / 5.0) * 2.0 + mod(aStrand.w, 5.0), 19.0);
      float at = id < 4.0 ? 0.0 : id < 10.0 ? 1.0 : id < 16.0 ? 2.0 : 3.0;
      float before = id < 4.0 ? 0.0 : id < 10.0 ? 4.0 : id < 16.0 ? 10.0 : 16.0;
      float turn = u * TAU + aSeed.w * TAU;
      float tilt = aSeed.x * TAU + uTime * 0.3;
      alpha = 0.95;
      point = networkNode(at, (id - before + 0.5) / layerSize(at))
        + vec3(cos(turn), sin(turn) * cos(tilt), sin(turn) * sin(tilt)) * 0.19;
    }
    return point;
  }

  vec3 shape(int which, float t, out float alpha, out float warn) {
    alpha = 0.0;
    warn = 0.0;
    vec3 point = vec3(0.0);
    // Undo the uneven spacing the gateway needs.
    const float SPLIT = ${CURVED_SHARE.toFixed(2)};
    const float DETAIL = ${(CURVED_SEGMENTS / SEGMENTS).toFixed(6)};
    float u = t < SPLIT
      ? t / SPLIT * DETAIL
      : DETAIL + (t - SPLIT) / (1.0 - SPLIT) * (1.0 - DETAIL);
    SHAPE_CHOICE
    return point;
  }

  void main() {
    float t = aRibbon.x;
    float own = clamp(uMorph * 1.5 - aSeed.z * 0.5, 0.0, 1.0);
    own = own * own * own * (own * (own * 6.0 - 15.0) + 10.0);

    // Each strand needs this point and the next one, in the new shape and, while
    // it is changing, in the old one too. The count comes from a uniform so the
    // shader compiler keeps one copy of the shape code: that is far quicker to
    // prepare than four.
    vec3 herePoint = vec3(0.0);
    vec3 nextPoint = vec3(0.0);
    float alpha = 0.0;
    float warn = 0.0;
    for (int i = 0; i < uSamples; i++) {
      bool isNext = i == 1 || i == 3;
      bool isOld = i > 1;
      float weight = isOld ? 1.0 - own : (uSamples > 2 ? own : 1.0);
      float partAlpha;
      float partWarn;
      vec3 point = shape(
        isOld ? uFrom : uTo, isNext ? t + 0.004 : t, partAlpha, partWarn
      );
      if (isNext) {
        nextPoint += point * weight;
      } else {
        herePoint += point * weight;
        alpha += partAlpha * weight;
        warn += partWarn * weight;
      }
    }
    vec4 here = touch(modelViewMatrix * vec4(herePoint, 1.0));
    vec4 next = touch(modelViewMatrix * vec4(nextPoint, 1.0));
    vec2 direction = normalize(next.xy / -next.z - here.xy / -here.z + 1e-6);

    float phase = fract(aSeed.w + uTime * (0.05 + aSeed.y * 0.035) - t * 0.8);
    float pulse = exp(-phase * 16.0) * smoothstep(0.0, 0.006, phase);

    vec2 ray = here.xy / -here.z;
    vec2 away = ray - uPointer.xy;
    float lit = exp(-dot(away, away) * 90.0) * uPointer.z * 0.4;
    pulse = min(1.0, pulse + lit + ripple(ray) * 0.9);

    float depth = smoothstep(16.0, 8.5, -here.z);
    float reveal = smoothstep(t - 0.15, t + 0.15, uReveal * 1.3 - 0.15);

    vPulse = pulse;
    vSide = aRibbon.y;
    vWarn = warn;
    vAlpha = alpha * reveal * mix(0.25, 1.0, depth);

    float width = (1.6 + pulse * 1.6) * uPixel * -here.z;
    here.xy += vec2(-direction.y, direction.x) * aRibbon.y * width;
    gl_Position = projectionMatrix * here;

    float height = gl_Position.y / gl_Position.w;
    // Keep text above and below the shape easy to read.
    vAlpha *= 1.0 - 0.94 * smoothstep(uClear.x, uClear.x + 0.18, height);
    vAlpha *= 1.0 - 0.92 * smoothstep(uClear.y + 0.16, uClear.y, height);
  }
`;

const shapeCalls: Record<Shape, string> = {
  gateway: "gateway(t, alpha, warn)",
  cluster: "cluster(u, alpha, warn)",
  monitoring: "monitoring(u, alpha, warn)",
  loop: "devops(u, alpha, warn)",
  code: "code(u, alpha, warn)",
  fleet: "fleet(u, alpha, warn)",
  mark: "markShape(u, alpha, warn)",
  hello: "hello(u, alpha, warn)",
  network: "network(u, alpha, warn)",
};

/** The strand shader, able to draw only the shapes asked for. */
function withShapes(names: readonly Shape[]) {
  const choice = names.map(
    (name) =>
      `if (which == ${shapes.indexOf(name)}) point = ${shapeCalls[name]};`,
  );
  return strandShader.replace("SHAPE_CHOICE", choice.join("\n    else "));
}

// Preparing every shape takes the graphics driver over a second. The page opens
// with the two it needs and gets the rest ready while the hello is written.
const OPENING: readonly Shape[] = ["hello", "gateway"];
const openingShader = withShapes(OPENING);
const fullShader = withShapes(shapes);

const fragmentShader = /* glsl */ `
  varying float vSide;
  varying float vAlpha;
  varying float vPulse;
  varying float vWarn;

  void main() {
    float edge = 1.0 - smoothstep(0.25, 1.0, abs(vSide));
    vec3 calm = mix(vec3(0.50, 0.63, 1.0), vec3(1.0), vPulse);
    vec3 color = mix(calm, vec3(1.0, 0.46, 0.2), vWarn);
    float strength = 0.22 + vPulse * 0.8 + vWarn * 0.35;
    gl_FragColor = vec4(color, edge * vAlpha * min(1.0, strength));
  }
`;

/** The ring is a soft-edged ribbon too, so it stays crisp without multisampling. */
const ringVertexShader = /* glsl */ `
  attribute vec2 aRibbon;
  uniform float uShow;
  uniform float uPixel;
  varying float vSide;
  varying float vAlpha;

  ${touchShader}

  vec3 circle(float t) {
    float angle = t * 6.28318530718;
    float radius = ${RING_RADIUS.toFixed(2)} * mix(1.35, 1.0, uShow);
    return vec3(cos(angle), 0.0, sin(angle)) * radius;
  }

  void main() {
    vec4 here = touch(modelViewMatrix * vec4(circle(aRibbon.x), 1.0));
    vec4 next = touch(modelViewMatrix * vec4(circle(aRibbon.x + 0.002), 1.0));
    vec2 direction = normalize(next.xy / -next.z - here.xy / -here.z);
    float near = smoothstep(14.0, 9.8, -here.z);
    vSide = aRibbon.y;
    vAlpha = uShow * mix(0.3, 1.0, near);
    float width = mix(1.6, 2.8, near) * uPixel * -here.z;
    here.xy += vec2(-direction.y, direction.x) * aRibbon.y * width;
    gl_Position = projectionMatrix * here;
  }
`;

const ringFragmentShader = /* glsl */ `
  varying float vSide;
  varying float vAlpha;
  void main() {
    float edge = 1.0 - smoothstep(0.3, 1.0, abs(vSide));
    gl_FragColor = vec4(1.0, 1.0, 1.0, edge * vAlpha);
  }
`;

/** Small seeded generator, so the sculpture is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

type SculptureProps = Cue & {
  touchRef: RefObject<Touch>;
  still: boolean;
};

function fillRibbon<T extends THREE.BufferGeometry>(
  geometry: T,
  segments: number,
  place: (index: number) => number,
) {
  const ribbon: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    ribbon.push(place(i), -1, place(i), 1);
    if (i < segments) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute("aRibbon", new THREE.Float32BufferAttribute(ribbon, 2));
  // Three.js needs a position attribute; the shaders work out the real one.
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(new Float32Array((segments + 1) * 6), 3),
  );
  return geometry;
}

function createStrands(count: number) {
  const random = seeded(7);
  const seeds = new Float32Array(count * 4);
  const strands = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const shell = i % SHELLS.length;
    seeds.set([random(), random(), random(), random()], i * 4);
    strands.set(
      [
        // Golden-angle spacing stays even however many strands are drawn.
        Math.floor(i / SHELLS.length) * GOLDEN_ANGLE + shell,
        SHELLS[shell],
        random() < REJECTED_SHARE ? 1 : 0,
        i,
      ],
      i * 4,
    );
  }

  const geometry = fillRibbon(
    new THREE.InstancedBufferGeometry(),
    SEGMENTS,
    (i) =>
      i <= CURVED_SEGMENTS
        ? (i / CURVED_SEGMENTS) * CURVED_SHARE
        : CURVED_SHARE +
          ((i - CURVED_SEGMENTS) / (SEGMENTS - CURVED_SEGMENTS)) *
            (1 - CURVED_SHARE),
  );
  geometry.instanceCount = count;
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.setAttribute(
    "aStrand",
    new THREE.InstancedBufferAttribute(strands, 4),
  );
  return geometry;
}

const strandLook = {
  fragmentShader,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
};
const GATEWAY = shapes.indexOf("gateway");
const HELLO = shapes.indexOf("hello");

type Morph = {
  from: number;
  to: number;
  amount: number;
  ring: number;
  /** The cards being followed, and how far along them the strands are. */
  reel: RefObject<Reel> | null;
  at: number;
};
/** What a section asks the strands to do. */
type Cue = {
  shape: Shape;
  place: Place;
  view: HTMLElement | null;
  reel: RefObject<Reel> | null;
};
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

function Sculpture({
  shape: askedShape,
  place: askedPlace,
  view: askedView,
  reel: askedReel,
  touchRef,
  still,
  onReady,
}: SculptureProps & { onReady: () => void }) {
  const greets = !still && askedPlace === "hero";
  const size = useThree((state) => state.size);
  const setDpr = useThree((state) => state.setDpr);
  const invalidate = useThree((state) => state.invalidate);
  const { gl, scene, camera } = useThree();
  const narrow = size.width < 768;

  const root = useRef<THREE.Group>(null);
  const strands = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const ring = useRef<THREE.ShaderMaterial>(null);
  const elapsed = useRef(0);
  const hover = useRef({ x: 0, y: 0, strength: 0 });
  const [first] = useState(() => shapes.indexOf(greets ? "hello" : askedShape));
  const morph = useRef<Morph>({
    from: first,
    to: first,
    amount: 1,
    ring: 0,
    reel: null,
    at: 0,
  });
  const shown = useRef<Cue | null>(null);
  /** How much of the strands is drawn. The hello has its own way in. */
  const drawn = useRef({
    amount: first === HELLO ? 1 : 0,
    seconds: REVEAL_SECONDS,
  });
  const greeting = useRef(greets);
  const [complete, setComplete] = useState(false);
  const pace = useRef({ frames: 0, quick: 0, level: 0 });

  const count = narrow ? 220 : 340;
  const progress = useRef(0);

  const geometry = useMemo(() => createStrands(count), [count]);
  const ringGeometry = useMemo(
    () =>
      fillRibbon(
        new THREE.BufferGeometry(),
        RING_SEGMENTS,
        (i) => i / RING_SEGMENTS,
      ),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => ringGeometry.dispose(), [ringGeometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uScroll: { value: 0 },
      uPixel: { value: 0.001 },
      uClear: { value: new THREE.Vector2(CLEAR.top, CLEAR.bottom) },
      uCount: { value: 340 },
      uWrite: { value: 0 },
      uHello: { value: helloPath() },
      uMorph: { value: 1 },
      uFrom: { value: 0 },
      uTo: { value: 0 },
      uSamples: { value: 2 },
      uPointer: { value: new THREE.Vector3() },
      uRipple: { value: new THREE.Vector3(0, 0, RIPPLE_SECONDS) },
    }),
    [],
  );
  const ringUniforms = useMemo(
    () => ({
      uShow: { value: 0 },
      uPixel: { value: 0.001 },
      uPointer: { value: new THREE.Vector3() },
      uRipple: { value: new THREE.Vector3(0, 0, RIPPLE_SECONDS) },
    }),
    [],
  );

  useEffect(
    () => invalidate(),
    [invalidate, askedShape, askedPlace, askedView, askedReel],
  );

  // Without motion nothing is drawn between changes, and scrolling is a change.
  useEffect(() => {
    if (!still) return;
    const redraw = () => invalidate();
    const options = { capture: true, passive: true };
    window.addEventListener("scroll", redraw, options);
    return () => window.removeEventListener("scroll", redraw, options);
  }, [invalidate, still]);

  // Prepare the shaders in the background, so the page never stalls on them.
  // Once the full one is ready, the strands below reuse it without a wait.
  useEffect(() => {
    let mounted = true;
    const spare = new THREE.ShaderMaterial({
      ...strandLook,
      uniforms,
      vertexShader: fullShader,
    });
    const rest = new THREE.Scene();
    rest.add(new THREE.Mesh(geometry, spare));
    (async () => {
      await gl.compileAsync(scene, camera);
      if (!mounted) return;
      onReady();
      await gl.compileAsync(rest, camera);
      if (mounted) setComplete(true);
    })();
    return () => {
      mounted = false;
      spare.dispose();
    };
  }, [gl, scene, camera, geometry, uniforms, onReady]);

  useFrame((_, rawDelta) => {
    const group = root.current;
    if (!group || !material.current || !ring.current) return;
    const { damp } = THREE.MathUtils;
    const delta = Math.min(rawDelta, 1 / 20);
    const touch = touchRef.current;
    elapsed.current += delta;

    // On phones each section has its own view. The strands draw out of the old
    // one before they draw into the next, so they never cross the text between.
    const asked: Cue = {
      shape: askedShape,
      place: askedPlace,
      view: askedView,
      reel: askedReel,
    };
    const last = shown.current;
    const draw = drawn.current;
    const changesView =
      !still && !!last?.view && !!asked.view && last.view !== asked.view;
    if (changesView) draw.amount -= delta / LEAVE_SECONDS;
    const leaving = changesView && draw.amount > 0;
    const entering = changesView && !leaving;
    if (entering) {
      draw.amount = 0;
      draw.seconds = ENTER_SECONDS;
    } else if (!leaving) {
      draw.amount = Math.min(1, draw.amount + delta / draw.seconds);
    }
    const now = leaving && last ? last : asked;
    shown.current = now;
    const { shape: cue, place, view, reel } = now;

    // The greeting ends on time, or as soon as the visitor scrolls on.
    if (elapsed.current > GREETING_SECONDS || !greets || cue !== "gateway") {
      greeting.current = false;
    }
    const cards = reel?.current;
    const front = cards ? cards.shapes[Math.round(cards.at)] : cue;
    const wanted: Shape = greeting.current ? "hello" : front;
    const name = complete || OPENING.includes(wanted) ? wanted : "gateway";
    const shape = shapes.indexOf(name);

    const change = morph.current;
    if (entering) {
      change.from = change.to = shape;
      change.amount = 1;
      change.ring = shape === GATEWAY ? 1 : 0;
      change.reel = null;
      touch.spin = touch.spinSpeed = 0;
    }
    const arrived = change.amount === 1 && change.to === shape;
    const swiping =
      !still && !!cards && complete && (change.reel === reel || arrived);
    if (swiping) {
      // Follow the cards: halfway to the next card is halfway to its shape.
      if (change.reel !== reel) change.at = Math.round(cards.at);
      change.reel = reel;
      change.at = damp(change.at, cards.at, 16, delta);
      if (Math.abs(change.at - cards.at) < 0.002) change.at = cards.at;
      const card = Math.min(Math.floor(change.at), cards.shapes.length - 2);
      change.from = shapes.indexOf(cards.shapes[card]);
      change.to = shapes.indexOf(cards.shapes[card + 1]);
      change.amount = change.at - card;
    } else if (change.reel) {
      // The cards have scrolled away. Carry on from the nearest shape.
      change.reel = null;
      if (change.amount < 0.5) {
        [change.from, change.to] = [change.to, change.from];
        change.amount = 1 - change.amount;
      }
    }

    // Move to the chosen shape. A new choice mid-way hurries the current move.
    if (swiping) {
      // The cards decide.
    } else if (still) {
      change.from = change.to = shape;
      change.amount = 1;
    } else if (change.amount < 1) {
      const seconds = change.to === shape ? MORPH_SECONDS : 0.4;
      change.amount = Math.min(1, change.amount + delta / seconds);
    } else if (change.to !== shape) {
      change.from = change.to;
      change.to = shape;
      change.amount = 0;
    }

    // Turn with a drag, coast a little, then ease back to the best angle.
    if (!touch.dragging) {
      touch.spin += touch.spinSpeed * delta;
      touch.spinSpeed = damp(touch.spinSpeed, 0, 2.5, delta);
      touch.spin = damp(touch.spin, 0, 0.7, delta);
    }
    touch.rippleAge = Math.min(RIPPLE_SECONDS, touch.rippleAge + delta);

    const soft = hover.current;
    soft.x = damp(soft.x, touch.x, 9, delta);
    soft.y = damp(soft.y, touch.y, 9, delta);
    soft.strength = damp(
      soft.strength,
      touch.over && !touch.dragging ? 1 : 0,
      4,
      delta,
    );

    const reveal = still ? 1 : easeOut(draw.amount);
    const half = HALF_VIEW;
    const aspect = size.width / size.height;
    const settling = entering || elapsed.current < 0.1;
    const rate = still || settling ? 1000 : 2.2;

    // The gateway tips forward as the visitor scrolls away from the hero.
    const scrolled =
      place === "hero" ? Math.min(1, window.scrollY / size.height) : 0;
    progress.current = damp(progress.current, scrolled, rate * 2, delta);

    const from = poses[shapes[swiping ? change.from : shape]];
    const to = poses[shapes[swiping ? change.to : shape]];
    const between = (a: number, b: number) =>
      swiping ? a + (b - a) * change.amount : b;
    const turnRate = swiping && !settling ? 9 : rate;
    const values = material.current.uniforms;
    const clear = values.uClear.value;

    // On phones the section has a view: an empty box above its text. The strands
    // fit inside it and scroll with the page. On wide screens it is not shown.
    const box = view?.getBoundingClientRect();
    let scale: number;
    if (view && box && box.height > 0) {
      const unit = (2 * half * CAMERA_DISTANCE) / size.height;
      const fit = (pose: Pose) =>
        Math.min(box.width / pose.size[0], box.height / pose.size[1]) * unit;
      scale = between(fit(from), fit(to));

      const y = (size.height / 2 - box.top - box.height / 2) * unit;
      const edge = (pixels: number) => 1 - (pixels / size.height) * 2;
      // Strands may reach the top of the screen, but not the text above a view.
      const above = Math.min(1, Math.max(0, box.top / 80)) * 0.18;
      group.position.x = damp(group.position.x, 0, rate, delta);
      group.position.y = y;
      clear.set(
        place === "hero" ? CLEAR.top : edge(box.top) - above,
        edge(box.bottom),
      );
    } else {
      const layout = layouts[place];
      const halfWidth = half * aspect * CAMERA_DISTANCE;
      const x = halfWidth * (0.5 + (to.shift ?? 0));
      scale = Math.min(1.06, (halfWidth * 0.5) / 2.95) * (to.wideScale ?? 1);
      group.position.x = damp(group.position.x, x, rate, delta);
      group.position.y = damp(group.position.y, layout.y, rate, delta);
      clear.set(
        damp(clear.x, layout.top, rate * 1.5, delta),
        damp(clear.y, layout.bottom, rate * 1.5, delta),
      );
    }

    values.uTime.value = 20 + (still ? 0 : elapsed.current);
    values.uReveal.value = reveal;
    values.uScroll.value = progress.current;
    values.uPixel.value = half / size.height;
    values.uCount.value = count;
    const written = Math.min(1, elapsed.current / WRITE_SECONDS);
    values.uWrite.value = written * written * (3 - 2 * written);
    // A shape at rest is drawn as `uTo`, which takes half the work.
    const resting = change.amount === 0;
    values.uMorph.value = resting ? 1 : change.amount;
    values.uFrom.value = change.from;
    values.uTo.value = resting ? change.from : change.to;
    values.uSamples.value = resting || change.amount === 1 ? 2 : 4;
    values.uPointer.value.set(
      soft.x * half * aspect,
      soft.y * half,
      soft.strength,
    );
    values.uRipple.value.set(
      touch.rippleX * half * aspect,
      touch.rippleY * half,
      touch.rippleAge,
    );

    const showRing = between(
      change.from === GATEWAY ? 1 : 0,
      change.to === GATEWAY ? 1 : 0,
    );
    change.ring = still
      ? showRing
      : damp(change.ring, showRing, swiping ? 12 : 3, delta);
    const ringValues = ring.current.uniforms;
    ringValues.uShow.value = change.ring * reveal;
    ringValues.uPixel.value = values.uPixel.value;
    ringValues.uPointer.value.copy(values.uPointer.value);
    ringValues.uRipple.value.copy(values.uRipple.value);

    const lean = still ? 0 : soft.strength;
    group.rotation.x = damp(
      group.rotation.x,
      between(from.rotation[0], to.rotation[0]) -
        soft.y * 0.08 * lean +
        progress.current * 0.35,
      turnRate,
      delta,
    );
    group.rotation.y =
      damp(
        group.rotation.y - group.userData.spin,
        between(from.rotation[1], to.rotation[1]),
        turnRate,
        delta,
      ) + touch.spin;
    group.userData.spin = touch.spin;
    group.rotation.z = damp(
      group.rotation.z,
      between(from.rotation[2], to.rotation[2]) - soft.x * 0.05 * lean,
      turnRate,
      delta,
    );
    group.scale.setScalar(damp(group.scale.x, scale, turnRate, delta));

    // On a slow device, draw fewer pixels first, then fewer strands. Stutter
    // from other programs still leaves some quick frames, so it does not count.
    const measured = pace.current;
    if (!still && measured.level < 2 && elapsed.current > 1) {
      measured.frames += 1;
      if (rawDelta < 1 / 50) measured.quick += 1;
      if (measured.frames === 90) {
        if (measured.quick < 5) {
          measured.level += 1;
          const drawn = strands.current?.geometry;
          if (measured.level === 1) setDpr(1);
          else if (drawn instanceof THREE.InstancedBufferGeometry) {
            drawn.instanceCount = Math.round(drawn.instanceCount * 0.6);
          }
        }
        measured.frames = 0;
        measured.quick = 0;
      }
    }
  });

  return (
    <group ref={root} userData={{ spin: 0 }}>
      <mesh ref={strands} geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          key={complete ? "full" : "opening"}
          ref={material}
          uniforms={uniforms}
          vertexShader={complete ? fullShader : openingShader}
          {...strandLook}
        />
      </mesh>
      <mesh geometry={ringGeometry} frustumCulled={false}>
        <shaderMaterial
          ref={ring}
          uniforms={ringUniforms}
          vertexShader={ringVertexShader}
          fragmentShader={ringFragmentShader}
          transparent
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export default function SkillSculpture({
  running,
  ...props
}: SculptureProps & { running: boolean }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const frameloop = props.still ? "demand" : running ? "always" : "never";

  return (
    <Canvas
      flat
      linear
      dpr={[1, 1.5]}
      frameloop={ready ? frameloop : "never"}
      camera={{
        fov: FOV,
        position: [0, 0, CAMERA_DISTANCE],
        near: 0.1,
        far: 60,
      }}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      }}
    >
      <Sculpture {...props} onReady={onReady} />
    </Canvas>
  );
}
