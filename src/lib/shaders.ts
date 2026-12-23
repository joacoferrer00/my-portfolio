// The reading stone is one lathe mesh with one material. Nothing here is a transmission pass or a blur:
// for every fragment of the dome the shader refracts the view ray at the real surface normal, walks it down
// to the page and asks "what is printed there?". Magnification, the squeeze at the shoulder and the jump at
// the rim all come out of that one refraction.

const common = /* glsl */ `
uniform vec2 uStage;          // stage size, css px
uniform vec2 uCenter;         // dome centre on the page, world units (css px, y up, origin at stage centre)
uniform float uR;             // dome radius, css px
uniform sampler2D uLight;     // baked light ratio around the dome (see blender/light_ratio.py)
uniform float uBakeHalf;
uniform vec3 cYellow;
uniform vec3 cInk;
uniform vec3 cPaper;
uniform vec3 cTone;

// light on the page relative to the open page: x = below 1 (shadow), y = above 1 (focused light)
vec2 lightRatio(vec2 l) {
  vec2 uv = l / uBakeHalf * 0.5 + 0.5;
  uv.y = 1.0 - uv.y;
  vec3 t = texture2D(uLight, uv).rgb;
  float inside = step(abs(l.x), uBakeHalf) * step(abs(l.y), uBakeHalf);
  return mix(vec2(1.0, 0.0), vec2(t.r, 4.0 * t.g * t.g), inside);
}
`

