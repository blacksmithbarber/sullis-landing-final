/* Home #maze — 3D renderer (three.js, lazy-loaded by js/maze-home.js; the SVG stays as the fallback).
   Low glass walls (one merged mesh, one draw call, custom shader: faint body, fresnel rim, bright top edge),
   routes as glowing ribbons on the floor that show THROUGH the walls (routes first, walls after, no depth write),
   gate/end nodes as small glowing dot clusters just above the floor. Camera ~55° above the horizon.
   Pointer: rotate ±8° (Y) / ±5° (X) toward it, smoothed; hovered hemisphere lifts 6 units. Touch: idle sway ±2°. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.min.js';

THREE.ColorManagement.enabled = false;                                  // brand hex values straight through (no sRGB→linear)
export function create(box, GEO, STO, o) {
  const W = GEO.W, H = GEO.H, CX = W / 2, CY = H / 2, SIDES = ['venture', 'studio'];
  const HW = (GEO.corridor || 27) * .5, TW = 3;                       // wall height ≈ ½ corridor, 3-unit glass
  const canvas = document.createElement('canvas'); canvas.className = 'maze-3d'; canvas.setAttribute('aria-hidden', 'true');
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  gl.setClearColor(0x000000, 0); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  box.insertBefore(canvas, box.firstChild);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 20, 9000);
  const world = new THREE.Group(); scene.add(world);
  const sideG = { venture: new THREE.Group(), studio: new THREE.Group() }; world.add(sideG.venture, sideG.studio);
  const X = u => u - CX, Z = v => v - CY;
  const snow = new THREE.Color(0xfcfafd);

  /* ---------- floor: Ink with the quiet dot texture, very faint ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W + 260, H + 220), new THREE.ShaderMaterial({
    transparent: true, depthWrite: true,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;uniform float uReveal;void main(){
      vec2 g=fract(vP/14.)-.5;float d=smoothstep(.16,.08,length(g));
      float edge=smoothstep(${((W + 260) / 2).toFixed(1)},${((W + 260) / 2 - 140).toFixed(1)},abs(vP.x))*smoothstep(${((H + 220) / 2).toFixed(1)},${((H + 220) / 2 - 120).toFixed(1)},abs(vP.y));
      gl_FragColor=vec4(.988,.98,.992,.05*d*edge*uReveal);}`,
    uniforms: { uReveal: { value: 0 } },
  }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = 0; world.add(floor);

  /* ---------- walls: every wall polyline extruded with a rounded top, merged into ONE mesh ---------- */
  const prof = (() => { const r = TW / 2, P = [[-r, 0, -1, 0, 0]]; P.push([-r, 1, -1, 0, .1]);
    for (let k = 0; k <= 6; k++) { const a = Math.PI - k * Math.PI / 6; P.push([r * Math.cos(a), 2 + Math.sin(a), Math.cos(a), Math.sin(a), .2 + .6 * k / 6]); }
    P.push([r, 1, 1, 0, .9]); P.push([r, 0, 1, 0, 1]); return P; })();      // [offset, level(0 bottom,1 shoulder,2+ arc), nx, ny, profile t]
  const pos = [], nor = [], aProf = [], aSide = [], aOut = [], aR = [], idx = [];
  for (const [si, side] of SIDES.entries()) for (const w of GEO.walls[side]) {
    const P = w.p, n = P.length, h = HW * (w.o ? 1.3 : 1), closed = !!w.c && n > 2;
    if (n < 2) continue;
    const base = pos.length / 3, ring = prof.length;
    for (let i = 0; i < n; i++) {
      const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], c = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let tx = c[0] - a[0], ty = c[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;                                                  // 2D normal (maze units)
      for (const [off, lvl, pnx, pny, t] of prof) {
        const y = lvl < 1 ? 0 : lvl < 2 ? h - TW / 2 : h - TW / 2 + (lvl - 2) * TW / 2;
        pos.push(X(P[i][0]) + nx * off, y, Z(P[i][1]) + ny * off);
        nor.push(nx * pnx, pny, ny * pnx);
        aProf.push(t); aSide.push(si); aOut.push(w.o ? 1 : 0); aR.push(Math.hypot(X(P[i][0]), Z(P[i][1])));
      }
    }
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) { const A = base + i * ring, B = base + ((i + 1) % n) * ring;
      for (let k = 0; k < ring - 1; k++) idx.push(A + k, B + k, A + k + 1, A + k + 1, B + k, B + k + 1); }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  wg.setAttribute('aProf', new THREE.Float32BufferAttribute(aProf, 1)); wg.setAttribute('aSide', new THREE.Float32BufferAttribute(aSide, 1));
  wg.setAttribute('aOut', new THREE.Float32BufferAttribute(aOut, 1)); wg.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  wg.setIndex(idx);
  const wallU = { uLift: { value: [0, 0] }, uDim: { value: [1, 1] }, uReveal: { value: 0 } };
  const walls = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: wallU,
    vertexShader: `attribute float aProf,aSide,aOut,aR;uniform float uLift[2],uDim[2];
      varying vec3 vN,vV;varying float vProf,vOut,vDim,vR;
      void main(){vec3 p=position;p.y+=aSide<.5?uLift[0]:uLift[1];vec4 wp=modelMatrix*vec4(p,1.);
        vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);vProf=aProf;vOut=aOut;vDim=aSide<.5?uDim[0]:uDim[1];vR=aR;
        gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float uReveal;varying vec3 vN,vV;varying float vProf,vOut,vDim,vR;
      void main(){float fres=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
        float top=smoothstep(.38,.5,vProf)*smoothstep(.62,.5,vProf);           // the thin bright line along the top
        float a=mix(.12,.16,vOut)+fres*mix(.46,.6,vOut)+top*mix(.7,.85,vOut);
        a*=vDim*smoothstep(uReveal,uReveal-90.,vR);
        gl_FragColor=vec4(.988,.98,.992,clamp(a,0.,.95));}`,
  }));
  walls.renderOrder = 10; world.add(walls);

  /* ---------- routes: a line ribbon + an additive glow ribbon per story, drawn up to uDraw ---------- */
  function ribbon(pts, width, y) {
    const P = [], L = [], A = [], I = []; let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
      let tx = c[0] - a[0], ty = c[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      for (const s of [-1, 1]) { P.push(X(pts[i][0]) + nx * s * width / 2, y, Z(pts[i][1]) + ny * s * width / 2); L.push(acc); A.push(s); }
      if (i) { const b = (i - 1) * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aLen', new THREE.Float32BufferAttribute(L, 1)); g.setAttribute('aX', new THREE.Float32BufferAttribute(A, 1));
    g.setIndex(I); return g;
  }
  const SPH = new THREE.SphereGeometry(1, 14, 10), DISC = new THREE.PlaneGeometry(1, 1);   // shared node geometries
  const RV = `attribute float aLen,aX;varying float vLen,vX;void main(){vLen=aLen;vX=aX;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const stories = {};
  for (const side of SIDES) for (const st of ['without', 'with']) GEO.stories[side][st].forEach((r, i) => {
    const col = new THREE.Color(o.col[side]), k = `${side}|${st}|${i}`, fail = (STO.states[st][side][i] || {}).outcome === 'fail';
    const lineM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uDraw: { value: 0 }, uA: { value: 0 }, uC: { value: col } },
      vertexShader: RV, fragmentShader: `uniform float uDraw,uA;uniform vec3 uC;varying float vLen,vX;void main(){if(vLen>uDraw)discard;float e=smoothstep(1.,.55,abs(vX));gl_FragColor=vec4(uC,uA*e);}` });
    const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uDraw: { value: 0 }, uA: { value: 0 }, uC: { value: col }, uB: { value: 1 } },
      vertexShader: RV, fragmentShader: `uniform float uDraw,uA,uB;uniform vec3 uC;varying float vLen,vX;void main(){if(vLen>uDraw)discard;float e=exp(-vX*vX*3.2);gl_FragColor=vec4(uC,clamp(uA*.42*uB*e,0.,1.));}` });
    const glow = new THREE.Mesh(ribbon(r.pts, 16, .4), glowM), line = new THREE.Mesh(ribbon(r.pts, 3.4, .7), lineM);
    glow.renderOrder = 1; line.renderOrder = 2; sideG[side].add(glow, line);
    // nodes: small glowing clusters standing just above the floor (gates in route colour, failed end grey)
    const nodes = [];
    const cluster = (p, c, n, rr, f) => { const grp = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false });
      for (let q = 0; q < n; q++) { const a = q / n * 6.283 + .6, d = q ? rr * .8 : 0, sph = new THREE.Mesh(SPH, m); sph.scale.setScalar(q ? rr * .8 : rr * 1.1); sph.position.set(X(p[0]) + Math.cos(a) * d, 4.5 + (q ? 0 : 1), Z(p[1]) + Math.sin(a) * d); grp.add(sph); }
      const halo = new THREE.Mesh(DISC, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uA: { value: 0 } },
        vertexShader: 'varying vec2 vU;void main(){vU=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 uC;uniform float uA;varying vec2 vU;void main(){float e=exp(-dot(vU,vU)*22.);gl_FragColor=vec4(uC,clamp(uA*.6*e,0.,1.));}' }));
      halo.rotation.x = -Math.PI / 2; halo.position.set(X(p[0]), 1, Z(p[1])); halo.scale.setScalar(rr * 9); grp.add(halo);
      grp.renderOrder = 3; sideG[side].add(grp); nodes.push({ grp, m, halo: halo.material, f }); };
    r.gates.forEach(g => cluster(g.p, o.col[side], 5, 3.4, g.f));
    cluster(r.end.p, fail ? 0x8a8c99 : o.col[side], fail ? 1 : 5, fail ? 4.2 : 3.6, 1);
    stories[k] = { side, line: lineM, glow: glowM, nodes, len: r.len * 1.002 };
  });

  /* ---------- camera: ~55° above the horizon, fit to the stage ---------- */
  const EL = 55 * Math.PI / 180;
  let cw = 1, ch = 1;
  function fit() {
    const r = box.getBoundingClientRect(); cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    gl.setSize(cw, ch, false); canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    camera.aspect = cw / ch;
    let d = 1800;
    const corners = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0, 22]) corners.push(new THREE.Vector3(sx * (CX + 14), y, sz * (CY + 12)));
    for (let it = 0; it < 4; it++) {
      camera.position.set(0, Math.sin(EL) * d, Math.cos(EL) * d); camera.lookAt(0, 0, 18); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      let m = 0; for (const c of corners) { const v = c.clone().project(camera); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); }
      d *= m / .985;
    }
    camera.position.set(0, Math.sin(EL) * d, Math.cos(EL) * d); camera.lookAt(0, 0, 18); camera.updateProjectionMatrix();
  }

  /* ---------- pointer tilt, hover lift, idle sway ---------- */
  const touchOnly = matchMedia('(hover: none)').matches;
  let tY = 0, tX = 0, rY = 0, rX = 0, hot = null, time = 0;
  const lift = { venture: 0, studio: 0 };
  function tilt(dt) {
    time += dt / 1000;
    if (touchOnly) { tY = Math.sin(time * .5) * 2 * Math.PI / 180; tX = Math.sin(time * .37) * 1.2 * Math.PI / 180; }
    rY += (tY - rY) * .08; rX += (tX - rX) * .08;
    world.rotation.set(rX, rY, 0);
    for (const s of SIDES) { const want = hot === s ? 6 : 0; lift[s] += (want - lift[s]) * .12; sideG[s].position.y = lift[s]; }
    wallU.uLift.value = [lift.venture, lift.studio];
  }
  let reveal = 0, last = {};
  function show(frame) {
    for (const k in stories) {
      const S = stories[k], [side, st, i] = k.split('|'), F = frame[side], on = F && F.state === st && (F.all || F.i === +i);
      const p = on ? (F.all ? 1 : F.p) : 0, a = on ? F.alpha * (frame.dim && frame.dim[side] ? .6 : 1) : 0;
      S.line.uniforms.uDraw.value = S.glow.uniforms.uDraw.value = p * S.len;
      S.line.uniforms.uA.value = S.glow.uniforms.uA.value = a;
      S.glow.uniforms.uB.value = hot === side ? 1.55 : 1;
      S.line.visible = S.glow.visible = a > .001;
      S.nodes.forEach(n => { const v = on && p >= n.f - .002 ? a : 0; n.m.opacity = v; n.halo.uniforms.uA.value = v; n.grp.visible = v > .001; });
    }
    wallU.uDim.value = [frame.dim && frame.dim.venture ? .6 : 1, frame.dim && frame.dim.studio ? .6 : 1];
    last = frame;
    gl.render(scene, camera);
  }
  const v3 = new THREE.Vector3();
  return {
    kind: '3d', el: canvas,
    show,
    frame(dt) { tilt(dt); },
    project(pt) {                                            // maze units → px in the box (follows tilt + lift)
      const side = pt[0] < CX ? 'venture' : 'studio';
      v3.set(X(pt[0]), 6 + lift[side], Z(pt[1])); v3.applyMatrix4(world.matrixWorld); v3.project(camera);
      return [(v3.x * .5 + .5) * cw, (-v3.y * .5 + .5) * ch];
    },
    reveal(t) { reveal = t; wallU.uReveal.value = t >= 1 ? 4000 : 700 * t; floor.material.uniforms.uReveal.value = Math.min(1, t * 1.5); },
    pointer(nx, ny, on) { if (touchOnly) return; tY = on ? nx * 8 * Math.PI / 180 : 0; tX = on ? ny * 5 * Math.PI / 180 : 0; },
    hover(side) { hot = side; },
    resize() { fit(); world.updateMatrixWorld(); gl.render(scene, camera); },
    stats() { return { walls: wg.index.count / 3, calls: gl.info.render.calls, tris: gl.info.render.triangles }; },
    destroy() { gl.dispose(); canvas.remove(); },
  };
}
