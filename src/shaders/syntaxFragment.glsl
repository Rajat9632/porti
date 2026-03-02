// ═══════════════════════════════════════════════════════════════
// syntaxParticleFragment.glsl
// Text rendering & Lidar illumination Fragment Shader
// ═══════════════════════════════════════════════════════════════

uniform sampler2D uTextureAtlas; // Texture containing syntax chars
uniform float uTime;
uniform float uTransitionProgress; // To determine color based on scene

varying vec2 vUv;
varying vec2 vTexOffset;
varying float vRandom;
varying float vLidarIntensity;
varying float vBootState;
varying float vPhaseOffset;

void main() {
  // Sprite sheet mapping: assuming an atlas of 4x4 syntax characters
  vec2 scaledUv = vUv * 0.25; // Scale down to single sprite size (1/4)
  vec2 spriteUv = scaledUv + vTexOffset; // Apply random offset to pick character
  
  // Sample the syntax character from the atlas
  vec4 texColor = texture2D(uTextureAtlas, spriteUv);
  
  // If alpha is low (background of text), discard to make it perfectly transparent
  if (texColor.a < 0.1) discard;
  
  vec3 color;
  float glowMultiplier = 1.0;
  
  // ─── COLOR LOGIC based on Phase ───
  vec3 holoCyan = vec3(0.0, 0.95, 1.0);
  vec3 neonMint = vec3(0.22, 1.0, 0.08);
  vec3 deepBlue = vec3(0.05, 0.3, 0.8);
  
  if (uTransitionProgress < 1.0) {
    // Scene 1: Face (Cyan)
    color = holoCyan;
  } else if (uTransitionProgress < 2.0) {
    // Scene 2: Backend Rack (Mix Cyan & Deep Blue)
    float t = smoothstep(0.0, 1.0, uTransitionProgress - 1.0);
    color = mix(holoCyan, deepBlue, t);
    
    // Add "network traffic" pulsing running up the racks
    float traffic = sin(vPhaseOffset - uTime * 6.0) * 0.5 + 0.5;
    glowMultiplier += traffic * 1.5;
  } else if (uTransitionProgress < 3.0) {
    // Scene 3: Microchip Topology (Neon Mint)
    float t = smoothstep(0.0, 1.0, uTransitionProgress - 2.0);
    color = mix(deepBlue, neonMint, t);
    
    // Fast electric pulsing
    float spark = pow(sin(vPhaseOffset + uTime * 15.0), 8.0);
    glowMultiplier += spark * 2.0;
  } else {
    // Scene 4: Web3 Sphere (Cyan & Mint Grid)
    color = mix(holoCyan, neonMint, vRandom);
  }
  
  // ─── BOOT SEQUENCE & LIDAR LOGIC ───
  if (vBootState < 0.5) {
    // Pre-boot: Pitch black, invisible
    discard;
  } else if (vBootState < 1.5) {
    // Booting / Lidar scanning
    // Characters only light up when the Lidar pulse hits them
    color *= vLidarIntensity * 3.0; // Boost brightness of the ring
    
    // Leave a visible trail/base structure after the ring passes
    float trail = max(0.0, vLidarIntensity);
    if (trail < 0.05) {
      color = holoCyan * 0.3; // Much brighter base glow so the head is visible
    }
  } else {
    // Fully booted: normal breathing pulse
    float breath = sin(uTime * 2.0 + vRandom * 6.28) * 0.2 + 0.8;
    color *= breath * glowMultiplier;
  }
  
  // Apply a subtle white core to the text character
  vec3 finalColor = mix(color, vec3(1.0), texColor.r * 0.5);

  gl_FragColor = vec4(finalColor, texColor.a);
}
