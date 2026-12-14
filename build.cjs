// Rebuild the standalone page from the source and the bundled assets.
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

process.chdir(__dirname);
const mark = Array.from({length: 11}, (_, i) => `<ellipse cx="24" cy="24" rx="${10 + Math.cos(i * .3) * 2}" ry="21" stroke-width=".9" transform="rotate(${i * 12 - 53} 24 24)"/>`).join('');
const sky = Object.fromEntries(['spiral', 'cloud0', 'cloud1'].map(name => [name, 'data:image/webp;base64,' + fs.readFileSync(`${name}.webp`).toString('base64')]));
const js = esbuild.buildSync({
  entryPoints: ['main.js'],
  bundle: true,
  minify: true,
  legalComments: 'none',
  write: false,
  target: 'es2020',
  define: {
    SKY_ART: JSON.stringify(sky),
    HOMEWARD: JSON.stringify(fs.readFileSync('星海归途.mp3').toString('base64'))
  }
}).outputFiles[0].text;
const notices = ['three', 'lucide'].map(name => fs.readFileSync(path.join('node_modules', name, 'LICENSE'), 'utf8')).join('\n');
const html = fs.readFileSync('index.template.html', 'utf8')
  .replace('%MARK%', () => mark)
  .replace('%JS%', () => `/*!\n${notices}\n*/\n${js}`);
fs.writeFileSync('index.html', html);
console.log('Built index.html');
