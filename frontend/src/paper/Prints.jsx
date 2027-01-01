import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button.jsx';
import styles from './Prints.module.css';

// New photos are data URLs, which have no thumbnail
export const thumbnail = (photo) => (photo.startsWith('data:') ? photo : `${photo}/thumb`);
const TILTS = [-2.2, 1.4, -0.8, 2.4, -1.6, 0.9];

function Viewer({ photos, start, onClose }) {
    const dialog = useRef(null);
    const [index, setIndex] = useState(start);
    const step = (by) => setIndex((index + by + photos.length) % photos.length);

    useEffect(() => {
        const element = dialog.current;
        element.showModal();
        return () => element.close();
    }, []);

    return (
        <dialog
            ref={dialog}
            className={styles.viewer}
            aria-label={`Photo ${index + 1} of ${photos.length}`}
            onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
            onKeyDown={event => {
                if (photos.length < 2) return;
                if (event.key === 'ArrowLeft') step(-1);
                if (event.key === 'ArrowRight') step(1);
            }}
        >
            <img src={photos[index]} alt="" />
            <div className={styles.viewerButtons}>
                {photos.length > 1 && <Button onClick={() => step(-1)}>Back</Button>}
                <Button onClick={onClose}>Close</Button>
                {photos.length > 1 && <Button onClick={() => step(1)}>Next</Button>}
            </div>
        </dialog>
    );
}

// Printed photos, laid out loosely. Tap one to look closer.
export default function Prints({ photos, onRemove }) {
    const [viewing, setViewing] = useState(null);
    if (photos.length === 0) return null;
    return (
        <>
            <ul className={styles.prints}>
                {photos.map((photo, i) => (
                    <li key={photo} style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}>
                        <button type="button" className={styles.print} onClick={() => setViewing(i)}>
                            <img src={thumbnail(photo)} alt={`Photo ${i + 1}`} />
                        </button>
                        {onRemove && (
                            <Button kind="quiet" onClick={() => onRemove(photo)}>
                                Remove<span className="visually-hidden"> photo {i + 1}</span>
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
            {viewing !== null && <Viewer photos={photos} start={viewing} onClose={() => setViewing(null)} />}
        </>
    );
}
