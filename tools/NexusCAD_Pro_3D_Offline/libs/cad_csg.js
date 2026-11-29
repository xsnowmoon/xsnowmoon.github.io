// NexusCAD Offline BSP CSG Solid Modeling Kernel & Primitive Builders (v1.0)
import { Vec3, Mat4 } from './cad_math.js';

const EPSILON = 1e-4;
const COPLANAR = 0;
const FRONT = 1;
const BACK = 2;
const SPANNING = 3;

export class Vertex {
  constructor(pos, normal) {
    this.pos = pos.clone();
    this.normal = normal.clone();
  }
  clone() { return new Vertex(this.pos, this.normal); }
  flip() { this.normal = this.normal.mul(-1); }
  interpolate(other, t) {
    return new Vertex(
      this.pos.lerp(other.pos, t),
      this.normal.lerp(other.normal, t).normalize()
    );
  }
}

export class Plane {
  constructor(normal, w) {
    this.normal = normal;
    this.w = w;
  }
  static fromPoints(a, b, c) {
    const n = b.sub(a).cross(c.sub(a)).normalize();
    return new Plane(n, n.dot(a));
  }
  clone() { return new Plane(this.normal.clone(), this.w); }
  flip() { this.normal = this.normal.mul(-1); this.w = -this.w; }
  splitPolygon(polygon, coplanarFront, coplanarBack, front, back) {
    let polygonType = 0;
    const types = [];
    for (let i = 0; i < polygon.vertices.length; i++) {
      const t = this.normal.dot(polygon.vertices[i].pos) - this.w;
      const type = (t < -EPSILON) ? BACK : (t > EPSILON) ? FRONT : COPLANAR;
      polygonType |= type;
      types.push(type);
    }
    switch (polygonType) {
      case COPLANAR:
        (this.normal.dot(polygon.plane.normal) > 0 ? coplanarFront : coplanarBack).push(polygon);
        break;
      case FRONT:
        front.push(polygon);
        break;
      case BACK:
        back.push(polygon);
        break;
      case SPANNING: {
        const f = [], b = [];
        for (let i = 0; i < polygon.vertices.length; i++) {
          const j = (i + 1) % polygon.vertices.length;
          const ti = types[i], tj = types[j];
          const vi = polygon.vertices[i], vj = polygon.vertices[j];
          if (ti !== BACK) f.push(vi);
          if (ti !== FRONT) b.push(ti !== BACK ? vi.clone() : vi);
          if ((ti | tj) === SPANNING) {
            const denom = this.normal.dot(vj.pos.sub(vi.pos));
            const t = Math.abs(denom) > 1e-9 ? (this.w - this.normal.dot(vi.pos)) / denom : 0.5;
            const v = vi.interpolate(vj, Math.max(0, Math.min(1, t)));
            f.push(v);
            b.push(v.clone());
          }
        }
        if (f.length >= 3) front.push(new Polygon(f));
        if (b.length >= 3) back.push(new Polygon(b));
        break;
      }
    }
  }
}

export class Polygon {
  constructor(vertices) {
    this.vertices = vertices;
    this.plane = Plane.fromPoints(vertices[0].pos, vertices[1].pos, vertices[2].pos);
  }
  clone() { return new Polygon(this.vertices.map(v => v.clone())); }
  flip() {
    this.vertices.reverse().forEach(v => v.flip());
    this.plane.flip();
  }
}

