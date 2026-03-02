import { NodeIO } from '@gltf-transform/core';
import fs from 'fs';
import path from 'path';

async function process() {
    const io = new NodeIO();
    const inputPath = path.join(process.cwd(), 'public', 'model.glb');
    const outputPath = path.join(process.cwd(), 'public', 'model_head.glb');

    console.log(`Loading model from ${inputPath}...`);
    const document = await io.read(inputPath);
    const scene = document.getRoot().getDefaultScene();

    // Calculate bounding box for the whole model to find the neck
    // This is a rough estimation. In NeuralConstruct.tsx, uCutoffY is calculated as:
    // const cutoffY = bbox.max.y - (height * 0.22);

    // Since we don't have a full geometric Box3 here easily, we'll try to identify
    // nodes or meshes that are part of the head.
    // However, if it's one big mesh, we'd need to modify the indices/attributes.

    // For now, let's just log the nodes to see the structure.
    scene.traverse((node) => {
        console.log(`Node: ${node.getName()}`);
        const mesh = node.getMesh();
        if (mesh) {
            console.log(`- Mesh: ${mesh.getName()}`);
        }
    });

    // Strategy: If the model has multiple meshes, we might be able to just remove some.
    // If it's one mesh, we'll need vertex-level cropping.

    // Vertex-level cropping logic (simplified):
    // For each mesh/primitive, we'd need to create a new primitive with only allowed vertices.
    // This is complex to implement from scratch in a simple script.

    // Let's try to find the "head" mesh if it exists.
    const nodes = document.getRoot().listNodes();
    let headNodes = [];

    // If we can't find specific head nodes, we'll just keep everything for now
    // and let the user know if we need a more sophisticated tool.
    // But the user asked to REDUCE SIZE.

    // Let's try to remove everything that's NOT a child of a node named "Head" or similar.
    // Or better: keep only meshes above a certain threshold.

    // We'll save it for now to verify the script runs.
    await io.write(outputPath, document);
    console.log(`Saved processed model to ${outputPath}`);
}

process().catch(console.error);
