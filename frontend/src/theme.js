import { useSyncExternalStore } from 'react';
import { prepareGlitter } from './scratch/glitter.js';

// How this device shows the app: 'paper', or 'scratch' for scratch art, the dark
// look. It is a choice of the person looking, so it isn't part of their player.
const KEY = 'look';
const listeners = new Set();
let look = read();

function read() {
    try {
        return localStorage.getItem(KEY) === 'scratch' ? 'scratch' : 'paper';
    } catch {
        return 'paper'; // storage is blocked
    }
}

let hasGlitter = false;

export function showLook() {
    // It takes a while to make, so only when it is going to be seen
    if (look === 'scratch' && !hasGlitter) {
        prepareGlitter();
        hasGlitter = true;
    }
    document.documentElement.dataset.look = look;
}

export function setLook(next) {
    look = next;
    try {
        localStorage.setItem(KEY, next);
    } catch {
        // It lasts until the page is closed
    }
    showLook();
    listeners.forEach(listener => listener());
}

function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export const useIsScratch = () => useSyncExternalStore(subscribe, () => look) === 'scratch';

// What marking a square is called with a pencil, and with a toothpick
const WORDS = {
    paper: { mark: 'Color it in', unmark: 'Rub it out', markSentence: 'color it in' },
    scratch: { mark: 'Scratch it off', unmark: 'Cover it up', markSentence: 'scratch it off' }
};

export const useWords = () => WORDS[useIsScratch() ? 'scratch' : 'paper'];
