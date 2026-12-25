const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Replace standard materials with physical materials
code = code.replace(/<meshStandardMaterial[\s\S]*?color=\{skinColor\}[\s\S]*?\/>/g, '<meshPhysicalMaterial {...skinProps} />');
code = code.replace(/<meshStandardMaterial color=\{skinColor\} roughness=\{0\.5\} \/>/g, '<meshPhysicalMaterial {...skinProps} />');
code = code.replace(/<meshStandardMaterial color=\{skinColor\} roughness=\{0\.48\} \/>/g, '<meshPhysicalMaterial {...skinProps} />');

// Replace shorts material
code = code.replace(/<meshStandardMaterial[\s\S]*?color=\{shortsColor\}[\s\S]*?\/>/g, '<meshPhysicalMaterial {...fabricProps} />');
code = code.replace(/<meshStandardMaterial color=\{shortsAccent\} roughness=\{0\.4\} \/>/g, '<meshPhysicalMaterial color={shortsAccent} roughness={0.4} clearcoat={0.1} />');
code = code.replace(/<meshStandardMaterial color=\{waistbandColor\} roughness=\{0\.6\} \/>/g, '<meshPhysicalMaterial color="#0f172a" roughness={0.9} bumpMap={shortsBumpMap} bumpScale={0.02} />');

// Add specific facial features to the head
const headCode = `
            {/* Cranium / Head Sphere with PBR skin */}
            <mesh scale={[0.92, 1.12, 1.02]} castShadow receiveShadow>
              <sphereGeometry args={[0.17, 32, 32]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>
            
            {/* Brow Ridge */}
            <mesh position={[0, 0.05, 0.15]} scale={[1, 0.4, 0.5]} castShadow>
              <sphereGeometry args={[0.11, 20, 20]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>

            {/* Nose */}
            <mesh position={[0, -0.02, 0.18]} rotation={[-0.2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.02, 0.04, 12, 12]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>

            {/* Cheekbones */}
            <mesh position={[-0.07, -0.03, 0.14]} scale={[1, 0.8, 1]} rotation={[0, -0.4, 0.2]} castShadow>
              <capsuleGeometry args={[0.025, 0.03, 12, 12]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>
            <mesh position={[0.07, -0.03, 0.14]} scale={[1, 0.8, 1]} rotation={[0, 0.4, -0.2]} castShadow>
              <capsuleGeometry args={[0.025, 0.03, 12, 12]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>

            {/* Jaw / Chin Contour */}
            <mesh position={[0, -0.09, 0.07]} scale={[0.9, 0.7, 1]} castShadow>
              <sphereGeometry args={[0.11, 20, 20]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>
`;
code = code.replace(/\{\/\* Cranium \/ Head Sphere with PBR skin \*\/\}[\s\S]*?\{\/\* Left & Right Ears \*\/\}/, headCode + '\n            {/* Left & Right Ears */}');

// Overlap the joints to make them look continuous.
// E.g., make the elbow joints spheres exactly match the capsule caps.
// The capsules have radius 0.065 and 0.055, let's use a 0.06 sphere for the elbow so it bridges them seamlessly.
code = code.replace(/<sphereGeometry args=\{\[0\.052, 12, 12\]\} \/>/g, '<sphereGeometry args={[0.06, 24, 24]} />');
// Knee joint (patella)
code = code.replace(/<sphereGeometry args=\{\[0\.072, 14, 14\]\} \/>/g, '<sphereGeometry args={[0.088, 24, 24]} />');

fs.writeFileSync('src/components/Player.tsx', code);
