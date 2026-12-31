import { useRef } from 'react';
import { bingoPositions, FREE_POSITION, hasPhotos, POSITIONS, toItemIndex } from '../bingo.js';
import YearPicker from '../components/YearPicker.jsx';

export default function CardView({
    active, bingo, readOnly, onOpenItem, onRandomize, onReset, onClear, onToggleDevMode,
    years, onSelectYear, creatableYears, onCreateYear, children
}) {
    const { card, cellRefs, shuffling, highlighted, pulsing, clearPulse } = bingo;
    const { data, progress } = card;
    const linePositions = bingoPositions(progress.markedCells);
    const freeSpaceClicks = useRef([]);

    // Five clicks on the free space within two seconds toggle developer mode
    function handleFreeSpaceClick() {
        const now = Date.now();
        const recent = [...freeSpaceClicks.current.filter(time => now - time < 2000), now];
        if (recent.length === 5) onToggleDevMode();
        freeSpaceClicks.current = recent.length === 5 ? [] : recent;
    }

    function renderCell(position) {
        const isInLine = linePositions.has(position) && 'bingo-line';

        if (position === FREE_POSITION) {
            return (
                <div
                    key={position}
                    className={['bingo-cell', 'free-space', isInLine].filter(Boolean).join(' ')}
                    onClick={handleFreeSpaceClick}
                >
                    FREE SPACE<br />★
                </div>
            );
        }

        const itemIndex = toItemIndex(position);
        const classes = [
            'bingo-cell',
            progress.markedCells.includes(itemIndex) && 'marked',
            hasPhotos(progress.cellDetails[itemIndex]) && 'cell-has-details',
            isInLine,
            !progress.randomized && 'locked',
            highlighted.includes(itemIndex) && 'highlight',
            pulsing === itemIndex && 'completion-pulse'
        ];
        return (
            <div
                key={position}
                ref={element => { cellRefs.current[itemIndex] = element; }}
                className={classes.filter(Boolean).join(' ')}
                onClick={() => onOpenItem(itemIndex)}
                onAnimationEnd={clearPulse}
            >
                {data.items[itemIndex]}
            </div>
        );
    }

    return (
        <div className={`view ${active ? 'active' : ''}`}>
            <div className="container">
                <h1>{data.userName && `${data.userName}'s `}{data.year} Bingo Bucket List</h1>
                <div className="subtitle no-print">
                    {readOnly ? 'Click a completed square to see its story!' : 'Click to mark completed!'}
                </div>

                {(years.length > 1 || creatableYears.length > 0) && (
                    <YearPicker years={years} selected={card.year} onSelect={onSelectYear}>
                        {creatableYears.map(year => (
                            <button key={year} className="btn btn-secondary btn-sm" onClick={() => onCreateYear(year)}>
                                Create {year} card
                            </button>
                        ))}
                    </YearPicker>
                )}

                <div className="bingo-card">{POSITIONS.map(renderCell)}</div>

                <div className="instructions">
                    Tap each square as you complete your bucket list items!<br />
                    Try to get 5 in a row - horizontal, vertical, or diagonal!<br />
                    <span className="no-print">Your progress is synced automatically across all devices.</span>
                </div>

                {!readOnly && (
                    <button
                        className="btn btn-accent btn-lg btn-block randomize-button no-print"
                        onClick={onRandomize}
                        disabled={progress.randomized || shuffling}
                        style={progress.randomized ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                    >
                        {progress.randomized ? 'Already Randomized' : 'Randomize!'}
                    </button>
                )}

                <div className="buttons">
                    <button className="btn btn-primary" onClick={() => window.print()}>Print</button>
                    {!readOnly && (
                        <>
                            <button className="btn btn-secondary" onClick={onReset}>Reset All Progress</button>
                            <button className="btn btn-danger" onClick={onClear}>Clear Bingo Card</button>
                        </>
                    )}
                </div>

                {children}
            </div>
        </div>
    );
}
