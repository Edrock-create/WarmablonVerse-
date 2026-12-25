const fs = require('fs');

const top = fs.readFileSync('top.tsx', 'utf-8');

const skeletonCode = `
      {/* Grounding Drop Shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* Soft fill light */}
      <pointLight position={[0, 2.2, 0.8]} intensity={1.1} color="#f8fafc" distance={3.5} decay={2} />

      {/* Endoskeleton - Pure Anatomy & Physiology */}
      <group ref={bodyRef} position={[0, 1.0, 0]}>
        
        {/* === PELVIS === */}
        <group position={[0, -0.05, 0]}>
          {/* Sacrum & Coccyx */}
          <mesh position={[0, 0.05, -0.05]} rotation={[0.2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.01, 0.12, 12]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Iliac Crests (Hip Bones) */}
          <mesh position={[-0.08, 0.08, 0]} rotation={[0, 0, 0.3]} castShadow>
            <capsuleGeometry args={[0.05, 0.1, 12, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          <mesh position={[0.08, 0.08, 0]} rotation={[0, 0, -0.3]} castShadow>
            <capsuleGeometry args={[0.05, 0.1, 12, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Ischium (Lower pelvis loops) */}
          <mesh position={[-0.06, -0.02, 0.02]} rotation={[Math.PI/2, 0, 0]} castShadow>
            <torusGeometry args={[0.04, 0.015, 8, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          <mesh position={[0.06, -0.02, 0.02]} rotation={[Math.PI/2, 0, 0]} castShadow>
            <torusGeometry args={[0.04, 0.015, 8, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
        </group>

        {/* === TORSO (Spine & Ribcage) === */}
        <group ref={torsoRef}>
          {/* Lumbar & Thoracic Spine */}
          {[...Array(10)].map((_, i) => (
            <group key={i} position={[0, 0.1 + i * 0.04, -0.04 + Math.sin(i*0.3)*0.02]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.025, 0.028, 0.035, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Spinous Process */}
              <mesh position={[0, 0, -0.03]} rotation={[0.2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.005, 0.005, 0.03]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            </group>
          ))}

          {/* Ribcage */}
          <group position={[0, 0.35, 0]}>
            {/* Sternum */}
            <mesh position={[0, -0.05, 0.09]} rotation={[0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.035, 0.18, 0.01]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Ribs (Approximated with Torus halves) */}
            {[...Array(8)].map((_, i) => (
              <mesh key={i} position={[0, 0.08 - i * 0.03, 0.02]} rotation={[Math.PI/2 - 0.1, 0, 0]} castShadow>
                <torusGeometry args={[0.08 + Math.sin(i/8 * Math.PI)*0.04, 0.008, 8, 24, Math.PI]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            ))}
          </group>

          {/* Clavicles (Collarbones) */}
          <mesh position={[-0.1, 0.52, 0.06]} rotation={[0, 0, -0.1]} castShadow>
            <capsuleGeometry args={[0.008, 0.12, 8, 8]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          <mesh position={[0.1, 0.52, 0.06]} rotation={[0, 0, 0.1]} castShadow>
            <capsuleGeometry args={[0.008, 0.12, 8, 8]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>

          {/* Scapulae (Shoulder blades) */}
          <mesh position={[-0.12, 0.45, -0.07]} rotation={[0.2, 0.2, 0]} castShadow>
            <boxGeometry args={[0.08, 0.12, 0.01]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          <mesh position={[0.12, 0.45, -0.07]} rotation={[0.2, -0.2, 0]} castShadow>
            <boxGeometry args={[0.08, 0.12, 0.01]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>

          {/* === SKULL === */}
          <group ref={headRef} position={[0, 0.65, -0.02]}>
            {/* Cervical vertebrae (Neck) */}
            {[...Array(3)].map((_, i) => (
              <mesh key={i} position={[0, -0.08 + i * 0.03, 0]} castShadow>
                <cylinderGeometry args={[0.018, 0.018, 0.025, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            ))}
            {/* Cranium */}
            <mesh position={[0, 0.06, 0.02]} scale={[0.9, 1, 1.05]} castShadow>
              <sphereGeometry args={[0.11, 24, 24]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Cheekbones (Zygomatic) */}
            <mesh position={[-0.05, -0.02, 0.09]} rotation={[0, -0.3, 0.2]} castShadow>
              <capsuleGeometry args={[0.015, 0.03, 8, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[0.05, -0.02, 0.09]} rotation={[0, 0.3, -0.2]} castShadow>
              <capsuleGeometry args={[0.015, 0.03, 8, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Maxilla (Upper Jaw) */}
            <mesh position={[0, -0.05, 0.11]} castShadow>
              <boxGeometry args={[0.06, 0.04, 0.02]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Mandible (Lower Jaw) */}
            <mesh position={[0, -0.09, 0.09]} rotation={[-0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.07, 0.04, 0.05]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Eye Sockets (Dark hollows) */}
            <mesh position={[-0.04, 0.01, 0.11]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshBasicMaterial color="#111111" />
            </mesh>
            <mesh position={[0.04, 0.01, 0.11]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshBasicMaterial color="#111111" />
            </mesh>
            {/* Nasal Cavity */}
            <mesh position={[0, -0.02, 0.12]} rotation={[-0.2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.012, 0.03, 8]} />
              <meshBasicMaterial color="#111111" />
            </mesh>
          </group>

          {/* === LEFT ARM === */}
          <group ref={leftUpperArmRef} position={[-0.22, 0.5, 0]}>
            {/* Shoulder Joint (Humeral Head) */}
            <mesh position={[0, 0, 0]} castShadow>
              <sphereGeometry args={[0.025, 16, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Humerus (Upper arm bone) */}
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.01, 0.28, 12]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Elbow Joint (Condyles) */}
            <mesh position={[0, -0.3, 0]} castShadow>
              <sphereGeometry args={[0.02, 16, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Left Forearm */}
            <group ref={leftForearmRef} position={[0, -0.3, 0]}>
              {/* Radius and Ulna */}
              <mesh position={[-0.01, -0.14, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.006, 0.26, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[0.01, -0.14, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.006, 0.26, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Wrist & Hand (Carpals, Metacarpals, Phalanges) */}
              <group position={[0, -0.28, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.035, 0.04, 0.02]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Fingers */}
                {[...Array(4)].map((_, i) => (
                  <mesh key={i} position={[-0.015 + i*0.01, -0.04, 0]} castShadow>
                    <capsuleGeometry args={[0.004, 0.04, 4, 8]} />
                    <meshPhysicalMaterial {...boneProps} />
                  </mesh>
                ))}
                {/* Thumb */}
                <mesh position={[0.025, -0.01, 0.01]} rotation={[0, 0, -0.4]} castShadow>
                  <capsuleGeometry args={[0.005, 0.03, 4, 8]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
              </group>
            </group>
          </group>

          {/* === RIGHT ARM === */}
          <group ref={rightUpperArmRef} position={[0.22, 0.5, 0]}>
            {/* Shoulder Joint (Humeral Head) */}
            <mesh position={[0, 0, 0]} castShadow>
              <sphereGeometry args={[0.025, 16, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Humerus (Upper arm bone) */}
            <mesh position={[0, -0.15, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.01, 0.28, 12]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Elbow Joint (Condyles) */}
            <mesh position={[0, -0.3, 0]} castShadow>
              <sphereGeometry args={[0.02, 16, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Right Forearm */}
            <group ref={rightForearmRef} position={[0, -0.3, 0]}>
              {/* Radius and Ulna */}
              <mesh position={[-0.01, -0.14, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.006, 0.26, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[0.01, -0.14, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.006, 0.26, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Wrist & Hand (Carpals, Metacarpals, Phalanges) */}
              <group position={[0, -0.28, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.035, 0.04, 0.02]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Fingers */}
                {[...Array(4)].map((_, i) => (
                  <mesh key={i} position={[-0.015 + i*0.01, -0.04, 0]} castShadow>
                    <capsuleGeometry args={[0.004, 0.04, 4, 8]} />
                    <meshPhysicalMaterial {...boneProps} />
                  </mesh>
                ))}
                {/* Thumb */}
                <mesh position={[-0.025, -0.01, 0.01]} rotation={[0, 0, 0.4]} castShadow>
                  <capsuleGeometry args={[0.005, 0.03, 4, 8]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
              </group>
            </group>
          </group>

        </group>

        {/* === LEFT LEG === */}
        <group ref={leftThighRef} position={[-0.09, -0.1, 0]}>
          {/* Femoral Head (Hip joint) */}
          <mesh position={[0, 0, 0]} castShadow>
            <sphereGeometry args={[0.03, 16, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Femur (Thigh bone) */}
          <mesh position={[0, -0.22, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.014, 0.4, 12]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Patella (Knee Cap) */}
          <mesh position={[0, -0.42, 0.025]} castShadow>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Left Calf */}
          <group ref={leftCalfRef} position={[0, -0.44, 0]}>
            {/* Tibia & Fibula */}
            <mesh position={[0.01, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.015, 0.01, 0.38, 12]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[-0.015, -0.2, -0.01]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.36, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Foot (Tarsals, Metatarsals, Phalanges) */}
            <group position={[0, -0.4, 0.04]}>
              {/* Heel (Calcaneus) */}
              <mesh position={[0, 0.01, -0.04]} castShadow>
                <boxGeometry args={[0.03, 0.03, 0.05]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Midfoot */}
              <mesh position={[0, 0, 0.02]} rotation={[0.2, 0, 0]} castShadow>
                <boxGeometry args={[0.04, 0.02, 0.08]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Toes */}
              <mesh position={[0, -0.005, 0.07]} castShadow>
                <boxGeometry args={[0.045, 0.015, 0.03]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            </group>
          </group>
        </group>

        {/* === RIGHT LEG === */}
        <group ref={rightThighRef} position={[0.09, -0.1, 0]}>
          {/* Femoral Head (Hip joint) */}
          <mesh position={[0, 0, 0]} castShadow>
            <sphereGeometry args={[0.03, 16, 16]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Femur (Thigh bone) */}
          <mesh position={[0, -0.22, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.014, 0.4, 12]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Patella (Knee Cap) */}
          <mesh position={[0, -0.42, 0.025]} castShadow>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshPhysicalMaterial {...boneProps} />
          </mesh>
          {/* Right Calf */}
          <group ref={rightCalfRef} position={[0, -0.44, 0]}>
            {/* Tibia & Fibula */}
            <mesh position={[-0.01, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.015, 0.01, 0.38, 12]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[0.015, -0.2, -0.01]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.36, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Foot (Tarsals, Metatarsals, Phalanges) */}
            <group position={[0, -0.4, 0.04]}>
              {/* Heel (Calcaneus) */}
              <mesh position={[0, 0.01, -0.04]} castShadow>
                <boxGeometry args={[0.03, 0.03, 0.05]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Midfoot */}
              <mesh position={[0, 0, 0.02]} rotation={[0.2, 0, 0]} castShadow>
                <boxGeometry args={[0.04, 0.02, 0.08]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Toes */}
              <mesh position={[0, -0.005, 0.07]} castShadow>
                <boxGeometry args={[0.045, 0.015, 0.03]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            </group>
          </group>
        </group>

      </group>
    </group>
  );
};
`;

const bonePropsCode = `
  const boneProps = {
    color: "#e8e8e0",
    roughness: 0.6,
    metalness: 0.1,
    clearcoat: 0.1,
    clearcoatRoughness: 0.8,
  };
`;

// Insert boneProps right before return (
let finalCode = top.replace(/const slideSole = "#09090b";\s*const slideStrap = "#1e293b";/, bonePropsCode);

finalCode += skeletonCode;

fs.writeFileSync('src/components/Player.tsx', finalCode);
