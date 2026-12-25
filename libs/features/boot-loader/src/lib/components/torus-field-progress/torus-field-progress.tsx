import {
  forwardRef,
  useRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  memo,
  useState,
  useCallback,
  type ForwardedRef,
} from 'react';
import { Box, capitalize, Typography } from '@mui/material';
import { gsap } from 'gsap';
import * as THREE from 'three';

import {
  convertToThreeColor,
  createColorVariations,
  getDefaultColors,
} from '../utils';
import {
  ColorScheme,
  MouseInteraction,
  Particle3JS,
  SceneElements,
} from './types';

interface TorusFieldProgressProps {
  progress?: number; // 0-100
  colors?: ColorScheme;
  progressMessage?: string;
  hideText?: boolean;
  clickToBoost?: boolean;
}

interface EntryAnimationConfig {
  startTime: number;
  duration: number;
  phases: {
    energyBeam: AnimationPhase;
    torusRings: AnimationPhase;
    verticalLines: AnimationPhase;
    particles: AnimationPhase;
  };
}
interface AnimationPhase {
  start: number;
  duration: number;
}

/** GSAP-tweened values the render loop reads while a page transition plays. */
interface TransitionState {
  active: boolean;
  /** 0 → orbit view, 1 → looking down the ring axis. */
  tunnel: number;
  /** Camera roll around the tunnel axis, radians. */
  spin: number;
  /** 0–1 fraction of lock rings engaged, outermost first. */
  lock: number;
  /** Transient bump on the ring currently acquiring, or on locked rings at the end. */
  pulse: number;
  /** 0 → at the tunnel mouth, 1 → through the far ring. */
  jump: number;
}

export interface TorusLockCountdownOptions {
  /** Seconds per beat. */
  interval?: number;
  /** Called on each beat with the remaining count (n…1), then 0 on lock. */
  onTick?: (remaining: number) => void;
}

export interface TorusFieldTransitionHandle {
  /**
   * The field's background as hex. Once a transition starts the canvas clears
   * to transparent, so whatever sits behind it should be painted this color.
   */
  getBackdropColor(): string | null;
  /** Takes the translucent idle backdrop to fully opaque. */
  playBackdrop(duration?: number): gsap.core.Timeline;
  /** Turns the field into a tunnel viewed down its axis. */
  playTunnel(duration?: number): gsap.core.Timeline;
  /** Acquires and locks one outer ring per countdown beat. */
  playLockCountdown(
    count?: number,
    options?: TorusLockCountdownOptions
  ): gsap.core.Timeline;
  /** Pushes the camera through the ring center. */
  playJump(duration?: number): gsap.core.Timeline;
  /** Jumps straight to the end of the tunnel and lock phases. */
  settleTunnel(): void;
  /**
   * Moves the live canvas into `container` (sized by that element) so it can
   * escape clipped layouts; pass null to move it back.
   */
  portalTo(container: HTMLElement | null): HTMLCanvasElement | null;
  /** Returns the field to its idle interactive state. */
  resetTransition(): void;
}

/** The idle panel lets the boot panel behind it show through. */
const IDLE_BACKDROP_ALPHA = 0.5;

const TUNNEL_SPREAD = 5;
const TUNNEL_TOP_Y = 22;
const TUNNEL_DEPTH = 46;
/** Skip the outermost ring; it sits mostly off-screen in the tunnel. */
const LOCK_RING_SKIP = 1;
/** Next rings inward; one pulses and unfades on each countdown beat. */
const LOCK_RING_COUNT = 3;
const LOCK_RING_FADED = 0.08;
const LOCK_RING_LIT = 0.95;
const BASE_CAMERA_FOV = 75;
const JUMP_FOV = 125;

