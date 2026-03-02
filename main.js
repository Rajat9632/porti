/* ============================================================
   PORTFOLIO 3D — Interactive Engine with Three.js
   ============================================================ */

(function() {
    'use strict';

    // Check for mobile
    const isMobile = window.innerWidth <= 768;

    // ============================================================
    // CUSTOM CURSOR
    // ============================================================
    class CustomCursor {
        constructor() {
            if (isMobile) return;
            this.dot = document.getElementById('cursorDot');
            this.ring = document.getElementById('cursorRing');
            this.mouseX = 0;
            this.mouseY = 0;
            this.ringX = 0;
            this.ringY = 0;
            
            this.init();
        }

        init() {
            document.addEventListener('mousemove', (e) => {
                this.mouseX = e.clientX;
                this.mouseY = e.clientY;
                this.dot.style.left = this.mouseX + 'px';
                this.dot.style.top = this.mouseY + 'px';
            });

            // Hover effects
            const interactiveElements = document.querySelectorAll('a, button, .magnetic, .skill-tag, .project-card, .contact-card');
            interactiveElements.forEach(el => {
                el.addEventListener('mouseenter', () => this.ring.classList.add('hovering'));
                el.addEventListener('mouseleave', () => this.ring.classList.remove('hovering'));
            });

            this.animate();
        }

        animate() {
            this.ringX += (this.mouseX - this.ringX) * 0.15;
            this.ringY += (this.mouseY - this.ringY) * 0.15;
            this.ring.style.left = this.ringX + 'px';
            this.ring.style.top = this.ringY + 'px';
            requestAnimationFrame(() => this.animate());
        }
    }

    // ============================================================
    // THREE.JS 3D MODEL VIEWER
    // ============================================================
    class Model3D {
        constructor(containerId, modelPath, options = {}) {
            this.container = document.getElementById(containerId);
            if (!this.container) return;

            this.modelPath = modelPath;
            this.options = {
                autoRotate: options.autoRotate !== false,
                rotateSpeed: options.rotateSpeed || 0.005,
                cameraPosition: options.cameraPosition || { x: 0, y: 0, z: 3 },
                scale: options.scale || 1,
                ...options
            };

            this.scene = null;
            this.camera = null;
            this.renderer = null;
            this.model = null;
            this.lights = [];
            this.frameId = null;
            this.mouseX = 0;
            this.mouseY = 0;
            this.targetRotationX = 0;
            this.targetRotationY = 0;

            this.init();
        }

        init() {
            // Scene setup
            this.scene = new THREE.Scene();
            
            // Camera setup
            const aspect = this.container.clientWidth / this.container.clientHeight;
            this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
            this.camera.position.set(
                this.options.cameraPosition.x,
                this.options.cameraPosition.y,
                this.options.cameraPosition.z
            );

            // Renderer setup
            this.renderer = new THREE.WebGLRenderer({ 
                antialias: true, 
                alpha: true,
                powerPreference: "high-performance"
            });
            this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            this.renderer.outputEncoding = THREE.sRGBEncoding;
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1.2;
            this.container.appendChild(this.renderer.domElement);

            // Lighting setup
            this.setupLights();

            // Load model
            this.loadModel();

            // Event listeners
            this.setupEvents();

            // Start animation loop
            this.animate();
        }

        setupLights() {
            // Ambient light
            const ambientLight = new THREE.AmbientLight(0x404040, 1.5);
            this.scene.add(ambientLight);

            // Main directional light (key light)
            const keyLight = new THREE.DirectionalLight(0x00d4aa, 2);
            keyLight.position.set(5, 5, 5);
            keyLight.castShadow = true;
            keyLight.shadow.mapSize.width = 2048;
            keyLight.shadow.mapSize.height = 2048;
            this.scene.add(keyLight);
            this.lights.push(keyLight);

            // Fill light (purple)
            const fillLight = new THREE.DirectionalLight(0x7c3aed, 1);
            fillLight.position.set(-5, 0, 5);
            this.scene.add(fillLight);
            this.lights.push(fillLight);

            // Rim light (gold)
            const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.5);
            rimLight.position.set(0, 5, -5);
            this.scene.add(rimLight);
            this.lights.push(rimLight);

            // Point lights for accents
            const pointLight1 = new THREE.PointLight(0x00d4aa, 1, 10);
            pointLight1.position.set(2, 2, 2);
            this.scene.add(pointLight1);

            const pointLight2 = new THREE.PointLight(0x7c3aed, 1, 10);
            pointLight2.position.set(-2, -2, 2);
            this.scene.add(pointLight2);

            // Add starfield background
            this.createStarfield();
        }

        createStarfield() {
            const starGeometry = new THREE.BufferGeometry();
            const starCount = 2000;
            const positions = new Float32Array(starCount * 3);
            const colors = new Float32Array(starCount * 3);

            for (let i = 0; i < starCount; i++) {
                // Random positions in a sphere around the model
                const radius = 15 + Math.random() * 20;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
                positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
                positions[i * 3 + 2] = radius * Math.cos(phi);

                // Star colors (white, blue, teal, purple)
                const colorType = Math.random();
                if (colorType < 0.7) {
                    // White stars
                    colors[i * 3] = 1;
                    colors[i * 3 + 1] = 1;
                    colors[i * 3 + 2] = 1;
                } else if (colorType < 0.8) {
                    // Teal stars
                    colors[i * 3] = 0;
                    colors[i * 3 + 1] = 0.83;
                    colors[i * 3 + 2] = 0.67;
                } else if (colorType < 0.9) {
                    // Purple stars
                    colors[i * 3] = 0.49;
                    colors[i * 3 + 1] = 0.23;
                    colors[i * 3 + 2] = 0.93;
                } else {
                    // Gold stars
                    colors[i * 3] = 0.96;
                    colors[i * 3 + 1] = 0.62;
                    colors[i * 3 + 2] = 0.07;
                }
            }

            starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const starMaterial = new THREE.PointsMaterial({
                size: 0.15,
                vertexColors: true,
                transparent: true,
                opacity: 0.8,
                sizeAttenuation: true
            });

            this.stars = new THREE.Points(starGeometry, starMaterial);
            this.scene.add(this.stars);
        }

        loadModel() {
            const loader = new THREE.GLTFLoader();
            
            loader.load(
                this.modelPath,
                (gltf) => {
                    this.model = gltf.scene;
                    
                    // Scale model
                    this.model.scale.setScalar(this.options.scale);
                    
                    // Center model
                    const box = new THREE.Box3().setFromObject(this.model);
                    const center = box.getCenter(new THREE.Vector3());
                    this.model.position.sub(center);
                    
                    // Enable shadows
                    this.model.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            
                            // Enhance materials
                            if (child.material) {
                                child.material.envMapIntensity = 1.5;
                                child.material.roughness = 0.3;
                                child.material.metalness = 0.7;
                            }
                        }
                    });

                    this.scene.add(this.model);
                    
                    // Hide loading screen
                    const loadingScreen = document.getElementById('loadingScreen');
                    if (loadingScreen) {
                        loadingScreen.classList.add('hidden');
                    }
                },
                (xhr) => {
                    // Loading progress
                    const percent = (xhr.loaded / xhr.total) * 100;
                    console.log(`Loading model: ${percent.toFixed(2)}%`);
                },
                (error) => {
                    console.error('Error loading model:', error);
                    // Hide loading screen even on error
                    const loadingScreen = document.getElementById('loadingScreen');
                    if (loadingScreen) {
                        loadingScreen.classList.add('hidden');
                    }
                }
            );
        }

        setupEvents() {
            // Mouse movement for parallax
            document.addEventListener('mousemove', (e) => {
                this.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
                this.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
            });

            // Resize handler
            window.addEventListener('resize', () => {
                if (!this.container || !this.camera || !this.renderer) return;
                
                const aspect = this.container.clientWidth / this.container.clientHeight;
                this.camera.aspect = aspect;
                this.camera.updateProjectionMatrix();
                this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
            });
        }

        animate() {
            this.frameId = requestAnimationFrame(() => this.animate());

            if (this.model) {
                // Auto rotation
                if (this.options.autoRotate) {
                    this.model.rotation.y += this.options.rotateSpeed;
                }

                // Mouse parallax effect
                this.targetRotationX = this.mouseY * 0.2;
                this.targetRotationY = this.mouseX * 0.2;
                
                this.model.rotation.x += (this.targetRotationX - this.model.rotation.x) * 0.05;
                this.model.rotation.z += (this.targetRotationY - this.model.rotation.z) * 0.05;

                // Floating animation
                this.model.position.y = Math.sin(Date.now() * 0.001) * 0.1;
            }

            // Animate lights
            this.lights.forEach((light, index) => {
                const time = Date.now() * 0.001;
                light.intensity = 1.5 + Math.sin(time + index) * 0.3;
            });

            // Slowly rotate starfield
            if (this.stars) {
                this.stars.rotation.y += 0.0002;
                this.stars.rotation.x += 0.0001;
            }

            this.renderer.render(this.scene, this.camera);
        }

        destroy() {
            if (this.frameId) cancelAnimationFrame(this.frameId);
            if (this.renderer) this.renderer.dispose();
        }
    }

    // ============================================================
    // SCROLL ANIMATIONS (GSAP + ScrollTrigger)
    // ============================================================
    class ScrollAnimations {
        constructor() {
            this.initScrollProgress();
            this.initRevealAnimations();
            this.initNavbarScroll();
        }

        initScrollProgress() {
            const scrollProgress = document.getElementById('scrollProgress');
            if (!scrollProgress) return;

            window.addEventListener('scroll', () => {
                const scrollTop = window.scrollY;
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                const scrollPercent = scrollTop / docHeight;
                scrollProgress.style.transform = `scaleX(${scrollPercent})`;
            });
        }

        initRevealAnimations() {
            const reveals = document.querySelectorAll('.reveal');
            
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const delay = entry.target.style.transitionDelay || '0s';
                        setTimeout(() => {
                            entry.target.classList.add('active');
                        }, parseFloat(delay) * 1000);
                        observer.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.15,
                rootMargin: '0px 0px -50px 0px'
            });

            reveals.forEach(el => observer.observe(el));
        }

        initNavbarScroll() {
            const navbar = document.getElementById('navbar');
            if (!navbar) return;

            window.addEventListener('scroll', () => {
                if (window.scrollY > 50) {
                    navbar.classList.add('nav-blur', 'py-4');
                    navbar.classList.remove('py-6');
                } else {
                    navbar.classList.remove('nav-blur', 'py-4');
                    navbar.classList.add('py-6');
                }
            });
        }
    }

    // ============================================================
    // MOBILE MENU
    // ============================================================
    class MobileMenu {
        constructor() {
            this.btn = document.getElementById('mobileMenuBtn');
            this.menu = document.getElementById('mobileMenu');
            this.links = document.querySelectorAll('.mobile-link');
            
            if (!this.btn || !this.menu) return;
            
            this.init();
        }

        init() {
            this.btn.addEventListener('click', () => this.toggle());
            this.links.forEach(link => {
                link.addEventListener('click', () => this.close());
            });
        }

        toggle() {
            if (this.menu.classList.contains('hidden')) {
                this.open();
            } else {
                this.close();
            }
        }

        open() {
            this.menu.classList.remove('hidden');
            this.menu.classList.add('flex');
            document.body.style.overflow = 'hidden';
        }

        close() {
            this.menu.classList.add('hidden');
            this.menu.classList.remove('flex');
            document.body.style.overflow = '';
        }
    }

    // ============================================================
    // MAGNETIC EFFECT
    // ============================================================
    class MagneticEffect {
        constructor() {
            if (isMobile) return;
            this.elements = document.querySelectorAll('.magnetic');
            this.init();
        }

        init() {
            this.elements.forEach(el => {
                el.addEventListener('mousemove', (e) => {
                    const rect = el.getBoundingClientRect();
                    const x = e.clientX - rect.left - rect.width / 2;
                    const y = e.clientY - rect.top - rect.height / 2;
                    
                    el.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
                });

                el.addEventListener('mouseleave', () => {
                    el.style.transform = '';
                });
            });
        }
    }

    // ============================================================
    // SMOOTH SCROLL
    // ============================================================
    class SmoothScroll {
        constructor() {
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', (e) => {
                    e.preventDefault();
                    const target = document.querySelector(anchor.getAttribute('href'));
                    if (target) {
                        const offset = 80;
                        const top = target.getBoundingClientRect().top + window.scrollY - offset;
                        window.scrollTo({ top, behavior: 'smooth' });
                    }
                });
            });
        }
    }

    // ============================================================
    // PARTICLE BACKGROUND (Canvas)
    // ============================================================
    class ParticleBackground {
        constructor() {
            this.canvas = document.createElement('canvas');
            this.ctx = this.canvas.getContext('2d');
            this.particles = [];
            this.mouse = { x: 0, y: 0 };
            
            this.init();
        }

        init() {
            // Insert canvas before hero content
            const hero = document.getElementById('hero');
            if (!hero) return;
            
            this.canvas.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 0;
                pointer-events: none;
            `;
            hero.insertBefore(this.canvas, hero.firstChild);

            this.resize();
            this.createParticles();
            
            window.addEventListener('resize', () => this.resize());
            document.addEventListener('mousemove', (e) => {
                this.mouse.x = e.clientX;
                this.mouse.y = e.clientY;
            });

            this.animate();
        }

        resize() {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        }

        createParticles() {
            const count = isMobile ? 30 : 60;
            for (let i = 0; i < count; i++) {
                this.particles.push({
                    x: Math.random() * this.canvas.width,
                    y: Math.random() * this.canvas.height,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: (Math.random() - 0.5) * 0.5,
                    size: Math.random() * 2 + 1,
                    alpha: Math.random() * 0.5 + 0.2
                });
            }
        }

        animate() {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            this.particles.forEach(p => {
                // Move
                p.x += p.vx;
                p.y += p.vy;

                // Wrap around
                if (p.x < 0) p.x = this.canvas.width;
                if (p.x > this.canvas.width) p.x = 0;
                if (p.y < 0) p.y = this.canvas.height;
                if (p.y > this.canvas.height) p.y = 0;

                // Mouse repulsion
                const dx = p.x - this.mouse.x;
                const dy = p.y - this.mouse.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 100) {
                    p.vx += dx / dist * 0.5;
                    p.vy += dy / dist * 0.5;
                }

                // Friction
                p.vx *= 0.99;
                p.vy *= 0.99;

                // Draw
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(0, 212, 170, ${p.alpha})`;
                this.ctx.fill();
            });

            // Draw connections
            this.particles.forEach((p1, i) => {
                this.particles.slice(i + 1).forEach(p2 => {
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (dist < 150) {
                        this.ctx.beginPath();
                        this.ctx.moveTo(p1.x, p1.y);
                        this.ctx.lineTo(p2.x, p2.y);
                        this.ctx.strokeStyle = `rgba(0, 212, 170, ${0.1 * (1 - dist / 150)})`;
                        this.ctx.lineWidth = 0.5;
                        this.ctx.stroke();
                    }
                });
            });

            requestAnimationFrame(() => this.animate());
        }
    }

    // ============================================================
    // FULL PAGE STARFIELD BACKGROUND
    // ============================================================
    class StarfieldBackground {
        constructor() {
            this.canvas = document.getElementById('starfield');
            if (!this.canvas) return;
            
            this.ctx = this.canvas.getContext('2d');
            this.stars = [];
            this.shootingStars = [];
            this.scrollY = 0;
            
            this.init();
        }

        init() {
            this.resize();
            this.createStars();
            
            window.addEventListener('resize', () => this.resize());
            
            this.animate();
        }

        resize() {
            // Canvas is fixed to viewport
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        }

        createStars() {
            const count = isMobile ? 200 : 400;
            
            for (let i = 0; i < count; i++) {
                this.stars.push({
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    size: Math.random() * 1.5 + 0.5,
                    alpha: Math.random() * 0.8 + 0.2,
                    twinkleSpeed: Math.random() * 0.02 + 0.01,
                    twinklePhase: Math.random() * Math.PI * 2,
                    color: this.getStarColor()
                });
            }
        }

        getStarColor() {
            const colors = [
                '255, 255, 255', // white
                '0, 212, 170',   // teal
                '124, 58, 237',  // purple
                '245, 158, 11',  // gold
            ];
            return colors[Math.floor(Math.random() * colors.length)];
        }

        createShootingStar() {
            if (Math.random() > 0.995 && this.shootingStars.length < 3) {
                this.shootingStars.push({
                    x: Math.random() * this.canvas.width,
                    y: Math.random() * this.canvas.height * 0.5,
                    length: Math.random() * 80 + 20,
                    speed: Math.random() * 10 + 5,
                    angle: Math.PI / 4,
                    alpha: 1
                });
            }
        }

        animate() {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            const time = Date.now() * 0.001;

            // Draw stars across full page
            this.stars.forEach(star => {
                const twinkle = Math.sin(time * star.twinkleSpeed * 10 + star.twinklePhase);
                const alpha = star.alpha + twinkle * 0.2;

                this.ctx.beginPath();
                this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(${star.color}, ${Math.max(0, alpha)})`;
                this.ctx.fill();

                // Glow for larger stars
                if (star.size > 1.2) {
                    this.ctx.beginPath();
                    this.ctx.arc(star.x, star.y, star.size * 2, 0, Math.PI * 2);
                    this.ctx.fillStyle = `rgba(${star.color}, ${Math.max(0, alpha * 0.3)})`;
                    this.ctx.fill();
                }
            });

            // Draw shooting stars
            this.createShootingStar();
            this.shootingStars = this.shootingStars.filter(star => {
                star.x += Math.cos(star.angle) * star.speed;
                star.y += Math.sin(star.angle) * star.speed;
                star.alpha -= 0.02;

                if (star.alpha > 0) {
                    const gradient = this.ctx.createLinearGradient(
                        star.x, star.y,
                        star.x - Math.cos(star.angle) * star.length,
                        star.y - Math.sin(star.angle) * star.length
                    );
                    gradient.addColorStop(0, `rgba(255, 255, 255, ${star.alpha})`);
                    gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

                    this.ctx.beginPath();
                    this.ctx.moveTo(star.x, star.y);
                    this.ctx.lineTo(
                        star.x - Math.cos(star.angle) * star.length,
                        star.y - Math.sin(star.angle) * star.length
                    );
                    this.ctx.strokeStyle = gradient;
                    this.ctx.lineWidth = 2;
                    this.ctx.stroke();
                    return true;
                }
                return false;
            });

            requestAnimationFrame(() => this.animate());
        }
    }

    // ============================================================
    // INITIALIZE EVERYTHING
    // ============================================================
    function init() {
        // Full page starfield background
        new StarfieldBackground();
        
        // Custom cursor
        new CustomCursor();
        
        // 3D Models
        // Hero model - adjusted to fit screen
        const heroModel = new Model3D('hero-3d-container', 'public/model.glb', {
            autoRotate: true,
            rotateSpeed: 0.003,
            cameraPosition: { x: 0, y: 0.8, z: 3.2 },
            scale: 0.85
        });

        // About section model - smaller preview
        const aboutModel = new Model3D('about-3d-container', 'public/model.glb', {
            autoRotate: true,
            rotateSpeed: 0.005,
            cameraPosition: { x: 0, y: 0.3, z: 3.5 },
            scale: 0.7
        });

        // Scroll animations
        new ScrollAnimations();
        
        // Mobile menu
        new MobileMenu();
        
        // Magnetic effect
        new MagneticEffect();
        
        // Smooth scroll
        new SmoothScroll();
        
        // Particle background (disabled on mobile)
        if (!isMobile) {
            new ParticleBackground();
        }

        // Trigger hero animations
        setTimeout(() => {
            document.querySelectorAll('#hero .reveal').forEach((el, i) => {
                setTimeout(() => el.classList.add('active'), i * 100);
            });
        }, 500);
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
