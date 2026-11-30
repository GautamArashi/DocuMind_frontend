import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { RoundedBox, Sparkles, Torus } from '@react-three/drei'
import * as THREE from 'three'
import { useTheme } from '../../context/ThemeContext'

function createCardTexture(label, chipColor, accentColor) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 176
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = 'rgba(26, 28, 38, 0.72)'
  ctx.beginPath()
  ctx.roundRect(4, 4, 248, 168, 22)
  ctx.fill()

  ctx.fillStyle = `${chipColor}26`
  ctx.strokeStyle = `${chipColor}80`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(22, 22, 74, 28, 10)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = chipColor
  ctx.font = '600 14px sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 36, 36)

  ctx.fillStyle = accentColor
  ctx.beginPath()
  ctx.arc(222, 36, 5, 0, Math.PI * 2)
  ctx.fill()

  const lines = [
    { y: 76, w: 192, a: 0.24 },
    { y: 98, w: 162, a: 0.16 },
    { y: 120, w: 132, a: 0.12 },
  ]
  for (const line of lines) {
    ctx.fillStyle = `rgba(255, 255, 255, ${line.a})`
    ctx.beginPath()
    ctx.roundRect(22, line.y, line.w, 10, 5)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function FloatingDocCard({
  position,
  rotation,
  label,
  chipColor,
  accentColor,
  floatOffset,
  authState,
}) {
  const meshRef = useRef(null)
  const [hovered, setHovered] = useState(false)

  const texture = useMemo(
    () => createCardTexture(label, chipColor, accentColor),
    [label, chipColor, accentColor]
  )

  useEffect(() => {
    return () => {
      texture?.dispose()
    }
  }, [texture])

  useFrame((state, delta) => {
    const g = meshRef.current
    if (!g) return
    const t = state.clock.elapsedTime + floatOffset
    const targetY = position[1] + Math.sin(t * 1.15) * 0.08 + (hovered ? 0.16 : 0)
    const targetZ = position[2] + (authState === 'success' ? 1.15 : 0)
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, Math.min(1, delta * 7))
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, Math.min(1, delta * 6))
    g.rotation.z = rotation[2] + Math.sin(t * 0.8) * 0.025
  })

  const rimColor = authState === 'error' ? '#ff6b8a' : accentColor

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={rotation}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <RoundedBox args={[2.15, 1.48, 0.08]} radius={0.14} smoothness={4}>
        <meshPhysicalMaterial
          color="#1e202b"
          transparent
          opacity={0.78}
          roughness={0.22}
          metalness={0.12}
          clearcoat={0.8}
          clearcoatRoughness={0.2}
        />
      </RoundedBox>

      <RoundedBox args={[2.18, 1.51, 0.04]} radius={0.14} smoothness={4} position={[0, 0, -0.02]}>
        <meshBasicMaterial
          color={rimColor}
          transparent
          opacity={authState === 'success' ? 0.45 : hovered ? 0.36 : 0.18}
        />
      </RoundedBox>

      {texture && (
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[2.06, 1.4]} />
          <meshBasicMaterial map={texture} transparent />
        </mesh>
      )}
    </group>
  )
}

function CardStackScene({ accentColor, isTouch, variant, authState }) {
  const groupRef = useRef(null)
  const ringRef = useRef(null)
  const errorStartRef = useRef(0)

  useEffect(() => {
    if (authState === 'error') {
      errorStartRef.current = performance.now()
    }
  }, [authState])

  useFrame((state, delta) => {
    const g = groupRef.current
    if (g) {
      const t = state.clock.elapsedTime
      const targetRx = isTouch ? Math.sin(t * 0.55) * 0.09 : -state.pointer.y * 0.24
      const targetRy = isTouch ? Math.cos(t * 0.45) * 0.14 : state.pointer.x * 0.3
      const targetZ =
        authState === 'success' ? 0.55 : authState === 'focused' ? 0.22 : 0

      let jitterX = 0
      if (authState === 'error') {
        const elapsedMs = performance.now() - errorStartRef.current
        if (elapsedMs < 420) {
          jitterX = Math.sin(elapsedMs * 0.06) * 0.09 * (1 - elapsedMs / 420)
        }
      }

      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRx, Math.min(1, delta * 5))
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRy, Math.min(1, delta * 5))
      g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, Math.min(1, delta * 5))
      g.position.x = THREE.MathUtils.lerp(g.position.x, jitterX, Math.min(1, delta * 18))
    }

    const r = ringRef.current
    if (r) {
      const speed = authState === 'focused' ? 0.75 : authState === 'success' ? 1.4 : 0.28
      r.rotation.z += delta * speed
      r.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.18 + 0.55
    }
  })

  const lightColor = authState === 'error' ? '#ff6b8a' : accentColor

  return (
    <>
      <ambientLight intensity={0.85} />
      <pointLight
        position={[2.5, 2.2, 3.2]}
        intensity={authState === 'success' ? 2.8 : 1.8}
        color={lightColor}
      />
      <pointLight position={[-2.6, -1.6, 2.0]} intensity={0.9} color="#c4b5fd" />

      <group ref={groupRef}>
        {variant === 'auth' && (
          <Torus ref={ringRef} args={[1.62, 0.018, 16, 72]} rotation={[0.55, 0.2, 0]}>
            <meshBasicMaterial color={lightColor} transparent opacity={0.42} />
          </Torus>
        )}

        <FloatingDocCard
          position={[-0.45, -0.25, -0.55]}
          rotation={[0.04, 0.16, 0.14]}
          label="PPTX"
          chipColor="#f4bc70"
          accentColor={accentColor}
          floatOffset={0}
          authState={authState}
        />
        <FloatingDocCard
          position={[0.42, 0.22, -0.22]}
          rotation={[-0.03, -0.14, -0.12]}
          label="DOCX"
          chipColor="#87adef"
          accentColor={accentColor}
          floatOffset={2.1}
          authState={authState}
        />
        <FloatingDocCard
          position={[-0.05, 0.02, 0.28]}
          rotation={[0.02, -0.05, 0.04]}
          label="PDF"
          chipColor={accentColor}
          accentColor={accentColor}
          floatOffset={4.2}
          authState={authState}
        />
      </group>

      <Sparkles
        count={variant === 'auth' ? 22 : 18}
        scale={[3.8, 2.4, 2]}
        size={2.4}
        speed={authState === 'focused' ? 0.65 : 0.35}
        opacity={0.75}
        color={lightColor}
      />
    </>
  )
}

export default function Hero3DCanvas({ paused = false, variant = 'home', authState = 'idle' }) {
  const { theme } = useTheme()
  const [accentColor, setAccentColor] = useState('#d4f53c')
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
    setAccentColor(val || (theme === 'Violet' ? '#a78bfa' : '#d4f53c'))
  }, [theme])

  useEffect(() => {
    setIsTouch(window.matchMedia('(pointer: coarse)').matches)
  }, [])

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ position: [0, 0.05, 4.4], fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <CardStackScene
        accentColor={accentColor}
        isTouch={isTouch}
        variant={variant}
        authState={authState}
      />
    </Canvas>
  )
}
