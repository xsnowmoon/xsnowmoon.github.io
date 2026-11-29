// NexusCAD Offline WebGL 3D Viewport, Raycaster & Gizmo Renderer (v1.0)
import { Vec3, Mat4 } from './cad_math.js';

const MESH_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform mat4 uModel;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = mat3(uModel) * aNormal;
    gl_Position = uProj * uView * wp;
  }
`;

const MESH_FS = `
  precision mediump float;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  uniform vec3 uColor;
  uniform vec3 uEye;
  uniform float uSelected;
  uniform float uOpacity;
  uniform float uMetalness;
  uniform int uClipAxis;
  uniform float uClipVal;
  uniform int uShadingMode; // 0: shaded, 1: xray

  void main() {
    if (uClipAxis == 1 && vWorldPos.x > uClipVal) discard;
    if (uClipAxis == 2 && vWorldPos.y > uClipVal) discard;
    if (uClipAxis == 3 && vWorldPos.z > uClipVal) discard;

    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(uEye - vWorldPos);

    // Three-point CAD studio lighting
    vec3 L1 = normalize(vec3(0.55, 0.85, 0.65));
    vec3 L2 = normalize(vec3(-0.7, 0.4, -0.5));
    vec3 L3 = normalize(vec3(0.0, -1.0, 0.2));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0) * 0.42;
    float diff3 = max(dot(N, L3), 0.0) * 0.22;

    vec3 H1 = normalize(L1 + V);
    float spec = pow(max(dot(N, H1), 0.0), mix(24.0, 72.0, uMetalness)) * mix(0.25, 0.75, uMetalness);

    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;
    vec3 base = uColor * (0.28 + diff1 * 0.72 + diff2 + diff3) + vec3(spec) + vec3(0.45, 0.75, 1.0) * rim;

    if (uSelected > 0.5) {
      base = mix(base, vec3(0.15, 0.65, 1.0), 0.22);
    }

    float alpha = (uShadingMode == 1) ? 0.35 : uOpacity;
    gl_FragColor = vec4(base, alpha);
  }
`;

const LINE_VS = `
  attribute vec3 aPos;
  attribute vec3 aColor;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform mat4 uModel;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vColor = aColor;
    gl_Position = uProj * uView * wp;
  }
`;

const LINE_FS = `
  precision mediump float;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  uniform int uClipAxis;
  uniform float uClipVal;
  uniform float uAlpha;
  uniform int uUseOverrideColor;
  uniform vec3 uOverrideColor;
  void main() {
    if (uClipAxis == 1 && vWorldPos.x > uClipVal) discard;
    if (uClipAxis == 2 && vWorldPos.y > uClipVal) discard;
    if (uClipAxis == 3 && vWorldPos.z > uClipVal) discard;
    vec3 c = (uUseOverrideColor == 1) ? uOverrideColor : vColor;
    gl_FragColor = vec4(c, uAlpha);
  }
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s));
  }
  return s;
}

function createProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  return p;
}

export class CADViewport {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    const gl = this.gl;

    this.meshProg = createProgram(gl, MESH_VS, MESH_FS);
    this.lineProg = createProgram(gl, LINE_VS, LINE_FS);

    // Camera orbit parameters
    this.target = new Vec3(0, 10, 0);
    this.yaw = Math.PI * 0.25;
    this.pitch = 0.55;
    this.distance = 210;
    this.ortho = false;

    // Clipping plane state
    this.clipAxis = 0; // 0: off, 1: X, 2: Y, 3: Z
    this.clipVal = 50;

    // Display modes
    this.shadingMode = 'shaded'; // 'shaded' | 'wireframe' | 'xray'
    this.showEdges = true;
    this.showGrid = true;

    // Gizmo & Measurement overlays
    this.gizmoPos = null;
    this.measurePoints = [];

