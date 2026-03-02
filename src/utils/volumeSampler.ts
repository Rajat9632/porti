import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three-stdlib';

export function sampleVolumeFromMesh(mesh: THREE.Mesh, count: number): Float32Array {
    // Volume sampling technique: we use a raycaster bounded by the mesh's bounding box to find points *inside* the geometry.
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox!;

    // Fallback if bounding box fails
    if (!box) {
        return new Float32Array(count * 3);
    }

    const positions = new Float32Array(count * 3);
    let ptsFound = 0;

    // We'll shoot rays from a randomized grid within the bounding box
    const raycaster = new THREE.Raycaster();
    const dir = new THREE.Vector3(0, -1, 0); // shoot ray downwards

    // To prevent infinite loops on non-manifold meshes, limit attempts
    let attempts = 0;
    const maxAttempts = count * 10;

    while (ptsFound < count && attempts < maxAttempts) {
        attempts++;

        // Random point above the bounding box
        const rx = box.min.x + Math.random() * (box.max.x - box.min.x);
        const rz = box.min.z + Math.random() * (box.max.z - box.min.z);
        const ry = box.max.y + 1.0;

        const origin = new THREE.Vector3(rx, ry, rz);
        raycaster.set(origin, dir);

        const intersects = raycaster.intersectObject(mesh, false);

        // If it intersects an odd number of times (or we just take between entry and exit)
        if (intersects.length >= 2) {
            // Pick a random Y between the first intersection (top) and second (bottom/exit)
            const y1 = intersects[0].point.y;
            const y2 = intersects[1].point.y;

            const finalY = y2 + Math.random() * (y1 - y2);

            positions[ptsFound * 3 + 0] = rx;
            positions[ptsFound * 3 + 1] = finalY;
            positions[ptsFound * 3 + 2] = rz;
            ptsFound++;
        } else if (intersects.length === 1) {
            // Surface fallback if it's a flat plane or open mesh
            positions[ptsFound * 3 + 0] = intersects[0].point.x;
            positions[ptsFound * 3 + 1] = intersects[0].point.y;
            positions[ptsFound * 3 + 2] = intersects[0].point.z;
            ptsFound++;
        }
    }

    // If raycasting fails to find internal volume (often happens with rigged/skinned meshes or complex topology), fallback to Surface Sampling
    if (ptsFound < count * 0.1) {
        console.warn("Volume sampling failed, falling back to Surface Sampling");
        const sampler = new MeshSurfaceSampler(mesh).build();
        const tempPosition = new THREE.Vector3();
        for (let i = 0; i < count; i++) {
            sampler.sample(tempPosition);
            positions[i * 3 + 0] = tempPosition.x;
            positions[i * 3 + 1] = tempPosition.y;
            positions[i * 3 + 2] = tempPosition.z;
        }
    }

    return positions;
}
