import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const BLUSH = new THREE.Color('#c4786a')
const SAGE = new THREE.Color('#7d8b74')
const GOLD = new THREE.Color('#d6ae62')
const CREAM = new THREE.Color('#fff8eb')

function SoftLights() {
  const a = useRef()
  const b = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (a.current) a.current.intensity = 0.55 + Math.sin(t * 0.45) * 0.18
    if (b.current) b.current.intensity = 0.4 + Math.cos(t * 0.35) * 0.15
  })
  return (
    <>
      <ambientLight intensity={0.55} color="#fff6ea" />
      <pointLight ref={a} position={[-3.2, 2.4, 2]} color="#e8b4a8" intensity={0.7} distance={14} />
      <pointLight ref={b} position={[3.5, -1.2, 1.5]} color="#a8b89e" intensity={0.5} distance={12} />
      <pointLight position={[0.5, 3, -1]} color="#e8d08a" intensity={0.28} distance={10} />
    </>
  )
}

function PetalField({ count = 28 }) {
  const mesh = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const colored = useRef(false)

  const data = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const hue = i % 3
      const color = hue === 0 ? BLUSH.clone() : hue === 1 ? SAGE.clone() : GOLD.clone()
      color.offsetHSL(0, 0, (i % 5) * 0.02)
      return {
        x: (Math.random() - 0.5) * 10,
        y: Math.random() * 8 - 2,
        z: (Math.random() - 0.5) * 6 - 1,
        s: 0.04 + Math.random() * 0.09,
        sx: 0.7 + Math.random() * 0.6,
        sy: 1.1 + Math.random() * 0.7,
        speed: 0.12 + Math.random() * 0.22,
        drift: (Math.random() - 0.5) * 0.35,
        spin: (Math.random() - 0.5) * 0.8,
        phase: Math.random() * Math.PI * 2,
        color,
      }
    })
  }, [count])

  useFrame(({ clock }) => {
    if (!mesh.current) return
    if (!colored.current) {
      data.forEach((d, i) => mesh.current.setColorAt(i, d.color))
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
      colored.current = true
    }
    const t = clock.elapsedTime
    data.forEach((d, i) => {
      let y = d.y - ((t * d.speed) % 9)
      if (y < -4) y += 9
      const x = d.x + Math.sin(t * 0.4 + d.phase) * d.drift
      const z = d.z + Math.cos(t * 0.3 + d.phase) * d.drift * 0.5
      dummy.position.set(x, y, z)
      dummy.rotation.set(t * d.spin * 0.4, t * d.spin, t * d.spin * 0.2)
      dummy.scale.set(d.s * d.sx, d.s * d.sy, d.s * 0.45)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        transparent
        opacity={0.58}
        roughness={0.85}
        metalness={0}
        depthWrite={false}
      />
    </instancedMesh>
  )
}

function MoteField({ count = 60 }) {
  const points = useRef()
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 11
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5 - 0.5
    }
    return arr
  }, [count])

  const phases = useMemo(() => Array.from({ length: count }, () => Math.random() * Math.PI * 2), [count])

  useFrame(({ clock }) => {
    if (!points.current) return
    const pos = points.current.geometry.attributes.position
    const t = clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const px = positions[i * 3]
      const pz = positions[i * 3 + 2]
      const baseY = positions[i * 3 + 1]
      pos.setXYZ(
        i,
        px + Math.sin(t * 0.25 + phases[i]) * 0.15,
        baseY + Math.sin(t * 0.35 + phases[i]) * 0.4,
        pz,
      )
    }
    pos.needsUpdate = true
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        color={CREAM}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function HeartOrbs({ active }) {
  const group = useRef()
  const hearts = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        x: Math.sin(i * 1.4) * 1.6,
        y: 0.2 + i * 0.15,
        z: -0.5 + (i % 2) * 0.4,
        s: 0.06 + (i % 3) * 0.02,
        phase: i * 1.1,
      })),
    [],
  )

  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const h = hearts[i]
      child.position.y = h.y + Math.sin(t * 0.8 + h.phase) * 0.35 + (active ? 0.2 : 0)
      child.position.x = h.x + Math.cos(t * 0.5 + h.phase) * 0.15
      child.material.opacity = active ? 0.35 + Math.sin(t + h.phase) * 0.12 : 0.08
      child.scale.setScalar(h.s * (active ? 1.2 : 0.7))
    })
  })

  return (
    <group ref={group} position={[0, 0.5, 0]}>
      {hearts.map((h, i) => (
        <mesh key={i} position={[h.x, h.y, h.z]}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color="#c4786a"
            transparent
            opacity={0.2}
            roughness={0.6}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

function Scene({ density, motes, softHearts }) {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    camera.position.x = Math.sin(t * 0.08) * 0.25
    camera.position.y = Math.cos(t * 0.06) * 0.12
    camera.lookAt(0, 0, 0)
  })

  return (
    <>
      <SoftLights />
      <PetalField count={density} />
      <MoteField count={motes} />
      <HeartOrbs active={softHearts} />
      <fog attach="fog" args={['#f4ebe0', 6, 14]} />
    </>
  )
}

/** Lazy-loaded Three.js room layer */
export default function GiftScene3D({ density = 28, motes = 55, softHearts = false }) {
  return (
    <div className="absolute inset-0 opacity-90">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.2], fov: 42 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
        }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0)
        }}
      >
        <Suspense fallback={null}>
          <Scene density={density} motes={motes} softHearts={softHearts} />
        </Suspense>
      </Canvas>
    </div>
  )
}
