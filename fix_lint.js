const fs = require('fs');

const fullCode = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// I should remove the duplicate `return (` and `group` at the top of my skeletonCode if it was already in top.tsx, 
// OR I just need to make sure the end of Player.tsx is correct.
// Let's check how src/components/Player.tsx ends.
let lines = fullCode.split('\n');
console.log(lines.slice(-20).join('\n'));