class Node {
  constructor(polygons) {
    this.plane = null;
    this.front = null;
    this.back = null;
    this.polygons = [];
    if (polygons && polygons.length) this.build(polygons);
  }
  clone() {
    const node = new Node();
    node.plane = this.plane && this.plane.clone();
    node.front = this.front && this.front.clone();
    node.back = this.back && this.back.clone();
    node.polygons = this.polygons.map(p => p.clone());
    return node;
  }
  invert() {
    for (let i = 0; i < this.polygons.length; i++) this.polygons[i].flip();
    if (this.plane) this.plane.flip();
    if (this.front) this.front.invert();
    if (this.back) this.back.invert();
    const temp = this.front;
    this.front = this.back;
    this.back = temp;
  }
  clipPolygons(polygons) {
    if (!this.plane) return polygons.slice();
    let front = [], back = [];
    for (let i = 0; i < polygons.length; i++) {
      this.plane.splitPolygon(polygons[i], front, back, front, back);
    }
    if (this.front) front = this.front.clipPolygons(front);
    if (this.back) back = this.back.clipPolygons(back);
    else back = [];
    return front.concat(back);
  }
  clipTo(bsp) {
    this.polygons = bsp.clipPolygons(this.polygons);
    if (this.front) this.front.clipTo(bsp);
    if (this.back) this.back.clipTo(bsp);
  }
  allPolygons() {
    let polygons = this.polygons.slice();
    if (this.front) polygons = polygons.concat(this.front.allPolygons());
    if (this.back) polygons = polygons.concat(this.back.allPolygons());
    return polygons;
  }
  build(polygons) {
    if (!polygons.length) return;
    if (!this.plane) this.plane = polygons[0].plane.clone();
    const front = [], back = [];
    for (let i = 0; i < polygons.length; i++) {
      this.plane.splitPolygon(polygons[i], this.polygons, this.polygons, front, back);
    }
    if (front.length) {
      if (!this.front) this.front = new Node();
      this.front.build(front);
    }
    if (back.length) {
      if (!this.back) this.back = new Node();
      this.back.build(back);
    }
  }
}

export class CSG {
  constructor(polygons = []) {
    this.polygons = polygons;
  }
  clone() { return new CSG(this.polygons.map(p => p.clone())); }
  toPolygons() { return this.polygons; }

  transform(mat4) {
    const polys = this.polygons.map(p => {
      const verts = p.vertices.map(v => new Vertex(
        mat4.transformPoint(v.pos),
        mat4.transformNormal(v.normal)
      ));
      return new Polygon(verts);
    });
    return new CSG(polys);
  }

  union(csg) {
    const a = new Node(this.clone().polygons);
    const b = new Node(csg.clone().polygons);
    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    return new CSG(a.allPolygons());
  }

  subtract(csg) {
    const a = new Node(this.clone().polygons);
    const b = new Node(csg.clone().polygons);
    a.invert();
    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    a.invert();
    return new CSG(a.allPolygons());
  }

  intersect(csg) {
    const a = new Node(this.clone().polygons);
    const b = new Node(csg.clone().polygons);
    a.invert();
    b.clipTo(a);
    b.invert();
    a.clipTo(b);
    b.clipTo(a);
    a.build(b.allPolygons());
    a.invert();
    return new CSG(a.allPolygons());
  }

  // Convert CSG polygons to flat triangle arrays + edge lines + engineering metrics
  toMeshData() {
    const positions = [];
    const normals = [];
    const edges = [];

    let volume6 = 0;
    let surfaceArea = 0;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (const p of this.polygons) {
      const n = p.plane.normal;
      const vs = p.vertices;
      if (vs.length < 3) continue;

      for (let i = 0; i < vs.length; i++) {
        const a = vs[i].pos;
        const b = vs[(i + 1) % vs.length].pos;
        edges.push(a.x, a.y, a.z, b.x, b.y, b.z);
        minX = Math.min(minX, a.x); minY = Math.min(minY, a.y); minZ = Math.min(minZ, a.z);
        maxX = Math.max(maxX, a.x); maxY = Math.max(maxY, a.y); maxZ = Math.max(maxZ, a.z);
      }

      for (let i = 2; i < vs.length; i++) {
        const p0 = vs[0].pos;
        const p1 = vs[i - 1].pos;
        const p2 = vs[i].pos;

        positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        normals.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);

        // Signed tetrahedron volume * 6
        volume6 += p0.dot(p1.cross(p2));
        // Triangle area
        surfaceArea += p1.sub(p0).cross(p2.sub(p0)).len() * 0.5;
      }
    }

