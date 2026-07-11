/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CharacterDNA, AgentDefinition, CharacterVersion, CharacterLocks } from '../types';

export const INITIAL_DNA_MOMO: CharacterDNA = {
  name: "Momo",
  description: "A compact robot repairer living in a flooded city. He wears an old yellow raincoat, has a homemade mechanical right arm, and moves with awkward but energetic confidence.",
  headSize: 1.2,
  bodyWidth: 1.1,
  characterHeight: 1.3,
  coatLength: 1.2,
  primaryCoatColor: "#EAB308", // Yellow raincoat
  armMetallic: 0.9,
  motionIntensity: 1.2,
  backpackSize: 1.2,
  faceExpression: 'suspicious',
  armType: 'mechanical',
  headYOffset: 0.0,
  eyeSize: 1.0,
  coatWidth: 1.0,
  coatRoughness: 0.25,
  armLength: 1.0,
  armBulk: 1.0,
  armAccentColor: "#b45309",
  backpackVisible: true,
  legLength: 1.0,
  legStance: 1.0,
  awkwardness: 1.2
};

export const PRESET_DNA_RONIN: CharacterDNA = {
  name: "Ronin-7",
  description: "A neon-plated cyberpunk bounty hunter with sleek holographic face mask, high-tech carbon arm, and sharp agile stance.",
  headSize: 0.9,
  bodyWidth: 0.8,
  characterHeight: 1.9,
  coatLength: 0.7,
  primaryCoatColor: "#06B6D4", // Neon Cyan
  armMetallic: 0.4,
  motionIntensity: 1.7,
  backpackSize: 0.7,
  faceExpression: 'wink',
  armType: 'cyber',
  headYOffset: 0.0,
  eyeSize: 0.8,
  coatWidth: 0.9,
  coatRoughness: 0.4,
  armLength: 1.1,
  armBulk: 0.9,
  armAccentColor: "#ec4899",
  backpackVisible: true,
  legLength: 1.2,
  legStance: 0.85,
  awkwardness: 0.2
};

export const PRESET_DNA_ALBIE: CharacterDNA = {
  name: "Albie",
  description: "A cozy clockwork alchemist wearing a deep velvet explorer robe, brass goggles, and carrying an oversized crystal backpack.",
  headSize: 1.4,
  bodyWidth: 1.3,
  characterHeight: 1.5,
  coatLength: 1.5,
  primaryCoatColor: "#7C3AED", // Velvet Purple
  armMetallic: 0.85,
  motionIntensity: 0.5,
  backpackSize: 1.4,
  faceExpression: 'charming',
  armType: 'regular',
  headYOffset: 0.05,
  eyeSize: 1.2,
  coatWidth: 1.2,
  coatRoughness: 0.8,
  armLength: 0.95,
  armBulk: 1.15,
  armAccentColor: "#d97706",
  backpackVisible: true,
  legLength: 0.9,
  legStance: 1.1,
  awkwardness: 0.7
};

export const INITIAL_LOCKS: CharacterLocks = {
  preserveFace: false,
  preserveSilhouette: false,
  preservePalette: false,
  preserveArm: false,
  identity: false,
  body: false,
  face: false,
  clothing: false,
  arm: false,
  materials: false,
  motion: false,
};

export const PRESET_PROMPTS = [
  {
    id: "momo",
    label: "Momo the Repairer",
    prompt: "Create a compact robot repairer who lives in a flooded city. He wears an old yellow raincoat, has a homemade mechanical right arm, and moves with awkward confidence."
  },
  {
    id: "ronin",
    label: "Cyberpunk Ronin",
    prompt: "A neon-plated cyberpunk bounty hunter with sleek holographic face mask, high-tech carbon arm, and sharp agile stance."
  },
  {
    id: "albie",
    label: "Clockwork Alchemist",
    prompt: "A cozy clockwork alchemist wearing a deep velvet explorer robe, brass goggles, carrying an oversized crystal backpack."
  }
];

export const INITIAL_AGENTS: AgentDefinition[] = [
  {
    id: "director",
    name: "Character Director",
    specialty: "Creative vision & lore logic",
    icon: "UserCheck",
    status: "completed",
    progress: 100,
    logMessage: "DNA sequence synthesized for Momo"
  },
  {
    id: "artist",
    name: "Concept Artist",
    specialty: "Color palette & mood design",
    icon: "Palette",
    status: "completed",
    progress: 100,
    logMessage: "Color story matched: flooded industrial yellow & rusted brass"
  },
  {
    id: "geometry",
    name: "Geometry Agent",
    specialty: "High-fidelity procedural meshes",
    icon: "Box",
    status: "completed",
    progress: 100,
    logMessage: "Hunched chassis & mechanical arm structures positioned"
  },
  {
    id: "material",
    name: "Material Agent",
    specialty: "Procedural shaders & metalness",
    icon: "Sparkles",
    status: "completed",
    progress: 100,
    logMessage: "Applied rainwear vinyl shader & high-contrast steel specularity"
  },
  {
    id: "rigging",
    name: "Rigging Agent",
    specialty: "Bone maps & joint constraints",
    icon: "Activity",
    status: "completed",
    progress: 100,
    logMessage: "Skeletal weight maps assigned to mechanical shoulder pivot"
  },
  {
    id: "motion",
    name: "Motion Agent",
    specialty: "Awkward energetic keyframes",
    icon: "Compass",
    status: "completed",
    progress: 100,
    logMessage: "Calibrated 1.2Hz asymmetrical hobble cycle"
  },
  {
    id: "guardian",
    name: "Identity Guardian",
    specialty: "Lock & state integrity",
    icon: "ShieldAlert",
    status: "completed",
    progress: 100,
    logMessage: "State lock validated: no locks active during initial load"
  },
  {
    id: "optimizer",
    name: "Web Optimizer",
    specialty: "Buffer compaction & drawcalls",
    icon: "Cpu",
    status: "completed",
    progress: 100,
    logMessage: "Mesh structures merged, optimized for immediate ThreeJS render"
  }
];

export const INITIAL_VERSIONS: CharacterVersion[] = [
  {
    id: "v1",
    version: "v1",
    name: "Momo (Origin)",
    timestamp: "10:15 AM",
    prompt: "Create a compact robot repairer who lives in a flooded city. He wears an old yellow raincoat, has a homemade mechanical right arm, and moves with awkward confidence.",
    dna: INITIAL_DNA_MOMO,
    locks: INITIAL_LOCKS
  }
];
