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

fs.writeFileSync('src/components/Player.tsx', code);
