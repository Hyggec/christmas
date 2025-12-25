import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
// @ts-ignore - types might be missing in some environments
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
// @ts-ignore
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
// @ts-ignore
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
// @ts-ignore
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { APP_CONFIG, LOCAL_PHOTOS, LOCAL_MUSIC } from '../constants';

// --- Particle Class Definition ---
class Particle {
    mesh: THREE.Object3D;
    type: string;
    isDust: boolean;
    posTree: THREE.Vector3;
    posScatter: THREE.Vector3;
    baseScale: number;
    spinSpeed: THREE.Vector3;
    photoId: string | null;

    constructor(m: THREE.Object3D, t: string, d = false) {
        this.mesh = m;
        this.type = t;
        this.isDust = d;
        this.posTree = new THREE.Vector3();
        this.posScatter = new THREE.Vector3();
        this.baseScale = m.scale.x;
        this.photoId = null;

        const s = (t === 'PHOTO') ? 0.3 : 2.0;
        this.spinSpeed = new THREE.Vector3(
            (Math.random() - 0.5) * s,
            (Math.random() - 0.5) * s,
            (Math.random() - 0.5) * s
        );
        this.calcPos();
    }

    calcPos() {
        // Tree Shape
        const h = APP_CONFIG.particles.treeHeight;
        let t = Math.pow(Math.random(), 0.8);
        const y = (t * h) - (h / 2);
        let rm = Math.max(0.5, APP_CONFIG.particles.treeRadius * (1.0 - t));
        const a = t * 50 * Math.PI + Math.random() * Math.PI;
        const r = rm * (0.8 + Math.random() * 0.4);
        this.posTree.set(Math.cos(a) * r, y, Math.sin(a) * r);

        // Scatter Shape (Nebula)
        let rs = this.isDust ? (12 + Math.random() * 20) : (8 + Math.random() * 12);
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        this.posScatter.set(
            rs * Math.sin(ph) * Math.cos(th),
            rs * Math.sin(ph) * Math.sin(th),
            rs * Math.cos(ph)
        );
    }

    update(dt: number, mode: string, ft: THREE.Object3D | null, camera: THREE.Camera, groupMatrix: THREE.Matrix4, focusType: number, elapsedTime: number) {
        let tg = this.posTree;

        if (mode === 'SCATTER') {
            tg = this.posScatter;
        } else if (mode === 'FOCUS') {
            if (this.mesh === ft) {
                // Determine focus position relative to camera but in world space logic converted to local
                // Simplified for React: Hardcoded "Screen" positions
                let off = new THREE.Vector3(0, 1, 38);
                if (focusType === 1) off.set(-4, 2, 35);
                else if (focusType === 2) off.set(3, 0, 32);
                else if (focusType === 3) off.set(0, -2.5, 30);

                // Inverse transformation to account for group rotation
                const im = new THREE.Matrix4().copy(groupMatrix).invert();
                tg = off.applyMatrix4(im);
            } else {
                tg = this.posScatter;
            }
        }

        const ls = (mode === 'FOCUS' && this.mesh === ft) ? 8.0 : 4.0;
        this.mesh.position.lerp(tg, ls * dt);

        if (mode === 'SCATTER') {
            this.mesh.rotation.x += this.spinSpeed.x * dt;
            this.mesh.rotation.y += this.spinSpeed.y * dt;
            this.mesh.rotation.z += this.spinSpeed.z * dt;
        } else if (mode === 'TREE') {
            this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, dt);
            this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, 0, dt);
            this.mesh.rotation.y += 0.5 * dt;
        }

        if (mode === 'FOCUS' && this.mesh === ft) {
            this.mesh.lookAt(camera.position);
            if (focusType === 1) this.mesh.rotateZ(0.38);
            if (focusType === 2) this.mesh.rotateZ(-0.15);
            if (focusType === 3) this.mesh.rotateX(-0.4);
        }

        let s = this.baseScale;
        if (this.isDust) {
            s = this.baseScale * (0.8 + 0.4 * Math.sin(elapsedTime * 4 + this.mesh.id));
            if (mode === 'TREE') s = 0;
        } else if (mode === 'SCATTER' && this.type === 'PHOTO') {
            s = this.baseScale * 2.5;
        } else if (mode === 'FOCUS') {
            if (this.mesh === ft) {
                if (focusType === 2) s = 3.5;
                else if (focusType === 3) s = 4.8;
                else s = 3.0;
            } else {
                s = this.baseScale * 0.8;
            }
        }
        this.mesh.scale.lerp(new THREE.Vector3(s, s, s), 6 * dt);
    }
}

