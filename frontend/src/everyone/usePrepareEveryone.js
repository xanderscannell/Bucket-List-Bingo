import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { loadEveryone } from '../data/queries.js';
import { prepareWord, seedOf } from '../lettering/Lettering.jsx';
import { whenQuiet } from '../whenQuiet.js';

// For the lettering of a player's name
export const nameSeed = (userId) => `${userId}-everyone`;

// Loads Everyone and traces the names while nothing else is going on, a word at a
// time, so that the page is there at once when its tab is pressed
export function usePrepareEveryone(year) {
    const client = useQueryClient();
    useEffect(() => {
        if (!year) return;
        let isCurrent = true;
        const quiet = () => new Promise(resolve => { whenQuiet(resolve); });
        async function prepare() {
            await quiet();
            if (!isCurrent) return;
            const users = await loadEveryone(client, year);
            for (const { id, name } of users) {
                for (const [i, word] of name.split(' ').entries()) {
                    await quiet();
                    if (!isCurrent) return;
                    await prepareWord(word, seedOf(nameSeed(id), i));
                }
            }
        }
        // The page itself says so if it can't be loaded
        prepare().catch(() => {});
        return () => { isCurrent = false; };
    }, [client, year]);
}
