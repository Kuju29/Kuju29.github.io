window.KUJU_WARM = function (renderer, draw) {
  "use strict";
  const gl = renderer.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile");
  if (!ext) return Promise.resolve(false);
  const programs = [], materials = new Set(), proto = Object.getPrototypeOf(gl), direct = renderer.renderBufferDirect, nothing = () => {};
  const swap = {
    linkProgram: (p) => { programs.push(p); proto.linkProgram.call(gl, p); },
    getProgramParameter: (p, k) => (k === gl.ACTIVE_UNIFORMS || k === gl.ACTIVE_ATTRIBUTES ? 0 : true),
    getShaderParameter: (s, k) => k === gl.COMPILE_STATUS || proto.getShaderParameter.call(gl, s, k), getProgramInfoLog: () => "", getShaderInfoLog: () => "",
    useProgram: nothing, deleteProgram: nothing,
    drawArrays: nothing, drawElements: nothing, drawArraysInstanced: nothing, drawElementsInstanced: nothing
  };
  Object.assign(gl, swap);
  renderer.renderBufferDirect = function (camera, scene, geometry, material) { materials.add(material); return direct.apply(this, arguments); };
  try { draw(); } finally {
    for (const k in swap) delete gl[k];
    renderer.renderBufferDirect = direct;
  }
  let moved = performance.now(), left = programs.length;
  return new Promise((done) => {
    const look = () => {
      gl.flush();
      const now = performance.now(), still = gl.isContextLost() ? 0 : programs.filter((p) => !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)).length;
      if (still < left) { left = still; moved = now; }
      if (still && now - moved < 1500) return void setTimeout(look, 30);
      programs.forEach((p) => gl.getProgramParameter(p, gl.LINK_STATUS));
      materials.forEach((m) => m.dispose());
      programs.forEach((p) => gl.deleteProgram(p));
      done(true);
    };
    look();
  });
};
