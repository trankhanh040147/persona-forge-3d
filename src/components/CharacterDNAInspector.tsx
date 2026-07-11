/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Lock, 
  Unlock, 
  Info,
  Sliders,
  Sparkles,
  Shirt,
  Disc,
  Activity,
  Smile
} from 'lucide-react';
import { CharacterDNA, CharacterLocks } from '../types';

interface CharacterDNAInspectorProps {
  dna: CharacterDNA;
  onChangeDNA: (dna: CharacterDNA) => void;
  locks: CharacterLocks;
  onChangeLocks: (locks: CharacterLocks) => void;
  selectedRegion?: string | null;
}

const PRESET_COLORS = [
  { hex: "#EAB308", name: "Raincoat Yellow" },
  { hex: "#06B6D4", name: "Cyber Cyan" },
  { hex: "#7C3AED", name: "Velvet Purple" },
  { hex: "#F97316", name: "Safety Orange" },
  { hex: "#E11D48", name: "Laser Rose" },
  { hex: "#15803D", name: "Moss Green" },
];

export function CharacterDNAInspector({
  dna,
  onChangeDNA,
  locks,
  onChangeLocks,
  selectedRegion = null
}: CharacterDNAInspectorProps) {
  const [activeTab, setActiveTab] = useState<'parameters' | 'locks'>('parameters');

  const isSectionHighlighted = (section: 'identity' | 'body' | 'face' | 'clothing' | 'arm' | 'motion') => {
    if (!selectedRegion) return false;
    if (section === 'body' && ['head', 'torso', 'legs', 'boots', 'left_arm'].includes(selectedRegion)) return true;
    if (section === 'face' && ['face', 'head'].includes(selectedRegion)) return true;
    if (section === 'clothing' && ['raincoat'].includes(selectedRegion)) return true;
    if (section === 'arm' && ['mechanical_arm'].includes(selectedRegion)) return true;
    if (section === 'motion' && ['backpack'].includes(selectedRegion)) return true;
    return false;
  };

  const updateDNAField = (field: keyof CharacterDNA, value: any) => {
    onChangeDNA({
      ...dna,
      [field]: value
    });
  };

  const toggleLockField = (field: keyof CharacterLocks) => {
    const newValue = !locks[field];
    const updatedLocks = {
      ...locks,
      [field]: newValue
    };
    
    // Unify high-level UI locks with granular mesh-editing locks
    if (field === 'body') {
      updatedLocks.preserveSilhouette = newValue;
    } else if (field === 'face') {
      updatedLocks.preserveFace = newValue;
    } else if (field === 'clothing') {
      updatedLocks.preservePalette = newValue;
    } else if (field === 'arm') {
      updatedLocks.preserveArm = newValue;
    }

    onChangeLocks(updatedLocks);
  };

  return (
    <div className="w-full h-full bg-[#111111] flex flex-col overflow-hidden">
      {/* Panel Header with Sub-tabs */}
      <div className="p-4 border-b border-white/5 bg-[#111111] flex items-center justify-between">
        <div>
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Character DNA</h2>
        </div>
        
        {/* Simple segmented control for Tab */}
        <div className="flex bg-neutral-900 p-1 rounded-md border border-white/5">
          <button
            onClick={() => setActiveTab('parameters')}
            className={`px-2.5 py-1 text-[10px] font-mono rounded transition-all cursor-pointer ${
              activeTab === 'parameters'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            METRICS
          </button>
          <button
            onClick={() => setActiveTab('locks')}
            className={`px-2.5 py-1 text-[10px] font-mono rounded transition-all flex items-center gap-1 cursor-pointer ${
              activeTab === 'locks'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            LOCKS
            {Object.values(locks).some(Boolean) && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'parameters' ? (
        <div className="flex-grow overflow-y-auto p-4 space-y-5 custom-scrollbar">
          {/* SECTION 1: IDENTITY & TEXT DESCRIPTION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-neutral-500" />
                Identity Card
              </span>
              <button 
                onClick={() => toggleLockField('identity')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
                title="Lock metadata identity state"
              >
                {locks.identity ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>
            
            <div className="space-y-2.5">
              <div>
                <label className="text-[10px] font-mono text-neutral-500 block mb-1">Character Identifier</label>
                <input
                  type="text"
                  value={dna.name}
                  onChange={(e) => updateDNAField('name', e.target.value)}
                  className="w-full bg-neutral-900 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-medium"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono text-neutral-500 block mb-1">Concept Synopsis</label>
                <textarea
                  value={dna.description}
                  onChange={(e) => updateDNAField('description', e.target.value)}
                  rows={2}
                  className="w-full bg-neutral-900 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500/50 font-mono resize-none leading-relaxed text-neutral-300"
                />
              </div>
            </div>
          </div>

          <hr className="border-white/5" />

          {/* SECTION 2: PHYSICAL GEOMETRY (BODY) */}
          <div className={`space-y-3.5 p-2.5 rounded-xl border transition-all duration-300 ${
            isSectionHighlighted('body')
              ? 'bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/10'
              : 'border-transparent bg-transparent'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-neutral-500" />
                Physical Geometry
              </span>
              <button 
                onClick={() => toggleLockField('body')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
              >
                {locks.body ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {/* Head scale */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Head Scale</span>
                  <span className="text-white">{dna.headSize.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.80"
                  max="1.50"
                  step="0.05"
                  value={dna.headSize}
                  onChange={(e) => updateDNAField('headSize', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>

              {/* Body width */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Torso Chassis Width</span>
                  <span className="text-white">{dna.bodyWidth.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.80"
                  max="1.50"
                  step="0.05"
                  value={dna.bodyWidth}
                  onChange={(e) => updateDNAField('bodyWidth', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>

              {/* Character Height */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Skeletal Height</span>
                  <span className="text-white">{dna.characterHeight.toFixed(2)}m</span>
                </div>
                <input
                  type="range"
                  min="1.20"
                  max="2.20"
                  step="0.05"
                  value={dna.characterHeight}
                  onChange={(e) => updateDNAField('characterHeight', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>
            </div>
          </div>

          <hr className="border-white/5" />

          {/* SECTION 3: DIGITAL VISOR EXPRESSION */}
          <div className={`space-y-3 p-2.5 rounded-xl border transition-all duration-300 ${
            isSectionHighlighted('face')
              ? 'bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/10'
              : 'border-transparent bg-transparent'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Smile className="w-3.5 h-3.5 text-neutral-500" />
                Visor Display (Face)
              </span>
              <button 
                onClick={() => toggleLockField('face')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
              >
                {locks.face ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['suspicious', 'charming', 'neutral', 'wink'] as const).map((expr) => (
                <button
                  key={expr}
                  onClick={() => updateDNAField('faceExpression', expr)}
                  className={`px-3 py-1.5 rounded-md border text-[11px] font-mono text-center capitalize transition-all cursor-pointer ${
                    dna.faceExpression === expr
                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 font-semibold'
                      : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white hover:border-white/10'
                  }`}
                >
                  {expr}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-white/5" />

          {/* SECTION 4: APPAREL LAYER (CLOTHING) */}
          <div className={`space-y-3.5 p-2.5 rounded-xl border transition-all duration-300 ${
            isSectionHighlighted('clothing')
              ? 'bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/10'
              : 'border-transparent bg-transparent'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Shirt className="w-3.5 h-3.5 text-neutral-500" />
                Apparel Layer
              </span>
              <button 
                onClick={() => toggleLockField('clothing')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
              >
                {locks.clothing ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {/* Coat Length */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Outer Coat Hem</span>
                  <span className="text-white">{dna.coatLength.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.60"
                  max="1.60"
                  step="0.05"
                  value={dna.coatLength}
                  onChange={(e) => updateDNAField('coatLength', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>

              {/* Coat color swatch picker */}
              <div>
                <label className="text-[10px] font-mono text-neutral-500 block mb-2">Coat Colorstory Swatch</label>
                <div className="flex items-center gap-2">
                  <div className="grid grid-cols-6 gap-2 flex-grow">
                    {PRESET_COLORS.map((col) => (
                      <button
                        key={col.hex}
                        onClick={() => updateDNAField('primaryCoatColor', col.hex)}
                        className="w-full aspect-square rounded-sm border border-white/5 transition-all relative group cursor-pointer"
                        style={{ backgroundColor: col.hex }}
                        title={col.name}
                      >
                        {dna.primaryCoatColor === col.hex && (
                          <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-black rounded-full"></span>
                        )}
                      </button>
                    ))}
                  </div>
                  {/* Custom color picker */}
                  <input
                    type="color"
                    value={dna.primaryCoatColor}
                    onChange={(e) => updateDNAField('primaryCoatColor', e.target.value)}
                    className="w-8 h-8 rounded bg-neutral-900 border border-white/5 cursor-pointer p-0.5 overflow-hidden"
                    title="Custom Palette Picker"
                  />
                </div>
              </div>
            </div>
          </div>

          <hr className="border-white/5" />

          {/* SECTION 5: MECHANICAL ARM COMPONENT */}
          <div className={`space-y-3.5 p-2.5 rounded-xl border transition-all duration-300 ${
            isSectionHighlighted('arm')
              ? 'bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/10'
              : 'border-transparent bg-transparent'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-neutral-500" />
                Mechanical arm
              </span>
              <button 
                onClick={() => toggleLockField('arm')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
              >
                {locks.arm ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {/* Arm type */}
              <div>
                <label className="text-[10px] font-mono text-neutral-500 block mb-1.5">Limb Topology</label>
                <div className="flex bg-neutral-900 p-1 rounded-md border border-white/5">
                  {(['mechanical', 'cyber', 'regular'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => updateDNAField('armType', type)}
                      className={`flex-grow py-1 text-[10px] font-mono rounded capitalize transition-all cursor-pointer ${
                        dna.armType === type
                          ? 'bg-neutral-800 text-blue-400 font-medium'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metallic level slider */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Alloy Metallic Level</span>
                  <span className="text-white">{Math.round(dna.armMetallic * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.00"
                  max="1.00"
                  step="0.05"
                  value={dna.armMetallic}
                  onChange={(e) => updateDNAField('armMetallic', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>
            </div>
          </div>

          <hr className="border-white/5" />

          {/* SECTION 6: MOTION & DYNAMICS */}
          <div className={`space-y-3.5 p-2.5 rounded-xl border transition-all duration-300 ${
            isSectionHighlighted('motion')
              ? 'bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/10'
              : 'border-transparent bg-transparent'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-neutral-500" />
                Kinematics & Dynamics
              </span>
              <button 
                onClick={() => toggleLockField('motion')}
                className="text-[10px] font-mono flex items-center gap-1 transition-all cursor-pointer"
              >
                {locks.motion ? (
                  <span className="text-blue-400 flex items-center gap-1"><Lock className="w-3 h-3" /> LOCKED</span>
                ) : (
                  <span className="text-neutral-500 hover:text-white flex items-center gap-1"><Unlock className="w-3 h-3" /> UNLOCKED</span>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {/* Motion amplitude */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Motion Intensity Amplitude</span>
                  <span className="text-white">{dna.motionIntensity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.00"
                  max="2.00"
                  step="0.10"
                  value={dna.motionIntensity}
                  onChange={(e) => updateDNAField('motionIntensity', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>

              {/* Backpack size extra slider */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-neutral-400">Survival Pack Capacity</span>
                  <span className="text-white">{dna.backpackSize.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.50"
                  max="1.50"
                  step="0.05"
                  value={dna.backpackSize}
                  onChange={(e) => updateDNAField('backpackSize', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer bg-neutral-900"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* IDENTITY LOCKS MANAGEMENT TAB */
        <div className="flex-grow overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[#111111]">
          <div className="p-3 border border-yellow-500/20 bg-yellow-500/5 rounded-lg text-xs text-neutral-400 space-y-2 leading-relaxed">
            <div className="flex items-center gap-1.5 text-yellow-500/80 font-semibold font-mono text-[10px]">
              <Sparkles className="w-3.5 h-3.5" />
              IDENTITY GUARDIAN
            </div>
            <p className="text-[10px] text-yellow-500/80 leading-relaxed">
              Preservation active. Core aesthetic traits locked for consistency when special agents modify prompt parameters.
            </p>
          </div>

          <div className="space-y-2 font-mono">
            {(Object.keys(locks) as Array<keyof CharacterLocks>).map((key) => {
              const label = key.toUpperCase();
              const isLocked = locks[key];
              
              return (
                <button
                  key={key}
                  onClick={() => toggleLockField(key)}
                  className={`w-full p-3 rounded-lg border flex items-center justify-between text-xs transition-all cursor-pointer ${
                    isLocked
                      ? 'bg-blue-500/5 border-blue-500/20 text-blue-400'
                      : 'bg-neutral-900/40 border-white/5 text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                  }`}
                >
                  <div className="flex flex-col items-start gap-1 text-left">
                    <span className="font-semibold text-xs">{label}</span>
                    <span className="text-[9px] text-neutral-500 lowercase leading-normal">
                      {key === 'identity' && 'Locks character naming and description lore'}
                      {key === 'body' && 'Preserves scale, skeletal height, and chassis width'}
                      {key === 'face' && 'Locks visual display expressions and goggles'}
                      {key === 'clothing' && 'Keeps coat colors and hem boundaries active'}
                      {key === 'arm' && 'Locks metallurgy parameters and hand types'}
                      {key === 'materials' && 'Locks reflective roughness and surface layers'}
                      {key === 'motion' && 'Locks movement intensity speed limits'}
                    </span>
                  </div>
                  
                  <div className={`p-1.5 rounded border shrink-0 ml-3 ${
                    isLocked 
                      ? 'bg-blue-500/10 border-blue-500/25 text-blue-400' 
                      : 'bg-neutral-900 border-white/5 text-neutral-600'
                  }`}>
                    {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer statistics indicator */}
      <div className="p-3 border-t border-white/5 bg-[#0C0C0C] flex items-center justify-between text-[10px] font-mono text-neutral-500">
        <span>ACTIVE BOUNDING BOX</span>
        <span>
          {dna.bodyWidth.toFixed(1)} x {dna.characterHeight.toFixed(1)} x {dna.backpackSize.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
