// ═══════════════════════════════════════════════════════════════
// coordinateStructures.ts
// Math generators for the 4 states: Face, Rack, Microchip, Sphere
// ═══════════════════════════════════════════════════════════════

/**
 * 1. FACE TOPOLOGY (Parametric)
 */
export function generateFaceCoordinates(count: number): Float32Array {
    const positions = new Float32Array(count * 3);
    const headW = 3.2;
    const headH = 4.2;
    const headD = 3.4;

    for (let i = 0; i < count; i++) {
        const u = Math.random() * Math.PI * 2;
        const v = (Math.random() - 0.5) * Math.PI;

        const cosV = Math.cos(v);
        const sinV = Math.sin(v);
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);

        let x = headW * cosV * sinU;
        let y = headH * sinV;
        let z = headD * cosV * cosU;

        // Sculpting front face
        if (z > 0) {
            const nx = x / headW;
            const ny = y / headH;
            const noseX = Math.abs(nx);

            // Nose bridge
            if (noseX < 0.15 && ny > -0.25 && ny < 0.15) {
                z += (1.0 - noseX / 0.15) * 0.8 * (0.5 + 0.5 * Math.cos(ny * 3.0));
            }
            // Eye sockets
            const eyeSpacing = 0.35;
            const eyeDistL = Math.sqrt((nx + eyeSpacing) ** 2 + (ny - 0.1) ** 2);
            const eyeDistR = Math.sqrt((nx - eyeSpacing) ** 2 + (ny - 0.1) ** 2);
            if (eyeDistL < 0.2) z -= (1.0 - eyeDistL / 0.2) * 0.5;
            if (eyeDistR < 0.2) z -= (1.0 - eyeDistR / 0.2) * 0.5;

            // Jaw/Chin
            if (ny < -0.4) {
                const jawNarrow = (-ny - 0.4) / 0.6;
                x *= 1.0 - jawNarrow * 0.4;
            }
        }

        positions[i * 3 + 0] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
    }
    return positions;
}

/**
 * 2. SERVER RACK (Backend Architecture)
 * Dense rectangular grid resembling server racks.
 */
export function generateRackCoordinates(count: number): Float32Array {
    const positions = new Float32Array(count * 3);
    const racks = 5;
    const widthPerRack = 1.0;
    const rackSpacing = 1.5;
    const height = 8.0;
    const depth = 2.0;

    for (let i = 0; i < count; i++) {
        const rackIdx = Math.floor(Math.random() * racks);
        const rackXOffset = (rackIdx - Math.floor(racks / 2)) * (widthPerRack + rackSpacing);

        // Strict grid snapping for the "code" look
        const px = rackXOffset + (Math.floor(Math.random() * 5) / 4 - 0.5) * widthPerRack;
        const py = (Math.floor(Math.random() * 40) / 39 - 0.5) * height;
        const pz = (Math.floor(Math.random() * 5) / 4 - 0.5) * depth;

        positions[i * 3 + 0] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;
    }
    return positions;
}

/**
 * 3. MICROCHIP TOPOLOGY (Hardware/Embedded)
 * Flat PCB traces spread horizontally.
 */
export function generateMicrochipCoordinates(count: number): Float32Array {
    const positions = new Float32Array(count * 3);
    const size = 12.0;

    for (let i = 0; i < count; i++) {
        // Generate Manhattan-style routing lines
        let px = (Math.random() - 0.5) * size;
        let pz = (Math.random() - 0.5) * size;
        let py = (Math.random() > 0.9) ? 0.2 : 0; // occasional raised nodes

        // Snap to grid lines
        if (Math.random() > 0.5) {
            px = Math.round(px * 4) / 4;
        } else {
            pz = Math.round(pz * 4) / 4;
        }

        positions[i * 3 + 0] = px;
        positions[i * 3 + 1] = py - 4.0; // dropped down slightly
        positions[i * 3 + 2] = pz;
    }
    return positions;
}

/**
 * 4. WEB3 SPHERE (Decentralized Grid)
 * A spherical network shell.
 */
export function generateSphereCoordinates(count: number): Float32Array {
    const positions = new Float32Array(count * 3);
    const radius = 6.0;

    for (let i = 0; i < count; i++) {
        // Random point on sphere surface
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2.0 * Math.random() - 1.0);

        // Disperse into concentric shells for depth
        const r = radius * (0.8 + Math.random() * 0.4);

        positions[i * 3 + 0] = r * Math.sin(v) * Math.cos(u);
        positions[i * 3 + 1] = r * Math.sin(v) * Math.sin(u);
        positions[i * 3 + 2] = r * Math.cos(v);
    }
    return positions;
}
