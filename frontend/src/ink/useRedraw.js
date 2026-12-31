import { useEffect, useState } from 'react';

// For marks that are drawn again when the tool changes: false for a moment, then
// true. Give the marks the tool as their key, so that the old ones go at once.
export function useRedraw(tool) {
    const [drawnWith, setDrawnWith] = useState(tool);
    useEffect(() => {
        const frame = requestAnimationFrame(() => setDrawnWith(tool));
        return () => cancelAnimationFrame(frame);
    }, [tool]);
    return drawnWith === tool;
}
