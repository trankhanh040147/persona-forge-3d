/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CharacterDNA, AnimationPreset } from '../types';

interface CharacterModelProps {
  dna: CharacterDNA;
  animationPreset: AnimationPreset;
  wireframe: boolean;
  selectedRegion: string | null;
  onSelectRegion: (region: string | null) => void;
}

export function CharacterModel({ 
  dna, 
  animationPreset, 
  wireframe,
  selectedRegion,
  onSelectRegion
}: CharacterModelProps) {
  const modelRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const raincoatRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const backpackRef = useRef<THREE.Group>(null);

  // Targets for smooth interpolation (crossfades)
  const targets = useRef({
    torsoY: 0,
    torsoZ: 0,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    headY: 1.35,
    headRotX: 0.1,
    headRotY: 0,
    headRotZ: 0,
    rightArmRotX: 0.1,
    rightArmRotY: 0,
    rightArmRotZ: -0.1,
    leftArmRotX: -0.1,
    leftArmRotY: 0,
    leftArmRotZ: 0.1,
    rightLegRotX: 0,
    leftLegRotX: 0,
    backpackRotX: 0,
    eyeScaleY: 1.0
  });

  // Perform smooth, physics-guided animations on the procedural joints
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const intensity = dna.motionIntensity;
    const awk = dna.awkwardness;

    if (!modelRef.current) return;

    // 1. Calculate animation target states based on current preset
    if (animationPreset === 'idle') {
      const headBob = Math.sin(time * 2.0) * 0.02 * intensity;
      const bodyBob = Math.cos(time * 2.0) * 0.015 * intensity;

      targets.current.torsoY = bodyBob;
      targets.current.torsoZ = 0;
      targets.current.torsoRotX = Math.sin(time * 1.5) * 0.015 * intensity;
      targets.current.torsoRotY = 0;
      targets.current.torsoRotZ = Math.cos(time * 1.5) * 0.01 * intensity;

      targets.current.headY = 1.35 * dna.characterHeight + dna.headYOffset + headBob;
      targets.current.headRotX = (Math.sin(time * 2.0) * 0.01 + 0.1) * intensity;
      targets.current.headRotY = Math.sin(time * 0.8) * 0.05 * intensity;
      targets.current.headRotZ = 0;

      targets.current.rightArmRotX = (Math.sin(time * 2.0) * 0.08 + 0.1) * intensity;
      targets.current.rightArmRotY = 0;
      targets.current.rightArmRotZ = (Math.cos(time * 2.0) * 0.03 - 0.05) * intensity;

      targets.current.leftArmRotX = (-Math.sin(time * 2.0) * 0.08 - 0.1) * intensity;
      targets.current.leftArmRotY = 0;
      targets.current.leftArmRotZ = (-Math.cos(time * 2.0) * 0.03 + 0.05) * intensity;

      targets.current.rightLegRotX = Math.sin(time * 3.0) * 0.02 * intensity;
      targets.current.leftLegRotX = -Math.sin(time * 3.0) * 0.02 * intensity;
      targets.current.backpackRotX = Math.sin(time * 2.0) * 0.01 * intensity;
      targets.current.eyeScaleY = 1.0;

    } else if (animationPreset === 'walk') {
      // Fast awkward bob with jerky limb swinging affected by awkwardness
      const speedMult = 5.0 + awk * 1.5;
      const swingMult = 4.5 + awk * 1.0;
      
      const headBob = Math.sin(time * speedMult) * 0.06 * intensity;
      const bodyBob = Math.cos(time * speedMult) * 0.05 * intensity;
      
      // Jerkiness formula based on awkwardness
      const jerk = Math.sin(time * swingMult) * (0.4 + awk * 0.2) * intensity;

      targets.current.torsoY = bodyBob;
      targets.current.torsoZ = Math.sin(time * swingMult) * 0.03 * intensity;
      targets.current.torsoRotX = Math.sin(time * swingMult) * 0.04 * intensity;
      targets.current.torsoRotY = Math.cos(time * swingMult * 0.5) * 0.12 * intensity;
      // Sideways waddle driven by awkwardness
      targets.current.torsoRotZ = Math.sin(time * (swingMult * 0.5)) * (0.08 + awk * 0.1) * intensity;

      targets.current.headY = 1.35 * dna.characterHeight + dna.headYOffset + headBob;
      targets.current.headRotX = (Math.sin(time * speedMult) * 0.03 + 0.15) * intensity;
      targets.current.headRotY = Math.sin(time * speedMult * 0.5) * 0.1 * intensity;
      // Sideways head tilt for awkward walks
      targets.current.headRotZ = Math.cos(time * swingMult * 0.5) * (0.05 + awk * 0.08) * intensity;

      targets.current.rightArmRotX = -jerk;
      targets.current.rightArmRotY = 0;
      targets.current.rightArmRotZ = -0.15 - Math.abs(jerk) * 0.1;

      targets.current.leftArmRotX = jerk;
      targets.current.leftArmRotY = 0;
      targets.current.leftArmRotZ = 0.15 + Math.abs(jerk) * 0.1;

      // Uneven strides if awkwardness is high
      const rightAsymmetry = 1.0 + Math.sin(time) * 0.3 * awk;
      targets.current.rightLegRotX = -Math.sin(time * swingMult * rightAsymmetry) * 0.5 * intensity;
      targets.current.leftLegRotX = Math.sin(time * swingMult) * 0.5 * intensity;
      targets.current.backpackRotX = Math.sin(time * speedMult) * 0.05 * intensity;
      targets.current.eyeScaleY = 1.0;

    } else if (animationPreset === 'wave') {
      const headBob = Math.sin(time * 2.0) * 0.02 * intensity;
      const bodyBob = Math.cos(time * 2.0) * 0.015 * intensity;

      targets.current.torsoY = bodyBob;
      targets.current.torsoZ = 0;
      targets.current.torsoRotX = 0;
      targets.current.torsoRotY = Math.sin(time * 4.0) * 0.05 * intensity;
      targets.current.torsoRotZ = 0;

      targets.current.headY = 1.35 * dna.characterHeight + dna.headYOffset + headBob;
      targets.current.headRotX = 0.1;
      targets.current.headRotY = (Math.sin(time * 3.0) * 0.1) * intensity;
      targets.current.headRotZ = (Math.sin(time * 6.0) * 0.03) * intensity;

      targets.current.rightArmRotX = -1.2;
      targets.current.rightArmRotY = 0;
      targets.current.rightArmRotZ = -1.5 - Math.sin(time * 12.0) * 0.4 * intensity;

      targets.current.leftArmRotX = Math.sin(time * 1.5) * 0.05 * intensity;
      targets.current.leftArmRotY = 0;
      targets.current.leftArmRotZ = 0.1;

      targets.current.rightLegRotX = Math.sin(time * 5.0) * 0.04 * intensity;
      targets.current.leftLegRotX = -Math.sin(time * 5.0) * 0.04 * intensity;
      targets.current.backpackRotX = 0;
      targets.current.eyeScaleY = 1.0;

    } else if (animationPreset === 'startled') {
      // Rapid recoil, arms up, eyes flickery/shrunken
      const flicker = Math.sin(time * 40) > 0 ? 0.3 : 1.2;

      targets.current.torsoY = -0.05 * intensity;
      targets.current.torsoZ = -0.18 * intensity; // recoil back
      targets.current.torsoRotX = -0.15 * intensity; // hunch back
      targets.current.torsoRotY = 0;
      targets.current.torsoRotZ = 0;

      targets.current.headY = 1.35 * dna.characterHeight + dna.headYOffset + 0.05 * intensity;
      targets.current.headRotX = -0.12 * intensity; // look down in shock
      targets.current.headRotY = Math.sin(time * 30) * 0.03 * intensity; // jitter
      targets.current.headRotZ = 0;

      targets.current.rightArmRotX = -1.8; // hands raised high
      targets.current.rightArmRotY = -0.5;
      targets.current.rightArmRotZ = 0.4;

      targets.current.leftArmRotX = -1.8;
      targets.current.leftArmRotY = 0.5;
      targets.current.leftArmRotZ = -0.4;

      targets.current.rightLegRotX = -0.1;
      targets.current.leftLegRotX = -0.1;
      targets.current.backpackRotX = -0.05;
      targets.current.eyeScaleY = flicker;

    } else {
      // Pose resetting
      targets.current.torsoY = 0;
      targets.current.torsoZ = 0;
      targets.current.torsoRotX = 0;
      targets.current.torsoRotY = 0;
      targets.current.torsoRotZ = 0;
      targets.current.headY = 1.35 * dna.characterHeight + dna.headYOffset;
      targets.current.headRotX = 0.1;
      targets.current.headRotY = 0;
      targets.current.headRotZ = 0;
      targets.current.rightArmRotX = 0.1;
      targets.current.rightArmRotY = 0;
      targets.current.rightArmRotZ = -0.1;
      targets.current.leftArmRotX = -0.1;
      targets.current.leftArmRotY = 0;
      targets.current.leftArmRotZ = 0.1;
      targets.current.rightLegRotX = 0;
      targets.current.leftLegRotX = 0;
      targets.current.backpackRotX = 0;
      targets.current.eyeScaleY = 1.0;
    }

    // 2. Perform butter-smooth LERP interpolation (crossfades naturally!)
    const lerpSpeed = 0.12; // Controls crossfade duration (higher is faster)
    
    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.lerp(torsoRef.current.position.y, targets.current.torsoY, lerpSpeed);
      torsoRef.current.position.z = THREE.MathUtils.lerp(torsoRef.current.position.z, targets.current.torsoZ, lerpSpeed);
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targets.current.torsoRotX, lerpSpeed);
      torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, targets.current.torsoRotY, lerpSpeed);
      torsoRef.current.rotation.z = THREE.MathUtils.lerp(torsoRef.current.rotation.z, targets.current.torsoRotZ, lerpSpeed);
    }
    if (headRef.current) {
      headRef.current.position.y = THREE.MathUtils.lerp(headRef.current.position.y, targets.current.headY, lerpSpeed);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targets.current.headRotX, lerpSpeed);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targets.current.headRotY, lerpSpeed);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targets.current.headRotZ, lerpSpeed);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targets.current.rightArmRotX, lerpSpeed);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, targets.current.rightArmRotY, lerpSpeed);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targets.current.rightArmRotZ, lerpSpeed);
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targets.current.leftArmRotX, lerpSpeed);
      leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, targets.current.leftArmRotY, lerpSpeed);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, targets.current.leftArmRotZ, lerpSpeed);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, targets.current.rightLegRotX, lerpSpeed);
    }
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, targets.current.leftLegRotX, lerpSpeed);
    }
    if (backpackRef.current) {
      backpackRef.current.rotation.x = THREE.MathUtils.lerp(backpackRef.current.rotation.x, targets.current.backpackRotX, lerpSpeed);
    }
  });

  // Materials setup
  const coatColor = dna.primaryCoatColor;
  const steelColor = '#475569';
  const yellowBright = '#fef08a';

  // Face configuration based on DNA expression settings
  const isSuspicious = dna.faceExpression === 'suspicious';
  const isCharming = dna.faceExpression === 'charming';
  const isWink = dna.faceExpression === 'wink';

  // Arm styles configuration
  const isMechanicalArm = dna.armType === 'mechanical';
  const isCyberArm = dna.armType === 'cyber';

  // Interactive pointers helper
  const handlePartClick = (e: any, partId: string) => {
    e.stopPropagation();
    onSelectRegion(partId);
  };

  const getHighlightProps = (partId: string) => {
    const isSelected = selectedRegion === partId;
    return {
      emissive: isSelected ? '#3b82f6' : '#000000',
      emissiveIntensity: isSelected ? 0.75 : 0,
    };
  };

  const handlePointerOver = (e: any) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  return (
    <group ref={modelRef} position={[0, -0.6, 0]}>
      {/* 1. SHADOW FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <shadowMaterial opacity={0.3} />
      </mesh>

      {/* 2. MAIN TORSO & RAINCOAT */}
      <group ref={torsoRef}>
        {/* Core body mass (selectable Torso) */}
        <mesh 
          position={[0, 0.65 * dna.characterHeight, 0]} 
          castShadow 
          receiveShadow
          onClick={(e) => handlePartClick(e, 'torso')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <capsuleGeometry args={[0.32 * dna.bodyWidth, 0.6 * dna.characterHeight, 8, 16]} />
          <meshStandardMaterial
            color={steelColor}
            roughness={0.7}
            metalness={0.2}
            wireframe={wireframe}
            {...getHighlightProps('torso')}
          />
        </mesh>

        {/* Raincoat flared bottom rim & hood (selectable Raincoat) */}
        <group ref={raincoatRef}>
          <mesh 
            position={[0, 0.5 * dna.characterHeight, 0]} 
            castShadow 
            receiveShadow
            onClick={(e) => handlePartClick(e, 'raincoat')}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          >
            <cylinderGeometry
              args={[
                0.33 * dna.bodyWidth * dna.coatWidth,
                0.44 * dna.bodyWidth * dna.coatLength * dna.coatWidth,
                0.55 * dna.coatLength,
                16,
                1
              ]}
            />
            <meshStandardMaterial
              color={coatColor}
              roughness={dna.coatRoughness}
              metalness={0.05}
              wireframe={wireframe}
              {...getHighlightProps('raincoat')}
            />
          </mesh>

          {/* Raincoat collar hood */}
          <mesh 
            position={[0, 1.15 * dna.characterHeight, -0.05]} 
            castShadow 
            receiveShadow
            onClick={(e) => handlePartClick(e, 'raincoat')}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          >
            <sphereGeometry args={[0.26 * dna.bodyWidth * dna.coatWidth, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.75]} />
            <meshStandardMaterial
              color={coatColor}
              roughness={dna.coatRoughness}
              metalness={0.02}
              wireframe={wireframe}
              {...getHighlightProps('raincoat')}
            />
          </mesh>
        </group>

        {/* 3. COZY BACKPACK (selectable Backpack) */}
        {dna.backpackVisible && (
          <group 
            ref={backpackRef} 
            position={[0, 0.75 * dna.characterHeight, -0.38 * dna.bodyWidth]}
            onClick={(e) => handlePartClick(e, 'backpack')}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
          >
            {/* Main pack shape */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.35 * dna.backpackSize, 0.45 * dna.backpackSize, 0.22 * dna.backpackSize]} />
              <meshStandardMaterial
                color="#334155"
                roughness={0.8}
                metalness={0.1}
                wireframe={wireframe}
                {...getHighlightProps('backpack')}
              />
            </mesh>
            {/* Side pocket left */}
            <mesh position={[-0.2 * dna.backpackSize, -0.05 * dna.backpackSize, 0]} castShadow>
              <cylinderGeometry args={[0.07 * dna.backpackSize, 0.07 * dna.backpackSize, 0.25 * dna.backpackSize, 8]} />
              <meshStandardMaterial color="#475569" roughness={0.8} wireframe={wireframe} {...getHighlightProps('backpack')} />
            </mesh>
            {/* Side pocket right */}
            <mesh position={[0.2 * dna.backpackSize, -0.05 * dna.backpackSize, 0]} castShadow>
              <cylinderGeometry args={[0.07 * dna.backpackSize, 0.07 * dna.backpackSize, 0.25 * dna.backpackSize, 8]} />
              <meshStandardMaterial color="#475569" roughness={0.8} wireframe={wireframe} {...getHighlightProps('backpack')} />
            </mesh>
            {/* Backpack flap button */}
            <mesh position={[0, 0.1 * dna.backpackSize, 0.12 * dna.backpackSize]} castShadow>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color={coatColor} metalness={0.9} roughness={0.1} wireframe={wireframe} />
            </mesh>
          </group>
        )}

        {/* 4. LEFT ARM (Sleeve & simple glove hand) (selectable Normal left arm) */}
        <group 
          ref={leftArmRef} 
          position={[-0.4 * dna.bodyWidth, 0.95 * dna.characterHeight, 0]}
          onClick={(e) => handlePartClick(e, 'left_arm')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          {/* Sleeve */}
          <mesh position={[-0.15, -0.22 * dna.armLength, 0]} rotation={[0, 0, 0.3]} castShadow>
            <cylinderGeometry args={[0.09, 0.07, 0.45 * dna.armLength, 12]} />
            <meshStandardMaterial 
              color={coatColor} 
              roughness={dna.coatRoughness} 
              wireframe={wireframe} 
              {...getHighlightProps('left_arm')}
            />
          </mesh>
          {/* Left Glove */}
          <mesh position={[-0.22, -0.46 * dna.armLength, 0]} castShadow>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial 
              color="#1e293b" 
              metalness={0.3} 
              roughness={0.6} 
              wireframe={wireframe} 
              {...getHighlightProps('left_arm')}
            />
          </mesh>
        </group>

        {/* 5. HOMEMADE MECHANICAL RIGHT ARM (selectable Mechanical right arm) */}
        <group 
          ref={rightArmRef} 
          position={[0.4 * dna.bodyWidth, 0.95 * dna.characterHeight, 0]}
          onClick={(e) => handlePartClick(e, 'mechanical_arm')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          {/* Shoulder ball joint */}
          <mesh castShadow>
            <sphereGeometry args={[0.11 * dna.armBulk, 16, 16]} />
            <meshStandardMaterial
              color={isCyberArm ? '#06b6d4' : steelColor}
              metalness={dna.armMetallic}
              roughness={1 - dna.armMetallic}
              wireframe={wireframe}
              {...getHighlightProps('mechanical_arm')}
            />
          </mesh>

          {/* Upper Arm struts */}
          <mesh position={[0.1, -0.2 * dna.armLength, 0]} rotation={[0, 0, -0.2]} castShadow>
            <cylinderGeometry args={[0.06 * dna.armBulk, 0.05 * dna.armBulk, 0.35 * dna.armLength, 8]} />
            <meshStandardMaterial
              color={isCyberArm ? '#1e293b' : '#475569'}
              metalness={dna.armMetallic}
              roughness={1 - dna.armMetallic}
              wireframe={wireframe}
              {...getHighlightProps('mechanical_arm')}
            />
          </mesh>

          {/* Elbow Joint (accent parts colorstory) */}
          <mesh position={[0.14, -0.36 * dna.armLength, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.075 * dna.armBulk, 0.075 * dna.armBulk, 0.12 * dna.armBulk, 12]} />
            <meshStandardMaterial
              color={dna.armAccentColor}
              metalness={0.9}
              roughness={0.1}
              wireframe={wireframe}
              {...getHighlightProps('mechanical_arm')}
            />
          </mesh>

          {/* Forearm */}
          <mesh position={[0.16, -0.56 * dna.armLength, 0]} rotation={[0, 0, -0.1]} castShadow>
            <cylinderGeometry args={[0.05 * dna.armBulk, 0.04 * dna.armBulk, 0.35 * dna.armLength, 8]} />
            <meshStandardMaterial
              color={isCyberArm ? '#334155' : '#64748b'}
              metalness={dna.armMetallic}
              roughness={1 - dna.armMetallic}
              wireframe={wireframe}
              {...getHighlightProps('mechanical_arm')}
            />
          </mesh>

          {/* Neon energy strip on Cyber Arm */}
          {isCyberArm && (
            <mesh position={[0.18, -0.56 * dna.armLength, 0.05]} scale={[1, 1.1 * dna.armLength, 1]}>
              <boxGeometry args={[0.02 * dna.armBulk, 0.25, 0.01]} />
              <meshBasicMaterial color="#06b6d4" />
            </mesh>
          )}

          {/* Mechanical Claw Hand */}
          <group position={[0.18, -0.74 * dna.armLength, 0]}>
            {/* Wrist block */}
            <mesh castShadow>
              <boxGeometry args={[0.08 * dna.armBulk, 0.05 * dna.armBulk, 0.08 * dna.armBulk]} />
              <meshStandardMaterial 
                color="#334155" 
                metalness={dna.armMetallic} 
                roughness={0.3} 
                wireframe={wireframe} 
                {...getHighlightProps('mechanical_arm')}
              />
            </mesh>
            {/* Claw fingers (accent colorstory) */}
            <mesh position={[-0.035 * dna.armBulk, -0.06, 0.02 * dna.armBulk]} rotation={[0, 0, -0.2]} castShadow>
              <cylinderGeometry args={[0.015 * dna.armBulk, 0.01 * dna.armBulk, 0.1, 6]} />
              <meshStandardMaterial color={dna.armAccentColor} metalness={0.9} wireframe={wireframe} />
            </mesh>
            <mesh position={[0.035 * dna.armBulk, -0.06, 0.02 * dna.armBulk]} rotation={[0, 0, 0.2]} castShadow>
              <cylinderGeometry args={[0.015 * dna.armBulk, 0.01 * dna.armBulk, 0.1, 6]} />
              <meshStandardMaterial color={dna.armAccentColor} metalness={0.9} wireframe={wireframe} />
            </mesh>
            <mesh position={[0, -0.06, -0.03 * dna.armBulk]} rotation={[0.2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.015 * dna.armBulk, 0.01 * dna.armBulk, 0.1, 6]} />
              <meshStandardMaterial color={dna.armAccentColor} metalness={0.9} wireframe={wireframe} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 6. SYSTEM HEAD & CHARACTER FACE EXPRESSION (selectable Head & Face) */}
      <group 
        ref={headRef} 
        position={[0, 1.35 * dna.characterHeight + dna.headYOffset, 0]}
      >
        {/* Head shell base mesh (selectable Head) */}
        <mesh 
          castShadow 
          receiveShadow
          onClick={(e) => handlePartClick(e, 'head')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <sphereGeometry args={[0.24 * dna.headSize, 24, 24]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.15}
            metalness={0.8}
            wireframe={wireframe}
            {...getHighlightProps('head')}
          />
        </mesh>

        {/* Visor shield panel & eyes (selectable Face) */}
        <group 
          ref={faceRef}
          onClick={(e) => handlePartClick(e, 'face')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <mesh position={[0, 0.02, 0.16 * dna.headSize]} rotation={[0.1, 0, 0]} castShadow>
            <sphereGeometry args={[0.19 * dna.headSize, 16, 16, 0, Math.PI, 0.4, Math.PI * 0.5]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.05}
              metalness={0.95}
              wireframe={wireframe}
              {...getHighlightProps('face')}
            />
          </mesh>

          {/* Digital eyes */}
          <mesh
            position={[
              -0.08 * dna.headSize,
              0.02 * dna.headSize,
              0.20 * dna.headSize
            ]}
            rotation={isSuspicious ? [Math.PI / 2, 0, 0.4] : [Math.PI / 2, 0, 0]}
            castShadow
          >
            {isWink ? (
              <boxGeometry args={[0.05 * dna.headSize * dna.eyeSize, 0.01 * dna.headSize * targets.current.eyeScaleY, 0.01]} />
            ) : (
              <cylinderGeometry
                args={[
                  (isSuspicious ? 0.035 : 0.045) * dna.headSize * dna.eyeSize,
                  (isSuspicious ? 0.035 : 0.045) * dna.headSize * dna.eyeSize,
                  0.015 * dna.headSize,
                  12
                ]}
              />
            )}
            <meshBasicMaterial color={isCyberArm ? '#06b6d4' : yellowBright} />
          </mesh>

          <mesh
            position={[
              0.08 * dna.headSize,
              0.02 * dna.headSize,
              0.20 * dna.headSize
            ]}
            rotation={
              isSuspicious 
                ? [Math.PI / 2, 0, -0.4] 
                : isCharming 
                ? [Math.PI / 2, Math.PI / 4, 0] 
                : [Math.PI / 2, 0, 0]
            }
            castShadow
          >
            <cylinderGeometry
              args={[
                (isSuspicious ? 0.035 : 0.045) * dna.headSize * dna.eyeSize,
                (isSuspicious ? 0.035 : 0.045) * dna.headSize * dna.eyeSize,
                0.015 * dna.headSize * targets.current.eyeScaleY,
                12
              ]}
            />
            <meshBasicMaterial color={isCyberArm ? '#06b6d4' : yellowBright} />
          </mesh>
        </group>

        {/* Brass repair goggles atop the visor (selectable Head) */}
        <group 
          position={[0, 0.12 * dna.headSize, 0.1 * dna.headSize]}
          onClick={(e) => handlePartClick(e, 'head')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[-0.08 * dna.headSize, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07 * dna.headSize, 0.07 * dna.headSize, 0.05 * dna.headSize, 12]} />
            <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.1} wireframe={wireframe} {...getHighlightProps('head')} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.08 * dna.headSize, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07 * dna.headSize, 0.07 * dna.headSize, 0.05 * dna.headSize, 12]} />
            <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.1} wireframe={wireframe} {...getHighlightProps('head')} />
          </mesh>
          {/* Head strap */}
          <mesh position={[0, 0, -0.15 * dna.headSize]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry
              args={[0.25 * dna.headSize, 0.25 * dna.headSize, 0.03 * dna.headSize, 16, 1, true]}
            />
            <meshStandardMaterial color="#0f172a" roughness={0.9} wireframe={wireframe} />
          </mesh>
        </group>
      </group>

      {/* 7. LEG STRUTS (selectable Legs) */}
      <group ref={leftLegRef} position={[-0.14 * dna.bodyWidth * dna.legStance, 0, 0]}>
        <mesh 
          position={[0, 0.15 * dna.legLength, 0]} 
          castShadow
          onClick={(e) => handlePartClick(e, 'legs')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <boxGeometry args={[0.08, 0.3 * dna.legLength, 0.08]} />
          <meshStandardMaterial color={steelColor} metalness={0.8} roughness={0.2} wireframe={wireframe} {...getHighlightProps('legs')} />
        </mesh>
        
        {/* Industrial rollers (selectable Boots) */}
        <mesh 
          position={[0, 0.02, 0]} 
          rotation={[0, 0, Math.PI / 2]} 
          castShadow
          onClick={(e) => handlePartClick(e, 'boots')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[0.08, 0.08, 0.07, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.7} wireframe={wireframe} {...getHighlightProps('boots')} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.14 * dna.bodyWidth * dna.legStance, 0, 0]}>
        <mesh 
          position={[0, 0.15 * dna.legLength, 0]} 
          castShadow
          onClick={(e) => handlePartClick(e, 'legs')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <boxGeometry args={[0.08, 0.3 * dna.legLength, 0.08]} />
          <meshStandardMaterial color={steelColor} metalness={0.8} roughness={0.2} wireframe={wireframe} {...getHighlightProps('legs')} />
        </mesh>
        
        {/* Industrial rollers (selectable Boots) */}
        <mesh 
          position={[0, 0.02, 0]} 
          rotation={[0, 0, Math.PI / 2]} 
          castShadow
          onClick={(e) => handlePartClick(e, 'boots')}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[0.08, 0.08, 0.07, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.7} wireframe={wireframe} {...getHighlightProps('boots')} />
        </mesh>
      </group>
    </group>
  );
}
