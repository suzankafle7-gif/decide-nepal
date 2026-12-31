import { useEffect, useId, useRef } from 'react';

const DEG = Math.PI / 180;

function makeCamera(azDeg, k, S) {
  const rad = azDeg * DEG;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  return { ca, sa, k, S, ox: 0, oy: 0 };
}

function projectRaw(C, x, y, z) {
  return [
    (x - y) * C.ca * C.S,
    (x + y) * C.sa * C.k * C.S - z * C.S,
  ];
}

function fitCamera(C, pts, cx, cy) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y, z] of pts) {
    const [sx, sy] = projectRaw(C, x, y, z);
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  C.ox = cx - (minX + maxX) / 2;
  C.oy = cy - (minY + maxY) / 2;
}

function proj(C) {
  return (x, y, z) => [
    C.ox + (x - y) * C.ca * C.S,
    C.oy + (x + y) * C.sa * C.k * C.S - z * C.S,
  ];
}

function r2(n) {
  return Math.round(n * 100) / 100;
}

function polyPath(pts) {
  if (!pts.length) return '';
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += `L${r2(pts[i][0])} ${r2(pts[i][1])}`;
  }
  return `${d}Z`;
}

function openPath(pts) {
  if (!pts.length) return '';
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += `L${r2(pts[i][0])} ${r2(pts[i][1])}`;
  }
  return d;
}

function convexHull(pts) {
  const sorted = pts
    .slice()
    .sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  if (sorted.length <= 2) return sorted;
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** Rounded rectangle ring in (u, v). */
function rrect(u0, v0, u1, v1, r, steps = 6) {
  const cr = Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2);
  const corners = [
    [u1 - cr, v1 - cr, 0, Math.PI / 2],
    [u0 + cr, v1 - cr, Math.PI / 2, Math.PI],
    [u0 + cr, v0 + cr, Math.PI, (3 * Math.PI) / 2],
    [u1 - cr, v0 + cr, (3 * Math.PI) / 2, 2 * Math.PI],
  ];
  const out = [];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      out.push([cx + Math.cos(a) * cr, cy + Math.sin(a) * cr]);
    }
  }
  return out;
}

/**
 * Geometric D outline in (u, v), centered near (0, 0).
 * Proportions match public/favicon.svg (width 36, height 38, semicircular arch, rounded spine corners).
 */
function dShapeRing(uLeft, uJoin, halfH, cornerR, arcSteps = 18) {
  const r = Math.min(cornerR, halfH * 0.35);
  const pts = [];
  // Top-left rounded corner -> top straight -> semicircular right arch -> bottom straight -> bottom-left corner
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / 4);
    pts.push([uLeft + r + Math.cos(a) * r, halfH - r - Math.sin(a) * r]);
  }
  for (let i = 0; i <= arcSteps; i++) {
    const a = Math.PI / 2 - (Math.PI * i) / arcSteps;
    pts.push([uJoin + Math.cos(a) * halfH, Math.sin(a) * halfH]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = (Math.PI / 2) * (i / 4);
    pts.push([uLeft + r - Math.sin(a) * r, -halfH + r - Math.cos(a) * r]);
  }
  return pts;
}

/** Rounded capsule ring rotated by `angleRad` around (0, 0). */
function capsuleRing(halfLen, halfW, angleRad, steps = 8) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const rot = (u, v) => [u * c - v * s, u * s + v * c];
  const pts = [];
  const capU = halfLen - halfW;
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / steps;
    pts.push(rot(capU + Math.cos(a) * halfW, Math.sin(a) * halfW));
  }
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / steps;
    pts.push(rot(-capU + Math.cos(a) * halfW, Math.sin(a) * halfW));
  }
  return pts;
}

function makeSpring(x) {
  return { x, t: x, v: 0 };
}

function stepSpring(sp, dt) {
  const k = 100;
  const c = 18;
  const force = -k * (sp.x - sp.t) - c * sp.v;
  sp.v += force * dt;
  sp.x += sp.v * dt;
  if (Math.abs(sp.x - sp.t) < 0.008 && Math.abs(sp.v) < 0.008) {
    sp.x = sp.t;
    sp.v = 0;
    return false;
  }
  return true;
}

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const attr = document.documentElement.getAttribute('data-reduced-motion') === 'true';
  return Boolean(mq || attr);
}

