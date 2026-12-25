const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Remove duplicate color declarations (around line 335)
code = code.replace(/  \/\/ Physically Based Shader Palettes\n  const skinColor = "#3d2417";[\s\S]*?const slideStrap = "#1e293b";/g, '');

// The end of the file is missing some closing tags.
// Let's see what tags are missing. We can just cut the file to just before the broken closing, and append proper closing tags.
// Let's see how it ends currently.
let lines = code.split('\n');
console.log(lines.slice(-20).join('\n'));
