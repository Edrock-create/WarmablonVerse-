import React from 'react';

export const TechwearCharacter = () => {
  return (
    <group position={[0, 0, 0]}>
      {/* Torso */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <capsuleGeometry args={[0.25, 0.6, 8, 16]} />
        <meshPhysicalMaterial color="#111111" roughness={0.3} metalness={0.1} />
      </mesh>
      
      {/* Head */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshPhysicalMaterial color="#d2b48c" roughness={0.6} />
      </mesh>
      
      {/* Arms */}
      <mesh position={[0.3, 1.4, 0]} rotation={[0, 0, -0.1]} castShadow>
        <capsuleGeometry args={[0.08, 0.5, 8, 16]} />
        <meshPhysicalMaterial color="#1a1a1a" roughness={0.5} />
      </mesh>
      <mesh position={[-0.3, 1.4, 0]} rotation={[0, 0, 0.1]} castShadow>
        <capsuleGeometry args={[0.08, 0.5, 8, 16]} />
        <meshPhysicalMaterial color="#1a1a1a" roughness={0.5} />
      </mesh>
      
      {/* Legs */}
      <mesh position={[0.12, 0.8, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.8, 8, 16]} />
        <meshPhysicalMaterial color="#1a1a1a" roughness={0.5} />
      </mesh>
      <mesh position={[-0.12, 0.8, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.8, 8, 16]} />
        <meshPhysicalMaterial color="#1a1a1a" roughness={0.5} />
      </mesh>

      {/* Glowing Accents (Chest) */}
      <mesh position={[0, 1.4, 0.23]} castShadow>
        <boxGeometry args={[0.12, 0.12, 0.05]} />
        <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={5} />
      </mesh>
    </group>
  );
};
