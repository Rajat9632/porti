import React, { useState, useEffect } from 'react';

interface ContactTerminalProps {
    visible: boolean;
}

const ContactTerminal: React.FC<ContactTerminalProps> = ({ visible }) => {
    const [lines, setLines] = useState<string[]>([]);

    useEffect(() => {
        if (!visible) return;

        let i = 0;
        const sequence = [
            "root@construct:~# fetch_profile --user=rajat",
            " [OK] Profile authenticated.",
            " ",
            " > ROLE: Full-Stack Developer | AI & Backend Architecture",
            " > STACK: C/C++, Python, Java, React, Web3",
            " > SPECIALTY: Security & Architecture",
            " ",
            "root@construct:~# ping_comms"
        ];

        const interval = setInterval(() => {
            if (i < sequence.length) {
                setLines(prev => [...prev, sequence[i]]);
                i++;
            } else {
                clearInterval(interval);
            }
        }, 300);

        return () => clearInterval(interval);
    }, [visible]);

    return (
        <div className={`root-terminal-container ${visible ? 'visible' : ''}`}>
            <div className="root-terminal">
                {lines.map((line, idx) => (
                    <div className="terminal-line" key={idx}>
                        {line.startsWith('root@') ? (
                            <>
                                <span className="terminal-prompt">root@construct:~#</span>
                                <span className="terminal-command">{line.split('root@construct:~# ')[1]}</span>
                            </>
                        ) : (
                            <span className="terminal-response">{line}</span>
                        )}
                    </div>
                ))}

                {lines.length === 8 && (
                    <div className="terminal-macro-container">
                        <a href="mailto:rajatchoudhary9632@gmail.com" className="macro-btn">
                            [ EXECUTE: Email ]
                        </a>
                        <a href="https://github.com/rajat" target="_blank" rel="noreferrer" className="macro-btn">
                            [ EXECUTE: GitHub ]
                        </a>
                        <a href="https://linkedin.com/in/rajat" target="_blank" rel="noreferrer" className="macro-btn">
                            [ EXECUTE: LinkedIn ]
                        </a>
                        <button className="macro-btn" onClick={() => alert("Downloading resume...")}>
                            [ FETCH: Resume.pdf ]
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ContactTerminal;
