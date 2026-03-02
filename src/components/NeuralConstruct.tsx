import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export function NeuralConstruct() {
    const groupRef = useRef<THREE.Group>(null);
    const { scene } = useGLTF('/model.glb');

    // Jaw-Dropping Holographic Material
    const { holoMaterial, bounds } = useMemo(() => {
        // Calculate bounds safely
        scene.updateMatrixWorld(true);
        const bbox = new THREE.Box3().setFromObject(scene);
        const height = bbox.max.y - bbox.min.y;

        // Exact cutoff for the neck/shoulders: Top 22%
        const cutoffY = bbox.max.y - (height * 0.22);

        const uniforms = {
            uTime: { value: 0 },
            uCutoffY: { value: cutoffY },
            uColor: { value: new THREE.Color("#000814") },       // Deep core
            uFresnelColor: { value: new THREE.Color("#00f3ff") }, // Neon cyan rim
            uScanColor: { value: new THREE.Color("#00f3ff") },    // Laser scanline
            uMinY: { value: cutoffY },
            uMaxY: { value: bbox.max.y },
        };

        const mat = new THREE.ShaderMaterial({
            uniforms: uniforms,
            transparent: true,
            side: THREE.FrontSide, // FrontSide only prevents internal geometry from overlapping and causing bright spots
            depthWrite: true,      // Allow depth sorting so the front face obscures the back of head properly
            // Removed AdditiveBlending completely. It causes overlapping faces (nose/cheeks) to add up to pure white.
            vertexShader: `
                varying vec3 vLocalPosition;
                varying vec3 vNormal;
                varying vec3 vViewPosition;

                void main() {
                    vLocalPosition = position;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    vViewPosition = -mvPosition.xyz;
                    
                    vNormal = normalize(normalMatrix * normal);
                    
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uCutoffY;
                uniform vec3 uColor;
                uniform vec3 uFresnelColor;
                uniform vec3 uScanColor;
                uniform float uMinY;
                uniform float uMaxY;

                varying vec3 vLocalPosition;
                varying vec3 vNormal;
                varying vec3 vViewPosition;

                void main() {
                    // SURGICAL NECK CROP (Local space)
                    if (vLocalPosition.y < uCutoffY) {
                        discard;
                    }

                    // NORMALIZED Y FOR SCANLINE
                    float h = uMaxY - uMinY;
                    float normY = (vLocalPosition.y - uMinY) / h;

                    // FRESNEL (RIM LIGHTING) to expose facial features
                    vec3 normal = normalize(vNormal);
                    vec3 viewDir = normalize(vViewPosition);
                    
                    // We need SHADOW in the middle of the face to preserve details (nose, eyes, lips).
                    float fresnel = dot(normal, viewDir);
                    
                    // Tame the rim light heavily: It should primarily highlight the OUTSIDE silhouette
                    // By clamping it more tightly, we leave the actual front-facing geometry dark.
                    fresnel = clamp(1.0 - fresnel, 0.0, 1.0);
                    fresnel = pow(fresnel, 5.0); // Extreme power makes the rim thinner, leaving the face dark
                    
                    // Add a tiny bit of forward-facing light just to see the nose bump
                    float forwardLight = clamp(dot(normal, viewDir), 0.0, 1.0) * 0.15;

                    // Animate rim light slightly
                    float rimGlow = (fresnel + forwardLight) * (0.6 + 0.1 * sin(uTime * 3.0));

                    // HOLO GRID (micro texture on the face)
                    float gridLines = sin(vLocalPosition.y * 300.0) * sin(vLocalPosition.x * 300.0);
                    gridLines = smoothstep(0.9, 1.0, gridLines) * 0.1;

                    // SCANLINE (sweeping up and down)
                    float scanPos = (sin(uTime * 1.5) + 1.0) * 0.5;
                    float scanDist = abs(normY - scanPos);
                    float scanIntensity = smoothstep(0.02, 0.0, scanDist); // Thinner line

                    // MIXING
                    // Start deeply dark (#000814)
                    vec3 finalColor = mix(uColor, uFresnelColor, rimGlow);
                    finalColor += uScanColor * scanIntensity; // Bright laser
                    finalColor += uFresnelColor * gridLines;

                    // OPACITY
                    // Keep base opacity low (0.3) so we don't wash out details
                    float finalOpacity = 0.3 + rimGlow + (scanIntensity * 0.8) + gridLines;

                    gl_FragColor = vec4(finalColor, min(finalOpacity, 1.0));
                }
            `
        });

        return { holoMaterial: mat, bounds: { minY: cutoffY, maxY: bbox.max.y } };
    }, [scene]);

    // Apply material to all meshes
    useEffect(() => {
        scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.material = holoMaterial;
            }
        });
    }, [scene, holoMaterial]);

    useFrame((state) => {
        if (!groupRef.current) return;
        const t = state.clock.elapsedTime;

        // Gentle cinematic float
        groupRef.current.rotation.y = Math.sin(t * 0.3) * 0.15;

        // AUTO-CENTERING ON THE HEAD: 
        // We calculate the Y offset such that the top of the head is slightly above the screen center.
        // This ensures the face is always centered regardless of legs/body size.
        const headOffset = -bounds.maxY + (bounds.maxY - bounds.minY) * 0.5;
        groupRef.current.position.y = headOffset + Math.sin(t * 0.8) * 0.05;

        holoMaterial.uniforms.uTime.value = t;
    });

    return (
        // Scale reduced to 1.1 to fit comfortably.
        // Positioned 1.5 units to the right to balance the portfolio UI on the left.
        <group scale={[1.1, 1.1, 1.1]} position={[1.5, 0, 0]}>
            <group ref={groupRef}>
                <primitive object={scene} />
            </group>
        </group>
    );
}

useGLTF.preload('/model.glb');