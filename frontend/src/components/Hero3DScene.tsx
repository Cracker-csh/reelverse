import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function CinemaApertureMesh({
  mouseRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  const particlePositions = useMemo(() => {
    const count = 80;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 12 - 6;
      arr[i * 3 + 1] = (Math.cos(i * 78.233) * 19341.123 % 1) * 8 - 4;
      arr[i * 3 + 2] = (Math.sin(i * 37.719) * 29311.71 % 1) * 6 - 5;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      const targetRotY = mouseRef.current.x * 0.22 + Math.sin(t * 0.25) * 0.08;
      const targetRotX = -mouseRef.current.y * 0.14 + Math.cos(t * 0.2) * 0.04;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        0.04
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        0.04
      );
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z += delta * 0.18;
    }
  });

  return (
    <>
      <ambientLight intensity={0.28} />
      <directionalLight position={[4, 3, 5]} intensity={1.8} color="#E50926" />
      <directionalLight position={[-5, -2, 3]} intensity={0.7} color="#F5F5F5" />
      <pointLight position={[2.2, 0.5, 2]} intensity={3} distance={10} color="#FF3448" />

      <group ref={groupRef} position={[1.9, 0, -1.2]}>
        {/* Outer architectural cinema reel ring */}
        <mesh>
          <torusGeometry args={[2.1, 0.045, 24, 96]} />
          <meshStandardMaterial
            color="#1E1E24"
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* Inner crimson aperture track */}
        <mesh ref={innerRingRef}>
          <torusGeometry args={[1.65, 0.025, 16, 8]} />
          <meshStandardMaterial
            color="#E50926"
            emissive="#E50926"
            emissiveIntensity={0.45}
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>

        {/* Subtle outer thin calibration ring */}
        <mesh rotation={[0.4, 0.2, 0]}>
          <torusGeometry args={[2.55, 0.012, 12, 80]} />
          <meshStandardMaterial color="#3A3A44" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Subtle cinema projector dust motes */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.035}
          color="#FF3448"
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function Hero3DScene({
  mouseRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const [enableWebGL, setEnableWebGL] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmallScreen = window.innerWidth < 768;
    if (reduced || isSmallScreen) {
      setEnableWebGL(false);
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      setEnableWebGL(Boolean(gl));
    } catch {
      setEnableWebGL(false);
    }
  }, []);

  const cssFallback = (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 right-[-8%] h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-[#E50926]/25 shadow-[0_0_90px_rgba(229,9,38,0.14)]" />
      <div className="absolute top-1/2 right-[-2%] h-[300px] w-[300px] -translate-y-1/2 rounded-full border border-white/[0.07]" />
    </div>
  );

  if (!enableWebGL) {
    return cssFallback;
  }

  return (
    <div className="pointer-events-none absolute inset-0 opacity-85">
      <WebGLErrorBoundary fallback={cssFallback}>
        <Canvas
          camera={{ position: [0, 0, 5.4], fov: 42 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        >
          <CinemaApertureMesh mouseRef={mouseRef} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
