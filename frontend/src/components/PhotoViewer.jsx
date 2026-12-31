import { useEffect, useState } from 'react';

export default function PhotoViewer({ photos, startIndex, onClose }) {
    const [index, setIndex] = useState(startIndex);
    const hasMultiple = photos.length > 1;

    const navigate = (direction) => setIndex(i => (i + direction + photos.length) % photos.length);

    useEffect(() => {
        function handleKey(event) {
            if (event.key === 'ArrowLeft') navigate(-1);
            if (event.key === 'ArrowRight') navigate(1);
        }
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [photos.length]);

    function handleNavClick(event, direction) {
        event.stopPropagation();
        navigate(direction);
    }

    return (
        <div className="photo-fullscreen-viewer active" onClick={onClose}>
            {hasMultiple && (
                <button className="photo-nav-btn photo-nav-prev" onClick={e => handleNavClick(e, -1)}>❮</button>
            )}
            <img src={photos[index]} alt="Full size photo" onClick={e => e.stopPropagation()} />
            {hasMultiple && (
                <>
                    <button className="photo-nav-btn photo-nav-next" onClick={e => handleNavClick(e, 1)}>❯</button>
                    <div className="photo-counter">{index + 1} / {photos.length}</div>
                </>
            )}
        </div>
    );
}
