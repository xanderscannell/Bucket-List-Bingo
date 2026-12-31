import { createRoot } from 'react-dom/client';
import '@fontsource-variable/shantell-sans/full.css';
import { preparePaper } from '../ink/tooth.js';
import Study from './Study.jsx';
import './study.css';

preparePaper();
createRoot(document.getElementById('root')).render(<Study />);
