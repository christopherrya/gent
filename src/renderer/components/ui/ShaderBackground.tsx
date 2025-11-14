import { Canvas } from '@react-three/fiber'
import { ShaderPlane, EnergyRing } from './background-paper-shaders'

interface ShaderBackgroundProps {
  className?: string
  showRing?: boolean
}

export function ShaderBackground({ className = '', showRing = false }: ShaderBackgroundProps) {
  return (
    <div 
      className={`absolute inset-0 z-0 pointer-events-none ${className}`} 
      style={{ 
        width: '100%', 
        height: '100%',
        background: 'transparent'
      }}
    >
      <Canvas
        style={{ width: '100%', height: '100%', background: 'transparent' }}
        camera={{ position: [0, 0, 2], fov: 75 }}
        gl={{ 
          alpha: true, 
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance'
        }}
      >
        <ambientLight intensity={0.5} />
        <ShaderPlane position={[0, 0, 0]} color1="#ff5722" color2="#ffffff" />
        {showRing && <EnergyRing radius={1.5} position={[0, 0, -1]} />}
      </Canvas>
    </div>
  )
}

