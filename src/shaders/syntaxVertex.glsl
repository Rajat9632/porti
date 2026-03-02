// ═══════════════════════════════════════════════════════════════
// syntaxParticleVertex.glsl
// GPU Morphing & Lidar Raycast Vertex Shader
// ═══════════════════════════════════════════════════════════════

// Uniforms
uniform float uTime;
uniform vec3 uMouse;
uniform float uLidarRadius;       // For the sweeping boot effect
uniform float uTransitionProgress; // 0.0 -> 3.0 (Face -> Rack -> Chip -> Sphere)
uniform float uBootSequence;       // 0=off, 1=booting, 2=fully on

// Instanced Attributes for Morphing
attribute vec3 aPosFace;
attribute vec3 aPosRack;
attribute vec3 aPosChip;
attribute vec3 aPosSphere;

attribute float aRandom;
attribute vec2 aTexOffset;         // For sprite mapping syntax characters

// Varyings to pass to fragment
varying float vRandom;
varying vec2 vUv;
varying vec2 vTexOffset;
varying float vLidarIntensity;
varying float vBootState;
varying float vPhaseOffset;

void main() {
  vUv = uv;
  vTexOffset = aTexOffset;
  vRandom = aRandom;
  vBootState = uBootSequence;
  
  // ─── GPU MORPHING (Interpolate between 4 states) ───
  // Interpolation logic based on uTransitionProgress (0 to 3)
  vec3 currentPos;
  
  if (uTransitionProgress < 1.0) {
    // 0 -> 1: Face to Rack
    float t = smoothstep(0.0, 1.0, uTransitionProgress);
    currentPos = mix(aPosFace, aPosRack, t);
  } else if (uTransitionProgress < 2.0) {
    // 1 -> 2: Rack to Microchip
    float t = smoothstep(0.0, 1.0, uTransitionProgress - 1.0);
    currentPos = mix(aPosRack, aPosChip, t);
  } else {
    // 2 -> 3: Microchip to Sphere
    float t = smoothstep(0.0, 1.0, uTransitionProgress - 2.0);
    currentPos = mix(aPosChip, aPosSphere, t);
  }
  
  // Add subtle drifting based on random seed and time
  float drift = aRandom * 6.28 + uTime * 0.5;
  currentPos += vec3(
    sin(drift) * 0.05,
    cos(drift * 0.8) * 0.05,
    sin(drift * 1.2) * 0.05
  );

  // ─── BILLBOARDING (Rotate plane to face camera) ───
  // We extract the camera's right and up vectors from the view matrix
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  
  // Apply the plane geometry vertices (position) oriented to the camera
  // Plus, scale the text characters randomly for depth
  float baseScale = 0.08 + (aRandom * 0.06);
  vec3 billboardPos = (camRight * position.x * baseScale) + (camUp * position.y * baseScale);
  
  // Final world position
  vec4 worldPosition = modelMatrix * vec4(currentPos + billboardPos, 1.0);
  
  // ─── LIDAR PULSE CALCULATION ───
  // Distance from this particle's center to the mouse raycast hit
  vec3 centerWorld = (modelMatrix * vec4(currentPos, 1.0)).xyz;
  float distToMouse = distance(centerWorld, uMouse);
  
  // If we are in the boot sequence (uBootSequence == 1), calculate Lidar intensity
  // Creates a sharp ring of light
  if (uBootSequence < 1.5) {
    float ringThickness = 1.5;
    // How close is particle to the current expanding Lidar radius?
    float ringDist = abs(distToMouse - uLidarRadius);
    vLidarIntensity = 1.0 - smoothstep(0.0, ringThickness, ringDist);
  } else {
    // Fully booted — particles are lit based on their architectural phase
    vLidarIntensity = 1.0;
  }
  
  // Pass a unique phase offset for pulsing animations in fragment
  vPhaseOffset = currentPos.y * 2.0 + currentPos.x * 1.5;

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
