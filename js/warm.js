window.KUJU_WARM = function (renderer, draw, late, held) {
  "use strict";
  const gl = renderer.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile");
  if (!ext) return Promise.resolve(null);
  const programs = [], sets = new Map(), proto = Object.getPrototypeOf(gl), direct = renderer.renderBufferDirect, nothing = () => {};
  const swap = {
    linkProgram: (p) => { programs.push(p); proto.linkProgram.call(gl, p); },
    getProgramParameter: (p, k) => (k === gl.ACTIVE_UNIFORMS || k === gl.ACTIVE_ATTRIBUTES ? 0 : true),
    getShaderParameter: (s, k) => k === gl.COMPILE_STATUS || proto.getShaderParameter.call(gl, s, k), getProgramInfoLog: () => "", getShaderInfoLog: () => "",
    useProgram: nothing, deleteProgram: nothing,
    drawArrays: nothing, drawElements: nothing, drawArraysInstanced: nothing, drawElementsInstanced: nothing
  };
  Object.assign(gl, swap);
  renderer.renderBufferDirect = function (camera, scene, geometry, material) {
    const out = direct.apply(this, arguments), made = renderer.properties.get(material).currentProgram;
    if (made) {
      let s = sets.get(made.program);
      if (!s) sets.set(made.program, (s = { p: made.program, mats: new Set(), late: true }));
      s.mats.add(material);
      if (!late || !late(scene, material)) s.late = false;
    }
    return out;
  };
  try { draw(); } finally {
    for (const k in swap) delete gl[k];
    renderer.renderBufferDirect = direct;
  }
  const done = (p) => !gl.isProgram(p) || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR);
  const free = (s) => {
    if (gl.isProgram(s.p)) gl.getProgramParameter(s.p, gl.LINK_STATUS);
    s.mats.forEach((m) => { m.dispose(); m.visible = true; });
    if (gl.isProgram(s.p)) gl.deleteProgram(s.p);
  };
  const groups = Array.from(sets.values()), loose = programs.filter((p) => !sets.has(p)), first = groups.filter((s) => !s.late), rest = groups.filter((s) => s.late);
  rest.forEach((s) => s.mats.forEach((m) => { m.visible = false; }));
  const core = loose.concat(first.map((s) => s.p)), parts = { each: null, all: null, count: rest.length };
  let moved = performance.now(), left = core.length;
  return new Promise((ready) => {
    const later = (end) => {
      if (gl.isContextLost()) return void end(parts.count);
      for (let i = rest.length - 1; i >= 0; i--) {
        if (!done(rest[i].p) || (held && Array.from(rest[i].mats).some(held))) continue;
        free(rest.splice(i, 1)[0]);
        if (parts.each) parts.each();
      }
      if (rest.length) setTimeout(later, 30, end); else end(parts.count);
    };
    const look = () => {
      gl.flush();
      const now = performance.now(), still = gl.isContextLost() ? 0 : core.filter((p) => !done(p)).length;
      if (window.KUJU_BOOT) window.KUJU_BOOT(0.62 + 0.33 * (1 - still / Math.max(1, core.length)));
      if (still < left) { left = still; moved = now; }
      if (still && now - moved < 1500) return void setTimeout(look, 30);
      loose.forEach((p) => { if (gl.isProgram(p)) { gl.getProgramParameter(p, gl.LINK_STATUS); gl.deleteProgram(p); } });
      first.forEach(free);
      parts.all = new Promise((end) => setTimeout(later, 0, end));
      ready(parts);
    };
    look();
  });
};