export const domeVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const domeFragment = /* glsl */ `
precision highp float;
${common}
uniform sampler2D uWall;      // r = raw export text, g = typeset text, b = status plates
uniform vec4 uWallRect;       // x, y (top), width, height of the wall in stage px, at the current scroll
uniform sampler2D uRowState;  // one texel per row: how far the row has been read, 0..1
uniform vec4 uRows;           // y of the first laid out row (stage px), row height, row count, index of the first laid out row
uniform sampler2D uCard;      // the classified record, on paper
uniform float uCardHalf;      // half size of the card square, in radii
uniform vec2 uCardSize;       // half width and half height of the paper ticket, in radii
uniform vec2 uCardAt;         // where the ticket lies relative to the dome centre, in radii
uniform float uSplit;         // height of the gap when a record splits, in radii
uniform float uCut;           // where the ticket opens: height of the rule under the comment above the ticket centre, in radii
uniform float uShade;
uniform float uGlow;
uniform vec2 uWinSize;
uniform vec4 uSlip;           // the paper slip, stage px: x0, y0, x1, y1
uniform vec4 uPlate;          // the readout plate, same
uniform vec2 uFoot;           // the pinned foot of the table: left, top
uniform vec3 uHead;           // pinned column heads: top (stage px), height, share of the wall texture they take
uniform float uIor;
uniform float uDisp;
uniform vec3 uWinDir;
uniform vec3 uWinU;
uniform vec3 uWinV;
varying vec3 vWorld;
varying vec3 vNormal;

vec3 wall(vec2 p) {
  vec3 c = cYellow;
  float hf = uHead.z;
  float pinned = step(p.y, uHead.x + uHead.y);
  // pinned band at the top: flat field and the column heads, which do not scroll
  vec3 th = texture2D(uWall, vec2(p.x / uStage.x, clamp((p.y - uHead.x) / uHead.y, 0.0, 1.0) * hf)).rgb;
  vec3 head = mix(cYellow, cInk, max(th.g, th.b) * step(uHead.x, p.y));
  // the rows, raw or read
  vec2 uv = (p - uWallRect.xy) / uWallRect.zw;
  float inWall = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  vec3 t = texture2D(uWall, vec2(uv.x, hf + clamp(uv.y, 0.0, 1.0) * (1.0 - hf))).rgb * inWall;
  float row = floor((p.y - uRows.x) / uRows.y) + uRows.w;
  float s = texelFetch(uRowState, ivec2(int(clamp(row, 0.0, uRows.z - 1.0)), 0), 0).r;
  float read = row < uRows.z ? step(p.x / uStage.x, s * 1.02 - 0.01) : 1.0;
  // past the last record the wall is the next batch: its raw lines stay raw
  c = mix(c, cTone, t.r * max(1.0 - read, step(uRows.z, row)));
  c = mix(c, cInk, max(t.g, t.b) * read);
  // the pinned foot of the table: flat field under a rule, then the readout plate on it
  float inFoot = step(uFoot.x, p.x) * step(uFoot.y, p.y);
  c = mix(c, mix(cYellow, cInk, step(p.y, uFoot.y + 1.5)), inFoot);
  float inPlate = step(uPlate.x, p.x) * step(p.x, uPlate.z) * step(uPlate.y, p.y) * step(p.y, uPlate.w);
  c = mix(c, cInk, inPlate);
  // the slip lies on the wall: its shadow, then the paper itself
  vec2 o = vec2(max(p.x - uSlip.z, 0.0), max(uSlip.y - p.y, 0.0) * 2.6);
  float sh = 0.2 * (1.0 - smoothstep(0.0, 44.0, length(o))) * step(uSlip.x, p.x) * step(p.y, uSlip.w);
  c *= 1.0 - sh;
  float inSlip = step(uSlip.x, p.x) * step(p.x, uSlip.z) * step(uSlip.y, p.y) * step(p.y, uSlip.w);
  c = mix(c, cPaper, inSlip);
  return mix(c, head, pinned);
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// what is printed on the page at stage point p, l = same point in radii from the dome centre (y up)
vec3 page(vec2 p, vec2 l) {
  float px = 1.0 / uR;
  vec3 c = wall(p);
  // the record: a paper ticket under the stone. When an answer comes back malformed it opens at the rule
  // under the comment: the comment stays above, the failed answer below.
  vec2 q = l - uCardAt;
  float gap = uSplit * 0.5;
  float hTop = (uCardSize.y - uCut) * 0.5, hBot = (uCardSize.y + uCut) * 0.5;
  vec2 cTop = vec2(0.0, uCut + hTop + gap), cBot = vec2(0.0, uCut - hBot - gap);
  float dTop = sdBox(q - cTop, vec2(uCardSize.x, hTop));
  float dBot = sdBox(q - cBot, vec2(uCardSize.x, hBot));
  float d = min(dTop, dBot);
  // its contact shadow on the wall, down and to the right like every other shadow here
  vec2 qs = q - vec2(0.012, -0.014);
  float ds = min(sdBox(qs - cTop, vec2(uCardSize.x, hTop)), sdBox(qs - cBot, vec2(uCardSize.x, hBot)));
  c *= 1.0 - 0.34 * (1.0 - smoothstep(-0.004, 0.034, ds));
  if (d < 0.0) {
    vec2 cq = vec2(q.x, q.y - (dTop < dBot ? gap : -gap));
    vec2 uv = cq / uCardHalf * 0.5 + 0.5;
    uv.y = 1.0 - uv.y;
    vec3 t = texture2D(uCard, uv).rgb;
    c = mix(t, c, smoothstep(-1.2 * px, 0.0, d));
  }
  vec2 L = lightRatio(l);
  // glass does not shade like a ball: the page under it keeps its light, with a narrow darker band on the side
  // away from the key where the dome bends the light off the page
  float away = 0.5 + 0.5 * dot(normalize(l + 1e-5), vec2(0.7071, -0.7071));
  vec3 dark = mix(vec3(1.0), vec3(0.6, 0.47, 0.3), (1.0 - L.x) * uShade * away * away);
  return c * dark * (1.0 + L.y * uGlow);
}

float box(vec2 q, vec2 hs, float soft) {
  vec2 a = abs(q) - hs;
  return 1.0 - smoothstep(-soft, soft, max(a.x, a.y));
}

// the room the glass reflects: a tall window up and to the left with four panes, pale walls,
// pale walls at the horizon, a dark ceiling, and below the horizon the lit page the stone lies on
vec3 env(vec3 r) {
  float side = 0.5 + 0.5 * dot(normalize(r.xy + 1e-5), normalize(uWinDir.xy));
  vec3 wallc = mix(vec3(0.16, 0.15, 0.13), vec3(0.95, 0.93, 0.88), side * side * side);
  vec3 room = mix(wallc, vec3(0.05, 0.05, 0.055), smoothstep(0.0, 0.55, r.z));
  vec3 c = r.z < 0.0 ? mix(room, cYellow * 0.92, clamp(-r.z * 5.0, 0.0, 1.0)) : room;
  float d = dot(r, uWinDir);
  if (d > 0.0) {
    vec2 q = vec2(dot(r, uWinU), dot(r, uWinV)) / d;
    // four panes: a cross of glazing bars, a soft frame, more sky in the upper panes
    float frame = box(q, uWinSize, 0.012);
    float bars = (1.0 - box(q, vec2(0.014, 9.0), 0.006)) * (1.0 - box(q - vec2(0.0, uWinSize.y * 0.08), vec2(9.0, 0.012), 0.006));
    float sky = mix(0.5, 1.0, smoothstep(-uWinSize.y, uWinSize.y, q.y)) * mix(0.82, 1.0, smoothstep(uWinSize.x, -uWinSize.x, q.x));
    c += vec3(0.97, 0.99, 1.0) * 30.0 * frame * bars * sky;
    // the bounce of the window on the wall around it
    c += vec3(1.0, 0.97, 0.9) * 0.5 * (1.0 - smoothstep(0.0, 0.7, length(q)));
  }
  return c;
}

void main() {
  vec3 V = normalize(vWorld - cameraPosition);
  vec3 N = normalize(vNormal);
  float cosi = clamp(dot(-V, N), 0.0, 1.0);
  // dispersion only where the shoulder bends hardest: the record in the middle stays clean of fringes
  float edge = smoothstep(0.76, 0.56, N.z);
  vec3 col = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float ior = uIor + (float(k) - 1.0) * uDisp * edge;
    vec3 T = refract(V, N, 1.0 / ior);
    float t = vWorld.z / max(-T.z, 1e-3);
    vec2 hit = vWorld.xy + T.xy * t;
    vec2 p = vec2(hit.x + uStage.x * 0.5, uStage.y * 0.5 - hit.y);
    vec3 c = page(p, (hit - uCenter) / uR);
    if (k == 0) col.r = c.r; else if (k == 1) col.g = c.g; else col.b = c.b;
  }
  float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
  float F = f0 + (1.0 - f0) * pow(1.0 - cosi, 5.0);
  vec3 refl = env(reflect(V, N));
  // the thick edge of the glass: where the dome turns down to its seat the light has a long way through it,
  // and it comes out darker and a little green, as plate glass does on its cut edge
  // two surfaces and the body take a little of everything that comes through: the page under the stone is a touch
  // deeper than the page beside it, which is what lets the dome read against paper as well as against the field
  col *= vec3(0.962, 0.972, 0.955);
  float seat = smoothstep(0.5, 0.06, N.z);
  col *= mix(vec3(1.0), vec3(0.5, 0.62, 0.5), seat * 0.62);
  // on the far side from the key the edge lights up instead: light that crossed the dome leaves there
  float farSide = max(dot(normalize(N.xy + 1e-5), vec2(0.7071, -0.7071)), 0.0);
  col += vec3(1.0, 0.97, 0.86) * 0.55 * seat * farSide * farSide * farSide;
  col = col * (1.0 - F) + refl * F;
  // the seat: where the wall of the dome turns edge-on it reflects the yellow page and would melt into the field.
  // A thin deep line there closes the outline all the way round, the lit side included.
  float rim = smoothstep(0.2, 0.04, N.z);
  col = mix(col, col * vec3(0.5, 0.42, 0.2), rim * 0.82);
  gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
}
`

