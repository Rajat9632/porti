import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { sampleVolumeFromMesh } from '../../utils/volumeSampler';

interface NeuralHeadProps {
    count?: number;
}

const NeuralHead: React.FC<NeuralHeadProps> = ({ count = 30000 }) => {
    // Load a realistic, highly detailed human head model from three.js examples
    const { nodes } = useGLTF('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb') as any;

    const [positions, setPositions] = useState<Float32Array | null>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const pointsRef = useRef<THREE.Points>(null);

    useEffect(() => {
        if (!nodes) return;
        // Find the first valid mesh in the loaded GLTF hierarchy
        let targetMesh: any = null;
        Object.values(nodes).forEach(node => {
            if ((node as any).isMesh && !targetMesh) {
                targetMesh = node;
            }
        });

        if (targetMesh) {
            const mesh = targetMesh as THREE.Mesh;
            // Apply scale to make the head sufficiently large
            mesh.scale.set(6, 6, 6);
            mesh.updateMatrixWorld();

            // Generate the dense solid holographic bust utilizing volume sampling
            const pts = sampleVolumeFromMesh(mesh, count);
            setPositions(pts);
        }
    }, [nodes, count]);

    // Custom Lidar Shader
    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uMouseY: { value: 0 }, // The Y-coordinate of the mouse
        baseColor: { value: new THREE.Color('#001a1a') }, // Very dim, barely visible cyan
        scanColor: { value: new THREE.Color('#00f3ff') }  // Incredibly bright white/cyan
    }), []);

    useFrame((state) => {
        if (!materialRef.current) return;
        uniforms.uTime.value = state.clock.elapsedTime;

        // Use R3F's built-in pointer structure (normalized device coordinates -1 to 1)
        uniforms.uMouseY.value = state.pointer.y;

        if (pointsRef.current) {
            // Add a subtle rotation so it feels like a 3D hologram
            pointsRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.2;
            pointsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.05) * 0.1;
        }
    });

    if (!positions) return null; // Wait for GLTF to load and calculate positions

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    return (
        <points ref={pointsRef} geometry={geometry}>
            <shaderMaterial
                ref={materialRef}
                uniforms={uniforms}
                vertexShader={`
                    uniform float uTime;
                    varying vec3 vWorldPos;
                    void main() {
                        vec4 worldPos = modelMatrix * vec4(position, 1.0);
                        vWorldPos = worldPos.xyz;
                        vec4 mvPosition = viewMatrix * worldPos;
                        
                        // Add organic glitchy displacement to the points like a struggling hologram
                        worldPos.x += sin(uTime * 10.0 + worldPos.y * 5.0) * 0.02;
                        
                        // Size attenuates over distance
                        gl_PointSize = 3.0 * (15.0 / -mvPosition.z);
                        gl_Position = projectionMatrix * viewMatrix * worldPos;
                    }
                `}
                fragmentShader={`
                    uniform float uTime;
                    uniform float uMouseY; // -1 to 1
                    uniform vec3 baseColor;
                    uniform vec3 scanColor;
                    varying vec3 vWorldPos;

                    void main() {
                        // Map mouse NDC (-1 to 1) to approximate world Y bounds of the scaled head (-20 to 20)
                        float targetY = uMouseY * 20.0; 
                        
                        // Distance from this point to the active scanline Y level
                        float dist = vWorldPos.y - targetY;
                        
                        float intensity = 0.0;
                        
                        // Ensure scanline reveals moving downward (simulating Lidar trailing)
                        if (dist <= 0.0 && dist > -6.0) {
                             // Trailing fade effect length is 6.0 units
                             intensity = 1.0 - abs(dist / 6.0);
                             intensity = pow(intensity, 4.0); // Exponential, sharp dropoff
                        } else if (abs(dist) < 0.3) {
                             // The razor-thin scanline beam itself
                             intensity = 1.0;
                        }
                        
                        // Add random static noise to the scanline
                        float noise = fract(sin(dot(vWorldPos.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453);
                        intensity *= (0.8 + 0.2 * noise);
                        
                        vec3 finalColor = mix(baseColor, scanColor, intensity);
                        gl_FragColor = vec4(finalColor, 1.0);
                    }
                `}
                transparent={true}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
};

// Preload the specific head model
useGLTF.preload('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb');

export default NeuralHead;
