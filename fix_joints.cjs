const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// The first script only matched the literal string '<sphereGeometry args={[0.052, 12, 12]} />'
// It appears there are remaining unmerged joints on the right arm or legs if they were formatted differently, or if we missed the other knee joint sizes.

// Let's globally find all small spheres that are being used as joints and scale them up to overlap the capsules.

// Elbows (0.052)
code = code.replace(/<sphereGeometry args=\{\[0\.052, \d+, \d+\]\} \/>/g, '<sphereGeometry args={[0.06, 24, 24]} />');

// Knees (0.072)
code = code.replace(/<sphereGeometry args=\{\[0\.072, \d+, \d+\]\} \/>/g, '<sphereGeometry args={[0.088, 24, 24]} />');

// Ankles (0.045 / 0.05) if they exist
code = code.replace(/<sphereGeometry args=\{\[0\.045, \d+, \d+\]\} \/>/g, '<sphereGeometry args={[0.055, 24, 24]} />');

// Bicep peaks/shoulders
code = code.replace(/<sphereGeometry args=\{\[0\.04, 12, 12\]\} \/>/g, '<sphereGeometry args={[0.045, 24, 24]} />');

fs.writeFileSync('src/components/Player.tsx', code);
