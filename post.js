// Petal Post: a light "showcase" look on top of the normal render, in the style of good-looking Roblox places:
// glow around the sun, lanterns and bright snow (bloom), soft sun rays, richer warm colours and a gentle vignette.
// Cheap on purpose: the glow is worked out at a quarter of the screen size, and everything ends in ONE full-screen pass
// that also does the tone mapping the renderer would have done anyway.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// bright parts only, shrunk 4x with a 4-tap box filter (soft knee so nothing pops in or out)
const BRIGHT = `uniform sampler2D tex; uniform vec2 px; uniform float th; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tex, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + px * vec2(1.0, -1.0)).rgb
         + texture2D(tex, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + px * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(th, th + 0.45, l), 1.0);
}`;
// 9-tap gaussian in 5 bilinear reads
const BLUR = `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tex, vUv).rgb * 0.2270;
  c += (texture2D(tex, vUv + dir * 1.3846).rgb + texture2D(tex, vUv - dir * 1.3846).rgb) * 0.3162;
  c += (texture2D(tex, vUv + dir * 3.2308).rgb + texture2D(tex, vUv - dir * 3.2308).rgb) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;
const RAYS = `uniform sampler2D tex; uniform vec2 sunUv; uniform float rays; varying vec2 vUv;
void main(){
  vec2 d = (sunUv - vUv) * (0.9 / 12.0), p = vUv; vec3 acc = texture2D(tex, vUv).rgb; float w = 1.0;
  for (int i = 0; i < 12; i++){ p += d; w *= 0.9; acc += texture2D(tex, p).rgb * w * rays * 0.12; }
  gl_FragColor = vec4(acc, 1.0);
}`;
const FINAL = `uniform sampler2D tex; uniform sampler2D glow; uniform float strength; uniform float sat; uniform float contrast;
uniform vec3 tint; uniform float vig; uniform vec2 sunUv; uniform float rays; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tex, vUv).rgb + texture2D(glow, vUv).rgb * strength;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat) * tint;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = clamp((gl_FragColor.rgb - 0.5) * contrast + 0.5, 0.0, 1.0);
  vec2 q = vUv - 0.5; gl_FragColor.rgb *= 1.0 - vig * dot(q, q) * 1.6;
}`;

export function createPost(renderer, { touch = false } = {}){
  const type = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  let sceneRT = new THREE.WebGLRenderTarget(1, 1, { type, samples: touch ? 0 : 4 });
  const opts = { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const a = new THREE.WebGLRenderTarget(1, 1, opts), b = new THREE.WebGLRenderTarget(1, 1, opts);

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shader = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });

  const bright = shader(BRIGHT, { tex: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.8 } }, { toneMapped: false });
  const blur = shader(BLUR, { tex: { value: null }, dir: { value: new THREE.Vector2() } }, { toneMapped: false });
  const U = { tex: { value: sceneRT.texture }, glow: { value: a.texture }, strength: { value: 0.6 }, sat: { value: 1.16 }, contrast: { value: 1.05 },
    tint: { value: new THREE.Vector3(1.03, 1.0, 0.96) }, vig: { value: 0.32 }, sunUv: { value: new THREE.Vector2(0.5, 0.8) }, rays: { value: 0 } };
  const final = shader(FINAL, U);
  // light shafts: the glow smeared toward the sun, worked out at quarter size (1/16 of the pixels)
  const raysM = shader(RAYS, { tex: { value: null }, sunUv: U.sunUv, rays: U.rays }, { toneMapped: false });

  const size = new THREE.Vector2(), sunP = new THREE.Vector3(), camDir = new THREE.Vector3();
  let w = 0, h = 0;
  const gl = renderer.getContext();
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); if (P.prof){ gl.finish(); P.prof.push([mat === final ? "final" : mat === bright ? "bright" : mat === blur ? "blur" : "rays", performance.now()]); } };

  const P = {
    level: 1,                  // 0 = off (plain render), 1 = glow + colour, 2 = also sun rays
    // anti-aliasing samples of the off-screen picture (4 on computers, 0 on phones); changing it rebuilds the target
    setSamples(n){ if (sceneRT.samples === n) return; sceneRT.dispose(); sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: P.type, samples: n }); U.tex.value = sceneRT.texture; w = h = 0; },
    type,
    setType(t){ P.type = t; const n = sceneRT.samples; sceneRT.dispose(); sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: t, samples: n }); U.tex.value = sceneRT.texture; w = h = 0; },
    night: 0, indoor: false, sunDir: null,
    render(scene, camera){
      if (!P.level){ renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(size);
      if (size.x !== w || size.y !== h){
        w = size.x; h = size.y; sceneRT.setSize(w, h);
        const qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2); a.setSize(qw, qh); b.setSize(qw, qh);
      }
      if (P.prof){ gl.finish(); P.prof.push(["start", performance.now()]); }
      renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
      if (P.prof){ gl.finish(); P.prof.push(["scene", performance.now()]); }
      const qw = a.width, qh = a.height;
      // glow is stronger at night so lanterns, windows and the moon really shine
      bright.uniforms.tex.value = sceneRT.texture; bright.uniforms.px.value.set(1 / w, 1 / h); bright.uniforms.th.value = P.indoor ? 1.4 : 1.55 - 0.75 * P.night;     // by day only the sun is bright enough; at night lamps and windows too
      pass(bright, a);
      blur.uniforms.tex.value = a.texture; blur.uniforms.dir.value.set(1.6 / qw, 0); pass(blur, b);
      blur.uniforms.tex.value = b.texture; blur.uniforms.dir.value.set(0, 1.6 / qh); pass(blur, a);
      U.strength.value = 0.55 + 0.5 * P.night;
      U.sat.value = 1.16 - 0.1 * P.night;
      U.rays.value = 0;
      if (P.level > 1 && P.sunDir && !P.indoor && P.sunDir.y > 0.02){
        camera.getWorldDirection(camDir);
        const facing = camDir.dot(P.sunDir);
        if (facing > 0.2){
          sunP.copy(camera.position).addScaledVector(P.sunDir, 100).project(camera);
          U.sunUv.value.set(sunP.x * 0.5 + 0.5, sunP.y * 0.5 + 0.5);
          U.rays.value = Math.min(1, (facing - 0.2) * 2.5) * Math.min(1, P.sunDir.y * 6) * (1 - P.night);
        }
      }
      U.glow.value = a.texture;
      if (U.rays.value > 0.001){ raysM.uniforms.tex.value = a.texture; pass(raysM, b); U.glow.value = b.texture; }
      pass(final, null);
    },
  };
  return P;
}