const TorusFieldProgressInner = (
  {
    progress: initialProgress = 0, // 0-100
    progressMessage,
    colors = {},
    hideText = false,
    clickToBoost = false,
  }: TorusFieldProgressProps,
  ref: ForwardedRef<TorusFieldTransitionHandle>
) => {
  const [progress, setProgress] = useState(initialProgress);
  const [mouseDistance, setMouseDistance] = useState(0);
  const [clickIntensity, setClickIntensity] = useState(0);
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene>(null);
  const rendererRef = useRef<THREE.WebGLRenderer>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const torusRingsRef = useRef<SceneElements[]>([]);
  const particlesRef = useRef<Particle3JS[]>([]);
  const energyBeamRef = useRef<THREE.Group>(null);
  const animationRef = useRef<number>(null);

  const transitionRef = useRef<TransitionState>({
    active: false,
    tunnel: 0,
    spin: 0,
    lock: 0,
    pulse: 0,
    jump: 0,
  });
  const transitionTweensRef = useRef<gsap.core.Animation[]>([]);
  /** 0 → translucent idle backdrop, 1 → opaque for the page transition. */
  const backdropRef = useRef({ level: 0 });
  const backgroundRef = useRef<THREE.Color>(new THREE.Color());
  const applyClearRef = useRef<() => void>(() => undefined);
  const resizeTargetRef = useRef<HTMLElement | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const handleResizeRef = useRef<() => void>(() => undefined);

  const [isAnimatingEntry, setIsAnimatingEntry] = useState(true);
  const entryAnimationRef = useRef<EntryAnimationConfig>({
    startTime: 0,
    duration: 3000, // 3 seconds total
    phases: {
      energyBeam: { start: 0, duration: 800 },
      torusRings: { start: 300, duration: 1200 },
      verticalLines: { start: 600, duration: 1000 },
      particles: { start: 1000, duration: 1500 },
    },
  });

  // Calculate entry animation progress
  const getEntryAnimationProgress = (
    phase: keyof EntryAnimationConfig['phases'],
    currentTime: number
  ) => {
    const { start, duration } = entryAnimationRef.current.phases[phase];
    const elapsed = currentTime - start;

    if (elapsed <= 0) return 0;
    if (elapsed >= duration) return 1;

    // Smooth easing function
    const t = elapsed / duration;
    return t * t * (3 - 2 * t); // Smoothstep
  };

  // Mouse interaction state
  const mouseRef = useRef<MouseInteraction>({
    normalized: new THREE.Vector2(0, 0),
    world3D: new THREE.Vector3(0, 0, 0),
    isDown: false,
    clickIntensity: 0,
    distanceFromCenter: 0,
  });

  // Raycaster for 3D mouse projection
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mousePlaneRef = useRef<THREE.Plane>(
    new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  );

  // Determine theme mode and merge with defaults
  const themeMode = colors.themeMode || 'dark';
  const defaultColors = getDefaultColors(themeMode);

  // Convert all colors to THREE.Color instances and create variations
  const processedColors = useMemo(() => {
    const merged = { ...defaultColors, ...colors };
    return {
      background: convertToThreeColor(merged.backgroundColor!),
      beam: createColorVariations(
        convertToThreeColor(merged.beamColor!),
        themeMode
      ),
      torus: createColorVariations(
        convertToThreeColor(merged.torusColor!),
        themeMode
      ),
      particle: createColorVariations(
        convertToThreeColor(merged.particleColor!),
        themeMode
      ),
      verticalLine: createColorVariations(
        convertToThreeColor(merged.verticalLineColor!),
        themeMode
      ),
      themeMode,
    };
  }, [colors, themeMode, defaultColors]);

  // Convert 0-100 to 0-1
  const normalizedProgress = Math.max(0, Math.min(100, progress)) / 100;

  const freezeMouse = () => {
    const mouse = mouseRef.current;
    mouse.normalized.set(0, 0);
    mouse.world3D.set(0, 0, 0);
    mouse.isDown = false;
    mouse.clickIntensity = 0;
    mouse.distanceFromCenter = 0;
  };

  const trackTween = <T extends gsap.core.Animation>(tween: T): T => {
    transitionTweensRef.current.push(tween);
    return tween;
  };

  backgroundRef.current = processedColors.background;
  applyClearRef.current = () => {
    const { level } = backdropRef.current;
    rendererRef.current?.setClearColor(
      backgroundRef.current,
      transitionRef.current.active
        ? 0
        : IDLE_BACKDROP_ALPHA + (1 - IDLE_BACKDROP_ALPHA) * level
    );
  };

  const beginTransition = () => {
    const state = transitionRef.current;
    if (state.active) return state;
    state.active = true;
    freezeMouse();
    applyClearRef.current();
    return state;
  };

  useImperativeHandle(
    ref,
    () => ({
      getBackdropColor() {
        return `#${backgroundRef.current.getHexString()}`;
      },
      playBackdrop(duration = 0.8) {
        return trackTween(
          gsap.timeline().to(backdropRef.current, {
            level: 1,
            duration,
            ease: 'power2.inOut',
            onUpdate: () => applyClearRef.current(),
          })
        );
      },
      // Timelines are built up front and sequenced by the caller, so the field
      // only switches into transition mode once one of them actually starts.
      playTunnel(duration = 1.4) {
        const state = transitionRef.current;
        return trackTween(
          gsap
            .timeline({ onStart: beginTransition })
            .to(state, { tunnel: 1, duration, ease: 'power2.inOut' })
            .to(
              state,
              { spin: Math.PI * 0.75, duration, ease: 'sine.inOut' },
              '<'
            )
        );
      },
      playLockCountdown(count = LOCK_RING_COUNT, options = {}) {
        const state = transitionRef.current;
        const interval = options.interval ?? 0.45;
        const tl = gsap.timeline({ onStart: beginTransition });
        for (let beat = 0; beat < count; beat++) {
          const remaining = count - beat;
          // Only this ring pulses; the pulse unfades it and leaves it lit.
          tl.call(() => options.onTick?.(remaining))
            .to(state, {
              pulse: 1,
              duration: interval * 0.45,
              ease: 'power2.out',
            })
            .call(() => {
              state.lock = (beat + 1) / count;
              state.pulse = 0;
            })
            .to(state, {
              pulse: 0,
              duration: interval * 0.55,
              ease: 'none',
            });
        }
        tl.call(() => options.onTick?.(0));
        return trackTween(tl);
      },
      playJump(duration = 0.7) {
        const state = transitionRef.current;
        return trackTween(
          gsap
            .timeline({ onStart: beginTransition })
            .to(state, { jump: 1, duration, ease: 'power3.in' })
        );
      },
      settleTunnel() {
        const state = beginTransition();
        Object.assign(state, { tunnel: 1, spin: Math.PI * 0.75, lock: 1 });
      },
      portalTo(container) {
        const canvas = rendererRef.current?.domElement ?? null;
        const target = container ?? mountRef.current;
        if (!canvas || !target) return canvas;
        target.appendChild(canvas);
        resizeTargetRef.current = target;
        resizeObserverRef.current?.disconnect();
        resizeObserverRef.current?.observe(target);
        handleResizeRef.current();
        return canvas;
      },
      resetTransition() {
        transitionTweensRef.current.forEach((tween) => tween.kill());
        transitionTweensRef.current = [];
        Object.assign(transitionRef.current, {
          active: false,
          tunnel: 0,
          spin: 0,
          lock: 0,
          pulse: 0,
          jump: 0,
        });
        backdropRef.current.level = 0;
        applyClearRef.current();
        torusRingsRef.current.forEach((element) => {
          if (element.userData.type === 'verticalLine') {
            element.scale.set(1, 1, 1);
          }
        });
        particlesRef.current.forEach((particles) =>
          particles.scale.set(1, 1, 1)
        );
      },
    }),
    []
  );

  useEffect(
    () => () => {
      transitionTweensRef.current.forEach((tween) => tween.kill());
    },
    []
  );

  // Mouse event handlers
  const handleMouseMove = useCallback((event: MouseEvent) => {
    if (!mountRef.current || transitionRef.current.active) return;

    const rect = mountRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    mouseRef.current.normalized.set(x, y);
    mouseRef.current.distanceFromCenter = Math.min(
      1,
      mouseRef.current.normalized.length()
    );

    // Project mouse to 3D world space
    if (cameraRef.current) {
      raycasterRef.current.setFromCamera(
        mouseRef.current.normalized,
        cameraRef.current
      );
      const intersection = new THREE.Vector3();
      raycasterRef.current.ray.intersectPlane(
        mousePlaneRef.current,
        intersection
      );
      mouseRef.current.world3D.copy(intersection);
    }
  }, []);

  const clickBoostValue = 2;

  const handleMouseDown = useCallback(() => {
    // Background/decorative mode should not capture interaction.
    if (hideText || transitionRef.current.active) return;

    mouseRef.current.isDown = true;
    mouseRef.current.clickIntensity = 1.0;

    // Optional progress bump — independent of the visual click pulse.
    if (clickToBoost) {
      setProgress((prev) => Math.min(100, prev + clickBoostValue));
    }
  }, [clickToBoost, hideText]);

  const handleMouseUp = useCallback(() => {
    mouseRef.current.isDown = false;
  }, []);

  // Update progress when initialProgress prop changes
  useEffect(() => {
    setProgress(initialProgress);
  }, [initialProgress]);

  useEffect(
    () => {
      if (!mountRef.current) return;

      // Clear previous content
      if (mountRef.current) {
        mountRef.current.innerHTML = '';
      }

      // Scene setup
      const scene = new THREE.Scene();
      scene.background = processedColors.background.clone();
      scene.fog = new THREE.Fog(processedColors.background, 10, 50);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        75,
        mountRef.current.clientWidth / mountRef.current.clientHeight,
        0.1,
        1000
      );
      cameraRef.current = camera;

      // alpha lets the transition clear to transparent so a backdrop can show through.
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });
      renderer.setSize(
        mountRef.current.clientWidth,
        mountRef.current.clientHeight
      );
      rendererRef.current = renderer;
      applyClearRef.current();
      mountRef.current.appendChild(renderer.domElement);

      // Add mouse event listeners
      const canvas = renderer.domElement;
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mousedown', handleMouseDown);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mouseleave', handleMouseUp);

      // Clear arrays
      torusRingsRef.current = [];
      particlesRef.current = [];

      // Lighting - adjusted based on theme mode
      const isLight = themeMode === 'light';
      const ambientIntensity = isLight ? 0.4 : 0.2;
      const pointLightIntensity = isLight ? 1.5 : 2;

      const ambientLight = new THREE.AmbientLight(
        processedColors.torus.dim.getHex(),
        ambientIntensity
      );
      scene.add(ambientLight);

      const pointLight1 = new THREE.PointLight(
        processedColors.torus.base.getHex(),
        pointLightIntensity,
        100
      );
      pointLight1.position.set(0, 15, 0);
      scene.add(pointLight1);

      const pointLight2 = new THREE.PointLight(
        processedColors.beam.base.getHex(),
        pointLightIntensity * 0.5,
        50
      );
      pointLight2.position.set(0, -15, 0);
      scene.add(pointLight2);

      // Create torus field structure
      const createTorusField = () => {
        // Main torus rings (horizontal)
        const ringCount = 12;
        for (let i = 0; i < ringCount; i++) {
          const radius = 3 + i * 0.8;
          const tubeRadius = 0.075;

          const torusGeometry = new THREE.TorusGeometry(
            radius,
            tubeRadius,
            8,
            64
          );

          // Adjust base opacity based on theme
          const baseOpacity = isLight ? 0.4 - i * 0.02 : 0.6 - i * 0.03;

          const torusMaterial = new THREE.MeshBasicMaterial({
            color: processedColors.torus.base.clone(),
            transparent: true,
            opacity: baseOpacity,
            wireframe: false,
          });

          const torus = new THREE.Mesh(torusGeometry, torusMaterial);
          torus.rotation.x = Math.PI / 2;
          torus.position.y = (i - ringCount / 2) * 0.5;

          torus.userData = {
            originalY: torus.position.y,
            originalScale: new THREE.Vector3(1, 1, 1),
            index: i,
            radius: radius,
            baseOpacity,
            type: 'torus',
            baseColor: processedColors.torus.base.clone(),
            brightColor: processedColors.torus.bright.clone(),
            dimColor: processedColors.torus.dim.clone(),
          };

          scene.add(torus);
          torusRingsRef.current.push(torus);
        }

        // Vertical connecting lines with more segments for warping
        const verticalLineCount = 32;
        for (let i = 0; i < verticalLineCount; i++) {
          const angle = (i / verticalLineCount) * Math.PI * 2;
          const radius = 8;

          const points = [];
          const segmentCount = 40; // More segments for smoother warping
          for (let j = 0; j < segmentCount; j++) {
            const y = (j / (segmentCount - 1) - 0.5) * 12;
            const currentRadius = radius * (1 - Math.abs(y) * 0.02);
            points.push(
              new THREE.Vector3(
                Math.cos(angle) * currentRadius,
                y,
                Math.sin(angle) * currentRadius
              )
            );
          }

          const curve = new THREE.CatmullRomCurve3(points);

          const tubeGeometry = new THREE.TubeGeometry(
            curve, // path curve
            segmentCount, // tubularSegments (use your existing segmentCount)
            0.1, // radius - adjust this to make thicker/thinner
            8, // radiusSegments (8 is good for smooth circles)
            false // closed (false since it's a straight vertical line)
          );

          // Adjust line opacity based on theme
          const lineOpacity = isLight ? 0.2 : 0.3;

          const tubeMaterial = new THREE.MeshBasicMaterial({
            color: processedColors.verticalLine.base.clone(),
            transparent: true,
            opacity: lineOpacity,
          });

          const line = new THREE.Mesh(tubeGeometry, tubeMaterial);
          line.userData = {
            type: 'verticalLine',
            angle,
            baseOpacity: lineOpacity,
            index: i + ringCount,
            baseColor: processedColors.verticalLine.base.clone(),
            brightColor: processedColors.verticalLine.bright.clone(),
            dimColor: processedColors.verticalLine.dim.clone(),
            originalPoints: points.map((p) => p.clone()),
          };
          scene.add(line);
          torusRingsRef.current.push(line);
        }
      };

      // Create energy beam (central column)
      const createEnergyBeam = () => {
        const beamGroup = new THREE.Group();

        // Core beam - adjust opacity based on theme
        const coreOpacity = isLight ? 0.6 : 0.8;
        const coreGeometry = new THREE.CylinderGeometry(0.1, 0.1, 20, 8);
        const coreMaterial = new THREE.MeshBasicMaterial({
          color: processedColors.beam.base.clone(),
          transparent: true,
          opacity: coreOpacity,
          blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        });
        const coreBeam = new THREE.Mesh(coreGeometry, coreMaterial);
        coreBeam.userData = {
          baseOpacity: coreOpacity,
          baseColor: processedColors.beam.base.clone(),
        };
        beamGroup.add(coreBeam);

        // Outer glow layers - derived from beam color with theme-appropriate blending
        for (let i = 0; i < 3; i++) {
          const glowGeometry = new THREE.CylinderGeometry(
            0.2 + i * 0.1,
            0.2 + i * 0.1,
            20,
            8
          );

          // Adjust glow opacity based on theme
          const baseOpacity = isLight ? 0.1 / (i + 1) : 0.2 / (i + 1);
          const glowColor = processedColors.beam.glow.clone();
          // Slight variation for each layer
          glowColor.multiplyScalar(1 - i * 0.1);

          const glowMaterial = new THREE.MeshBasicMaterial({
            color: glowColor,
            transparent: true,
            opacity: baseOpacity,
            blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
          });
          const glowBeam = new THREE.Mesh(glowGeometry, glowMaterial);
          glowBeam.userData = { baseOpacity };
          beamGroup.add(glowBeam);
        }

        scene.add(beamGroup);
        energyBeamRef.current = beamGroup;
      };

      // Create particle field with theme-appropriate settings
      const createParticleField = () => {
        const particleCount = 1500;
        const particleGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const originalColors = new Float32Array(particleCount * 3);
        const originalPositions = new Float32Array(particleCount * 3);

        const baseParticleColor = processedColors.particle.base;

        for (let i = 0; i < particleCount; i++) {
          // Distribute particles in a torus-like field
          const angle = Math.random() * Math.PI * 2;
          const radius = 2 + Math.random() * 15;
          const height = (Math.random() - 0.5) * 15;

          const x = Math.cos(angle) * radius;
          const y = height;
          const z = Math.sin(angle) * radius;

          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;

          // Store original positions
          originalPositions[i * 3] = x;
          originalPositions[i * 3 + 1] = y;
          originalPositions[i * 3 + 2] = z;

          // Color variation - adjust based on theme
          const color = baseParticleColor.clone();
          const variation = isLight
            ? 0.8 + Math.random() * 0.2
            : 0.7 + Math.random() * 0.3;
          color.multiplyScalar(variation);

          colors[i * 3] = color.r;
          colors[i * 3 + 1] = color.g;
          colors[i * 3 + 2] = color.b;

          // Store original colors
          originalColors[i * 3] = color.r;
          originalColors[i * 3 + 1] = color.g;
          originalColors[i * 3 + 2] = color.b;

          sizes[i] = Math.random() * 2 + 1;
        }

        particleGeometry.setAttribute(
          'position',
          new THREE.BufferAttribute(positions, 3)
        );
        particleGeometry.setAttribute(
          'color',
          new THREE.BufferAttribute(colors, 3)
        );
        particleGeometry.setAttribute(
          'size',
          new THREE.BufferAttribute(sizes, 1)
        );

        // Adjust particle material based on theme
        const particleOpacity = isLight ? 0.5 : 0.7;
        const particleMaterial = new THREE.PointsMaterial({
          size: 0.1,
          transparent: true,
          opacity: particleOpacity,
          vertexColors: true,
          blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        });

        const particles = new THREE.Points(particleGeometry, particleMaterial);
        particles.userData = {
          originalColors,
          originalPositions,
          baseOpacity: particleOpacity,
        };
        scene.add(particles);
        particlesRef.current.push(particles);
      };

      // Initialize all elements
      createTorusField();
      createEnergyBeam();
      createParticleField();

      camera.position.set(0, 8, 20);
      camera.lookAt(0, 0, 0);

      // Container-driven resize so the field can grow to fill the viewport.
      resizeTargetRef.current = mountRef.current;
      const handleResize = () => {
        const target = resizeTargetRef.current;
        if (!target) return;
        const width = target.clientWidth;
        const height = target.clientHeight;
        if (!width || !height) return;
        if (
          width === renderer.domElement.width / renderer.getPixelRatio() &&
          height === renderer.domElement.height / renderer.getPixelRatio()
        ) {
          return;
        }
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        // setSize wipes the drawing buffer and observers fire after the frame's
        // render, so redraw now or the browser paints an empty canvas.
        renderer.render(scene, camera);
      };
      handleResizeRef.current = handleResize;
      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(handleResize)
          : null;
      resizeObserverRef.current = resizeObserver;
      resizeObserver?.observe(mountRef.current);
      window.addEventListener('resize', handleResize);

      return () => {
        resizeObserver?.disconnect();
        resizeObserverRef.current = null;
        window.removeEventListener('resize', handleResize);
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('mousedown', handleMouseDown);
        canvas.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('mouseleave', handleMouseUp);
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
        // The canvas may have been portaled out of the mount node.
        renderer.domElement.remove();
        renderer.dispose();
      };
    },
    // Only run scene setup once
    []
  );

  useEffect(() => {
    // Update existing elements when colors change
    if (sceneRef.current) {
      sceneRef.current.background = null; // Remove solid background to allow translucency
      sceneRef.current.fog = new THREE.Fog(processedColors.background, 10, 50);
    }

    if (rendererRef.current) {
      applyClearRef.current();
    }

    // Update all torus elements
    torusRingsRef.current.forEach((element) => {
      if (element.userData.type === 'torus') {
        element.material.color.copy(processedColors.torus.base);
        element.userData.baseColor = processedColors.torus.base.clone();
        element.userData.brightColor = processedColors.torus.bright.clone();
        element.userData.dimColor = processedColors.torus.dim.clone();
      } else if (element.userData.type === 'verticalLine') {
        element.material.color.copy(processedColors.verticalLine.base);
        element.userData.baseColor = processedColors.verticalLine.base.clone();
        element.userData.brightColor =
          processedColors.verticalLine.bright.clone();
        element.userData.dimColor = processedColors.verticalLine.dim.clone();
      }
    });

    // Update energy beam
    if (energyBeamRef.current) {
      energyBeamRef.current.children.forEach((beam, index) => {
        if (beam instanceof THREE.Mesh) {
          if (index === 0) {
            // Core beam
            beam.material.color.copy(processedColors.beam.base);
            beam.userData.baseColor = processedColors.beam.base.clone();
          } else {
            // Glow layers
            const glowColor = processedColors.beam.glow.clone();
            glowColor.multiplyScalar(1 - (index - 1) * 0.1);
            beam.material.color.copy(glowColor);
          }
        }
      });
    }
  }, [processedColors]);

  // Main animation loop with theme-aware effects
  useEffect(() => {
    if (!sceneRef.current || !rendererRef.current || !cameraRef.current) return;

    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);

      const time = Date.now() * 0.001;
      const currentTime = Date.now();

      const totalElements = torusRingsRef.current.length;
      const progressThreshold = normalizedProgress * totalElements;
      const mouse = mouseRef.current;
      const isLight = themeMode === 'light';

      // Entry animation logic
      let entryTime = 0;
      if (isAnimatingEntry) {
        if (entryAnimationRef.current.startTime === 0) {
          entryAnimationRef.current.startTime = currentTime;
        }
        entryTime = currentTime - entryAnimationRef.current.startTime;

        if (entryTime >= entryAnimationRef.current.duration) {
          setIsAnimatingEntry(false);
        }
      }

      // Decay click intensity
      mouse.clickIntensity = Math.max(0, mouse.clickIntensity - 0.02);

      // Update UI state with current mouse metrics (throttled for performance)
      if (Math.floor(time * 10) % 2 === 0) {
        // Update every ~200ms
        setMouseDistance(Math.round(mouse.distanceFromCenter * 100));
        setClickIntensity(Math.round(mouse.clickIntensity * 100));
      }

      const transition = transitionRef.current;
      const tunnel = transition.active ? transition.tunnel : 0;
      const lockLevel = transition.active ? transition.lock : 0;
      const pulse = transition.active ? transition.pulse : 0;
      const jump = transition.active ? transition.jump : 0;
      // Camera control based on mouse movement
      if (cameraRef.current) {
        const camera = cameraRef.current;
        const baseRadius = 20;
        const mouseCameraInfluence = 0.3;
        const autoRotation = time * 0.1;
        const mouseInfluence = mouse.normalized
          .clone()
          .multiplyScalar(mouseCameraInfluence);

        const orbitPosition = new THREE.Vector3(
          Math.cos(autoRotation + mouseInfluence.x) *
            (baseRadius + mouse.distanceFromCenter * 5),
          8 + Math.sin(time * 0.15) * 3 + mouseInfluence.y * 10,
          Math.sin(autoRotation + mouseInfluence.x) *
            (baseRadius + mouse.distanceFromCenter * 5)
        );
        const lookAtTarget = new THREE.Vector3(
          mouseInfluence.x * 5,
          mouseInfluence.y * 5,
          0
        );

        if (transition.active) {
          const tunnelPosition = new THREE.Vector3(
            0,
            TUNNEL_TOP_Y - jump * TUNNEL_DEPTH,
            0.01
          );
          const tunnelLook = new THREE.Vector3(0, tunnelPosition.y - 40, 0);
          camera.position.lerpVectors(orbitPosition, tunnelPosition, tunnel);
          lookAtTarget.lerp(tunnelLook, tunnel);

          // Roll the view around the tunnel axis as it straightens out.
          const up = new THREE.Vector3(0, 1, 0).lerp(
            new THREE.Vector3(
              Math.sin(transition.spin),
              0,
              -Math.cos(transition.spin)
            ),
            tunnel
          );
          camera.up.copy(up.normalize());

          const fov = BASE_CAMERA_FOV + (JUMP_FOV - BASE_CAMERA_FOV) * jump;
          if (Math.abs(camera.fov - fov) > 0.01) {
            camera.fov = fov;
            camera.updateProjectionMatrix();
          }
        } else {
          camera.position.copy(orbitPosition);
          if (camera.up.y !== 1) camera.up.set(0, 1, 0);
          if (camera.fov !== BASE_CAMERA_FOV) {
            camera.fov = BASE_CAMERA_FOV;
            camera.updateProjectionMatrix();
          }
        }
        camera.lookAt(lookAtTarget);
      }

      // Color shifting based on mouse position - adjusted for theme
      const hueShift = mouse.normalized.x * 0.1 + mouse.normalized.y * 0.05;
      const colorIntensityMultiplier = isLight ? 0.3 : 0.5; // Subtler effects in light mode
      const colorIntensity =
        1 +
        mouse.distanceFromCenter * colorIntensityMultiplier +
        mouse.clickIntensity * colorIntensityMultiplier;

      // Animate torus rings with staggered entry
      torusRingsRef.current.forEach((element, index) => {
        const isActivated = index < progressThreshold;
        const baseActivationIntensity = isActivated ? 1 : isLight ? 0.5 : 0.3;

        if (element.userData.type === 'verticalLine') {
          // Entry animation for vertical lines
          const lineDelay = index * 30; // Faster stagger for lines
          const adjustedEntryTime = Math.max(0, entryTime - lineDelay);
          const entryProgress = isAnimatingEntry
            ? getEntryAnimationProgress('verticalLines', adjustedEntryTime)
            : 1;

          // Lines grow from center outward

          const entryOpacity = entryProgress;
          // Vertical line warping based on mouse position
          const positions = element.geometry.attributes.position;
          const originalPoints = element.userData.originalPoints;

          for (let i = 0; i < originalPoints.length; i++) {
            const originalPoint = originalPoints[i];
            const distance = originalPoint.distanceTo(mouse.world3D);
            const warpInfluence = Math.max(0, 1 - distance / 15); // Influence radius
            const warpStrength = warpInfluence * (2 + mouse.clickIntensity * 3);

            // Direction from original point to mouse
            const direction = new THREE.Vector3()
              .subVectors(mouse.world3D, originalPoint)
              .normalize()
              .multiplyScalar(warpStrength * (isLight ? 0.3 : 0.5)); // Subtler warping in light mode

            const newPosition = originalPoint.clone().add(direction);
            positions.array[i * 3] = newPosition.x;
            positions.array[i * 3 + 1] = newPosition.y;
            positions.array[i * 3 + 2] = newPosition.z;
          }
          positions.needsUpdate = true;

          // Animate vertical lines with proximity effects
          const intensity =
            Math.sin(time * 2 + element.userData.angle * 2) * 0.5 + 0.5;
          const lineDistance = Math.abs(
            element.userData.angle -
              Math.atan2(mouse.world3D.z, mouse.world3D.x)
          );
          const proximityBoost =
            Math.max(0, 1 - lineDistance / Math.PI) *
            mouse.distanceFromCenter *
            (isLight ? 1.5 : 2); // Adjusted proximity boost for theme

          const finalIntensity =
            baseActivationIntensity * (0.3 + intensity * 0.7 + proximityBoost);

          // Apply entry opacity
          element.material.opacity =
            element.userData.baseOpacity * finalIntensity * entryOpacity;

          // Entry effect: lines extend from center
          if (isAnimatingEntry && entryProgress < 1) {
            const positions = element.geometry.attributes.position;
            const originalPoints = element.userData.originalPoints;
            const centerY = 0;

            for (let i = 0; i < originalPoints.length; i++) {
              const originalPoint = originalPoints[i];
              const distanceFromCenter = Math.abs(originalPoint.y - centerY);
              const maxDistance = 6; // Half height of lines

              // Lines grow outward from center
              const lineProgress = Math.max(
                0,
                (entryProgress * maxDistance - distanceFromCenter) /
                  (maxDistance * 0.3)
              );

              if (lineProgress > 0) {
                const targetPoint = originalPoint.clone();
                // Apply your existing mouse warping here if needed
                positions.array[i * 3] = targetPoint.x;
                positions.array[i * 3 + 1] = targetPoint.y;
                positions.array[i * 3 + 2] = targetPoint.z;
              } else {
                // Keep at center until it's time to extend
                positions.array[i * 3] = originalPoint.x;
                positions.array[i * 3 + 1] = centerY;
                positions.array[i * 3 + 2] = originalPoint.z;
              }
            }
            positions.needsUpdate = true;
          }

          // Color and brightness based on mouse proximity - theme aware
          if (proximityBoost > 0.3) {
            const targetColor = isLight
              ? element.userData.baseColor
              : element.userData.brightColor;
            element.material.color
              .copy(targetColor)
              .multiplyScalar(colorIntensity);
          } else if (isActivated) {
            const targetColor = isLight
              ? element.userData.baseColor
              : element.userData.brightColor;
            element.material.color.copy(targetColor);
          } else {
            element.material.color.copy(element.userData.dimColor);
          }
        } else if (element.userData.type === 'torus') {
          // Entry animation for torus rings
          const ringDelay = index * 80; // Stagger each ring by 80ms
          const adjustedEntryTime = Math.max(0, entryTime - ringDelay);
          const entryProgress = isAnimatingEntry
            ? getEntryAnimationProgress('torusRings', adjustedEntryTime)
            : 1;

          const entryScale = 0.1 + entryProgress * 0.9; // Start small, grow to normal
          const entryOpacity = entryProgress;
          const entryPosition = entryProgress; // For position animation

          // Torus ring scaling and effects based on mouse proximity
          const ringWorldPos = new THREE.Vector3();
          element.getWorldPosition(ringWorldPos);
          const distanceToMouse = ringWorldPos.distanceTo(mouse.world3D);
          const proximityInfluence = Math.max(0, 1 - distanceToMouse / 12);

          // Enhanced rotation
          element.rotation.z =
            time * 0.5 +
            element.userData.index * 0.2 +
            mouse.normalized.x * 0.3;

          // Pulsing effect with mouse influence - theme aware
          const pulseIntensity =
            Math.sin(time * 3 + element.userData.index * 0.5) * 0.3 + 0.7;
          const mouseBoost =
            proximityInfluence *
            (1 + mouse.clickIntensity * (isLight ? 1.5 : 2));
          element.material.opacity =
            element.userData.baseOpacity *
            pulseIntensity *
            (baseActivationIntensity + mouseBoost);

          // Floating motion with mouse influence
          element.position.y =
            element.userData.originalY +
            Math.sin(time * 2 + element.userData.index * 0.8) * 0.2 +
            mouse.normalized.y * proximityInfluence * 2;

          // Scaling based on mouse proximity - adjusted for theme
          const scaleMultiplier =
            (1 +
              proximityInfluence *
                (0.3 + mouse.clickIntensity * (isLight ? 0.3 : 0.5))) *
            entryScale;

          element.scale
            .copy(element.userData.originalScale)
            .multiplyScalar(
              scaleMultiplier + Math.sin(time * 4 + index * 0.3) * 0.05
            );

          // Apply entry opacity
          element.material.opacity =
            element.userData.baseOpacity *
            pulseIntensity *
            (baseActivationIntensity + mouseBoost) *
            entryOpacity;

          // Entry position animation (rings emerge from center)
          const targetY =
            element.userData.originalY +
            Math.sin(time * 2 + index * 0.8) * 0.2 +
            mouse.normalized.y * proximityInfluence * 2;
          element.position.y = targetY * entryPosition;

          // Color effects
          if (proximityInfluence > 0.2) {
            const targetColor = isLight
              ? element.userData.baseColor
              : element.userData.brightColor;
            element.material.color
              .copy(targetColor)
              .multiplyScalar(colorIntensity);
          } else if (isActivated) {
            const targetColor = isLight
              ? element.userData.baseColor
              : element.userData.brightColor;
            element.material.color.copy(targetColor);
          } else {
            element.material.color.copy(element.userData.dimColor);
          }
        }
      });

      // Energy beam interactions
      if (energyBeamRef.current) {
        const entryProgress = isAnimatingEntry
          ? getEntryAnimationProgress('energyBeam', entryTime)
          : 1;

        // Entry animation: beam grows from center
        const entryScale = entryProgress;
        const entryOpacity = entryProgress;

        const beamTilt = mouse.normalized.clone().multiplyScalar(0.3);
        energyBeamRef.current.rotation.y = time * 0.8 + beamTilt.x;
        energyBeamRef.current.rotation.x = beamTilt.y;

        energyBeamRef.current.children.forEach((beam, index) => {
          const scaleY =
            (0.3 +
              normalizedProgress * 0.7 +
              Math.sin(time * 4) * 0.1 +
              mouse.distanceFromCenter * (isLight ? 0.2 : 0.3) +
              mouse.clickIntensity * (isLight ? 0.3 : 0.5)) *
            entryScale;

          const scaleXZ =
            (1 +
              mouse.distanceFromCenter * (isLight ? 0.15 : 0.2) +
              mouse.clickIntensity * (isLight ? 0.2 : 0.3)) *
            entryScale;

          beam.scale.set(scaleXZ, scaleY, scaleXZ);

          if (beam instanceof THREE.Mesh) {
            const opacityMultiplier = isLight ? 0.8 : 1.0;
            beam.material.opacity =
              beam.userData.baseOpacity *
              opacityMultiplier *
              (0.2 +
                normalizedProgress * 0.8 +
                mouse.distanceFromCenter * (isLight ? 0.2 : 0.3)) *
              entryOpacity;
          }
        });
      }

      // Particle attraction and swirling motion
      particlesRef.current.forEach((particles) => {
        const entryProgress = isAnimatingEntry
          ? getEntryAnimationProgress('particles', entryTime)
          : 1;

        particles.rotation.y = time * 0.1;

        const positions = particles.geometry.attributes.position.array;
        const colors = particles.geometry.attributes.color.array;
        const sizes = particles.geometry.attributes.size.array;
        const originalColors = particles.userData.originalColors;
        const originalPositions = particles.userData.originalPositions;

        for (let i = 0; i < positions.length; i += 3) {
          const particlePos = new THREE.Vector3(
            positions[i],
            positions[i + 1],
            positions[i + 2]
          );
          const originalPos = new THREE.Vector3(
            originalPositions[i],
            originalPositions[i + 1],
            originalPositions[i + 2]
          );

          // Mouse attraction - adjusted for theme
          const distanceToMouse = particlePos.distanceTo(mouse.world3D);
          const attractionForce = Math.max(0, 1 - distanceToMouse / 10);
          const attractionStrength =
            mouse.distanceFromCenter * (isLight ? 0.08 : 0.1) +
            mouse.clickIntensity * (isLight ? 0.2 : 0.3);

          let targetX: number;
          let targetZ: number;

          if (attractionForce > 0) {
            const direction = new THREE.Vector3()
              .subVectors(mouse.world3D, particlePos)
              .normalize()
              .multiplyScalar(attractionStrength * attractionForce);

            const attractedPos = particlePos.clone().add(direction);
            targetX = attractedPos.x;
            targetZ = attractedPos.z;
          } else {
            // Use swirled position when no mouse attraction
            const angle = time * 0.5 + i * 0.01;
            const radius = Math.sqrt(
              originalPos.x * originalPos.x + originalPos.z * originalPos.z
            );

            targetX = Math.cos(angle) * radius;
            targetZ = Math.sin(angle) * radius;
          }

          // Vertical oscillation with mouse influence
          const targetY =
            originalPos.y +
            Math.sin(time * 2 + i * 0.02) * 0.3 +
            mouse.normalized.y * attractionForce * 2;

          // Entry animation: particles start at center and move to target positions
          if (isAnimatingEntry) {
            // Particles emerge from center (0, 0, 0) to their target positions
            positions[i] = targetX * entryProgress;
            positions[i + 1] = targetY * entryProgress;
            positions[i + 2] = targetZ * entryProgress;

            // Fade in colors
            colors[i] = originalColors[i] * entryProgress;
            colors[i + 1] = originalColors[i + 1] * entryProgress;
            colors[i + 2] = originalColors[i + 2] * entryProgress;
          } else {
            // Normal animation after entry is complete
            const blendFactor = 0.7 + attractionForce * 0.3;
            positions[i] =
              originalPos.x * (1 - blendFactor) + targetX * blendFactor;
            positions[i + 2] =
              originalPos.z * (1 - blendFactor) + targetZ * blendFactor;
            positions[i + 1] = targetY;

            // Color intensity based on progress and mouse influence - theme aware
            const baseIntensity =
              (isLight ? 0.5 : 0.3) + normalizedProgress * 0.7;
            const pulseIntensity = Math.sin(time * 3 + i * 0.1) * 0.2;
            const mouseColorBoost =
              attractionForce *
              (1 + mouse.clickIntensity * (isLight ? 1.5 : 2));
            const finalIntensity =
              (baseIntensity + pulseIntensity) * (1 + mouseColorBoost);

            // Apply hue shifting near mouse - subtler in light mode
            let r = originalColors[i];
            let g = originalColors[i + 1];
            let b = originalColors[i + 2];

            if (attractionForce > 0.1) {
              // Shift towards complementary colors when near mouse
              const shiftAmount =
                attractionForce * hueShift * (isLight ? 0.5 : 1.0);
              r = Math.min(1, r * (1 + shiftAmount));
              g = Math.min(1, g * (1 - shiftAmount * 0.5));
              b = Math.min(1, b * (1 + shiftAmount * 0.3));
            }

            // Apply theme-appropriate intensity
            const themeIntensityMultiplier = isLight ? 0.8 : 1.0;
            colors[i] = Math.min(
              1,
              r * finalIntensity * colorIntensity * themeIntensityMultiplier
            );
            colors[i + 1] = Math.min(
              1,
              g * finalIntensity * colorIntensity * themeIntensityMultiplier
            );
            colors[i + 2] = Math.min(
              1,
              b * finalIntensity * colorIntensity * themeIntensityMultiplier
            );
          }

          // Size variation based on mouse proximity - adjusted for theme
          const baseSizeIndex = Math.floor(i / 3);
          const baseSize = 1 + Math.random() * 2;
          const sizeMultiplier =
            1 +
            attractionForce *
              (0.5 + mouse.clickIntensity * (isLight ? 0.7 : 1.0));
          sizes[baseSizeIndex] = baseSize * sizeMultiplier * entryProgress;
        }

        particles.geometry.attributes.position.needsUpdate = true;
        particles.geometry.attributes.color.needsUpdate = true;
        particles.geometry.attributes.size.needsUpdate = true;

        // Overall particle opacity - theme aware
        const particleOpacityMultiplier = isLight ? 0.7 : 1.0;
        particles.material.opacity =
          particles.userData.baseOpacity *
          particleOpacityMultiplier *
          (0.2 +
            normalizedProgress * 0.8 +
            mouse.distanceFromCenter * (isLight ? 0.15 : 0.2)) *
          entryProgress;
      });

      // Field distortion effect - create ripple waves from mouse position (theme aware)
      if (mouse.clickIntensity > 0) {
        const rippleTime = (1 - mouse.clickIntensity) * 5; // Ripple spreads over time
        const rippleRadius = rippleTime * 8;
        const rippleIntensityMultiplier = isLight ? 0.7 : 1.0; // Subtler ripples in light mode

        // Apply ripple effect to all scene elements
        torusRingsRef.current.forEach((element) => {
          if (element.userData.type === 'torus') {
            const elementPos = new THREE.Vector3();
            element.getWorldPosition(elementPos);
            const distanceFromRipple = Math.abs(
              elementPos.distanceTo(mouse.world3D) - rippleRadius
            );

            if (distanceFromRipple < 2) {
              const rippleIntensity = (2 - distanceFromRipple) / 2;
              const rippleScale =
                1 +
                rippleIntensity *
                  mouse.clickIntensity *
                  0.3 *
                  rippleIntensityMultiplier;
              element.scale.multiplyScalar(rippleScale);
              element.material.opacity *=
                1 +
                rippleIntensity *
                  mouse.clickIntensity *
                  rippleIntensityMultiplier;
            }
          }
        });
      }

      if (transition.active) {
        const ringCount = torusRingsRef.current.filter(
          (el) => el.userData.type === 'torus'
        ).length;
        const lineScaleXZ = 1 - tunnel * 0.35;
        const spread = 1 + tunnel * TUNNEL_SPREAD;

        const lockedCount = Math.min(
          LOCK_RING_COUNT,
          Math.floor(lockLevel * LOCK_RING_COUNT + 1e-4)
        );
        const allLocked = lockedCount >= LOCK_RING_COUNT;

        torusRingsRef.current.forEach((element) => {
          if (element.userData.type === 'torus') {
            const { index, originalY, baseOpacity } = element.userData;
            const material = element.material;
            // Slot 0 is the first fully visible ring; it pulses on the first beat.
            const slot = ringCount - 1 - LOCK_RING_SKIP - index;
            const isLockRing = slot >= 0 && slot < LOCK_RING_COUNT;
            const locked = isLockRing && slot < lockedCount;
            const acquiring =
              isLockRing && slot === lockedCount && pulse > 0 && !allLocked;

            element.position.y = THREE.MathUtils.lerp(
              element.position.y,
              originalY * spread,
              Math.max(tunnel, locked || acquiring ? 1 : 0)
            );
            const settledScale = THREE.MathUtils.lerp(
              element.scale.x,
              1,
              Math.max(tunnel, locked || acquiring ? 1 : 0)
            );

            if (isLockRing) {
              if (acquiring) {
                element.scale.setScalar(settledScale * (1 + pulse * 0.14));
                material.color
                  .copy(element.userData.brightColor)
                  .multiplyScalar(1 + pulse * 0.5);
                material.opacity =
                  LOCK_RING_FADED + (LOCK_RING_LIT - LOCK_RING_FADED) * pulse;
              } else if (locked) {
                element.scale.setScalar(settledScale);
                material.color
                  .copy(element.userData.brightColor)
                  .multiplyScalar(1.1 + jump);
                material.opacity = Math.min(1, LOCK_RING_LIT + jump * 0.05);
              } else {
                element.scale.setScalar(settledScale);
                material.color.copy(element.userData.dimColor);
                material.opacity =
                  tunnel > 0.85 ? LOCK_RING_FADED : baseOpacity;
              }
            } else {
              element.scale.setScalar(settledScale);
              // Keep the skipped outer ring and the inner rings quiet.
              if (tunnel > 0.85) {
                material.opacity = Math.min(
                  1,
                  material.opacity * (slot < 0 ? 0.25 : 0.55)
                );
              }
            }
          } else if (element.userData.type === 'verticalLine') {
            element.scale.set(lineScaleXZ, spread, lineScaleXZ);
            element.material.opacity *= 1 - tunnel * 0.75;
          }
        });

        // The beam runs along the tunnel axis, straight at the camera, so it
        // fades out instead of stretching (stretched, it engulfs the camera).
        if (energyBeamRef.current) {
          energyBeamRef.current.children.forEach((beam) => {
            if (beam instanceof THREE.Mesh) {
              beam.material.opacity *= 1 - tunnel;
            }
          });
        }

        particlesRef.current.forEach((particles) => {
          particles.scale.set(1, spread * 0.6 + 0.4, 1);
          particles.material.opacity *= 1 - tunnel * 0.4;
        });
      }

      // Render the scene
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [normalizedProgress, themeMode, isAnimatingEntry]); // Re-run when progress or theme changes

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <Box
        ref={mountRef}
        sx={{
          width: '100%',
          height: '100%',
          '&:hover': {
            cursor: 'crosshair',
          },
        }}
      />

      {/* Progress indicator */}
      {!hideText && (
        <>
          <Typography
            variant="h6"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 0,
              pr: '2rem',
              color: 'primary.main',
              pointerEvents: 'none',
            }}
          >
            {progressMessage !== undefined
              ? progressMessage
              : 'INITIALIZING BOOT SEQUENCE'}
          </Typography>

          <Typography
            variant="caption"
            sx={{
              position: 'absolute',
              bottom: 12,
              left: 12,
              color: 'primary.main',
              pointerEvents: 'none',
            }}
          >
            Boot Progress:{' '}
            {isNaN(Math.round(progress)) ? 0 : Math.round(progress)}%
            {clickToBoost && (
              <>
                <br />
                Click to boost (+{clickBoostValue}%)
              </>
            )}
            <br />
            Theme: {capitalize(themeMode)}
          </Typography>

          {/* Mouse interaction indicator */}
          <Typography
            variant="caption"
            sx={{
              position: 'absolute',
              bottom: 12,
              right: 12,
              color: 'primary.main',
              pointerEvents: 'none',
            }}
          >
            Mouse Distance: <strong>{mouseDistance}%</strong>
            <br />
            Click Intensity: <strong>{clickIntensity}%</strong>
          </Typography>
        </>
      )}
    </Box>
  );
};

export const TorusFieldProgress = forwardRef<
  TorusFieldTransitionHandle,
  TorusFieldProgressProps
>(TorusFieldProgressInner);

TorusFieldProgress.displayName = 'TorusFieldProgress';

export const TorusFieldProgressMemo = memo(TorusFieldProgress);
