import { FREE_POSITION, hasPhotos, POSITIONS, toItemIndex } from '../bingo.js';

export default function FullscreenCard({ user, data, progress, onOpenItem, onClose }) {
    function renderCell(position) {
        if (position === FREE_POSITION) {
            return (
                <div key={position} className="fullscreen-bingo-cell fullscreen-free-space">
                    FREE SPACE<br />★
                </div>
            );
        }

        const itemIndex = toItemIndex(position);
        const isMarked = progress.markedCells.includes(itemIndex);
        const classes = [
            'fullscreen-bingo-cell',
            isMarked && 'marked',
            isMarked && hasPhotos(progress.cellDetails[itemIndex]) && 'cell-has-details'
        ];
        return (
            <div
                key={position}
                className={classes.filter(Boolean).join(' ')}
                onClick={isMarked ? () => onOpenItem(user.id, itemIndex, data.items[itemIndex]) : undefined}
            >
                {data.items[itemIndex]}
            </div>
        );
    }

    return (
        <div className="fullscreen-card-modal active">
            <div className="fullscreen-card-container">
                <div className="fullscreen-card-header">
                    <h2>{user.name}'s {data.year} Bingo Bucket List</h2>
                    <button className="fullscreen-card-close" onClick={onClose}>×</button>
                </div>
                <div className="fullscreen-bingo-card">{POSITIONS.map(renderCell)}</div>
                <div className="fullscreen-card-hint">
                    Click on completed items (marked in purple) to view their details, photos, and stories!
                </div>
            </div>
        </div>
    );
}