export const shadowVertex = /* glsl */ `
varying vec2 vLocal;
uniform float uBakeHalfV;
void main() {
  vLocal = position.xy * uBakeHalfV;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// Drawn under the dome, premultiplied: alpha darkens the page behind the canvas, rgb adds light to it.
export const shadowFragment = /* glsl */ `
precision highp float;
${common}
varying vec2 vLocal;
void main() {
  vec2 L = lightRatio(vLocal);
  float edge = 1.0 - smoothstep(uBakeHalf * 0.82, uBakeHalf, max(abs(vLocal.x), abs(vLocal.y)));
  float a = clamp((1.0 - L.x) * 1.15, 0.0, 1.0);
  // a wide, faint pool that seats the stone on the page, leaning away from the key
  float pool = 1.0 - smoothstep(0.86, 1.52, length(vLocal - vec2(0.2, -0.22)));
  a = max(a, 0.3 * pool * pool);
  // and a tight contact shadow right at the seat, on the same side
  float seat = 1.0 - smoothstep(0.97, 1.13, length(vLocal - vec2(0.055, -0.06)));
  a = max(a, 0.46 * seat);
  a *= edge;
  vec3 add = cYellow * L.y * 0.3 * edge;
  vec3 warm = vec3(0.16, 0.07, 0.0) * a;
  gl_FragColor = vec4(warm + add, max(a, max(add.r, add.g)));
}
`
