/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { 
  RefreshCcw, 
  RotateCw, 
  Play, 
  Hand, 
  Grid, 
  Sun, 
  Lightbulb, 
  Compass,
  AlertTriangle,
  X,
  Lock
} from 'lucide-react';
import { CharacterDNA, CharacterLocks, AnimationPreset } from '../types';
import { CharacterModel } from './CharacterModel';

interface ThreeViewportProps {
  dna: CharacterDNA;
  onChangeDNA: (dna: CharacterDNA) => void;
  animationPreset: AnimationPreset;
  setAnimationPreset: (preset: AnimationPreset) => void;
  wireframe: boolean;
  setWireframe: (w: boolean) => void;
  selectedRegion: string | null;
  onSelectRegion: (region: string | null) => void;
  locks: CharacterLocks;
}

type LightingPreset = 'cinema' | 'daylight' | 'spotlight';

export function ThreeViewport({
  dna,
  onChangeDNA,
  animationPreset,
  setAnimationPreset,
  wireframe,
  setWireframe,
  selectedRegion,
  onSelectRegion,
  locks
}: ThreeViewportProps) {
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('cinema');
  const [canvasLoading, setCanvasLoading] = useState<boolean>(true);
  
  const orbitControlsRef = useRef<any>(null);

  // Detect WebGL capability safely on mount
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setHasWebGL(false);
      }
    } catch (e) {
      setHasWebGL(false);
    }
    
    // Simulate loading completion for smooth UX transitions
    const timer = setTimeout(() => {
      setCanvasLoading(false);
    }, 850);
    return () => clearTimeout(timer);
  }, []);

  const handleResetCamera = () => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.reset();
    }
  };

  // Render a responsive, elegant 2D layout fallback if WebGL is unavailable
  const updateDnaField = (key: keyof CharacterDNA, value: any) => {
    onChangeDNA({
      ...dna,
      [key]: value
    });
  };

  const renderSlider = (
    label: string,
    key: keyof CharacterDNA,
    min: number,
    max: number,
    step: number,
    isLocked: boolean,
    lockMessage: string
  ) => {
    const value = dna[key] as number;
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-neutral-400">{label}</span>
          <div className="flex items-center gap-1">
            <span className={isLocked ? 'text-amber-500 font-semibold' : 'text-neutral-300 font-semibold'}>
              {value !== undefined && typeof value === 'number' ? value.toFixed(2) : value}
            </span>
            {isLocked && <Lock className="w-2.5 h-2.5 text-amber-500" />}
          </div>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value || 0}
          disabled={isLocked}
          onChange={(e) => updateDnaField(key, parseFloat(e.target.value))}
          className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-40 disabled:cursor-not-allowed"
        />
        {isLocked && (
          <span className="text-[8px] font-mono text-amber-500/80">
            Locked: {lockMessage}
          </span>
        )}
      </div>
    );
  };

  const renderContextControls = () => {
    if (!selectedRegion) return null;

    const coatColors = [
      { name: 'Classic Yellow', hex: '#EAB308' },
      { name: 'Neon Green', hex: '#22C55E' },
      { name: 'Vibrant Orange', hex: '#F97316' },
      { name: 'Obsidian Black', hex: '#1E293B' },
      { name: 'Crimson Red', hex: '#EF4444' }
    ];

    const armAccentColors = [
      { name: 'Copper Orange', hex: '#b45309' },
      { name: 'Plasma Cyan', hex: '#06b6d4' },
      { name: 'Radioactive Purple', hex: '#a855f7' },
      { name: 'Steel Grey', hex: '#64748b' }
    ];

    switch (selectedRegion) {
      case 'head':
        return (
          <>
            {renderSlider('Head Scale', 'headSize', 0.8, 1.5, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
            {renderSlider('Head Height Offset', 'headYOffset', -0.2, 0.2, 0.02, !!(locks.preserveFace || locks.face), 'Face active')}
          </>
        );

      case 'face':
        const faceIsLocked = !!(locks.preserveFace || locks.face);
        return (
          <>
            {renderSlider('Eye Scanner Size', 'eyeSize', 0.5, 1.5, 0.05, faceIsLocked, 'Face active')}
            <div className="flex flex-col gap-1.5 mt-1">
              <span className="text-[11px] font-mono text-neutral-400">Visor Expression</span>
              <div className="grid grid-cols-2 gap-1 bg-neutral-900/50 p-1 rounded-md border border-white/5">
                {(['neutral', 'suspicious', 'charming', 'wink'] as const).map((expr) => (
                  <button
                    key={expr}
                    disabled={faceIsLocked}
                    onClick={() => updateDnaField('faceExpression', expr)}
                    className={`py-1 rounded text-[10px] font-mono capitalize transition-all cursor-pointer ${
                      dna.faceExpression === expr
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold'
                        : 'text-neutral-500 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    {expr}
                  </button>
                ))}
              </div>
              {faceIsLocked && (
                <span className="text-[8px] font-mono text-amber-500/80">
                  Locked: Face active
                </span>
              )}
            </div>
          </>
        );

      case 'torso':
        return (
          <>
            {renderSlider('Chassis Width', 'bodyWidth', 0.8, 1.5, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
            {renderSlider('Skeletal Height', 'characterHeight', 1.2, 2.2, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
          </>
        );

      case 'raincoat':
        const clothingIsLocked = !!(locks.preserveSilhouette || locks.clothing);
        const paletteIsLocked = !!(locks.preservePalette || locks.clothing);
        return (
          <>
            {renderSlider('Outer Coat Hem', 'coatLength', 0.6, 1.6, 0.05, clothingIsLocked, 'Silhouette active')}
            {renderSlider('Raincoat Flare', 'coatWidth', 0.8, 1.5, 0.05, clothingIsLocked, 'Silhouette active')}
            {renderSlider('Material Roughness', 'coatRoughness', 0.0, 1.0, 0.05, !!(locks.materials || locks.clothing), 'Materials active')}
            
            <div className="flex flex-col gap-1.5 mt-1">
              <span className="text-[11px] font-mono text-neutral-400">Raincoat Color</span>
              <div className="flex items-center gap-1.5">
                <div className="grid grid-cols-5 gap-1.5 flex-grow">
                  {coatColors.map((col) => (
                    <button
                      key={col.hex}
                      disabled={paletteIsLocked}
                      onClick={() => updateDnaField('primaryCoatColor', col.hex)}
                      className="w-full aspect-square rounded border border-white/10 transition-all relative cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      style={{ backgroundColor: col.hex }}
                      title={col.name}
                    >
                      {dna.primaryCoatColor === col.hex && (
                        <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-black rounded-full"></span>
                      )}
                    </button>
                  ))}
                </div>
                <input
                  type="color"
                  value={dna.primaryCoatColor}
                  disabled={paletteIsLocked}
                  onChange={(e) => updateDnaField('primaryCoatColor', e.target.value)}
                  className="w-6 h-6 rounded bg-neutral-900 border border-white/10 cursor-pointer overflow-hidden p-0.5 disabled:opacity-30 disabled:cursor-not-allowed"
                />
              </div>
              {paletteIsLocked && (
                <span className="text-[8px] font-mono text-amber-500/80">
                  Locked: Color palette active
                </span>
              )}
            </div>
          </>
        );

      case 'mechanical_arm':
        const armIsLocked = !!(locks.preserveArm || locks.arm);
        const armColorIsLocked = !!(locks.preservePalette || locks.arm);
        return (
          <>
            <div className="flex flex-col gap-1.5 mb-1">
              <span className="text-[11px] font-mono text-neutral-400">Limb Topology</span>
              <div className="flex bg-neutral-900 p-1 rounded-md border border-white/5">
                {(['mechanical', 'cyber', 'regular'] as const).map((type) => (
                  <button
                    key={type}
                    disabled={armIsLocked}
                    onClick={() => updateDnaField('armType', type)}
                    className={`flex-grow py-1 text-[9px] font-mono rounded capitalize transition-all cursor-pointer ${
                      dna.armType === type
                        ? 'bg-neutral-800 text-blue-400 font-medium'
                        : 'text-neutral-400 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {armIsLocked && (
                <span className="text-[8px] font-mono text-amber-500/80">
                  Locked: Arm design active
                </span>
              )}
            </div>
            {renderSlider('Alloy Metalness', 'armMetallic', 0.0, 1.0, 0.05, armIsLocked, 'Arm design active')}
            {renderSlider('Limb Segment Length', 'armLength', 0.8, 1.5, 0.05, armIsLocked, 'Arm design active')}
            {renderSlider('Limb Structural Bulk', 'armBulk', 0.8, 1.5, 0.05, armIsLocked, 'Arm design active')}
            
            <div className="flex flex-col gap-1.5 mt-1">
              <span className="text-[11px] font-mono text-neutral-400">Arm Accent LED Color</span>
              <div className="flex items-center gap-1.5">
                <div className="grid grid-cols-4 gap-1.5 flex-grow">
                  {armAccentColors.map((col) => (
                    <button
                      key={col.hex}
                      disabled={armColorIsLocked}
                      onClick={() => updateDnaField('armAccentColor', col.hex)}
                      className="w-full aspect-square rounded border border-white/10 transition-all relative cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      style={{ backgroundColor: col.hex }}
                      title={col.name}
                    >
                      {dna.armAccentColor === col.hex && (
                        <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-black rounded-full"></span>
                      )}
                    </button>
                  ))}
                </div>
                <input
                  type="color"
                  value={dna.armAccentColor}
                  disabled={armColorIsLocked}
                  onChange={(e) => updateDnaField('armAccentColor', e.target.value)}
                  className="w-6 h-6 rounded bg-neutral-900 border border-white/10 cursor-pointer overflow-hidden p-0.5 disabled:opacity-30 disabled:cursor-not-allowed"
                />
              </div>
              {armColorIsLocked && (
                <span className="text-[8px] font-mono text-amber-500/80">
                  Locked: Color palette active
                </span>
              )}
            </div>
          </>
        );

      case 'left_arm':
        return (
          <>
            {renderSlider('Sleeve Length', 'armLength', 0.8, 1.5, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
          </>
        );

      case 'backpack':
        const backpackIsLocked = !!(locks.preserveSilhouette || locks.body);
        return (
          <>
            <div className="flex items-center justify-between text-[11px] font-mono mt-1 mb-1">
              <span className="text-neutral-400">Survival Pack Visibility</span>
              <input
                type="checkbox"
                disabled={backpackIsLocked}
                checked={dna.backpackVisible}
                onChange={(e) => updateDnaField('backpackVisible', e.target.checked)}
                className="w-3.5 h-3.5 accent-blue-500 cursor-pointer bg-neutral-900 border-white/10 disabled:opacity-40"
              />
            </div>
            {renderSlider('Pack Capacity', 'backpackSize', 0.5, 1.5, 0.05, backpackIsLocked, 'Silhouette active')}
          </>
        );

      case 'legs':
      case 'boots':
        return (
          <>
            {renderSlider('Leg Length Scale', 'legLength', 0.8, 1.5, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
            {renderSlider('Leg Stance Width', 'legStance', 0.8, 1.5, 0.05, !!(locks.preserveSilhouette || locks.body), 'Silhouette active')}
          </>
        );

      default:
        return null;
    }
  };

  if (!hasWebGL) {
    return (
      <div className="relative w-full h-[500px] md:h-full min-h-[420px] bg-[#121315] rounded-xl flex flex-col items-center justify-center p-6 border border-[#232529] text-center">
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-medium text-white mb-2">WebGL Not Available</h3>
        <p className="text-xs text-gray-400 max-w-sm mb-6">
          Your browser or graphics hardware doesn't support WebGL. We have loaded a high-fidelity blueprint vector of <strong className="text-yellow-500">{dna.name}</strong> as an editorial fallback.
        </p>
        
        {/* Vector representation container */}
        <div className="relative w-48 h-48 bg-[#18191c] rounded-xl border border-[#232529] flex items-center justify-center overflow-hidden">
          {/* Circular shadow backing */}
          <div className="absolute bottom-4 w-32 h-4 bg-black/40 blur-md rounded-full"></div>
          
          {/* SVG Schematic representing Momo */}
          <svg className="w-32 h-32 text-gray-400 relative z-10" viewBox="0 0 100 100" fill="none">
            {/* Torso/Raincoat */}
            <path 
              d="M30 70 L70 70 L60 40 L40 40 Z" 
              fill={dna.primaryCoatColor} 
              opacity="0.9"
            />
            {/* Backpack */}
            <rect x="24" y="44" width="12" height="18" rx="2" fill="#475569" />
            {/* Mechanical shoulder */}
            <circle cx="65" cy="45" r="5" fill="#94a3b8" />
            {/* Mechanical arm struts */}
            <line x1="65" y1="45" x2="75" y2="55" stroke="#94a3b8" strokeWidth="4" />
            <line x1="75" y1="55" x2="70" y2="70" stroke="#94a3b8" strokeWidth="4" />
            {/* Claw */}
            <path d="M66 70 L70 75 M74 70 L70 75" stroke="#b45309" strokeWidth="3" />
            {/* Left sleeve */}
            <line x1="35" y1="45" x2="25" y2="55" stroke={dna.primaryCoatColor} strokeWidth="6" />
            <circle cx="23" cy="56" r="3" fill="#1e293b" />
            {/* Wheels base */}
            <circle cx="38" cy="72" r="4" fill="#0f172a" />
            <circle cx="62" cy="72" r="4" fill="#0f172a" />
            {/* Head sphere */}
            <circle cx="50" cy="30" r="14" fill="#1e293b" />
            {/* Glowing visor screen */}
            <ellipse cx="50" cy="30" rx="10" ry="6" fill="#0f172a" />
            {/* Left Eye */}
            <circle cx="46" cy="30" r="1.5" fill="#fef08a" />
            {/* Right Eye */}
            <circle cx="54" cy="30" r="1.5" fill="#fef08a" />
          </svg>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 justify-center text-[10px] font-mono text-gray-400">
          <span className="px-2 py-1 bg-[#18191c] border border-[#232529] rounded">HEIGHT: {dna.characterHeight}x</span>
          <span className="px-2 py-1 bg-[#18191c] border border-[#232529] rounded">HEAD: {dna.headSize}x</span>
          <span className="px-2 py-1 bg-[#18191c] border border-[#232529] rounded">METALNESS: {dna.armMetallic}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[400px] bg-[#0C0C0C] overflow-hidden flex flex-col group/viewport select-none">
      {/* 1. TOP STATUS BAR / METRICS DISPLAY (Aesthetic Studio Precision) */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1 pointer-events-none">
        <div className="text-[10px] font-mono tracking-widest text-neutral-500 uppercase">ACTIVE SCENE</div>
        <div className="text-sm font-semibold text-white flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
          {dna.name}
          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-neutral-900 border border-white/5 rounded text-neutral-400">
            {dna.armType === 'mechanical' ? 'PROCEDURAL-MOMO' : 'CUSTOM-SCHEMA'}
          </span>
        </div>
      </div>

      {/* VIEWPORT OVERLAYS */}
      {selectedRegion && (
        <div className="absolute top-14 left-4 z-20 px-2.5 py-1.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-md text-[11px] font-mono font-semibold flex items-center gap-1.5 backdrop-blur-md animate-fade-in shadow-md">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span>
          SELECTED PART: <span className="text-white font-bold">{selectedRegion.replace('_', ' ').toUpperCase()}</span>
        </div>
      )}

      {selectedRegion && (
        <div className="absolute top-4 right-4 z-30 w-72 bg-[#111111]/90 border border-white/5 rounded-xl p-4 flex flex-col gap-3 backdrop-blur-md shadow-2xl animate-slide-in">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-[10px] font-mono tracking-wider text-blue-400 uppercase font-bold">
              {selectedRegion.replace('_', ' ').replace('-', ' ')} Parameters
            </span>
            <button 
              onClick={() => onSelectRegion(null)}
              className="text-neutral-500 hover:text-white transition-all cursor-pointer p-0.5 rounded hover:bg-white/5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="flex flex-col gap-3.5 max-h-[280px] overflow-y-auto pr-1">
            {renderContextControls()}
          </div>
        </div>
      )}

      {/* 2. THREE-POINT LIGHTING AND COMPASS INDICATORS */}
      <div className="absolute bottom-16 right-4 z-20 flex gap-2 pointer-events-none">
        <div className="px-2.5 py-1.5 bg-[#111111]/90 border border-white/5 rounded-lg text-[10px] font-mono text-neutral-400 flex items-center gap-1.5 backdrop-blur-md">
          <Compass className="w-3.5 h-3.5 text-neutral-500" />
          <span>DRAG TO ROTATE / WHEEL TO ZOOM</span>
        </div>
      </div>

      {/* 3. CORE WEBGL RENDERING WEB CANVAS */}
      <div className="w-full flex-grow relative viewport-canvas bg-[#0C0C0C]">
        {canvasLoading && (
          <div className="absolute inset-0 z-10 bg-[#0C0C0C] flex flex-col items-center justify-center gap-3">
            <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-xs font-mono text-neutral-500">Compiling shader pipelines...</p>
          </div>
        )}

        <Suspense fallback={null}>
          <Canvas
            shadows
            camera={{ position: [0, 0.8, 3.2], fov: 45 }}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
            onPointerMissed={() => onSelectRegion(null)}
          >
            <color attach="background" args={['#0C0C0C']} />
            
            {/* Soft, dark fog for studio backdrop depth */}
            <fog attach="fog" args={['#0C0C0C', 3, 10]} />

            {/* THREE-POINT LIGHTING CONFIGURATOR */}
            {lightingPreset === 'cinema' && (
              <>
                {/* Cinema Workshop: High atmosphere, moody shadows */}
                <ambientLight intensity={0.4} />
                <directionalLight
                  position={[5, 5, 4]}
                  intensity={1.2}
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                >
                  <object3D attach="target" position={[0, 0.5, 0]} />
                </directionalLight>
                {/* Backlit highlight (rim light) */}
                <pointLight position={[-4, 3, -3]} intensity={1.8} color="#3b82f6" />
                {/* Warm side fill */}
                <pointLight position={[3, 1, -1]} intensity={0.8} color="#60a5fa" />
              </>
            )}

            {lightingPreset === 'daylight' && (
              <>
                {/* Daylight Lab: Crisp, uniform light values */}
                <ambientLight intensity={0.85} />
                <directionalLight
                  position={[-5, 8, 5]}
                  intensity={1.8}
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                />
                <directionalLight position={[5, 2, -2]} intensity={0.5} color="#ffffff" />
              </>
            )}

            {lightingPreset === 'spotlight' && (
              <>
                {/* Studio Spotlight: Single dominant high-contrast overhead light */}
                <ambientLight intensity={0.2} />
                <spotLight
                  position={[0, 6, 2]}
                  angle={0.4}
                  penumbra={0.7}
                  intensity={4.0}
                  castShadow
                  shadow-mapSize={[2048, 2048]}
                />
                <pointLight position={[2, 0.5, 2]} intensity={0.4} />
              </>
            )}

            {/* PROC CHARACTER */}
            <CenterAnchor>
              <CharacterModel
                dna={dna}
                animationPreset={animationPreset}
                wireframe={wireframe}
                selectedRegion={selectedRegion}
                onSelectRegion={onSelectRegion}
              />
            </CenterAnchor>

            {/* GROUND PLANE GRID & CONTACT SHADOW FLOOR */}
            <gridHelper 
              args={[12, 24, '#2A2A2A', '#1A1A1A']} 
              position={[0, -0.71, 0]} 
            />

            <OrbitControls
              ref={orbitControlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.05}
              minDistance={1.5}
              maxDistance={7}
              maxPolarAngle={Math.PI / 2 + 0.05} // stop below floor
              autoRotate={autoRotate}
              autoRotateSpeed={1.2}
              target={[0, 0.3, 0]}
            />
          </Canvas>
        </Suspense>
      </div>

      {/* 4. COMPACT VIEWPORT TOOLBAR */}
      <div className="p-3 bg-[#111111] border-t border-white/5 flex flex-wrap items-center justify-between gap-3 relative z-20">
        {/* Playback animation presets */}
        <div className="flex items-center gap-1.5 bg-neutral-900 p-1 rounded-md border border-white/5">
          <button
            onClick={() => setAnimationPreset('idle')}
            className={`px-3 py-1 text-[11px] font-mono rounded transition-all flex items-center gap-1 cursor-pointer ${
              animationPreset === 'idle'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                : 'text-neutral-400 hover:text-white border border-transparent'
            }`}
            title="Continuous idle animation"
          >
            <Play className="w-3 h-3" />
            IDLE
          </button>
          <button
            onClick={() => setAnimationPreset('wave')}
            className={`px-3 py-1 text-[11px] font-mono rounded transition-all flex items-center gap-1 cursor-pointer ${
              animationPreset === 'wave'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                : 'text-neutral-400 hover:text-white border border-transparent'
            }`}
            title="Excited arm waving preset"
          >
            <Hand className="w-3 h-3" />
            WAVE
          </button>
          <button
            onClick={() => setAnimationPreset('none')}
            className={`px-2.5 py-1 text-[11px] font-mono rounded transition-all cursor-pointer ${
              animationPreset === 'none'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
            title="Static default reference pose"
          >
            STOP
          </button>
        </div>

        {/* Orbit, presets & render styles */}
        <div className="flex items-center gap-1.5">
          {/* Lighting Selector */}
          <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-md border border-white/5">
            <button
              onClick={() => setLightingPreset('cinema')}
              className={`p-1.5 rounded transition-all text-xs cursor-pointer ${
                lightingPreset === 'cinema'
                  ? 'bg-neutral-800 text-blue-400'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Cinema Workshop (Dramatic)"
            >
              <Lightbulb className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLightingPreset('daylight')}
              className={`p-1.5 rounded transition-all text-xs cursor-pointer ${
                lightingPreset === 'daylight'
                  ? 'bg-neutral-800 text-blue-400'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Daylight Lab (Neutral High-key)"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLightingPreset('spotlight')}
              className={`p-1.5 rounded transition-all text-xs cursor-pointer ${
                lightingPreset === 'spotlight'
                  ? 'bg-neutral-800 text-blue-400'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Overhead Spot (High Contrast)"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Wireframe toggle */}
          <button
            onClick={() => setWireframe(!wireframe)}
            className={`p-2 rounded border transition-all cursor-pointer ${
              wireframe
                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white'
            }`}
            title="Toggle Wireframe Blueprint Mesh"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </button>

          {/* Auto rotate toggle */}
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            className={`p-2 rounded border transition-all cursor-pointer ${
              autoRotate
                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white'
            }`}
            title="Toggle Orbit Auto-Rotation"
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin-slow' : ''}`} />
          </button>

          {/* Camera reset button */}
          <button
            onClick={handleResetCamera}
            className="p-2 bg-neutral-900 border border-white/5 text-neutral-400 hover:text-white rounded transition-all cursor-pointer"
            title="Reset Camera Target & Fit Character"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Small helper component to ensure the character stands centered relative to the floor
function CenterAnchor({ children }: { children: React.ReactNode }) {
  return <group position={[0, 0, 0]}>{children}</group>;
}
