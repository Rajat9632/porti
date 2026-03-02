import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from 'gsap';

import {
    generateFaceCoordinates,
    generateRackCoordinates,
    generateMicrochipCoordinates,
    generateSphereCoordinates
} from '../../utils/coordinateStructures';

import syntaxVertexShader from '../../shaders/syntaxVertex.glsl?raw';
import syntaxFragmentShader from '../../shaders/syntaxFragment.glsl?raw';

// Generate a 4x4 canvas texture atlas with 16 syntax characters
const generateSyntaxAtlas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.Texture();

    // Fill transparent black
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 80px "Fira Code", monospace';

    const chars = ['{', '}', ';', '0', '1', '/', '*', '<', '>', '=', '$', '&', '#', '@', 'x', 'FF'];

    // Draw 4x4 grid
    const cols = 4;
    const size = 128;
    for (let i = 0; i < 16; i++) {
        const x = (i % cols) * size + size / 2;
        const y = Math.floor(i / cols) * size + size / 2;
        ctx.fillText(chars[i], x, y);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    // Ensure transparency works
    texture.format = THREE.RGBAFormat;

    return texture;
};

interface TextCloudProps {
    count?: number;
    scrollProgress: number;   // 0 to 1 map to 0 to 3 transitions
    isBooting: boolean;       // Toggles Lidar active vs fully on
    bootComplete: boolean;    // Fully reveals face
}

const TextCloud: React.FC<TextCloudProps> = ({
    count = 6000,
    scrollProgress,
    isBooting,
    bootComplete
}) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const { camera } = useThree();

    // Mouse Lidar Tracking
    const mouseWorld = useRef(new THREE.Vector3(0, 0, 10));
    const mouseNDC = useRef(new THREE.Vector2(0, 0));
    const raycaster = useRef(new THREE.Raycaster());
    const [lidarRadius, setLidarRadius] = useState(0);

    // Geometry & Atlas setup
    const textureAtlas = useMemo(() => generateSyntaxAtlas(), []);
    const geometry = useMemo(() => {
        const geom = new THREE.PlaneGeometry(0.15, 0.15);

        const p1 = generateFaceCoordinates(count);
        const p2 = generateRackCoordinates(count);
        const p3 = generateMicrochipCoordinates(count);
        const p4 = generateSphereCoordinates(count);

        const r = new Float32Array(count);
        const offsets = new Float32Array(count * 2);

        for (let i = 0; i < count; i++) {
            r[i] = Math.random();

            // Pick random character from 4x4 atlas (16 options)
            const charIdx = Math.floor(Math.random() * 16);
            const col = charIdx % 4;
            const row = Math.floor(charIdx / 4);
            // In UV space, (0,0) is bottom left for WebGL
            offsets[i * 2 + 0] = col * 0.25;
            offsets[i * 2 + 1] = (3 - row) * 0.25;
        }

        geom.setAttribute('aPosFace', new THREE.InstancedBufferAttribute(p1, 3));
        geom.setAttribute('aPosRack', new THREE.InstancedBufferAttribute(p2, 3));
        geom.setAttribute('aPosChip', new THREE.InstancedBufferAttribute(p3, 3));
        geom.setAttribute('aPosSphere', new THREE.InstancedBufferAttribute(p4, 3));
        geom.setAttribute('aRandom', new THREE.InstancedBufferAttribute(r, 1));
        geom.setAttribute('aTexOffset', new THREE.InstancedBufferAttribute(offsets, 2));

        return geom;
    }, [count]);

    // Shader Uniforms
    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector3(1000, 1000, 1000) },
        uLidarRadius: { value: 0 },
        uTransitionProgress: { value: 0 },
        uBootSequence: { value: 0.0 }, // 0: invisible, 1: lidar sweep, 2: fully on
        uTextureAtlas: { value: textureAtlas }
    }), [textureAtlas]);

    // Track Mouse
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            mouseNDC.current.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouseNDC.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
        };
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    // Expanding Lidar radius while booting
    useEffect(() => {
        if (isBooting && !bootComplete) {
            // Pulse lidar outward from cursor
            const pulse = { radius: 0 };
            gsap.killTweensOf(pulse); // ensure no duplicate tweens
            gsap.to(pulse, {
                radius: 15.0, // Large enough to cover face
                duration: 2.5,
                ease: 'power2.out',
                onUpdate: () => setLidarRadius(pulse.radius)
            });
        } else if (bootComplete) {
            setLidarRadius(20.0); // Covers everything
        }
    }, [isBooting, bootComplete]);

    // Instantiate Default Matrix for InstancedMesh (Identity)
    useEffect(() => {
        if (!meshRef.current) return;
        const temp = new THREE.Object3D();
        for (let i = 0; i < count; i++) {
            temp.updateMatrix();
            meshRef.current.setMatrixAt(i, temp.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }, [count]);

    // Animation Loop
    useFrame((state) => {
        if (!materialRef.current) return;

        const time = state.clock.elapsedTime;

        // Update raycaster for Lidar center
        raycaster.current.setFromCamera(mouseNDC.current, camera);
        // Intersect with a plane at Z=0 for mouse target
        const target = new THREE.Vector3();
        raycaster.current.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), target);
        if (target) {
            mouseWorld.current.lerp(target, 0.1);
        }

        // Apply Uniforms
        uniforms.uTime.value = time;
        uniforms.uMouse.value.copy(mouseWorld.current);
        uniforms.uLidarRadius.value = lidarRadius;

        // Map 0-1 scroll to 0-3 transition phases
        // Phase 0: Face (scroll 0 - 0.1)
        // Phase 1: Rack (scroll 0.3 - 0.4)
        // Phase 2: Chip (scroll 0.6 - 0.7)
        // Phase 3: Sphere(scroll 0.9 - 1.0)
        let prog = 0;
        if (scrollProgress > 0.1 && scrollProgress <= 0.4) prog = (scrollProgress - 0.1) / 0.3; // 0 to 1
        else if (scrollProgress > 0.4 && scrollProgress <= 0.7) prog = 1.0 + (scrollProgress - 0.4) / 0.3; // 1 to 2
        else if (scrollProgress > 0.7) prog = 2.0 + (scrollProgress - 0.7) / 0.3; // 2 to 3

        prog = Math.min(Math.max(prog, 0), 3.0);

        // Smooth transition uniform
        const currentProg = uniforms.uTransitionProgress.value;
        uniforms.uTransitionProgress.value += (prog - currentProg) * 0.1;

        // Boot State
        if (bootComplete) uniforms.uBootSequence.value = 2.0;
        else if (isBooting) uniforms.uBootSequence.value = 1.0;
        else uniforms.uBootSequence.value = 0.0;
    });

    return (
        <instancedMesh ref={meshRef} args={[geometry, undefined, count]} frustumCulled={false}>            <shaderMaterial
            ref={materialRef}
            vertexShader={syntaxVertexShader}
            fragmentShader={syntaxFragmentShader}
            uniforms={uniforms}
            transparent={true}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
        />
        </instancedMesh>
    );
};

export default TextCloud;