// --- Main Component ---
interface ExperienceProps {
    setIsLoaded: (val: boolean) => void;
    setMusicPlayingState: (val: boolean) => void;
    musicTrigger: number; // Increment to toggle play/pause
    replayTrigger: number;
    cameraVisible: boolean;
}

export const Experience: React.FC<ExperienceProps> = ({ setIsLoaded, setMusicPlayingState, musicTrigger, replayTrigger, cameraVisible }) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Game State stored in Ref to avoid re-renders
    const stateRef = useRef({
        mode: 'TREE', // TREE, SCATTER, FOCUS
        focusTarget: null as THREE.Object3D | null,
        focusType: 0,
        hand: { detected: false, x: 0, y: 0 },
        rotation: { x: 0, y: 0 },
        manualRotate: { x: 0, y: 0 }
    });

    useEffect(() => {
        // --- Init Audio ---
        const audio = new Audio(LOCAL_MUSIC);
        audio.loop = true;
        audio.volume = 0.5;
        audioRef.current = audio;
        const unlockAudio = () => {
            if (audioRef.current) {
                audioRef.current.play().then(() => {
                    console.log("用户交互检测成功，音乐开始播放");
                    setMusicPlayingState(true); // 通知 React 状态已播放
                }).catch(e => {
                    console.log("依然无法播放，等待下一次点击");
                });
            }
            // 移除监听器，确保只触发一次
            window.removeEventListener('click', unlockAudio);
            window.removeEventListener('keydown', unlockAudio);
        };

        // 监听点击和按键
        window.addEventListener('click', unlockAudio);
        window.addEventListener('keydown', unlockAudio);

        // --- Init Three.js ---
        const width = window.innerWidth;
        const height = window.innerHeight;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(APP_CONFIG.colors.bg);
        scene.fog = new THREE.FogExp2(APP_CONFIG.colors.bg, 0.01);

        const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
        camera.position.set(0, 2, APP_CONFIG.camera.z);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ReinhardToneMapping;
        renderer.toneMappingExposure = 2.2;

        if (mountRef.current) {
            mountRef.current.appendChild(renderer.domElement);
        }

        // Post Processing
        const renderPass = new RenderPass(scene, camera);
        const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 1.5, 0.4, 0.85);
        bloomPass.threshold = 0.7;
        bloomPass.strength = 0.45;
        bloomPass.radius = 0.4;

        const composer = new EffectComposer(renderer);
        composer.addPass(renderPass);
        composer.addPass(bloomPass);

        // Environment
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

        // Grouping
        const mainGroup = new THREE.Group();
        scene.add(mainGroup);
        const photoMeshGroup = new THREE.Group();

        // Particles
        const particleSystem: Particle[] = [];

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffaa00, 2, 20);
        pointLight.position.set(0, 5, 0);
        mainGroup.add(pointLight);

        const spotLight1 = new THREE.SpotLight(0xffcc66, 1200);
        spotLight1.position.set(30, 40, 40);
        spotLight1.angle = 0.5;
        spotLight1.penumbra = 0.5;
        scene.add(spotLight1);

        const spotLight2 = new THREE.SpotLight(0x6688ff, 600);
        spotLight2.position.set(-30, 20, -30);
        scene.add(spotLight2);

        const dirLight = new THREE.DirectionalLight(0xffeebb, 0.8);
        dirLight.position.set(0, 0, 50);
        scene.add(dirLight);

        // Texture Generation (Candy Cane)
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 128, 128);
            ctx.fillStyle = '#880000';
            ctx.beginPath();
            for (let i = -128; i < 256; i += 32) {
                ctx.moveTo(i, 0);
                ctx.lineTo(i + 32, 128);
                ctx.lineTo(i + 16, 128);
                ctx.lineTo(i - 16, 0);
            }
            ctx.fill();
        }
        const caneTexture = new THREE.CanvasTexture(canvas);
        caneTexture.wrapS = caneTexture.wrapT = THREE.RepeatWrapping;
        caneTexture.repeat.set(3, 3);
        caneTexture.colorSpace = THREE.SRGBColorSpace;

        // Create Particles
        const createParticles = () => {
            const sg = new THREE.SphereGeometry(0.5, 32, 32);
            const bg = new THREE.BoxGeometry(0.55, 0.55, 0.55);
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, -0.5, 0),
                new THREE.Vector3(0, 0.3, 0),
                new THREE.Vector3(0.1, 0.5, 0),
                new THREE.Vector3(0.3, 0.4, 0)
            ]);
            const cg = new THREE.TubeGeometry(curve, 16, 0.08, 8, false);

            const gm = new THREE.MeshStandardMaterial({ color: APP_CONFIG.colors.champagneGold, metalness: 1, roughness: 0.1, envMapIntensity: 2, emissive: 0x443300, emissiveIntensity: 0.3 });
            const grm = new THREE.MeshStandardMaterial({ color: APP_CONFIG.colors.deepGreen, metalness: 0.2, roughness: 0.8, emissive: 0x002200, emissiveIntensity: 0.2 });
            const rm = new THREE.MeshPhysicalMaterial({ color: APP_CONFIG.colors.accentRed, metalness: 0.3, roughness: 0.2, clearcoat: 1, emissive: 0x330000 });
            const cm = new THREE.MeshStandardMaterial({ map: caneTexture, roughness: 0.4 });

            for (let i = 0; i < APP_CONFIG.particles.count; i++) {
                const r = Math.random();
                let m, t;
                if (r < 0.4) { m = new THREE.Mesh(bg, grm); t = 'BOX'; }
                else if (r < 0.7) { m = new THREE.Mesh(bg, gm); t = 'GOLD_BOX'; }
                else if (r < 0.92) { m = new THREE.Mesh(sg, gm); t = 'GOLD_SPHERE'; }
                else if (r < 0.97) { m = new THREE.Mesh(sg, rm); t = 'RED'; }
                else { m = new THREE.Mesh(cg, cm); t = 'CANE'; }

                const s = 0.4 + Math.random() * 0.5;
                m.scale.set(s, s, s);
                m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
                mainGroup.add(m);
                particleSystem.push(new Particle(m, t, false));
            }

            // Star on Top
            const st = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), new THREE.MeshStandardMaterial({ color: 0xffdd88, emissive: 0xffaa00, emissiveIntensity: 1, metalness: 1, roughness: 0 }));
            st.position.set(0, APP_CONFIG.particles.treeHeight / 2 + 1.2, 0);
            mainGroup.add(st);
            mainGroup.add(photoMeshGroup);
        };

        // Create Dust
        const createDust = () => {
            const g = new THREE.TetrahedronGeometry(0.08, 0);
            const m = new THREE.MeshBasicMaterial({ color: 0xffeebb, transparent: true, opacity: 0.8 });
            for (let i = 0; i < APP_CONFIG.particles.dustCount; i++) {
                const ms = new THREE.Mesh(g, m);
                ms.scale.setScalar(0.5 + Math.random());
                mainGroup.add(ms);
                particleSystem.push(new Particle(ms, 'DUST', true));
            }
        };

        // Create Photos
        const createPhotos = () => {
            LOCAL_PHOTOS.forEach((url, index) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.src = url;
                img.onload = () => {
                    const texture = new THREE.Texture(img);
                    texture.colorSpace = THREE.SRGBColorSpace;
                    texture.needsUpdate = true;

                    const aspect = img.width / img.height;
                    let w = 1.2, h = 1.2;
                    if (aspect > 1) h = w / aspect;
                    else w = h * aspect;

                    const fg = new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.05);
                    const fm = new THREE.MeshStandardMaterial({ color: 0xc5a059, metalness: 0.6, roughness: 0.5, envMapIntensity: 0.5 });
                    const f = new THREE.Mesh(fg, fm);

                    const pg = new THREE.PlaneGeometry(w, h);
                    const pm = new THREE.MeshBasicMaterial({ map: texture });
                    const p = new THREE.Mesh(pg, pm);
                    p.position.z = 0.04;

                    const g = new THREE.Group();
                    g.add(f);
                    g.add(p);
                    const s = 0.8;
                    g.scale.set(s, s, s);
                    photoMeshGroup.add(g);

                    const pt = new Particle(g, 'PHOTO', false);
                    pt.photoId = `local_${index}`;
                    particleSystem.push(pt);
                };
            });
        };

        // Create Snow
        let snowInstancedMesh: THREE.InstancedMesh;
        let snowDummy = new THREE.Object3D();
        let snowData: { vy: number, rx: number, ry: number, rz: number }[] = [];

        const createSnow = () => {
            const g = new THREE.IcosahedronGeometry(APP_CONFIG.snow.sizeBase, 0);
            const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.15, transmission: 0.9, thickness: 0.5, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.1, ior: 1.33 });
            snowInstancedMesh = new THREE.InstancedMesh(g, m, APP_CONFIG.snow.count);
            snowInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

            for (let i = 0; i < APP_CONFIG.snow.count; i++) {
                snowDummy.position.set((Math.random() - 0.5) * APP_CONFIG.snow.range, Math.random() * APP_CONFIG.snow.range, (Math.random() - 0.5) * APP_CONFIG.snow.range);
                snowDummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                const s = 0.5 + Math.random() * APP_CONFIG.snow.sizeVar;
                snowDummy.scale.set(s, s, s);
                snowDummy.updateMatrix();
                snowInstancedMesh.setMatrixAt(i, snowDummy.matrix);
                snowData.push({ vy: (Math.random() * 0.5 + 0.8), rx: (Math.random() - 0.5) * 2, ry: (Math.random() - 0.5) * 2, rz: (Math.random() - 0.5) * 2 });
            }
            scene.add(snowInstancedMesh);
        }

        // --- Initialize ---
        createParticles();
        createDust();
        createPhotos();
        createSnow();

        // --- MediaPipe Logic ---
        let handLandmarker: HandLandmarker | undefined;
        let videoElement: HTMLVideoElement | null = document.getElementById('webcam-video') as HTMLVideoElement;

        const initMediaPipe = async () => {
            try {
                const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm");
                handLandmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numHands: 1
                });

                // Get Camera
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    if (videoElement) {
                        videoElement.srcObject = stream;
                        videoElement.onloadedmetadata = () => {
                            videoElement?.play();
                            predictWebcam();
                        };
                    }
                }
            } catch (e) {
                console.warn("MediaPipe init failed", e);
            }
        };

        let lastVideoTime = -1;
        const predictWebcam = () => {
            if (videoElement && handLandmarker && videoElement.currentTime !== lastVideoTime) {
                lastVideoTime = videoElement.currentTime;
                // Draw to canvas for preview
                const canvas = document.getElementById('webcam-canvas') as HTMLCanvasElement;
                if (canvas && videoElement.readyState >= 2) {
                    const ctx = canvas.getContext('2d');
                    ctx?.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
                }

                const results = handLandmarker.detectForVideo(videoElement, performance.now());

                // Update Webcam status dot
                const camStatus = document.getElementById('cam-status');
                if (results.landmarks.length > 0) {
                    camStatus?.classList.add('bg-green-500', 'shadow-green-500');
                    camStatus?.classList.remove('bg-red-900', 'shadow-red-900');

                    // Process Gesture
                    const lm = results.landmarks[0];
                    stateRef.current.hand.detected = true;
                    stateRef.current.hand.x = (lm[9].x - 0.5) * 2;
                    stateRef.current.hand.y = (lm[9].y - 0.5) * 2;

                    const thumb = lm[4];
                    const index = lm[8];
                    const wrist = lm[0];
                    const middle = lm[12];

                    const pinchDist = Math.hypot(thumb.x - index.x, thumb.y - index.y);
                    const openDist = Math.hypot(middle.x - wrist.x, middle.y - wrist.y);

                    if (stateRef.current.mode === 'FOCUS') {
                        if (pinchDist > 0.1) stateRef.current.mode = 'SCATTER';
                    } else {
                        if (pinchDist < 0.05) triggerPhotoGrab();
                        else if (openDist > 0.4) stateRef.current.mode = 'SCATTER';
                        else if (openDist < 0.2) stateRef.current.mode = 'TREE';
                    }
                } else {
                    stateRef.current.hand.detected = false;
                    camStatus?.classList.remove('bg-green-500', 'shadow-green-500');
                    camStatus?.classList.add('bg-red-900', 'shadow-red-900');
                }
            }
            requestAnimationFrame(predictWebcam);
        };

        // Start MediaPipe
        initMediaPipe();

        // --- Logic Functions ---
        const triggerPhotoGrab = () => {
            let closestPhoto: THREE.Object3D | null = null;
            let minDist = Infinity;
            stateRef.current.focusType = Math.floor(Math.random() * 4);

            particleSystem.filter(p => p.type === 'PHOTO').forEach(p => {
                p.mesh.updateMatrixWorld();
                const pos = new THREE.Vector3();
                p.mesh.getWorldPosition(pos);
                const sp = pos.project(camera);
                const d = Math.hypot(sp.x, sp.y);

                if (sp.z < 1 && d < APP_CONFIG.interaction.grabRadius) {
                    if (d < minDist) {
                        minDist = d;
                        closestPhoto = p.mesh;
                    }
                }
            });

            if (closestPhoto) {
                stateRef.current.mode = 'FOCUS';
                stateRef.current.focusTarget = closestPhoto;
            } else {
                stateRef.current.mode = 'SCATTER';
            }
        };

        // --- Event Listeners ---
        const onWindowResize = () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            composer.setSize(window.innerWidth, window.innerHeight);
        };

        const onKeyDown = (e: KeyboardEvent) => {
            const code = e.code;
            const k = e.key.toLowerCase();

            if (code === 'Space') { e.preventDefault(); stateRef.current.mode = 'TREE'; }
            if (k === 'z') stateRef.current.mode = 'SCATTER';
            if (k === 'x') triggerPhotoGrab();

            if (code === 'ArrowUp') stateRef.current.manualRotate.x = -1;
            if (code === 'ArrowDown') stateRef.current.manualRotate.x = 1;
            if (code === 'ArrowLeft') stateRef.current.manualRotate.y = -1;
            if (code === 'ArrowRight') stateRef.current.manualRotate.y = 1;
        };

        const onKeyUp = (e: KeyboardEvent) => {
            const code = e.code;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
                stateRef.current.manualRotate = { x: 0, y: 0 };
            }
        };

        window.addEventListener('resize', onWindowResize);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        // --- Animation Loop ---
        const clock = new THREE.Clock();

        const animate = () => {
            const dt = clock.getDelta();
            const et = clock.getElapsedTime();

            // Snow Animation
            if (snowInstancedMesh) {
                if (stateRef.current.mode === 'TREE') {
                    snowInstancedMesh.visible = true;
                    for (let i = 0; i < APP_CONFIG.snow.count; i++) {
                        snowInstancedMesh.getMatrixAt(i, snowDummy.matrix);
                        snowDummy.matrix.decompose(snowDummy.position, snowDummy.quaternion, snowDummy.scale);
                        const d = snowData[i];

                        snowDummy.position.y -= d.vy * APP_CONFIG.snow.speed * dt;
                        snowDummy.position.x += Math.sin(et * 0.5 + i) * 2.5 * dt;
                        snowDummy.position.z += Math.cos(et * 0.3 + i) * 1.5 * dt;

                        snowDummy.rotation.x += d.rx * dt;
                        snowDummy.rotation.y += d.ry * dt;
                        snowDummy.rotation.z += d.rz * dt;

                        if (snowDummy.position.y < -25) {
                            snowDummy.position.y = 40;
                            snowDummy.position.x = (Math.random() - 0.5) * APP_CONFIG.snow.range;
                            snowDummy.position.z = (Math.random() - 0.5) * APP_CONFIG.snow.range;
                        }
                        snowDummy.updateMatrix();
                        snowInstancedMesh.setMatrixAt(i, snowDummy.matrix);
                    }
                    snowInstancedMesh.instanceMatrix.needsUpdate = true;
                } else {
                    snowInstancedMesh.visible = false;
                }
            }

            // Rotation Logic
            const mr = stateRef.current.manualRotate;
            if (mr.x !== 0 || mr.y !== 0) {
                const s = APP_CONFIG.interaction.rotationSpeed * 2.0;
                stateRef.current.rotation.x += mr.x * s * dt;
                stateRef.current.rotation.y += mr.y * s * dt;
            } else if (stateRef.current.mode === 'SCATTER' && stateRef.current.hand.detected) {
                const th = 0.3;
                const s = APP_CONFIG.interaction.rotationSpeed;
                const hx = stateRef.current.hand.x;
                const hy = stateRef.current.hand.y;

                if (hx > th) stateRef.current.rotation.y -= s * dt * (hx - th);
                else if (hx < -th) stateRef.current.rotation.y -= s * dt * (hx + th);

                if (hy < -th) stateRef.current.rotation.x += s * dt * (-hy - th);
                else if (hy > th) stateRef.current.rotation.x -= s * dt * (hy - th);
            } else {
                if (stateRef.current.mode === 'TREE') {
                    stateRef.current.rotation.y += 0.3 * dt;
                    stateRef.current.rotation.x += (0 - stateRef.current.rotation.x) * 2.0 * dt;
                } else {
                    stateRef.current.rotation.y += 0.1 * dt;
                }
            }

            mainGroup.rotation.y = stateRef.current.rotation.y;
            mainGroup.rotation.x = stateRef.current.rotation.x;

            // Particle Updates
            particleSystem.forEach(p => p.update(dt, stateRef.current.mode, stateRef.current.focusTarget, camera, mainGroup.matrixWorld, stateRef.current.focusType, et));

            composer.render();
            requestAnimationFrame(animate);
        };

        animate();
        setIsLoaded(true);

        return () => {
            // Cleanup
            window.removeEventListener('resize', onWindowResize);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            if (audioRef.current) audioRef.current.pause();
            if (mountRef.current) mountRef.current.innerHTML = '';
            // We don't strictly stop the loop here for simplicity in this port, 
            // but strictly speaking we should cancelAnimationFrame.
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once on mount

    // --- React State Reactions (Music / Camera) ---
    useEffect(() => {
        if (musicTrigger > 0 && audioRef.current) {
            if (audioRef.current.paused) {
                audioRef.current.play();
                setMusicPlayingState(true);
            } else {
                audioRef.current.pause();
                setMusicPlayingState(false);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [musicTrigger]);

    useEffect(() => {
        if (replayTrigger > 0 && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
            setMusicPlayingState(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [replayTrigger]);


    return <div ref={mountRef} className="absolute top-0 left-0 w-full h-full z-[1]" />;
};