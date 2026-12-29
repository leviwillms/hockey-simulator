// Public Phase 3P build. Only include selected calibration and seed data.
// A checkout with private inputs must produce the same public bundle.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const { baseline, positionBaseline } = JSON.parse(read('data/scoring-calibration.json'));
const { version, benchmark, nationalPriors } = JSON.parse(read('data/wjc-calibration.json'));
const { version: nameVersion, players, staff } = JSON.parse(read('data/seeds/names-v1.json'));
const nameLists = ({first, last}) => ({first, last});
const data = {
  names: { version: nameVersion, players: nameLists(players), staff: nameLists(staff) },
  scoring: { baseline, positionBaseline },
  wjcCalibration: { version, benchmark, nationalPriors },
  logos: {}, headshots: {}
};
const scripts = names => names.map(name => read('src/' + name + '.js')).join('\n');
const html = read('src/template.html')
  .replace('/*__CSS__*/', () => read('src/style.css'))
  .replace('/*__ENGINE__*/', () => 'window.RINK_DATA=' +
    JSON.stringify(data).replace(/</g, '\\u003c') + ';\n' +
    scripts(['international', 'scouting', 'engine']))
  .replace('/*__UI__*/', () => scripts(['career', 'ui']));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('Built dist/index.html with generated player rosters.');