    if (!isFinite(minX)) {
      minX = minY = minZ = maxX = maxY = maxZ = 0;
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      edges: new Float32Array(edges),
      triangleCount: positions.length / 9,
      volumeMm3: Math.abs(volume6 / 6.0),
      surfaceAreaMm2: surfaceArea,
      bbox: {
        min: new Vec3(minX, minY, minZ),
        max: new Vec3(maxX, maxY, maxZ),
        size: new Vec3(maxX - minX, maxY - minY, maxZ - minZ)
      }
    };
  }

  static fromTriangles(triangles) {
    // triangles: Array of [Vec3, Vec3, Vec3]
    const polys = [];
    for (const [a, b, c] of triangles) {
      const n = b.sub(a).cross(c.sub(a));
      if (n.len() < 1e-9) continue;
      const nn = n.normalize();
      polys.push(new Polygon([
        new Vertex(a, nn),
        new Vertex(b, nn),
        new Vertex(c, nn)
      ]));
    }
    return new CSG(polys);
  }

  static box(w = 40, h = 40, d = 40) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      [[0, 4, 6, 2], [-1, 0, 0]],
      [[1, 3, 7, 5], [1, 0, 0]],
      [[0, 1, 5, 4], [0, -1, 0]],
      [[2, 6, 7, 3], [0, 1, 0]],
      [[0, 2, 3, 1], [0, 0, -1]],
      [[4, 5, 7, 6], [0, 0, 1]]
    ];
    const polys = faces.map(([idxs, norm]) => {
      const n = new Vec3(norm[0], norm[1], norm[2]);
      const verts = idxs.map(i => new Vertex(
        new Vec3(
          (i & 1 ? 1 : -1) * hw,
          (i & 2 ? 1 : -1) * hh,
          (i & 4 ? 1 : -1) * hd
        ),
        n
      ));
      return new Polygon(verts);
    });
    return new CSG(polys);
  }

  static cylinder(rTop = 15, rBot = 15, h = 40, slices = 28) {
    const start = new Vec3(0, -h / 2, 0);
    const end = new Vec3(0, h / 2, 0);
    const polys = [];
    for (let i = 0; i < slices; i++) {
      const t0 = (i / slices) * Math.PI * 2;
      const t1 = ((i + 1) / slices) * Math.PI * 2;
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);

      const b0 = new Vec3(c0 * rBot, -h / 2, s0 * rBot);
      const b1 = new Vec3(c1 * rBot, -h / 2, s1 * rBot);
      const u0 = new Vec3(c0 * rTop, h / 2, s0 * rTop);
      const u1 = new Vec3(c1 * rTop, h / 2, s1 * rTop);

      // Bottom cap
      if (rBot > 1e-5) {
        const nb = new Vec3(0, -1, 0);
        polys.push(new Polygon([new Vertex(start, nb), new Vertex(b0, nb), new Vertex(b1, nb)]));
      }
      // Top cap
      if (rTop > 1e-5) {
        const nt = new Vec3(0, 1, 0);
        polys.push(new Polygon([new Vertex(end, nt), new Vertex(u1, nt), new Vertex(u0, nt)]));
      }
      // Side quad or triangle
      const sideN = new Vec3((c0 + c1) * 0.5, 0, (s0 + s1) * 0.5).normalize();
      if (rTop > 1e-5 && rBot > 1e-5) {
        polys.push(new Polygon([
          new Vertex(b1, sideN),
          new Vertex(b0, sideN),
          new Vertex(u0, sideN),
          new Vertex(u1, sideN)
        ]));
      } else if (rBot > 1e-5) {
        polys.push(new Polygon([new Vertex(b1, sideN), new Vertex(b0, sideN), new Vertex(end, sideN)]));
      } else if (rTop > 1e-5) {
        polys.push(new Polygon([new Vertex(start, sideN), new Vertex(u0, sideN), new Vertex(u1, sideN)]));
      }
    }
    return new CSG(polys);
  }

  static sphere(r = 20, slices = 22, stacks = 14) {
    const polys = [];
    const pt = (theta, phi) => {
      const st = Math.sin(theta), ct = Math.cos(theta);
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const dir = new Vec3(ct * sp, cp, st * sp);
      return new Vertex(dir.mul(r), dir);
    };
    for (let i = 0; i < slices; i++) {
      for (let j = 0; j < stacks; j++) {
        const t0 = (i / slices) * Math.PI * 2;
        const t1 = ((i + 1) / slices) * Math.PI * 2;
        const p0 = (j / stacks) * Math.PI;
        const p1 = ((j + 1) / stacks) * Math.PI;
        const verts = [];
        verts.push(pt(t0, p0));
        if (j > 0) verts.push(pt(t1, p0));
        if (j < stacks - 1) verts.push(pt(t1, p1));
        verts.push(pt(t0, p1));
        polys.push(new Polygon(verts.reverse()));
      }
    }
    return new CSG(polys);
  }

  static torus(R = 20, r = 6, segs = 24, tubeSegs = 14) {
    const polys = [];
    const getVert = (u, v) => {
      const cu = Math.cos(u), su = Math.sin(u);
      const cv = Math.cos(v), sv = Math.sin(v);
      const pos = new Vec3((R + r * cv) * cu, r * sv, (R + r * cv) * su);
      const center = new Vec3(R * cu, 0, R * su);
      return new Vertex(pos, pos.sub(center).normalize());
    };
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < tubeSegs; j++) {
        const u0 = (i / segs) * Math.PI * 2;
        const u1 = ((i + 1) / segs) * Math.PI * 2;
        const v0 = (j / tubeSegs) * Math.PI * 2;
        const v1 = ((j + 1) / tubeSegs) * Math.PI * 2;
        polys.push(new Polygon([
          getVert(u0, v0),
          getVert(u0, v1),
          getVert(u1, v1),
          getVert(u1, v0)
        ]));
      }
    }
    return new CSG(polys);
  }

  // Extrude 2D polygon points [{x, y}] along Y axis (height) with optional bevel
  static extrude2D(points2D, height = 20, bevel = 0) {
    if (!points2D || points2D.length < 3) return CSG.box(20, 20, 20);
    // Ensure counter-clockwise winding in XY plane
    let area = 0;
    for (let i = 0; i < points2D.length; i++) {
      const p1 = points2D[i];
      const p2 = points2D[(i + 1) % points2D.length];
      area += (p1.x * p2.y - p2.x * p1.y);
    }
    const pts = area < 0 ? [...points2D].reverse() : [...points2D];

    // Ear clipping triangulation for 2D polygon
    const triangles2D = earClip2D(pts);
    const halfH = height / 2;
    const b = Math.max(0, Math.min(bevel, halfH * 0.45));
    const scaleIn = b > 0 ? 0.94 : 1.0;

    // Centroid for bevel inset
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p.x; cy += p.y; }
    cx /= pts.length; cy /= pts.length;
    const inset = (p) => ({
      x: cx + (p.x - cx) * scaleIn,
      y: cy + (p.y - cy) * scaleIn
    });

    const polys = [];
    // Bottom & Top caps (mapped to XZ plane, extruded along Y)
    const nBot = new Vec3(0, -1, 0);
    const nTop = new Vec3(0, 1, 0);

    for (const [i0, i1, i2] of triangles2D) {
      const p0 = b > 0 ? inset(pts[i0]) : pts[i0];
      const p1 = b > 0 ? inset(pts[i1]) : pts[i1];
      const p2 = b > 0 ? inset(pts[i2]) : pts[i2];

      // Bottom (y = -halfH)
      polys.push(new Polygon([
        new Vertex(new Vec3(p0.x, -halfH, -p0.y), nBot),
        new Vertex(new Vec3(p1.x, -halfH, -p1.y), nBot),
        new Vertex(new Vec3(p2.x, -halfH, -p2.y), nBot)
      ]));
      // Top (y = +halfH)
      polys.push(new Polygon([
        new Vertex(new Vec3(p0.x, halfH, -p0.y), nTop),
        new Vertex(new Vec3(p2.x, halfH, -p2.y), nTop),
        new Vertex(new Vec3(p1.x, halfH, -p1.y), nTop)
      ]));
    }

    // Side walls (with optional bevel bands)
    for (let i = 0; i < pts.length; i++) {
      const pA = pts[i];
      const pB = pts[(i + 1) % pts.length];
      if (b > 0) {
        const iA = inset(pA), iB = inset(pB);
        const rings = [
          [new Vec3(iA.x, -halfH, -iA.y), new Vec3(iB.x, -halfH, -iB.y)],
          [new Vec3(pA.x, -halfH + b, -pA.y), new Vec3(pB.x, -halfH + b, -pB.y)],
          [new Vec3(pA.x, halfH - b, -pA.y), new Vec3(pB.x, halfH - b, -pB.y)],
          [new Vec3(iA.x, halfH, -iA.y), new Vec3(iB.x, halfH, -iB.y)]
        ];
        for (let r = 0; r < 3; r++) {
          const [a0, b0] = rings[r];
          const [a1, b1] = rings[r + 1];
          const n = b0.sub(a0).cross(a1.sub(a0)).normalize();
          polys.push(new Polygon([
            new Vertex(a0, n), new Vertex(b0, n), new Vertex(b1, n), new Vertex(a1, n)
          ]));
        }
      } else {
        const a0 = new Vec3(pA.x, -halfH, -pA.y);
        const b0 = new Vec3(pB.x, -halfH, -pB.y);
        const b1 = new Vec3(pB.x, halfH, -pB.y);
        const a1 = new Vec3(pA.x, halfH, -pA.y);
        const n = b0.sub(a0).cross(a1.sub(a0)).normalize();
        polys.push(new Polygon([
          new Vertex(a0, n), new Vertex(b0, n), new Vertex(b1, n), new Vertex(a1, n)
        ]));
      }
    }
    return new CSG(polys);
  }
}

