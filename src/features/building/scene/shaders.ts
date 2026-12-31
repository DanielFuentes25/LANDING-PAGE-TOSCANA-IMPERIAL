const COMMON = `
precision highp float;
precision highp int;

vec3 finish(vec3 c) {
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float grain(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
`;

const SKY = `
const vec3 ZENITH = vec3(0.0013, 0.0118, 0.0225);
const vec3 MIDSKY = vec3(0.0045, 0.0225, 0.044);
const vec3 LOWSKY = vec3(0.0115, 0.047, 0.088);
const vec3 EMBER = vec3(1.0, 0.47, 0.17);
uniform float uEmber;

vec3 skyColor(vec3 d, float ember) {
  float h = max(d.y, 0.0);
  vec3 c = mix(LOWSKY, MIDSKY, smoothstep(0.0, 0.28, h));
  c = mix(c, ZENITH, smoothstep(0.2, 0.85, h));
  float side = max(0.0, dot(normalize(d.xz + 1e-5), vec2(-0.93, -0.37)));
  float glow = exp(-pow(h / 0.075, 1.05)) * (0.03 + 0.97 * pow(side, 3.5));
  return c + EMBER * glow * ember;
}
`;

export const solidVertex = `
precision highp float;
precision highp int;
in vec3 position;
in vec3 normal;
in vec2 uv;
in vec2 uv1;
in vec4 color;
in vec4 _meta;
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uScale;
uniform float uLights[8];
uniform float uLightsBelow[8];
uniform float uFocus[8];
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
out vec2 vChart;
out vec3 vTint;
out float vHeight;
out float vLamp;
out float vFocus;
flat out int vLayer;
flat out int vGlow;
flat out int vWhole;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  int zone = int(_meta.y + 0.5);
  bool below = _meta.z > 0.5;
  vWorld = world.xyz;
  vNormal = normal;
  vUv = uv / 256.0;
  vChart = uv1;
  vTint = color.rgb;
  vHeight = position.y * uScale;
  vLamp = below ? uLightsBelow[zone] : uLights[zone];
  vFocus = below ? 1.0 : uFocus[zone];
  vLayer = int(_meta.x + 0.5);
  int flags = int(_meta.w + 0.5);
  vGlow = flags & 1;
  vWhole = (flags >> 1) & 1;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const solidFragment = `
${COMMON}
precision highp sampler2DArray;
uniform sampler2DArray uMaterials;
uniform sampler2D uLight;
uniform float uCut;
uniform float uFade;
uniform float uTime;
uniform vec3 uSky;
uniform vec3 uWarm;
uniform vec3 uLamp;
uniform vec3 cameraPosition;
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
in vec2 vChart;
in vec3 vTint;
in float vHeight;
in float vLamp;
in float vFocus;
flat in int vLayer;
flat in int vGlow;
flat in int vWhole;
out vec4 outColor;

const float TILES[11] = float[11](1.0, 0.42, 0.4, 0.42, 0.62, 0.8, 2.0, 0.6, 0.62, 0.7, 0.5);

void main() {
  float edge = vWhole == 1 ? 1.0 : clamp((uCut - vHeight) / max(fwidth(vHeight), 1e-4) + 0.75, 0.0, 1.0);
  if (edge <= 0.0) discard;
  float alpha = edge * uFade;

  if (!gl_FrontFacing && uCut < 90.0 && vLayer != 9) {
    outColor = vec4(finish(vec3(0.012, 0.03, 0.055)), alpha);
    return;
  }

  vec3 tint = pow(vTint, vec3(2.2));
  if (vGlow == 1) {
    vec3 c = tint * (0.35 + 5.0 * vLamp);
    if (vTint.b > vTint.r && vTint.g < 0.6) {
      outColor = vec4(0.004, 0.102, 0.192, alpha);
      return;
    }
    if (vTint.b > vTint.r) {
      vec2 q = vWorld.xz * 5.0;
      float ripple = sin(q.x + 1.6 * sin(q.y * 0.9 + uTime * 0.8)) + sin(q.y * 1.2 + 1.7 * sin(q.x * 0.8 - uTime * 0.7));
      c = tint * (0.5 + 0.5 * pow(clamp(0.5 + 0.25 * ripple, 0.0, 1.0), 3.0));
    }
    outColor = vec4(finish(c), alpha);
    return;
  }

  vec3 tex = texture(uMaterials, vec3(vUv * TILES[vLayer], float(vLayer))).rgb;
  vec3 albedo = tint * pow(tex, vec3(2.2));
  vec3 light = vec3(
    texture(uLight, vec2(vChart.x, vChart.y / 3.0)).r,
    texture(uLight, vec2(vChart.x, (vChart.y + 1.0) / 3.0)).r,
    texture(uLight, vec2(vChart.x, (vChart.y + 2.0) / 3.0)).r
  );
  light = light * light * vec3(1.6, 2.4, 5.0);

  vec3 c = albedo * (light.r * uSky + light.g * uWarm + light.b * uLamp * vLamp);

  if (vLayer == 3 || vLayer == 5 || vLayer == 7) {
    vec3 v = normalize(cameraPosition - vWorld);
    float f = pow(1.0 - max(0.0, dot(v, vNormal)), 4.0);
    c += f * 0.18 * (light.r * uSky + light.b * uLamp * vLamp * 0.4);
  }
  float gray = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(0.5, 0.8, 1.3) * gray * 0.3, c, vFocus);
  if (vLayer == 8 || vLayer == 10) c = mix(c, vec3(0.0035, 0.0125, 0.0225), smoothstep(12.0, 25.0, length(vWorld.xz * vec2(0.82, 1.0))));
  outColor = vec4(finish(c), alpha);
}
`;

export const capVertex = `
precision highp float;
in vec3 position;
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uScale;
uniform float uCut;
void main() {
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position.x, (min(uCut, 2.65) - 0.002) / uScale, position.z, 1.0);
}
`;

export const capFragment = `
${COMMON}
uniform float uCut;
uniform float uFade;
out vec4 outColor;
void main() {
  if (uCut > 2.64) discard;
  outColor = vec4(finish(vec3(0.5, 0.245, 0.072)), uFade);
}
`;

export const glassVertex = `
precision highp float;
in vec3 position;
in vec3 normal;
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uScale;
out vec3 vWorld;
out vec3 vNormal;
out float vHeight;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normal;
  vHeight = position.y * uScale;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const glassFragment = `
${COMMON}
${SKY}
uniform float uCut;
uniform float uFade;
uniform vec3 cameraPosition;
in vec3 vWorld;
in vec3 vNormal;
in float vHeight;
out vec4 outColor;
void main() {
  if (vHeight > uCut) discard;
  vec3 v = normalize(vWorld - cameraPosition);
  vec3 n = vNormal * sign(dot(-v, vNormal));
  float f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(-v, n)), 4.0);
  vec3 r = reflect(v, n);
  vec3 c = skyColor(vec3(r.x, abs(r.y), r.z), uEmber) * 2.2 + vec3(0.004, 0.012, 0.02);
  outColor = vec4(finish(c), clamp(0.12 + f * 0.75, 0.0, 0.85) * uFade);
}
`;

