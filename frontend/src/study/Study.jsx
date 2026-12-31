import { useMemo, useState, useSyncExternalStore } from 'react';
import { completedLines, FREE_POSITION, POSITIONS, toItemIndex } from '../bingo.js';
import Mark from '../ink/Mark.jsx';
import { grid, ring, scribble, tally } from '../ink/marks.js';
import { SAMPLE_ITEMS } from '../sampleItems.js';

const PENCILS = ['tomato', 'cobalt', 'grass', 'marigold', 'bubblegum', 'violet'];
const START = [0, 1, 3, 4, 7, 11, 18, 21];
const SCRIBBLE_TIME = 660;
const RING_TIME = 750;

const phone = window.matchMedia('(max-width: 640px)');
const usePhone = () => useSyncExternalStore(
    (onChange) => { phone.addEventListener('change', onChange); return () => phone.removeEventListener('change', onChange); },
    () => phone.matches
);

function Square({ position, seed, height, text, done, stepped, onToggle }) {
    const strokes = useMemo(() => scribble(seed, 100, height), [seed, height]);
    const isFree = position === FREE_POSITION;
    return (
        <button
            type="button"
            className={`square ${isFree ? 'square-free' : ''}`}
            aria-pressed={done}
            disabled={isFree}
            onClick={onToggle}
        >
            <Mark strokes={strokes} width={100} height={height} drawn={done} duration={SCRIBBLE_TIME} stepped={stepped} />
            <span className="square-text">{text}</span>
        </button>
    );
}

function Card({ pencil, done, stepped, onToggle }) {
    const height = usePhone() ? 136 : 100;
    const gridStrokes = useMemo(() => grid('sam-grid', 5, 5, 100, height), [height]);
    const lines = completedLines(done);
    const centre = (position) => [(position % 5) * 100 + 50, Math.floor(position / 5) * height + height / 2];

    // Every possible line keeps its ring mounted, so that a ring can be rubbed out too
    const rings = useMemo(() => {
        const all = completedLines(Array.from({ length: 24 }, (_, i) => i));
        return all.map(line => {
            const [from, to] = [centre(line[0]), centre(line[4])];
            const radius = from[1] === to[1] ? height / 2 - 1 : 47;
            return { key: line.join('-'), strokes: ring(`sam-${line.join('-')}`, from, to, radius) };
        });
    }, [height]);
    const drawn = new Set(lines.map(line => line.join('-')));

    return (
        <div className="card" style={{ aspectRatio: `500 / ${height * 5}` }}>
            <div className="squares">
                {POSITIONS.map(position => {
                    const item = toItemIndex(position);
                    const isFree = position === FREE_POSITION;
                    return (
                        <Square
                            key={position}
                            position={position}
                            seed={`sam-${position}`}
                            height={height}
                            text={isFree ? 'Free' : SAMPLE_ITEMS[item]}
                            done={isFree || done.includes(item)}
                            stepped={stepped}
                            onToggle={() => onToggle(item)}
                        />
                    );
                })}
            </div>
            <Mark firm className="card-grid" strokes={gridStrokes} width={500} height={height * 5} />
            {rings.map(({ key, strokes }) => (
                <Mark
                    firm
                    key={`${pencil}-${key}`}
                    className="card-ring"
                    strokes={strokes}
                    width={500}
                    height={height * 5}
                    drawn={drawn.has(key)}
                    duration={RING_TIME}
                    delay={SCRIBBLE_TIME + 80}
                    stepped={stepped}
                />
            ))}
        </div>
    );
}

function Tally({ count, stepped }) {
    const { strokes, width } = useMemo(() => tally('sam-tally', 24, 40), []);
    return (
        <div className="tally" style={{ aspectRatio: `${width} / 40` }} role="img" aria-label={`${count} of 24 done`}>
            {strokes.map((stroke, i) => (
                <Mark key={i} firm strokes={[stroke]} width={width} height={40} drawn={i < count} delay={SCRIBBLE_TIME} stepped={stepped} />
            ))}
        </div>
    );
}

function PencilPicker({ value, onChange }) {
    return (
        <fieldset className="pencils">
            <legend>Pencil</legend>
            {PENCILS.map(name => (
                <label key={name} className="pencil" data-pencil={name}>
                    <input type="radio" name="pencil" checked={value === name} onChange={() => onChange(name)} />
                    <svg viewBox="0 0 34 120" aria-hidden="true">
                        <path className="pencil-wood" d="M3 44 17 6 31 44Z" />
                        <path className="pencil-lead" d="M12 20 17 6 22 20Q17 23 12 20Z" />
                        <path className="pencil-body" d="M3 44Q7.500 38 12 44Q17 38 22 44Q26.500 38 31 44V124H3Z" />
                        <path className="pencil-edge" d="M12 44V124M22 44V124" />
                    </svg>
                    <span>{name}</span>
                </label>
            ))}
        </fieldset>
    );
}

export default function Study() {
    const [pencil, setPencil] = useState('cobalt');
    const [done, setDone] = useState(START);
    const [stepped, setStepped] = useState(true);

    const toggle = (item) => setDone(done.includes(item) ? done.filter(i => i !== item) : [...done, item]);

    return (
        <main className="desk" data-pencil={pencil}>
            <div className="sheet">
                <header>
                    <h1>Sam’s 2027</h1>
                    <Tally count={done.length} stepped={stepped} />
                </header>
                <Card pencil={pencil} done={done} stepped={stepped} onToggle={toggle} />
                <PencilPicker value={pencil} onChange={setPencil} />
            </div>
            <div className="slip">
                <p>Tap a square to colour it in, and again to rub it out. The top row is one square short of a bingo.</p>
                <div className="controls">
                    <button type="button" onClick={() => setDone([])}>Rub it all out</button>
                    <button type="button" onClick={() => setDone(START)}>Start again</button>
                    <label><input type="checkbox" checked={stepped} onChange={() => setStepped(!stepped)} /> Hand-drawn frame rate</label>
                </div>
            </div>
        </main>
    );
}
