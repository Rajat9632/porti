import React from 'react';
import { Html } from '@react-three/drei';

interface ProjectPanelsProps {
    scrollProgress: number;
}

const ProjectPanels: React.FC<ProjectPanelsProps> = ({ scrollProgress }) => {
    // Only show panels during specific scroll phases
    // Phase 1: Rack (0.2 to 0.5)
    // Phase 2: Chip (0.5 to 0.8)
    // Phase 3: Sphere (0.8 to 1.0)

    const showRackPanel = scrollProgress > 0.15 && scrollProgress < 0.45;
    const showChipPanel = scrollProgress > 0.45 && scrollProgress < 0.75;
    const showSpherePanel = scrollProgress > 0.75 && scrollProgress < 1.0;

    return (
        <group>
            {/* SERVER RACK PANELS */}
            {showRackPanel && (
                <>
                    <Html position={[-3, 2, 2]} center>
                        <div className="info-panel">
                            <h3>EcoTrack Backend</h3>
                            <p>Relational structuring for carbon offset data.</p>
                            <p>Built with Django REST and PostgreSQL.</p>
                            <div className="tech-grid">
                                <span className="tech-tag">Python</span>
                                <span className="tech-tag">Django</span>
                                <span className="tech-tag">SQL</span>
                            </div>
                        </div>
                    </Html>
                    <Html position={[3, -1, 1]} center>
                        <div className="info-panel">
                            <h3>PetCare API</h3>
                            <p>Microservices for high-velocity user bookings and inventory.</p>
                            <p>Spring Boot handling 10k+ concurrents.</p>
                            <div className="tech-grid">
                                <span className="tech-tag">Java</span>
                                <span className="tech-tag">Spring Boot</span>
                                <span className="tech-tag">Redis</span>
                            </div>
                        </div>
                    </Html>
                </>
            )}

            {/* MICROCHIP PANELS */}
            {showChipPanel && (
                <>
                    <Html position={[0, -2, 4]} center>
                        <div className="info-panel mint">
                            <h3>Embedded Logic</h3>
                            <p>Hardware logic written in low-level C++.</p>
                            <p>Custom data routing for ESP32 and internal IR sensors.</p>
                            <div className="tech-grid">
                                <span className="tech-tag">C / C++</span>
                                <span className="tech-tag">ESP32</span>
                                <span className="tech-tag">IoT</span>
                            </div>
                        </div>
                    </Html>
                </>
            )}

            {/* WEB3 SPHERE PANELS */}
            {showSpherePanel && (
                <>
                    <Html position={[-4, 1, 2]} center>
                        <div className="info-panel">
                            <h3>Decentralized Messenger</h3>
                            <p>E2E encrypted secure communication over Web3 networks.</p>
                            <div className="tech-grid">
                                <span className="tech-tag">Cryptography</span>
                                <span className="tech-tag">Web3</span>
                            </div>
                        </div>
                    </Html>
                    <Html position={[4, -1, -1]} center>
                        <div className="info-panel mint">
                            <h3>CTF Specialization</h3>
                            <p>Advanced problem solving and binary exploitation.</p>
                            <div className="tech-grid">
                                <span className="tech-tag">Security</span>
                                <span className="tech-tag">Algorithms</span>
                            </div>
                        </div>
                    </Html>
                </>
            )}
        </group>
    );
};

export default ProjectPanels;
