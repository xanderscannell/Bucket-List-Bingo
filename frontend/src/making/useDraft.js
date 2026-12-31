import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as api from '../api.js';
import { useShowCard } from '../data/queries.js';

const PAUSE = 700;
const TRY_AGAIN = 5000;

// What is being written on a card, saved a moment after each change. `edited` is
// null when the server has everything.
export function useDraft(userId, year) {
    const client = useQueryClient();
    const showCard = useShowCard();
    const [edited, setEdited] = useState(null);
    const [failed, setFailed] = useState(false);
    const unsaved = useRef(null);
    const saving = useRef(null);
    const timer = useRef(null);

    // Saves until nothing is unsaved. Resolves to whether that worked.
    const save = useCallback(() => {
        async function run() {
            try {
                while (unsaved.current) {
                    const items = unsaved.current;
                    const card = await api.saveCard(userId, year, items);
                    if (await showCard(card)) {
                        // The player has one more year now
                        client.invalidateQueries({ queryKey: ['user', userId] });
                        client.invalidateQueries({ queryKey: ['session'] });
                    }
                    if (unsaved.current === items) {
                        unsaved.current = null;
                        setEdited(null);
                    }
                }
                setFailed(false);
                return true;
            } catch (error) {
                console.error('Error saving card:', error);
                setFailed(true);
                // Trying again won't help if the server has said no
                if (!(error.status < 500)) timer.current = setTimeout(save, TRY_AGAIN);
                return false;
            } finally {
                saving.current = null;
            }
        }
        clearTimeout(timer.current);
        saving.current ??= run();
        return saving.current;
    }, [userId, year]);

    const write = useCallback((items) => {
        unsaved.current = items;
        setEdited(items);
        clearTimeout(timer.current);
        timer.current = setTimeout(save, PAUSE);
    }, [save]);

    // Don't wait for the pause when leaving
    useEffect(() => {
        const leave = () => { if (document.hidden && unsaved.current) save(); };
        document.addEventListener('visibilitychange', leave);
        return () => {
            document.removeEventListener('visibilitychange', leave);
            if (unsaved.current) save();
        };
    }, [save]);

    return { edited, failed, write, save };
}
