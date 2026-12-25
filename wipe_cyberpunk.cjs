const fs = require('fs');
let code = fs.readFileSync('src/components/UniverseSimulation.tsx', 'utf-8');

// Remove imports
code = code.replace("import { CyberCity } from './CyberCity';", "");
code = code.replace("import { Stars, Sphere, MeshDistortMaterial, Sparkles, ContactShadows } from '@react-three/drei';", "import { ContactShadows } from '@react-three/drei';");

// Remove LiveComputerCore definition
const coreStart = code.indexOf('const LiveComputerCore = () => {');
const coreEnd = code.indexOf('};', code.indexOf('</group>', coreStart)) + 2;
code = code.substring(0, coreStart) + code.substring(coreEnd);

// Remove Stars
code = code.replace(/<Stars.*?\/>/g, '');

// Remove LiveComputerCore usage
code = code.replace(/<group position={\[0, 50, 0\]}>\s*<LiveComputerCore \/>\s*<\/group>/, '');

// Remove CyberCity usage
code = code.replace(/<group position={\[0, -20, 0\]}>\s*<CyberCity \/>\s*<\/group>/, '');
code = code.replace(/{\/\* Procedural Cyberpunk Matrix City \*\/}/, '');
code = code.replace(/{\/\* Floating Hologram Core over intersection \*\/}/, '');

fs.writeFileSync('src/components/UniverseSimulation.tsx', code);
