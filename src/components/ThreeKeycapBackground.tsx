import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface ThreeKeycapBackgroundProps {
  lastTypedKey?: { key: string; time: number } | null;
  isDarkMode?: boolean;
  className?: string;
}

interface KeycapItem {
  group: THREE.Group;
  char: string;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
  rotSpeedX: number;
  rotSpeedY: number;
  impulse: number;
}

export const ThreeKeycapBackground: React.FC<ThreeKeycapBackgroundProps> = ({
  lastTypedKey,
  isDarkMode = true,
  className = ''
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const keycapsRef = useRef<KeycapItem[]>([]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / Math.max(1, height), 0.1, 1000);
    camera.position.z = 16;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return; // WebGL unsupported or context lost
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Dynamic Lighting
    const ambientLight = new THREE.AmbientLight(isDarkMode ? 0xffffff : 0x555555, 0.75);
    scene.add(ambientLight);

    const limePointLight = new THREE.PointLight(0xd9f938, 3.2, 38);
    limePointLight.position.set(6, 5, 8);
    scene.add(limePointLight);

    const blueRimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    blueRimLight.position.set(-10, -8, 4);
    scene.add(blueRimLight);

    // Procedural Canvas Texture Generator for Keycap Legends
    const createKeyTexture = (letter: string, isAccent: boolean) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) return new THREE.CanvasTexture(canvas);

      // Key top surface
      ctx.fillStyle = isAccent ? '#d9f938' : isDarkMode ? '#1a1c20' : '#e2e8f0';
      ctx.fillRect(0, 0, 256, 256);

      // Inner dish bevel border
      ctx.strokeStyle = isAccent ? '#bef264' : isDarkMode ? '#2d3139' : '#cbd5e1';
      ctx.lineWidth = 14;
      ctx.strokeRect(22, 22, 212, 212);

      // Key legend character
      ctx.fillStyle = isAccent ? '#090a0b' : isDarkMode ? '#f8fafc' : '#0f172a';
      ctx.font = 'bold 106px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter.toUpperCase(), 128, 128);

      // Tactile homing bar for F and J
      if (letter === 'f' || letter === 'j') {
        ctx.fillStyle = isAccent ? '#090a0b' : isDarkMode ? '#64748b' : '#94a3b8';
        ctx.fillRect(96, 192, 64, 10);
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    };

    const keycapLetters = ['F', 'J', 'D', 'K', 'S', 'L', 'A', 'G', 'H', 'E', 'R', 'U', 'I'];
    const keycaps: KeycapItem[] = [];

    // Sculpted keycap geometry
    const baseGeom = new THREE.BoxGeometry(1.45, 1.45, 0.72);
    const stemGeom = new THREE.BoxGeometry(0.45, 0.45, 0.25);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xd9f938, emissive: 0x4d5e07 });

    keycapLetters.forEach((char, idx) => {
      const isAccent = char === 'F' || char === 'J';
      const topTexture = createKeyTexture(char.toLowerCase(), isAccent);

      const sideMaterial = new THREE.MeshStandardMaterial({
        color: isAccent ? 0xb8db1d : isDarkMode ? 0x121417 : 0xcbd5e1,
        roughness: 0.35,
        metalness: 0.25
      });

      const topMaterial = new THREE.MeshStandardMaterial({
        map: topTexture,
        roughness: 0.25,
        metalness: 0.15
      });

      // Box materials order: +X, -X, +Y, -Y, +Z (top), -Z (bottom)
      const materials = [sideMaterial, sideMaterial, sideMaterial, sideMaterial, topMaterial, sideMaterial];

      const group = new THREE.Group();
      const keyMesh = new THREE.Mesh(baseGeom, materials);

      // Cross mechanical switch stem underneath
      const stemMesh = new THREE.Mesh(stemGeom, stemMat);
      stemMesh.position.z = -0.45;
      group.add(keyMesh);
      group.add(stemMesh);

      // Distribute in an elliptical perimeter so central hero copy remains readable
      const angle = (idx / keycapLetters.length) * Math.PI * 2;
      const radiusX = 7.5 + (idx % 3) * 2.2;
      const radiusY = 4.2 + (idx % 2) * 2.1;

      group.position.set(
        Math.cos(angle) * radiusX,
        Math.sin(angle) * radiusY,
        -2.5 - (idx % 4) * 1.8
      );

      group.rotation.set(
        Math.random() * 0.8 - 0.4,
        Math.random() * 0.8 - 0.4,
        Math.random() * 0.4 - 0.2
      );

      scene.add(group);
      keycaps.push({
        group,
        char: char.toLowerCase(),
        baseY: group.position.y,
        baseZ: group.position.z,
        speed: 0.008 + (idx % 5) * 0.003,
        phase: idx * 0.9,
        rotSpeedX: (Math.random() - 0.5) * 0.005,
        rotSpeedY: (Math.random() - 0.5) * 0.005,
        impulse: 0
      });
    });

    keycapsRef.current = keycaps;

    // Mouse tracking for parallax
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animationFrameId: number;
    let clock = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
        return;
      }

      clock += 0.015;

      // Mouse Parallax with smooth lerp
      camera.position.x += (mouseX * 1.6 - camera.position.x) * 0.05;
      camera.position.y += (mouseY * 1.2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      // Keycap Float and Spring Dynamics
      keycaps.forEach((item) => {
        item.group.position.y = item.baseY + Math.sin(clock + item.phase) * 0.45;
        item.group.rotation.x += item.rotSpeedX;
        item.group.rotation.y += item.rotSpeedY;

        // Mechanical depression impulse on typing
        if (item.impulse > 0.01) {
          item.group.position.z = item.baseZ - item.impulse * 2.2;
          item.group.rotation.x += item.impulse * 0.12;
          item.impulse *= 0.88;
        } else {
          item.group.position.z += (item.baseZ - item.group.position.z) * 0.1;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      baseGeom.dispose();
      stemGeom.dispose();
      stemMat.dispose();
    };
  }, [isDarkMode]);

  // Trigger 3D keycap depression in background when user types
  useEffect(() => {
    if (!lastTypedKey) return;
    keycapsRef.current.forEach((k) => {
      if (k.char === lastTypedKey.key.toLowerCase()) {
        k.impulse = 1.0;
      } else {
        k.impulse = 0.22; // Subtle ripple across floating keycaps
      }
    });
  }, [lastTypedKey]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-85 select-none ${className}`}
    />
  );
};