/**
 * Pointer-reactive isometric Hairline figure adopted from Decide Nepal's geometric D monogram
 * (`public/favicon.svg`). Built from rounded isometric solids with opaque `--hairline-plate`
 * masking and a single Electric Blue (`--hairline-hi`) diagonal accent beam.
 */
export default function HairlineDecideMark({
  className = 'w-40',
  label = 'Decide Nepal isometric monogram mark',
}) {
  const svgRef = useRef(null);
  const holeClipId = `hl-d-hole-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;

    const plinthSil = svg.querySelector('[data-part="plinth-sil"]');
    const plinthCrease = svg.querySelector('[data-part="plinth-crease"]');
    const plinthWell = svg.querySelector('[data-part="plinth-well"]');
    const dSil = svg.querySelector('[data-part="d-sil"]');
    const dFront = svg.querySelector('[data-part="d-front"]');
    const dCrease = svg.querySelector('[data-part="d-crease"]');
    const dHoleClipPath = svg.querySelector('[data-part="d-hole-clip"]');
    const dHoleOuter = svg.querySelector('[data-part="d-hole-outer"]');
    const dHoleInner = svg.querySelector('[data-part="d-hole-inner"]');
    const guide = svg.querySelector('[data-part="bar-guide"]');
    const barSil = svg.querySelector('[data-part="bar-sil"]');
    const barCrease = svg.querySelector('[data-part="bar-crease"]');

    const C = makeCamera(45, 0.5, 2.02);
    fitCamera(
      C,
      [
        [-52, -34, 0],
        [52, 34, 0],
        [-52, 34, 0],
        [52, -34, 0],
        [-32, -12, 82],
        [32, 22, 82],
      ],
      200,
      166
    );
    const P = proj(C);

    // Static rounded square plinth (z = 0..7)
    const pOuter = rrect(-50, -32, 50, 32, 13, 6);
    const pInset = rrect(-47.6, -29.6, 47.6, 29.6, 10.6, 6);
    const pWell = rrect(-36, -15, 36, 15, 7, 5);

    const pBot = pOuter.map(([x, y]) => P(x, y, 0));
    const pTop = pOuter.map(([x, y]) => P(x, y, 7));
    plinthSil.setAttribute('d', polyPath(convexHull(pBot.concat(pTop))));
    plinthCrease.setAttribute('d', polyPath(pInset.map(([x, y]) => P(x, y, 7))));
    plinthWell.setAttribute('d', polyPath(pWell.map(([x, y]) => P(x, y, 7))));

    // D monogram rings (rebuilt from public/favicon.svg proportions)
    const dOuter = dShapeRing(-28, -2, 30, 3.2, 20);
    const dInset = dShapeRing(-25.8, -2, 27.8, 2.2, 20);
    const dCounter = dShapeRing(-14.5, -2.5, 16.5, 1.8, 16);

    // Rest & pointer springs (continuous spring clock, k=100, c=18, m=1)
    const sLift = makeSpring(0);
    const sSlide = makeSpring(0);
    const sLean = makeSpring(0);
    const sFloat = makeSpring(0);

    const BASE_Z = 42;
    const Y_BACK = -6.5;
    const Y_FRONT = 6.5;

    function render() {
      const lift = sLift.x;
      const slide = sSlide.x;
      const lean = sLean.x;
      const barFloat = sFloat.x;

      // D monogram body (standing upright in x-z plane)
      const backPts = dOuter.map(([u, v]) => P(u, Y_BACK, BASE_Z + v + lift));
      const frontPts = dOuter.map(([u, v]) => P(u, Y_FRONT, BASE_Z + v + lift));
      dSil.setAttribute('d', polyPath(convexHull(backPts.concat(frontPts))));
      dFront.setAttribute('d', polyPath(frontPts));
      dCrease.setAttribute(
        'd',
        polyPath(dInset.map(([u, v]) => P(u, Y_FRONT, BASE_Z + v + lift)))
      );

      // Inner D counter cavity + recessed back wall (clipped strictly inside the front counter opening)
      const holeFront = dCounter.map(([u, v]) => P(u, Y_FRONT, BASE_Z + v + lift));
      const holeBack = dCounter.map(([u, v]) => P(u, Y_BACK, BASE_Z + v + lift));
      const holeFrontD = polyPath(holeFront);
      dHoleClipPath.setAttribute('d', holeFrontD);
      dHoleOuter.setAttribute('d', holeFrontD);
      dHoleInner.setAttribute('d', polyPath(holeBack));

      // Diagonal Electric Blue accent bar crossing cleanly across the D monogram
      const barAngle = (38 + lean) * DEG;
      const barOuter = capsuleRing(35.5, 4.4, barAngle, 8);
      const barInner = capsuleRing(33.6, 2.8, barAngle, 8);
      const cx = slide * Math.cos(barAngle);
      const cz = BASE_Z + lift * 1.15 + slide * Math.sin(barAngle) + barFloat * 0.45;
      const by0 = Y_FRONT + 3.2 + barFloat;
      const by1 = by0 + 4.4;

      const bBack = barOuter.map(([u, v]) => P(u + cx, by0, cz + v));
      const bFront = barOuter.map(([u, v]) => P(u + cx, by1, cz + v));
      barSil.setAttribute('d', polyPath(convexHull(bBack.concat(bFront))));
      barCrease.setAttribute(
        'd',
        polyPath(barInner.map(([u, v]) => P(u + cx, by1, cz + v)))
      );

      // Dashed guide connecting bar's lower-left & upper-right ends to D face
      const g1a = P(-21 + cx * 0.4, Y_FRONT, BASE_Z - 21 + lift);
      const g1b = P(-21 + cx, by0, cz - 21);
      const g2a = P(21 + cx * 0.4, Y_FRONT, BASE_Z + 21 + lift);
      const g2b = P(21 + cx, by0, cz + 21);
      guide.setAttribute('d', `${openPath([g1a, g1b])}${openPath([g2a, g2b])}`);
    }

    render();

    let rafId = 0;
    let lastTime = 0;

    function tick(now) {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (prefersReducedMotion()) {
        sLift.x = sLift.t;
        sSlide.x = sSlide.t;
        sLean.x = sLean.t;
        sFloat.x = sFloat.t;
        sLift.v = sSlide.v = sLean.v = sFloat.v = 0;
        render();
        return;
      }

      const m1 = stepSpring(sLift, dt);
      const m2 = stepSpring(sSlide, dt);
      const m3 = stepSpring(sLean, dt);
      const m4 = stepSpring(sFloat, dt);
      render();

      if (m1 || m2 || m3 || m4) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function wake() {
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    const onPointerMove = (e) => {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // Normalized static hit box coordinates clamped to [-1, 1] (Rule 01 & Rule 03)
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      sLift.t = 2.6;
      sSlide.t = (nx - ny) * 3.2;
      sLean.t = nx * 3.5;
      sFloat.t = 4.2;
      wake();
    };

    const onPointerLeave = () => {
      sLift.t = 0;
      sSlide.t = 0;
      sLean.t = 0;
      sFloat.t = 0;
      wake();
    };

    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerleave', onPointerLeave);

    return () => {
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className={`select-none mx-auto ${className}`}
      style={{ aspectRatio: '5 / 4' }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 400 320"
        role="img"
        aria-label={label}
        className="w-full h-full block overflow-visible"
      >
        <defs>
          <clipPath id={holeClipId}>
            <path data-part="d-hole-clip" />
          </clipPath>
        </defs>

        {/* 1. Isometric rounded plinth */}
        <path
          data-part="plinth-sil"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-mid)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="plinth-crease"
          fill="none"
          stroke="var(--hairline-lo)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="plinth-well"
          fill="none"
          stroke="var(--hairline-lo)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* 2. Upright D monogram solid */}
        <path
          data-part="d-sil"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="d-front"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="d-crease"
          fill="none"
          stroke="var(--hairline-lo)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="d-hole-outer"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="d-hole-inner"
          clipPath={`url(#${holeClipId})`}
          fill="none"
          stroke="var(--hairline-mid)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* 3. Guide behind diagonal accent beam */}
        <path
          data-part="bar-guide"
          fill="none"
          stroke="var(--hairline-lo)"
          strokeWidth="var(--hairline-stroke)"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />

        {/* 4. Diagonal Electric Blue accent bar (single bright highlight stroke) */}
        <path
          data-part="bar-sil"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="calc(var(--hairline-stroke) * 1.25)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          data-part="bar-crease"
          fill="none"
          stroke="var(--hairline-mid)"
          strokeWidth="var(--hairline-stroke)"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
