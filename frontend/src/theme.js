import { createContext, createElement, useContext, useSyncExternalStore } from 'react';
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
let isPrinting = false;

export function showLook() {
    // It takes a while to make, so only when it is going to be seen
    if (look === 'scratch' && !hasGlitter) {
        prepareGlitter();
        hasGlitter = true;
    }
    document.documentElement.dataset.look = isPrinting ? 'paper' : look;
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

// For a part that looks like paper on every device, such as a printed card
const PaperOnly = createContext(false);
export const AlwaysPaper = ({ children }) => createElement(PaperOnly, { value: true }, children);

export function useIsScratch() {
    const isPaperOnly = useContext(PaperOnly);
    return useSyncExternalStore(subscribe, () => (isPrinting ? 'paper' : look)) === 'scratch' && !isPaperOnly;
}

// Scratch art would take a lot of black ink, so it is printed as paper
export function preparePrinting() {
    const turn = (on) => {
        isPrinting = on;
        showLook();
        listeners.forEach(listener => listener());
    };
    window.addEventListener('beforeprint', () => turn(true));
    window.addEventListener('afterprint', () => turn(false));
}

// What marking a square is called with a pencil, and with a toothpick
const WORDS = {
    paper: { mark: 'Color it in', unmark: 'Rub it out', unmarkAll: 'Rub everything out', markSentence: 'color it in' },
    scratch: { mark: 'Scratch it off', unmark: 'Cover it up', unmarkAll: 'Cover everything up', markSentence: 'scratch it off' }
};

export const useWords = () => WORDS[useIsScratch() ? 'scratch' : 'paper'];