function earClip2D(pts) {
  const n = pts.length;
  const indices = pts.map((_, i) => i);
  const tris = [];
  let guard = 0;

  const cross2 = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const ptInTri = (p, a, b, c) => {
    const c1 = cross2(a, b, p);
    const c2 = cross2(b, c, p);
    const c3 = cross2(c, a, p);
    return (c1 >= -1e-6 && c2 >= -1e-6 && c3 >= -1e-6);
  };

  while (indices.length > 3 && guard++ < 500) {
    let earFound = false;
    for (let i = 0; i < indices.length; i++) {
      const prev = indices[(i - 1 + indices.length) % indices.length];
      const curr = indices[i];
      const next = indices[(i + 1) % indices.length];
      const a = pts[prev], b = pts[curr], c = pts[next];
      if (cross2(a, b, c) <= 1e-6) continue;

      let contains = false;
      for (let j = 0; j < indices.length; j++) {
        const idx = indices[j];
        if (idx === prev || idx === curr || idx === next) continue;
        if (ptInTri(pts[idx], a, b, c)) { contains = true; break; }
      }
      if (!contains) {
        tris.push([prev, curr, next]);
        indices.splice(i, 1);
        earFound = true;
        break;
      }
    }
    if (!earFound) {
      // Fallback fan triangulation
      for (let i = 1; i < indices.length - 1; i++) {
        tris.push([indices[0], indices[i], indices[i + 1]]);
      }
      return tris;
    }
  }
  if (indices.length === 3) tris.push([indices[0], indices[1], indices[2]]);
  return tris;
}
