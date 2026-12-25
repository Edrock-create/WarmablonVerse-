const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// I notice the right leg is completely missing from the markup, and it jumps from left foot strap immediately to another knee joint and rightCalfRef. The rightThighRef is totally missing its opening tag.
// Let's reconstruct the legs correctly.

const leftLegCode = `
        {/* === LEFT LEG (Thigh Shorts Leg, Knee, Muscular Calf, Footwear) === */}
        <group ref={leftThighRef} position={[-0.14, -0.12, 0]}>
          {/* Shorts Upper Thigh Sleeve */}
          <mesh position={[0, -0.09, 0]} castShadow>
            <cylinderGeometry args={[0.118, 0.108, 0.18, 18]} />
            <meshPhysicalMaterial {...fabricProps} />
          </mesh>
          {/* Muscular Thigh / Quadriceps */}
          <mesh position={[0, -0.24, 0]} castShadow>
            <cylinderGeometry args={[0.105, 0.088, 0.22, 18]} />
            <meshPhysicalMaterial {...skinProps} />
          </mesh>
          {/* Knee Joint / Patella Cap */}
          <mesh position={[0, -0.38, 0.01]}>
            <sphereGeometry args={[0.088, 24, 24]} />
            <meshPhysicalMaterial {...skinProps} />
          </mesh>

          {/* Lower Leg (Gastrocnemius Calf & Slide Footwear) */}
          <group ref={leftCalfRef} position={[0, -0.38, 0]}>
            {/* Muscular Calf */}
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.082, 0.062, 0.38, 18]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>

            {/* Athletic Footwear / Slides */}
            <group position={[0, -0.42, 0.04]}>
              {/* Cushioned Sole */}
              <mesh position={[0, -0.02, 0.02]} castShadow receiveShadow>
                <boxGeometry args={[0.16, 0.04, 0.3]} />
                <meshPhysicalMaterial color={slideSole} roughness={0.8} />
              </mesh>
              {/* Athletic Footwear Band / Strap */}
              <mesh position={[0, 0.05, 0.01]} castShadow>
                <boxGeometry args={[0.165, 0.06, 0.12]} />
                <meshPhysicalMaterial color={slideStrap} roughness={0.5} />
              </mesh>
              {/* Cyan Accent Stripe on Strap */}
              <mesh position={[0, 0.06, 0.01]}>
                <boxGeometry args={[0.17, 0.02, 0.04]} />
                <meshPhysicalMaterial color={shortsAccent} roughness={0.4} clearcoat={0.1} />
              </mesh>
            </group>
          </group>
        </group>
`;

const rightLegCode = `
        {/* === RIGHT LEG (Thigh Shorts Leg, Knee, Muscular Calf, Footwear) === */}
        <group ref={rightThighRef} position={[0.14, -0.12, 0]}>
          {/* Shorts Upper Thigh Sleeve */}
          <mesh position={[0, -0.09, 0]} castShadow>
            <cylinderGeometry args={[0.118, 0.108, 0.18, 18]} />
            <meshPhysicalMaterial {...fabricProps} />
          </mesh>
          {/* Muscular Thigh / Quadriceps */}
          <mesh position={[0, -0.24, 0]} castShadow>
            <cylinderGeometry args={[0.105, 0.088, 0.22, 18]} />
            <meshPhysicalMaterial {...skinProps} />
          </mesh>
          {/* Knee Joint / Patella Cap */}
          <mesh position={[0, -0.38, 0.01]}>
            <sphereGeometry args={[0.088, 24, 24]} />
            <meshPhysicalMaterial {...skinProps} />
          </mesh>

          {/* Lower Leg (Gastrocnemius Calf & Slide Footwear) */}
          <group ref={rightCalfRef} position={[0, -0.38, 0]}>
            {/* Muscular Calf */}
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.082, 0.062, 0.38, 18]} />
              <meshPhysicalMaterial {...skinProps} />
            </mesh>

            {/* Athletic Footwear / Slides */}
            <group position={[0, -0.42, 0.04]}>
              {/* Cushioned Sole */}
              <mesh position={[0, -0.02, 0.02]} castShadow receiveShadow>
                <boxGeometry args={[0.16, 0.04, 0.3]} />
                <meshPhysicalMaterial color={slideSole} roughness={0.8} />
              </mesh>
              {/* Athletic Footwear Band / Strap */}
              <mesh position={[0, 0.05, 0.01]} castShadow>
                <boxGeometry args={[0.165, 0.06, 0.12]} />
                <meshPhysicalMaterial color={slideStrap} roughness={0.5} />
              </mesh>
              {/* Cyan Accent Stripe on Strap */}
              <mesh position={[0, 0.06, 0.01]}>
                <boxGeometry args={[0.17, 0.02, 0.04]} />
                <meshPhysicalMaterial color={shortsAccent} roughness={0.4} clearcoat={0.1} />
              </mesh>
            </group>
          </group>
        </group>
`;

code = code.replace(/\{\/\* === LEFT LEG \([\s\S]*?\{\/\* Realistic Soft Ambient Contact Shadow Under Feet \*\/\}/, leftLegCode + '\n' + rightLegCode + '\n      </group>\n      {/* Realistic Soft Ambient Contact Shadow Under Feet */}');

fs.writeFileSync('src/components/Player.tsx', code);
