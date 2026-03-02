import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { NeuralConstruct } from "./components/NeuralConstruct";

type Route = "overview" | "projects" | "lab" | "contact";

const App: React.FC = () => {
    const [section, setSection] = useState<Route>("overview");

    // Simple client-side routing so each section has its own URL
    useEffect(() => {
        const path = window.location.pathname.replace("/", "") as Route | "";
        if (path && ["overview", "projects", "lab", "contact"].includes(path)) {
            setSection(path as Route);
        }

        const onPopState = () => {
            const p = window.location.pathname.replace("/", "") as Route | "";
            if (p && ["overview", "projects", "lab", "contact"].includes(p)) {
                setSection(p as Route);
            } else {
                setSection("overview");
            }
        };

        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    const navigate = (target: Route) => {
        setSection(target);
        window.history.pushState({}, "", target === "overview" ? "/" : `/${target}`);
    };
    return (
        <div className="portfolio-root">
            <Canvas
                gl={{ antialias: true, powerPreference: "high-performance" }}
                dpr={[1, 2]}
                camera={{ position: [0, 1.4, 5], fov: 30 }}
                className="portfolio-canvas"
            >
                <color attach="background" args={["#02060c"]} />

                <React.Suspense fallback={null}>
                    <NeuralConstruct />
                </React.Suspense>

                <EffectComposer>
                    <Bloom luminanceThreshold={0.7} luminanceSmoothing={0.9} intensity={1.2} />
                </EffectComposer>
            </Canvas>

            <div className="portfolio-overlay">
                <header className="hero">
                    <p className="hero-kicker">/ human in the loop</p>
                    <h1 className="hero-title">
                        <span className="hero-title-main">Your Name</span>
                        <span className="hero-title-sub">software engineer</span>
                    </h1>
                    <p className="hero-tagline">
                        I design and build systems that feel like sci‑fi,
                        but ship like production software.
                    </p>

                    <div className="hero-meta">
                        <span>full‑stack</span>
                        <span>3D / graphics</span>
                        <span>systems thinking</span>
                    </div>

                    <div className="hero-actions">
                        <a href="#work" className="primary-btn">
                            View selected work
                        </a>
                        <a href="#contact" className="ghost-btn">
                            Download résumé
                        </a>
                    </div>
                </header>

                <nav className="tabs">
                    <button
                        className={section === "overview" ? "tab active" : "tab"}
                        onClick={() => navigate("overview")}
                    >
                        Overview
                    </button>
                    <button
                        className={section === "projects" ? "tab active" : "tab"}
                        onClick={() => navigate("projects")}
                    >
                        Projects
                    </button>
                    <button
                        className={section === "lab" ? "tab active" : "tab"}
                        onClick={() => navigate("lab")}
                    >
                        Lab
                    </button>
                    <button
                        className={section === "contact" ? "tab active" : "tab"}
                        onClick={() => navigate("contact")}
                    >
                        Contact
                    </button>
                </nav>

                <main className="sections">
                    {section === "overview" && (
                        <section className="panel">
                            <h2>Signal</h2>
                            <p>
                                Quick story about who you are, what you work on now,
                                and the kind of problems you like to solve.
                            </p>
                        </section>
                    )}

                    {section === "projects" && (
                        <section className="panel">
                            <h2>Selected Projects</h2>
                            <ul className="work-list">
                                <li>
                                    <span className="work-title">Project A</span>
                                    <span className="work-meta">
                                        one‑line outcome / impact
                                    </span>
                                </li>
                                <li>
                                    <span className="work-title">Project B</span>
                                    <span className="work-meta">
                                        problem, what you changed, what moved
                                    </span>
                                </li>
                            </ul>
                        </section>
                    )}

                    {section === "lab" && (
                        <section className="panel">
                            <h2>Lab</h2>
                            <p>
                                Space for small experiments: shaders, tools, micro‑apps.
                                Each card can link out to a live demo or repo.
                            </p>
                        </section>
                    )}

                    {section === "contact" && (
                        <section className="panel">
                            <h2>Contact</h2>
                            <p>
                                Email, GitHub, LinkedIn, and a single line about how
                                you like to collaborate.
                            </p>
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
};

export default App;
