import * as THREE from 'three';
import type { RoomRect } from '../game/types';

export interface Point2D {
  x: number;
  z: number;
}

/**
 * Traces clean closed outer contour(s) of a union of axis-aligned room rectangles
 * so multi-room concrete slabs and PVC overlays render as one seamless mesh without internal joints.
 */
export function traceRoomsContours(rooms: RoomRect[]): Point2D[][] {
  if (rooms.length === 0) return [];
  const uniqueSorted = (vals: number[]): number[] => {
    const sorted = [...vals].sort((a, b) => a - b);
    const out: number[] = [];
    for (const v of sorted) {
      if (out.length === 0 || Math.abs(v - out[out.length - 1]) > 1e-5) out.push(v);
    }
    return out;
  };

  const xs = uniqueSorted(rooms.flatMap((r) => [r.x, r.x + r.w]));
  const zs = uniqueSorted(rooms.flatMap((r) => [r.z, r.z + r.d]));
  const cols = xs.length - 1;
  const rows = zs.length - 1;
  if (cols <= 0 || rows <= 0) return [];

  const occ: boolean[][] = Array.from({ length: cols }, (_, ix) =>
    Array.from({ length: rows }, (_, iz) => {
      const cx = (xs[ix] + xs[ix + 1]) / 2;
      const cz = (zs[iz] + zs[iz + 1]) / 2;
      return rooms.some((r) => cx >= r.x && cx <= r.x + r.w && cz >= r.z && cz <= r.z + r.d);
    })
  );

  // Directed boundary edges walking CCW in (x, -z) plane (i.e. CW in XZ top-down):
  type Edge = { x1: number; z1: number; x2: number; z2: number; used: boolean };
  const edges: Edge[] = [];
  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      if (!occ[ix][iz]) continue;
      const x0 = xs[ix], x1 = xs[ix + 1];
      const z0 = zs[iz], z1 = zs[iz + 1];
      if (iz === 0 || !occ[ix][iz - 1]) edges.push({ x1: x0, z1: z0, x2: x1, z2: z0, used: false });
      if (ix === cols - 1 || !occ[ix + 1][iz]) edges.push({ x1, z1: z0, x2: x1, z2: z1, used: false });
      if (iz === rows - 1 || !occ[ix][iz + 1]) edges.push({ x1, z1, x2: x0, z2: z1, used: false });
      if (ix === 0 || !occ[ix - 1][iz]) edges.push({ x1: x0, z1, x2: x0, z2: z0, used: false });
    }
  }

  const ptKey = (x: number, z: number) => `${Math.round(x * 1000)}_${Math.round(z * 1000)}`;
  const byStart = new Map<string, Edge[]>();
  for (const e of edges) {
    const k = ptKey(e.x1, e.z1);
    const list = byStart.get(k);
    if (list) list.push(e);
    else byStart.set(k, [e]);
  }

  const loops: Point2D[][] = [];
  for (const startEdge of edges) {
    if (startEdge.used) continue;
    const pts: Point2D[] = [];
    let cur: Edge | undefined = startEdge;
    while (cur && !cur.used) {
      cur.used = true;
      pts.push({ x: cur.x1, z: cur.z1 });
      const candidates: Edge[] = (byStart.get(ptKey(cur.x2, cur.z2)) ?? []).filter((c) => !c.used);
      if (candidates.length === 0) break;
      if (candidates.length === 1) {
        cur = candidates[0];
      } else {
        // Prefer turning outward/right on any shared corner to avoid self-touching figure-8s
        const dx = cur.x2 - cur.x1;
        const dz = cur.z2 - cur.z1;
        candidates.sort((a, b) => {
          const ax = a.x2 - a.x1, az = a.z2 - a.z1;
          const bx = b.x2 - b.x1, bz = b.z2 - b.z1;
          return (dx * az - dz * ax) - (dx * bz - dz * bx);
        });
        cur = candidates[0];
      }
    }
    // Collapse collinear vertices cleanly
    const clean: Point2D[] = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const p = pts[i];
      const next = pts[(i + 1) % pts.length];
      const colX = Math.abs(prev.x - p.x) < 1e-5 && Math.abs(p.x - next.x) < 1e-5;
      const colZ = Math.abs(prev.z - p.z) < 1e-5 && Math.abs(p.z - next.z) < 1e-5;
      if (!colX && !colZ) clean.push(p);
    }
    if (clean.length >= 3) loops.push(clean);
  }
  return loops;
}

function buildShapesFromRooms(rooms: RoomRect[]): THREE.Shape[] {
  const usable = rooms.filter((r) => r.id !== 'stair_landing');
  const loops = traceRoomsContours(usable);
  return loops.map((loop) => {
    const s = new THREE.Shape();
    // Map XZ -> XY with Y = -Z so rotateX(-PI/2) restores exact (X, Z) world coordinates!
    s.moveTo(loop[0].x, -loop[0].z);
    for (let i = 1; i < loop.length; i++) s.lineTo(loop[i].x, -loop[i].z);
    s.closePath();
    return s;
  });
}

function applyWorldPlanarUvs(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);
    const wz = pos.getZ(i);
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, wx / 8.0 + 0.5, -wz / 4.2 + 0.5);
    } else {
      const nx = Math.abs(norm.getX(i));
      const horiz = nx > 0.5 ? wz : wx;
      uv.setXY(i, horiz / 8.0 + 0.5, wy / 4.2 + 0.5);
    }
  }
  uv.needsUpdate = true;
}

/** Builds a single seamless concrete subfloor slab (y = -0.14 .. 0.0) across all contiguous rooms. */
export function buildUnifiedConcreteGeometry(rooms: RoomRect[]): THREE.BufferGeometry {
  const shapes = buildShapesFromRooms(rooms);
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.14, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.14, 0);
  geo.computeVertexNormals();
  applyWorldPlanarUvs(geo);
  return geo;
}

/** Builds a single seamless laid-PVC sheet geometry across all contiguous rooms (top at y = 0). */
export function buildUnifiedOverlayGeometry(rooms: RoomRect[]): THREE.BufferGeometry {
  const shapes = buildShapesFromRooms(rooms);
  const geo = new THREE.ShapeGeometry(shapes, 1);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  applyWorldPlanarUvs(geo);
  return geo;
}
