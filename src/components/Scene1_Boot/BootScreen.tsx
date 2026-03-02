import React, { useState, useEffect } from 'react';

interface BootScreenProps {
    onStartBoot: () => void;
    onBootComplete: () => void;
}

const BootScreen: React.FC<BootScreenProps> = ({ onStartBoot, onBootComplete }) => {
    const [hidden, setHidden] = useState(false);
    const [scanned, setScanned] = useState(false);

    useEffect(() => {
        const handleInteraction = () => {
            if (!scanned) {
                // First interaction: pulse Lidar scan
                setScanned(true);
                onStartBoot();

                // Keep terminal text visible for a moment, then fade
                setTimeout(() => setHidden(true), 1500);

                // Wait for one Lidar sweep (2.5s) to finish before full boot
                setTimeout(() => {
                    onBootComplete();
                }, 2500);
            }
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('mousemove', handleInteraction, { once: true });

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('mousemove', handleInteraction);
        };
    }, [scanned, onStartBoot, onBootComplete]);

    if (hidden) return null;

    return (
        <div className={`boot-terminal ${scanned ? 'hidden' : ''}`}>
            &gt; system.wake()<span className="boot-cursor"></span>
        </div>
    );
};

export default BootScreen;
