import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import '@fontsource/noto-sans-sinhala/sinhala-600.css';
import '@fontsource/noto-sans-sinhala/sinhala-700.css';
import '@fontsource/noto-sans-sinhala/latin-400.css';
import '@fontsource/noto-sans-sinhala/latin-600.css';
import '@fontsource/abhaya-libre/sinhala-800.css';
import './ui/styles.css';
import { Game } from './game';
import { route } from './actors/nav';
import { stepCar } from './actors/traffic';
const g = new Game();
// පරීක්ෂණ සඳහා පමණයි: ?test
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { game: g, route, stepCar });
g.boot().catch((e) => { console.error(e); const l = document.querySelector('#load .s'); if (l) l.textContent = 'ආරම්භ කරන්න බැරි වුණා. පිටුව අලුත් කරලා බලන්න.'; });
