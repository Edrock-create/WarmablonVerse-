const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// The original file was broken by replace.cjs, let's fix it by appending the missing groups at the end before `</group>\n  );\n};`
// Wait, the bottom is:
//       </group>
//       {/* Realistic Soft Ambient Contact Shadow Under Feet */}
//       ...
//     </group>
//   );
// };

// I'll just append two </group> tags right before the shadow.
code = code.replace(/\{\/\* Realistic Soft Ambient Contact Shadow Under Feet \*\/\}/, '</group>\n</group>\n      {/* Realistic Soft Ambient Contact Shadow Under Feet */}');

// Also remove the duplicate color constants
code = code.replace(/  \/\/ Physically Based Shader Palettes\n  const skinColor = "#3d2417";[\s\S]*?const slideStrap = "#1e293b";/, 'const slideSole = "#09090b";\n  const slideStrap = "#1e293b";');

fs.writeFileSync('src/components/Player.tsx', code);
