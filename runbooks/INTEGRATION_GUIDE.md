# Component Integration Guide

## ✅ Completed Setup

### 1. Dependencies Installed
- ✅ Tailwind CSS v3
- ✅ PostCSS & Autoprefixer
- ✅ Three.js
- ✅ @react-three/fiber v8.15.0 (compatible with React 18)
- ✅ @types/three

### 2. Project Structure Created
```
src/renderer/
  ├── components/
  │   └── ui/
  │       └── background-paper-shaders.tsx  ✅ Created
  ├── index.css                              ✅ Created (Tailwind + theme variables)
  └── main.tsx                               ✅ Updated to import CSS
```

### 3. Configuration Files
- ✅ `tailwind.config.js` - Tailwind configuration
- ✅ `postcss.config.js` - PostCSS configuration

## 📦 Component Location

The shader component has been created at:
**`src/renderer/components/ui/background-paper-shaders.tsx`**

This follows the shadcn convention where components are stored in `/components/ui/` for better organization and reusability.

## 🎨 Usage Example

To use the shader components in your app, you'll need to wrap them in a React Three Fiber Canvas:

```tsx
import { Canvas } from '@react-three/fiber'
import { ShaderPlane, EnergyRing } from './components/ui/background-paper-shaders'

function ShaderBackground() {
  return (
    <Canvas>
      <ShaderPlane position={[0, 0, 0]} color1="#ff5722" color2="#ffffff" />
      <EnergyRing radius={1.5} position={[0, 0, -1]} />
    </Canvas>
  )
}
```

## 🔧 Important Notes

1. **React Three Fiber Canvas Required**: The shader components must be rendered inside a `<Canvas>` component from `@react-three/fiber`. This creates the WebGL context needed for Three.js.

2. **TypeScript Types**: The component uses proper TypeScript types for Three.js materials to avoid runtime errors.

3. **Tailwind CSS**: Tailwind is now set up and can be used throughout your app. The theme variables from the provided CSS are available for use.

4. **Component Props**:
   - `ShaderPlane`: Accepts `position`, `color1`, and `color2` props
   - `EnergyRing`: Accepts `radius` and `position` props

## 🚀 Next Steps

1. **Import and use the component** in your App.tsx or any other component
2. **Wrap with Canvas**: Remember to wrap shader components in a `<Canvas>` from `@react-three/fiber`
3. **Style with Tailwind**: You can now use Tailwind utility classes throughout your app

## 📝 Example Integration in App.tsx

```tsx
import { Canvas } from '@react-three/fiber'
import { ShaderPlane } from './components/ui/background-paper-shaders'

// In your component:
<div className="w-full h-screen relative">
  <Canvas className="absolute inset-0">
    <ShaderPlane position={[0, 0, 0]} />
  </Canvas>
  {/* Your existing UI content */}
</div>
```

