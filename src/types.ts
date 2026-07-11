/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CharacterDNA {
  name: string;
  description: string;
  headSize: number;        // e.g. 0.8 to 1.5 (default 1.0)
  bodyWidth: number;       // e.g. 0.8 to 1.5 (default 1.0)
  characterHeight: number; // e.g. 1.2 to 2.2 (default 1.6)
  coatLength: number;      // e.g. 0.6 to 1.6 (default 1.1)
  primaryCoatColor: string;// e.g. "#EAB308" (yellow raincoat)
  armMetallic: number;     // 0.0 to 1.0 (default 0.9)
  motionIntensity: number; // 0.0 to 2.0 (default 1.0)
  backpackSize: number;    // 0.5 to 1.5 (default 1.0)
  faceExpression: 'suspicious' | 'charming' | 'neutral' | 'wink';
  armType: 'mechanical' | 'regular' | 'cyber';

  // NEW EDITABLE PROPERTIES for each region
  // Head
  headYOffset: number;     // -0.2 to 0.2 (default 0.0)
  eyeSize: number;         // 0.5 to 1.5 (default 1.0)
  // Raincoat
  coatWidth: number;       // 0.8 to 1.5 (default 1.0)
  coatRoughness: number;   // 0.0 to 1.0 (default 0.25)
  // Mechanical arm
  armLength: number;       // 0.8 to 1.5 (default 1.0)
  armBulk: number;         // 0.8 to 1.5 (default 1.0)
  armAccentColor: string;  // Hex color e.g. "#b45309" (amber)
  // Backpack
  backpackVisible: boolean;// true or false (default true)
  // Legs
  legLength: number;       // 0.8 to 1.5 (default 1.0)
  legStance: number;       // 0.8 to 1.5 (default 1.0)
  // Animation extra
  awkwardness: number;     // 0.0 to 2.0 (default 1.0) affects walks
}

export interface CharacterLocks {
  preserveFace: boolean;       // Prevents changes to faceExpression, eyeSize, head parts
  preserveSilhouette: boolean; // Prevents changes to height, torso width, headSize, legs stance/length
  preservePalette: boolean;    // Prevents changes to raincoat color, arm accent color
  preserveArm: boolean;        // Prevents changes to mechanical arm type, metallic, bulk, length

  // Compatibility fields for UI locks
  identity?: boolean;
  body?: boolean;
  face?: boolean;
  clothing?: boolean;
  arm?: boolean;
  materials?: boolean;
  motion?: boolean;
}

export type AgentStatus = 'idle' | 'working' | 'completed' | 'failed';

export interface AgentDefinition {
  id: string;
  name: string;
  specialty: string;
  icon: string; // Lucide icon identifier
  status: AgentStatus;
  progress: number; // 0 to 100
  logMessage: string;
}

export interface AgentRunEvent {
  id: string;
  agentId: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface CharacterVersion {
  id: string;
  version: string;
  name: string;
  timestamp: string;
  prompt: string;
  dna: CharacterDNA;
  locks: CharacterLocks;
}

export type AnimationPreset = 'idle' | 'walk' | 'wave' | 'startled' | 'none';

export interface AnimationState {
  current: AnimationPreset;
  speed: number;
}
