const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

const startIndex = code.indexOf('{/* Endoskeleton - Pure Anatomy & Physiology */}');
const endIndex = code.indexOf('</group>\n    </group>\n  );\n};');

if (startIndex === -1 || endIndex === -1) {
    console.error('Could not find skeleton boundaries');
    process.exit(1);
}

const beforeCode = code.substring(0, startIndex);
const afterCode = code.substring(endIndex);

const clinicalSkeleton = `
      {/* Endoskeleton - Pure Anatomy & Physiology */}
      {/* 
          Height Calibration: 
          Total height designed to be exactly 1.76m (5'9.6" ~ 5.8 feet).
          bodyRef is positioned at Y=0.93 to ground the heels exactly at Y=0.
      */}
      <group ref={bodyRef} position={[0, 0.93, 0]}>
        
        {/* === PELVIC GIRDLE (Ossa Coxae, Sacrum, Coccyx) === */}
        <group position={[0, 0, 0]}>
          {/* Sacrum & Coccyx (Kyphotic curve) */}
          <group position={[0, 0.04, -0.04]} rotation={[0.4, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.06, 0.1, 0.02]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Coccyx */}
            <mesh position={[0, -0.06, 0]} rotation={[0.2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.01, 0.002, 0.04, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
          </group>

          {/* Left Innominate Bone */}
          <group position={[-0.07, 0.05, 0]}>
            {/* Ilium (Iliac blade) */}
            <mesh position={[-0.03, 0.05, -0.01]} rotation={[0.2, -0.4, 0.3]} castShadow>
              <boxGeometry args={[0.08, 0.1, 0.015]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Ischium & Pubis forming the Obturator Foramen */}
            <mesh position={[-0.02, -0.04, 0.02]} rotation={[Math.PI / 2, 0, -0.3]} castShadow>
              <torusGeometry args={[0.03, 0.012, 12, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Acetabulum (Hip Socket) */}
            <mesh position={[-0.06, -0.02, 0.01]} rotation={[0, -Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.02, 0.012, 12, 16, Math.PI]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
          </group>

          {/* Right Innominate Bone */}
          <group position={[0.07, 0.05, 0]}>
            {/* Ilium (Iliac blade) */}
            <mesh position={[0.03, 0.05, -0.01]} rotation={[0.2, 0.4, -0.3]} castShadow>
              <boxGeometry args={[0.08, 0.1, 0.015]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Ischium & Pubis forming the Obturator Foramen */}
            <mesh position={[0.02, -0.04, 0.02]} rotation={[Math.PI / 2, 0, 0.3]} castShadow>
              <torusGeometry args={[0.03, 0.012, 12, 16]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            {/* Acetabulum (Hip Socket) */}
            <mesh position={[0.06, -0.02, 0.01]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.02, 0.012, 12, 16, Math.PI]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
          </group>
          {/* Pubic Symphysis */}
          <mesh position={[0, 0.0, 0.06]} castShadow>
            <boxGeometry args={[0.02, 0.03, 0.01]} />
            <meshPhysicalMaterial color="#d4d4d8" roughness={0.9} /> {/* Cartilage */}
          </mesh>
        </group>

        {/* === VERTEBRAL COLUMN (24 Articulating Vertebrae with S-Curve) === */}
        <group ref={torsoRef}>
          {Array.from({ length: 24 }).map((_, i) => {
            const y = 0.1 + i * 0.022; 
            let z = 0;
            let rotX = 0;
            let scale = 1;
            
            if (i < 5) {
              const t = i / 4; 
              z = -0.02 + Math.sin(t * Math.PI) * 0.03;
              rotX = -0.1 + (t * 0.2);
              scale = 1.2; 
            } else if (i < 17) {
              const t = (i - 5) / 11; 
              z = -0.02 - Math.sin(t * Math.PI) * 0.04;
              rotX = 0.1 - (t * 0.2);
              scale = 0.9 - (t * 0.2); 
            } else {
              const t = (i - 17) / 6; 
              z = -0.02 + Math.sin(t * Math.PI) * 0.02;
              rotX = -0.1 + (t * 0.2);
              scale = 0.6; 
            }
            const processAngle = i >= 5 && i < 17 ? 0.6 : 0.2; 
            return (
              <group key={i} position={[0, y, z]} rotation={[rotX, 0, 0]} scale={[scale, scale, scale]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.018, 0.02, 0.015, 16]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                <mesh position={[0, -0.01, 0]}>
                  <cylinderGeometry args={[0.019, 0.019, 0.004, 16]} />
                  <meshPhysicalMaterial color="#e4e4e7" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0, -0.02]} rotation={[processAngle, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.004, 0.002, 0.03]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                <mesh position={[-0.015, 0, -0.01]} rotation={[0, 0, Math.PI/2]} castShadow>
                  <cylinderGeometry args={[0.003, 0.003, 0.02]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                <mesh position={[0.015, 0, -0.01]} rotation={[0, 0, Math.PI/2]} castShadow>
                  <cylinderGeometry args={[0.003, 0.003, 0.02]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
              </group>
            );
          })}

          {/* === THORACIC CAGE (Ribcage & Sternum) === */}
          <group position={[0, 0, 0]}>
            <group position={[0, 0.45, 0.075]} rotation={[0.2, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.04, 0.16, 0.008]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[0, -0.09, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.001, 0.02]} />
                <meshPhysicalMaterial color="#d4d4d8" roughness={0.9} />
              </mesh>
            </group>
            {Array.from({ length: 12 }).map((_, i) => {
              const spineIdx = 16 - i;
              const t = spineIdx / 11; 
              const y = 0.1 + spineIdx * 0.022; 
              const z = -0.02 - Math.sin(t * Math.PI) * 0.04; 
              const radius = 0.04 + Math.sin((i / 11) * Math.PI) * 0.065;
              const tilt = 0.1 + (i * 0.04);
              const arc = i < 10 ? Math.PI * 0.9 : Math.PI * 0.6;
              return (
                <group key={i} position={[0, y, z]} rotation={[-Math.PI / 2 - tilt, 0, 0]}>
                  <mesh rotation={[0, 0, Math.PI - arc/2]} position={[-radius, 0, 0]} castShadow>
                    <torusGeometry args={[radius, 0.006, 8, 24, arc]} />
                    <meshPhysicalMaterial {...boneProps} />
                  </mesh>
                  <mesh rotation={[0, 0, -Math.PI + arc/2]} position={[radius, 0, 0]} castShadow>
                    <torusGeometry args={[radius, 0.006, 8, 24, arc]} />
                    <meshPhysicalMaterial {...boneProps} />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* === SHOULDER GIRDLE === */}
          <group position={[0, 0.54, 0]}>
            <mesh position={[-0.08, 0, 0.04]} rotation={[0, -0.2, -0.1]} castShadow>
              <capsuleGeometry args={[0.007, 0.12, 8, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[0.08, 0, 0.04]} rotation={[0, 0.2, 0.1]} castShadow>
              <capsuleGeometry args={[0.007, 0.12, 8, 8]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[-0.1, -0.06, -0.08]} rotation={[0.2, 0.3, 0.1]} castShadow>
              <cylinderGeometry args={[0.04, 0.01, 0.12, 3]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <mesh position={[0.1, -0.06, -0.08]} rotation={[0.2, -0.3, -0.1]} castShadow>
              <cylinderGeometry args={[0.04, 0.01, 0.12, 3]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
          </group>

          {/* === SKULL === */}
          <group ref={headRef} position={[0, 0.65, 0]}>
            <mesh position={[0, 0.08, 0.01]} scale={[0.85, 0.95, 1.05]} castShadow>
              <sphereGeometry args={[0.11, 32, 32]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            <group position={[0, 0, 0.07]}>
              <mesh position={[0, -0.02, 0.03]} castShadow>
                <boxGeometry args={[0.06, 0.04, 0.04]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[-0.05, 0, 0.02]} rotation={[0, -0.4, 0.2]} castShadow>
                <capsuleGeometry args={[0.012, 0.03, 8, 8]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[0.05, 0, 0.02]} rotation={[0, 0.4, -0.2]} castShadow>
                <capsuleGeometry args={[0.012, 0.03, 8, 8]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[-0.035, 0.03, 0.035]}>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshBasicMaterial color="#0a0a0a" />
              </mesh>
              <mesh position={[0.035, 0.03, 0.035]}>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshBasicMaterial color="#0a0a0a" />
              </mesh>
              <mesh position={[0, 0.0, 0.045]} rotation={[-0.2, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.012, 0.03, 8]} />
                <meshBasicMaterial color="#0a0a0a" />
              </mesh>
              <group position={[0, -0.06, 0.01]} rotation={[-0.1, 0, 0]}>
                <mesh position={[0, -0.02, 0.03]} castShadow>
                  <boxGeometry args={[0.06, 0.025, 0.02]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                <mesh position={[-0.035, 0.01, 0.0]} rotation={[0, 0.2, -0.2]} castShadow>
                  <boxGeometry args={[0.015, 0.05, 0.04]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                <mesh position={[0.035, 0.01, 0.0]} rotation={[0, -0.2, 0.2]} castShadow>
                  <boxGeometry args={[0.015, 0.05, 0.04]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
              </group>
            </group>
          </group>

          {/* === APPENDICULAR SKELETON: ARMS & HANDS === */}
          {[
            { sign: -1, ref: leftUpperArmRef, fRef: leftForearmRef },
            { sign: 1, ref: rightUpperArmRef, fRef: rightForearmRef }
          ].map(({ sign, ref, fRef }, armIdx) => (
            <group key={armIdx} ref={ref} position={[sign * 0.18, 0.52, 0]}>
              {/* Humeral Head */}
              <mesh position={[sign * 0.01, 0, 0]} castShadow>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshPhysicalMaterial color="#d4d4d8" roughness={0.9} />
              </mesh>
              {/* Humerus */}
              <mesh position={[sign * 0.02, -0.14, 0]} rotation={[0, 0, sign * 0.1]} castShadow>
                <cylinderGeometry args={[0.01, 0.008, 0.26, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Elbow Condyles */}
              <mesh position={[sign * 0.04, -0.28, 0]} castShadow>
                <boxGeometry args={[0.03, 0.02, 0.02]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>

              {/* Forearm */}
              <group ref={fRef} position={[sign * 0.04, -0.29, 0]}>
                {/* Radius */}
                <mesh position={[sign * 0.012, -0.13, 0]} castShadow>
                  <cylinderGeometry args={[0.006, 0.008, 0.24, 12]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Ulna */}
                <mesh position={[-sign * 0.012, -0.13, 0]} castShadow>
                  <cylinderGeometry args={[0.008, 0.005, 0.25, 12]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Olecranon */}
                <mesh position={[-sign * 0.012, 0.01, -0.01]} castShadow>
                  <sphereGeometry args={[0.01, 12, 12]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>

                {/* Hand (Carpals, Metacarpals, Phalanges) - ALL 5 DIGITS */}
                <group position={[0, -0.26, 0]}>
                  {/* Carpus (Wrist bones block) */}
                  <mesh castShadow>
                    <boxGeometry args={[0.035, 0.02, 0.015]} />
                    <meshPhysicalMaterial {...boneProps} />
                  </mesh>

                  {/* Digit 1: Pollex (Thumb) - Lateral */}
                  {/* 2 phalanges (Proximal, Distal) */}
                  <group position={[sign * 0.025, -0.01, 0.01]} rotation={[0, sign * -0.4, sign * -0.4]}>
                    <mesh position={[0, -0.02, 0]} castShadow>
                      <cylinderGeometry args={[0.003, 0.0025, 0.03, 8]} />
                      <meshPhysicalMaterial {...boneProps} />
                    </mesh>
                    <mesh position={[0, -0.045, 0]} castShadow>
                      <cylinderGeometry args={[0.0025, 0.0015, 0.02, 8]} />
                      <meshPhysicalMaterial {...boneProps} />
                    </mesh>
                  </group>

                  {/* Digits 2-5: Fingers (Index, Middle, Ring, Pinky) */}
                  {/* 3 phalanges each (Proximal, Middle, Distal) */}
                  {[
                    { name: 'Index', xOffset: 0.012, lengthScale: 0.95 },
                    { name: 'Middle', xOffset: 0.004, lengthScale: 1.05 },
                    { name: 'Ring', xOffset: -0.004, lengthScale: 1.0 },
                    { name: 'Pinky', xOffset: -0.012, lengthScale: 0.8 }
                  ].map((finger, i) => (
                    <group key={i} position={[sign * finger.xOffset, -0.02, 0]} scale={[1, finger.lengthScale, 1]}>
                      {/* Metacarpal */}
                      <mesh position={[0, -0.02, 0]} castShadow>
                        <cylinderGeometry args={[0.0025, 0.002, 0.04, 8]} />
                        <meshPhysicalMaterial {...boneProps} />
                      </mesh>
                      {/* Proximal Phalanx */}
                      <mesh position={[0, -0.05, 0]} castShadow>
                        <cylinderGeometry args={[0.002, 0.0015, 0.02, 8]} />
                        <meshPhysicalMaterial {...boneProps} />
                      </mesh>
                      {/* Middle Phalanx */}
                      <mesh position={[0, -0.065, 0]} castShadow>
                        <cylinderGeometry args={[0.0015, 0.0012, 0.015, 8]} />
                        <meshPhysicalMaterial {...boneProps} />
                      </mesh>
                      {/* Distal Phalanx */}
                      <mesh position={[0, -0.076, 0]} castShadow>
                        <cylinderGeometry args={[0.0012, 0.0008, 0.01, 8]} />
                        <meshPhysicalMaterial {...boneProps} />
                      </mesh>
                    </group>
                  ))}
                </group>
              </group>
            </group>
          ))}
        </group>

        {/* === APPENDICULAR SKELETON: LEGS & FEET === */}
        {[
          { sign: -1, ref: leftThighRef, cRef: leftCalfRef },
          { sign: 1, ref: rightThighRef, cRef: rightCalfRef }
        ].map(({ sign, ref, cRef }, legIdx) => (
          <group key={legIdx} ref={ref} position={[sign * 0.08, -0.06, 0]}>
            {/* Femoral Head & Neck */}
            <group rotation={[0, 0, sign * 0.4]}>
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshPhysicalMaterial color="#d4d4d8" roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.02, 0]} castShadow>
                <cylinderGeometry args={[0.01, 0.015, 0.04, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Greater Trochanter */}
              <mesh position={[sign * -0.02, -0.04, 0]} castShadow>
                <sphereGeometry args={[0.015, 12, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
            </group>
            
            {/* Femur (Shaft) */}
            <mesh position={[sign * 0.02, -0.22, 0]} rotation={[0, 0, sign * -0.05]} castShadow>
              <cylinderGeometry args={[0.016, 0.012, 0.38, 12]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>

            {/* Distal Femur */}
            <mesh position={[sign * 0.01, -0.42, 0]} castShadow>
              <boxGeometry args={[0.04, 0.025, 0.035]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>
            
            {/* Patella */}
            <mesh position={[sign * 0.01, -0.42, 0.025]} castShadow>
              <boxGeometry args={[0.02, 0.02, 0.01]} />
              <meshPhysicalMaterial {...boneProps} />
            </mesh>

            {/* Lower Leg */}
            <group ref={cRef} position={[sign * 0.01, -0.44, 0]}>
              <mesh position={[0, 0, 0]} castShadow>
                <boxGeometry args={[0.035, 0.015, 0.03]} />
                <meshPhysicalMaterial color="#d4d4d8" roughness={0.9} />
              </mesh>
              {/* Tibia */}
              <mesh position={[sign * -0.005, -0.19, 0.005]} castShadow>
                <cylinderGeometry args={[0.014, 0.008, 0.36, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Fibula */}
              <mesh position={[sign * 0.015, -0.19, -0.01]} castShadow>
                <cylinderGeometry args={[0.006, 0.004, 0.36, 8]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              {/* Malleoli */}
              <mesh position={[sign * -0.01, -0.38, 0]} castShadow>
                <sphereGeometry args={[0.01, 12, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>
              <mesh position={[sign * 0.015, -0.38, -0.01]} castShadow>
                <sphereGeometry args={[0.008, 12, 12]} />
                <meshPhysicalMaterial {...boneProps} />
              </mesh>

              {/* Foot (5 Rays) */}
              <group position={[0, -0.4, 0.02]}>
                {/* Heel */}
                <mesh position={[0, 0.01, -0.03]} castShadow>
                  <boxGeometry args={[0.025, 0.03, 0.04]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Midfoot */}
                <mesh position={[0, 0, 0.02]} rotation={[0.1, 0, 0]} castShadow>
                  <boxGeometry args={[0.03, 0.018, 0.05]} />
                  <meshPhysicalMaterial {...boneProps} />
                </mesh>
                {/* Metatarsals & Toes (5 Rays) */}
                {[...Array(5)].map((_, i) => (
                  <group key={i} position={[sign * (-0.012 + i*0.006), -0.005, 0.05]}>
                    <mesh position={[0, 0, 0.02]} castShadow>
                      <cylinderGeometry args={[0.002, 0.0015, 0.03, 8]} />
                      <meshPhysicalMaterial {...boneProps} />
                    </mesh>
                    <mesh position={[0, -0.002, 0.04]} castShadow>
                      <cylinderGeometry args={[0.0015, 0.001, 0.015, 8]} />
                      <meshPhysicalMaterial {...boneProps} />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
          </group>
        ))}

`;

fs.writeFileSync('src/components/Player.tsx', beforeCode + clinicalSkeleton + afterCode);