    this._buildGridBuffers();
    this._buildAxisGizmoBuffers();
    this._bindEvents();
    this.resize();
  }

  _buildGridBuffers() {
    const gl = this.gl;
    const pos = [];
    const col = [];
    const extent = 200;
    const step = 10;

    for (let i = -extent; i <= extent; i += step) {
      const isMajor = (i % 50 === 0);
      const isAxis = (i === 0);
      const c = isAxis ? [0.22, 0.28, 0.36] : isMajor ? [0.18, 0.22, 0.28] : [0.12, 0.15, 0.19];

      // Line along Z
      pos.push(i, 0, -extent, i, 0, extent);
      col.push(...c, ...c);
      // Line along X
      pos.push(-extent, 0, i, extent, 0, i);
      col.push(...c, ...c);
    }

    // World origin RGB axes
    pos.push(0, 0.05, 0, 45, 0.05, 0); col.push(0.95, 0.28, 0.28, 0.95, 0.28, 0.28);
    pos.push(0, 0, 0, 0, 45, 0);       col.push(0.25, 0.88, 0.45, 0.25, 0.88, 0.45);
    pos.push(0, 0.05, 0, 0, 0.05, 45); col.push(0.25, 0.58, 0.98, 0.25, 0.58, 0.98);

    this.gridPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

    this.gridColBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);

    this.gridVertCount = pos.length / 3;
  }

  _buildAxisGizmoBuffers() {
    const gl = this.gl;
    const L = 32;
    const pos = [
      0,0,0, L,0,0,
      0,0,0, 0,L,0,
      0,0,0, 0,0,L
    ];
    const col = [
      1,0.25,0.25, 1,0.25,0.25,
      0.25,0.95,0.45, 0.25,0.95,0.45,
      0.25,0.6,1, 0.25,0.6,1
    ];
    this.gizmoPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gizmoPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

    this.gizmoColBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gizmoColBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
  }

  uploadMesh(meshData) {
    const gl = this.gl;
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.positions, gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.normals, gl.STATIC_DRAW);

    const edgeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.edges, gl.STATIC_DRAW);

    return {
      posBuf,
      normBuf,
      edgeBuf,
      vertCount: meshData.positions.length / 3,
      edgeVertCount: meshData.edges.length / 3
    };
  }

  deleteBuffers(gpu) {
    if (!gpu) return;
    const gl = this.gl;
    gl.deleteBuffer(gpu.posBuf);
    gl.deleteBuffer(gpu.normBuf);
    gl.deleteBuffer(gpu.edgeBuf);
  }

  getEyePosition() {
    const cp = Math.cos(this.pitch);
    return new Vec3(
      this.target.x + this.distance * cp * Math.sin(this.yaw),
      this.target.y + this.distance * Math.sin(this.pitch),
      this.target.z + this.distance * cp * Math.cos(this.yaw)
    );
  }

  getMatrices() {
    const aspect = (this.canvas.width || 1) / (this.canvas.height || 1);
    const proj = this.ortho
      ? Mat4.ortho(-this.distance * 0.55 * aspect, this.distance * 0.55 * aspect, -this.distance * 0.55, this.distance * 0.55, -1500, 3000)
      : Mat4.perspective(42 * Math.PI / 180, aspect, 0.5, 4000);
    const eye = this.getEyePosition();
    const view = Mat4.lookAt(eye, this.target, new Vec3(0, 1, 0));
    return { proj, view, eye };
  }

  screenToRay(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    const { proj, view } = this.getMatrices();
    const invVP = proj.multiply(view).invert();
    const nearPt = invVP.transformPoint(new Vec3(nx, ny, -1));
    const farPt = invVP.transformPoint(new Vec3(nx, ny, 1));
    return {
      origin: nearPt,
      dir: farPt.sub(nearPt).normalize()
    };
  }

  raycastObjects(clientX, clientY, objects) {
    const ray = this.screenToRay(clientX, clientY);
    let closest = null;

    for (const obj of objects) {
      if (!obj.visible || !obj.meshData) continue;
      const mat = Mat4.compose(obj.position, obj.rotation, obj.scale);
      const pos = obj.meshData.positions;

      for (let i = 0; i < pos.length; i += 9) {
        const a = mat.transformPoint(new Vec3(pos[i], pos[i+1], pos[i+2]));
        const b = mat.transformPoint(new Vec3(pos[i+3], pos[i+4], pos[i+5]));
        const c = mat.transformPoint(new Vec3(pos[i+6], pos[i+7], pos[i+8]));
        const hit = intersectRayTriangle(ray.origin, ray.dir, a, b, c);
        if (hit && (!closest || hit.t < closest.t)) {
          closest = {
            object: obj,
            t: hit.t,
            point: hit.point,
            normal: b.sub(a).cross(c.sub(a)).normalize()
          };
        }
      }
    }
    return closest;
  }

  setViewPreset(preset) {
    if (preset === 'iso') { this.yaw = Math.PI * 0.25; this.pitch = 0.55; }
    else if (preset === 'front') { this.yaw = 0; this.pitch = 0.001; }
    else if (preset === 'right') { this.yaw = Math.PI * 0.5; this.pitch = 0.001; }
    else if (preset === 'top') { this.yaw = 0; this.pitch = Math.PI * 0.495; }
  }

  fitToObjects(objects) {
    if (!objects.length) {
      this.target = new Vec3(0, 10, 0);
      this.distance = 210;
      return;
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const obj of objects) {
      if (!obj.visible || !obj.meshData) continue;
      const b = obj.meshData.bbox;
      minX = Math.min(minX, obj.position.x + b.min.x);
      minY = Math.min(minY, obj.position.y + b.min.y);
      minZ = Math.min(minZ, obj.position.z + b.min.z);
      maxX = Math.max(maxX, obj.position.x + b.max.x);
      maxY = Math.max(maxY, obj.position.y + b.max.y);
      maxZ = Math.max(maxZ, obj.position.z + b.max.z);
    }
    if (!isFinite(minX)) return;
    this.target = new Vec3((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    const diag = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
    this.distance = Math.max(60, diag * 1.65);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(objects, selectedIds) {
    this.resize();
    const gl = this.gl;
    gl.clearColor(0.055, 0.07, 0.095, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const { proj, view, eye } = this.getMatrices();
    const identity = new Mat4();

    // 1. Draw CAD Workplane Grid
    if (this.showGrid) {
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uProj'), false, proj.m);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uView'), false, view.m);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uModel'), false, identity.m);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uClipAxis'), 0);
      gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uAlpha'), 0.9);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uUseOverrideColor'), 0);

      const aPos = gl.getAttribLocation(this.lineProg, 'aPos');
      const aCol = gl.getAttribLocation(this.lineProg, 'aColor');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gridPosBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.gridColBuf);
      gl.enableVertexAttribArray(aCol);
      gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.LINES, 0, this.gridVertCount);
    }

    // 2. Draw Solid Meshes
    if (this.shadingMode !== 'wireframe') {
      gl.useProgram(this.meshProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.meshProg, 'uProj'), false, proj.m);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.meshProg, 'uView'), false, view.m);
      gl.uniform3f(gl.getUniformLocation(this.meshProg, 'uEye'), eye.x, eye.y, eye.z);
      gl.uniform1i(gl.getUniformLocation(this.meshProg, 'uClipAxis'), this.clipAxis);
      gl.uniform1f(gl.getUniformLocation(this.meshProg, 'uClipVal'), this.clipVal);
      gl.uniform1i(gl.getUniformLocation(this.meshProg, 'uShadingMode'), this.shadingMode === 'xray' ? 1 : 0);

      if (this.shadingMode === 'xray') gl.depthMask(false);

      const aPos = gl.getAttribLocation(this.meshProg, 'aPos');
      const aNorm = gl.getAttribLocation(this.meshProg, 'aNormal');

      for (const obj of objects) {
        if (!obj.visible || !obj.gpu) continue;
        const model = Mat4.compose(obj.position, obj.rotation, obj.scale);
        const rgb = hexToRgb(obj.color);
        const isSel = selectedIds.has(obj.id) ? 1.0 : 0.0;

        gl.uniformMatrix4fv(gl.getUniformLocation(this.meshProg, 'uModel'), false, model.m);
        gl.uniform3f(gl.getUniformLocation(this.meshProg, 'uColor'), rgb[0], rgb[1], rgb[2]);
        gl.uniform1f(gl.getUniformLocation(this.meshProg, 'uSelected'), isSel);
        gl.uniform1f(gl.getUniformLocation(this.meshProg, 'uOpacity'), obj.opacity ?? 1.0);
        gl.uniform1f(gl.getUniformLocation(this.meshProg, 'uMetalness'), obj.metalness ?? 0.5);

        gl.bindBuffer(gl.ARRAY_BUFFER, obj.gpu.posBuf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, obj.gpu.normBuf);
        gl.enableVertexAttribArray(aNorm);
        gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, obj.gpu.vertCount);
      }
      gl.depthMask(true);
    }

    // 3. Draw CAD Feature Edges
    if (this.showEdges || this.shadingMode === 'wireframe') {
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uProj'), false, proj.m);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uView'), false, view.m);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uClipAxis'), this.clipAxis);
      gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uClipVal'), this.clipVal);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uUseOverrideColor'), 1);

      const aPos = gl.getAttribLocation(this.lineProg, 'aPos');
      const aCol = gl.getAttribLocation(this.lineProg, 'aColor');
      gl.disableVertexAttribArray(aCol);

      for (const obj of objects) {
        if (!obj.visible || !obj.gpu) continue;
        const isSel = selectedIds.has(obj.id);
        const model = Mat4.compose(obj.position, obj.rotation, obj.scale);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uModel'), false, model.m);
        if (isSel) {
          gl.uniform3f(gl.getUniformLocation(this.lineProg, 'uOverrideColor'), 0.22, 0.78, 1.0);
          gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uAlpha'), 0.95);
        } else {
          gl.uniform3f(gl.getUniformLocation(this.lineProg, 'uOverrideColor'), 0.08, 0.11, 0.15);
          gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uAlpha'), this.shadingMode === 'wireframe' ? 0.85 : 0.42);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, obj.gpu.edgeBuf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, obj.gpu.edgeVertCount);
      }
    }

    // 4. Draw Selection Axis Gizmo & Measurement Line (always on top)
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.lineProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uProj'), false, proj.m);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uView'), false, view.m);
    gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uClipAxis'), 0);

    if (this.gizmoPos) {
      const gModel = Mat4.compose(this.gizmoPos, new Vec3(0,0,0), new Vec3(1,1,1));
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uModel'), false, gModel.m);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uUseOverrideColor'), 0);
      gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uAlpha'), 1.0);

      const aPos = gl.getAttribLocation(this.lineProg, 'aPos');
      const aCol = gl.getAttribLocation(this.lineProg, 'aColor');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gizmoPosBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.gizmoColBuf);
      gl.enableVertexAttribArray(aCol);
      gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.LINES, 0, 6);
    }

    if (this.measurePoints.length === 2) {
      const [p1, p2] = this.measurePoints;
      const mBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([p1.x, p1.y, p1.z, p2.x, p2.y, p2.z]), gl.STREAM_DRAW);

      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uModel'), false, identity.m);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uUseOverrideColor'), 1);
      gl.uniform3f(gl.getUniformLocation(this.lineProg, 'uOverrideColor'), 1.0, 0.82, 0.15);
      gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uAlpha'), 1.0);

      const aPos = gl.getAttribLocation(this.lineProg, 'aPos');
      const aCol = gl.getAttribLocation(this.lineProg, 'aColor');
      gl.disableVertexAttribArray(aCol);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2);
      gl.deleteBuffer(mBuf);
    }
    gl.enable(gl.DEPTH_TEST);
  }

  _bindEvents() {
    let dragging = false;
    let mode = 'orbit'; // 'orbit' | 'pan'
    let startX = 0, startY = 0;
    let moved = false;

    this.canvas.addEventListener('contextmenu', e => e.preventDefault());

    this.canvas.addEventListener('mousedown', e => {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      if (e.button === 2 || e.button === 1 || e.shiftKey) mode = 'pan';
      else mode = 'orbit';
    });

    window.addEventListener('mousemove', e => {
      if (this.callbacks.onPointerMove) {
        this.callbacks.onPointerMove(e);
      }
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      startX = e.clientX;
      startY = e.clientY;

      if (mode === 'orbit') {
        this.yaw -= dx * 0.0075;
        this.pitch = Math.max(-1.54, Math.min(1.54, this.pitch + dy * 0.0075));
      } else {
        const panScale = this.distance * 0.0012;
        const right = new Vec3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const forward = new Vec3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const up = new Vec3(0, 1, 0);
        this.target = this.target
          .sub(right.mul(dx * panScale))
          .add(up.mul(dy * panScale * Math.cos(this.pitch)))
          .add(forward.mul(dy * panScale * Math.sin(this.pitch)));
      }
    });

    window.addEventListener('mouseup', e => {
      if (dragging && !moved && e.button === 0 && this.callbacks.onClick) {
        this.callbacks.onClick(e);
      }
      dragging = false;
    });

    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      this.distance = Math.max(12, Math.min(1800, this.distance * factor));
    }, { passive: false });
  }
}

function intersectRayTriangle(orig, dir, v0, v1, v2) {
  const e1 = v1.sub(v0);
  const e2 = v2.sub(v0);
  const h = dir.cross(e2);
  const a = e1.dot(h);
  if (a > -1e-7 && a < 1e-7) return null;
  const f = 1.0 / a;
  const s = orig.sub(v0);
  const u = f * s.dot(h);
  if (u < 0.0 || u > 1.0) return null;
  const q = s.cross(e1);
  const v = f * dir.dot(q);
  if (v < 0.0 || u + v > 1.0) return null;
  const t = f * e2.dot(q);
  if (t > 1e-5) {
    return { t, point: orig.add(dir.mul(t)) };
  }
  return null;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const num = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [(num >> 16 & 255) / 255, (num >> 8 & 255) / 255, (num & 255) / 255];
}