export const skyVertex = `
precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}
`;

export const skyFragment = `
${COMMON}
${SKY}
in vec3 vDir;
out vec4 outColor;
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyColor(d, uEmber);
  vec3 q = d * 210.0;
  vec3 cell = floor(q);
  float h = hash(cell);
  if (h > 0.9965 && d.y > 0.02) {
    float r = length(fract(q) - 0.5);
    c += vec3(0.6, 0.72, 0.9) * smoothstep(0.32, 0.0, r) * (h - 0.9965) * 90.0 * smoothstep(0.05, 0.5, d.y);
  }
  outColor = vec4(finish(c) + (grain(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}
`;

export const cityVertex = `
precision highp float;
in vec3 position;
in vec3 normal;
in vec3 aOffset;
in vec3 aSize;
in vec2 aTurn;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
out float vSeed;
void main() {
  float s = sin(aTurn.x);
  float k = cos(aTurn.x);
  vec3 p = position * aSize;
  vLocal = p;
  p = vec3(p.x * k - p.z * s, p.y, p.x * s + p.z * k) + aOffset;
  vNormal = vec3(normal.x * k - normal.z * s, normal.y, normal.x * s + normal.z * k);
  vWorld = p;
  vSeed = aTurn.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

export const cityFragment = `
${COMMON}
${SKY}
uniform vec3 cameraPosition;
uniform float uCity;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
in float vSeed;
out vec4 outColor;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec3 base = mix(vec3(0.02, 0.055, 0.095), vec3(0.035, 0.065, 0.095), fract(vSeed * 7.3));
  float up = 0.3 + 0.35 * max(0.0, vNormal.y);
  vec3 c = base * up * 0.62;
  c += base * vec3(1.0, 0.5, 0.2) * max(0.0, dot(vNormal, normalize(vec3(-0.93, 0.1, -0.37)))) * 0.42;
  if (abs(vNormal.y) < 0.5) {
    float along = abs(vNormal.x) > abs(vNormal.z) ? vLocal.z : vLocal.x;
    vec2 g = vec2(along / 2.3 + vSeed * 13.0, (vLocal.y - 0.2) / 2.9);
    vec2 id = floor(g);
    vec2 f = fract(g);
    vec2 px = fwidth(g) * 0.75;
    vec2 edge = smoothstep(vec2(0.34, 0.36) - px, vec2(0.34, 0.36) + px, f) * (1.0 - smoothstep(vec2(0.66, 0.74) - px, vec2(0.66, 0.74) + px, f));
    float on = step(0.72, hash(id + floor(vSeed * 91.0)));
    c += edge.x * edge.y * on * mix(vec3(1.0, 0.5, 0.17), vec3(1.0, 0.7, 0.36), hash(id.yx + 3.0)) * 0.42 * uCity;
  }
  float d = length(vWorld.xz);
  float fog = 1.0 - exp(-pow(d / 95.0, 1.8));
  float far = smoothstep(70.0, 280.0, d);
  vec3 horizon = skyColor(normalize(vec3(vWorld.x - cameraPosition.x, 0.6 * (1.0 - far), vWorld.z - cameraPosition.z)), uEmber * mix(0.4, 1.0, far));
  outColor = vec4(finish(mix(c, horizon, clamp(fog, 0.0, 1.0))), 1.0);
}
`;
