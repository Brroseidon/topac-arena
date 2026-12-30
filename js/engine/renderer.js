import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VignetteWarmShader = {
  uniforms: {
    tDiffuse: { value: null },
    offset: { value: 1.06 },
    darkness: { value: 0.16 },
    uSaturation: { value: 1.16 },
    uContrast: { value: 1.07 },
    uChroma: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uChroma;
    varying vec2 vUv;
    void main() {
      vec2 dir = vUv - vec2(0.5);
      float ca = uChroma * 0.008;
      vec4 texel;
      if (ca > 0.0001) {
        texel.r = texture2D(tDiffuse, vUv + dir * ca).r;
        texel.g = texture2D(tDiffuse, vUv).g;
        texel.b = texture2D(tDiffuse, vUv - dir * ca).b;
        texel.a = 1.0;
      } else {
        texel = texture2D(tDiffuse, vUv);
      }

      vec3 col = max(texel.rgb, vec3(0.0));

      // Crisp 1999 cel-animated TV broadcast grade: vivid saturation & punchy linear contrast
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      // Anchor shadows slightly without crushing blacks, preserving HDR highlights for bloom
      vec3 baseCol = max(col - vec3(0.18), vec3(0.0)) * uContrast + vec3(0.18 * (2.0 - uContrast));
      col = mix(col, baseCol, 0.65);
      col = max(col, vec3(0.0));

      // Subtle clean frame vignette (zero hazy washout)
      vec2 uv = dir * vec2(offset);
      float vig = clamp(1.0 - dot(uv, uv) * darkness, 0.0, 1.0);
      col *= vig;

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.quality = 'cinematic';
    this.useComposer = true;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Metallic PBR reflections via RoomEnvironment
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch (e) {
      this.envTex = null;
    }

    this.activeScene = null;
    this.activeCamera = null;
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.smaaPass = null;
    this.chromaPulse = 0;

    this._initComposer();
    window.addEventListener('resize', () => this.onResize());
  }

  _initComposer() {
    try {
      const dummyScene = new THREE.Scene();
      const dummyCam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
      this.composer = new EffectComposer(this.renderer);
      this.renderPass = new RenderPass(dummyScene, dummyCam);
      this.composer.addPass(this.renderPass);
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.16,
        0.28,
        1.18
      );
      this.composer.addPass(this.bloomPass);
      this.vignettePass = new ShaderPass(VignetteWarmShader);
      this.composer.addPass(this.vignettePass);
      this.composer.addPass(new OutputPass());
      try {
        const pr = this.renderer.getPixelRatio();
        this.smaaPass = new SMAAPass(window.innerWidth * pr, window.innerHeight * pr);
        this.composer.addPass(this.smaaPass);
      } catch (e) {
        console.warn('SMAAPass yüklenemedi:', e);
        this.smaaPass = null;
      }
    } catch (e) {
      console.warn('EffectComposer devre dışı, standart render kullanılıyor:', e);
      this.useComposer = false;
      this.composer = null;
    }
  }

  setScene(scene, camera) {
    this.activeScene = scene;
    this.activeCamera = camera;
    if (this.envTex && !scene.environment) {
      scene.environment = this.envTex;
    }
    if (this.renderPass) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
    }
  }

  pulseImpact(strength = 0.7) {
    this.chromaPulse = Math.max(this.chromaPulse, Math.min(1.2, strength));
  }

  applySettings(settings) {
    if (!settings) return;
    this.quality = settings.quality || 'cinematic';
    const pr = Number(settings.pixelRatio) || 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
    this.renderer.shadowMap.enabled = !!settings.shadows;
    this.renderer.shadowMap.needsUpdate = true;
    if (typeof settings.exposure === 'number') {
      this.renderer.toneMappingExposure = settings.exposure;
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !!settings.bloom;
      if (typeof settings.bloomStrength === 'number') {
        this.bloomPass.strength = settings.bloomStrength;
      }
    }
    if (this.vignettePass) {
      this.vignettePass.enabled = !!settings.vignette;
    }
    if (this.smaaPass) {
      this.smaaPass.enabled = settings.smaa !== false;
    }
    this.useComposer = !!this.composer && (!!settings.bloom || !!settings.vignette || settings.smaa !== false);
    this.onResize();
  }

  setQuality(mode) {
    this.quality = mode;
    if (mode === 'cinematic') {
      this.applySettings({ quality: mode, pixelRatio: 2, shadows: true, bloom: true, bloomStrength: 0.18, vignette: true });
    } else if (mode === 'high') {
      this.applySettings({ quality: mode, pixelRatio: 1.5, shadows: true, bloom: true, bloomStrength: 0.12, vignette: true });
    } else {
      this.applySettings({ quality: mode, pixelRatio: 1, shadows: false, bloom: false, bloomStrength: 0, vignette: false });
    }
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
    if (this.smaaPass) {
      const pr = this.renderer.getPixelRatio();
      this.smaaPass.setSize(w * pr, h * pr);
    }
    if (this.activeCamera && this.activeCamera.isPerspectiveCamera) {
      this.activeCamera.aspect = w / h;
      this.activeCamera.updateProjectionMatrix();
    }
  }

  render() {
    if (!this.activeScene || !this.activeCamera) return;
    if (this.chromaPulse > 0.001) {
      this.chromaPulse = Math.max(0, this.chromaPulse - 0.06);
    }
    if (this.vignettePass?.uniforms?.uChroma) {
      this.vignettePass.uniforms.uChroma.value = this.chromaPulse;
    }
    if (this.useComposer && this.composer) {
      try {
        this.composer.render();
      } catch (e) {
        console.warn('Post-processing hatası, standart render moduna geçildi:', e);
        this.useComposer = false;
        this.renderer.render(this.activeScene, this.activeCamera);
      }
    } else {
      this.renderer.render(this.activeScene, this.activeCamera);
    }
  }
}

export function disposeScene(scene) {
  if (!scene) return;
  scene.traverse(obj => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        m.dispose?.();
      }
    }
  });
}
