export const glVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 dense;
layout(location=1) in vec4 clear;
layout(location=2) in vec4 extra;
uniform vec3 scene;
out vec2 localPoint;
out vec2 halfSize;
out vec2 paint;
float ease(float t) { return t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.; }
void main() {
  float t = scene.z;
  float p = t < 1.6 ? 0. : t < 4.8 ? ease(clamp((t - 1.6 - extra.w * .8) / 2.4, 0., 1.)) : t < 9.3 ? 1. : 1. - ease(clamp((t - 9.3) / 2.4, 0., 1.));
  if (extra.w < 0.) p = 0.;
  vec2 center = mix(dense.xy, clear.xy, p);
  vec2 size = mix(dense.zw, clear.zw, p);
  float angle = extra.x * (1. - p);
  vec2 corner = vec2((gl_VertexID == 0 || gl_VertexID == 2) ? -1. : 1., gl_VertexID < 2 ? -1. : 1.);
  vec2 point = corner * size * .5;
  vec2 rotated = vec2(point.x*cos(angle)-point.y*sin(angle), point.x*sin(angle)+point.y*cos(angle));
  vec2 pos = (center + rotated) / scene.xy * 2. - 1.;
  gl_Position = vec4(pos.x, -pos.y, 0., 1.);
  localPoint = point; halfSize = size * .5; paint = vec2(extra.z * p, mix(1., extra.y, p));
}`;

export const glFragment = `#version 300 es
precision highp float;
in vec2 localPoint;
in vec2 halfSize;
in vec2 paint;
uniform vec3 softInk;
uniform vec3 accent;
out vec4 outColor;
void main() {
  float radius = min(halfSize.x, halfSize.y);
  vec2 q = abs(localPoint) - halfSize + radius;
  float d = length(max(q, 0.)) + min(max(q.x,q.y), 0.) - radius;
  float coverage = 1. - smoothstep(-fwidth(d), fwidth(d), d);
  outColor = vec4(mix(softInk, accent, paint.x), paint.y * coverage);
}`;

export const wgsl = `
struct Scene { size: vec2f, time: f32, pad: f32, soft: vec4f, accent: vec4f };
@group(0) @binding(0) var<uniform> scene: Scene;
struct Out { @builtin(position) position: vec4f, @location(0) local: vec2f, @location(1) halfSize: vec2f, @location(2) paint: vec2f };
fn ease(t: f32) -> f32 { if (t < .5) { return 4. * t * t * t; } return 1. - pow(-2. * t + 2., 3.) / 2.; }
@vertex fn vertex(@builtin(vertex_index) i: u32, @location(0) dense: vec4f, @location(1) clear: vec4f, @location(2) extra: vec4f) -> Out {
  let t = scene.time;
  var p = 0.;
  if (t >= 1.6 && t < 4.8) { p = ease(clamp((t - 1.6 - extra.w * .8) / 2.4, 0., 1.)); }
  if (t >= 4.8 && t < 9.3) { p = 1.; }
  if (t >= 9.3) { p = 1. - ease(clamp((t - 9.3) / 2.4, 0., 1.)); }
  if (extra.w < 0.) { p = 0.; }
  let center = mix(dense.xy, clear.xy, p);
  let size = mix(dense.zw, clear.zw, p);
  let angle = extra.x * (1. - p);
  let corner = vec2f(select(1., -1., i == 0u || i == 2u), select(1., -1., i < 2u));
  let point = corner * size * .5;
  let rotated = vec2f(point.x*cos(angle)-point.y*sin(angle), point.x*sin(angle)+point.y*cos(angle));
  let pos = (center + rotated) / scene.size * 2. - 1.;
  var out: Out;
  out.position = vec4f(pos.x, -pos.y, 0., 1.); out.local = point; out.halfSize = size * .5;
  out.paint = vec2f(extra.z * p, mix(1., extra.y, p)); return out;
}
@fragment fn fragment(in: Out) -> @location(0) vec4f {
  let radius = min(in.halfSize.x, in.halfSize.y);
  let q = abs(in.local) - in.halfSize + radius;
  let d = length(max(q, vec2f(0.))) + min(max(q.x,q.y), 0.) - radius;
  let coverage = 1. - smoothstep(-fwidth(d), fwidth(d), d);
  return vec4f(mix(scene.soft.rgb, scene.accent.rgb, in.paint.x), in.paint.y * coverage);
}`;
