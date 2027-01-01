// There are two ways to go between a small card and the full sheet. With the
// browser's view transitions the last page fades out behind the moving card, but
// every frame blends two pictures of the whole window. Devices that can't keep up
// with that only move the card, see useFlight.js.

const KEY = 'light-motion'; // in storage: since when this device is too slow
const TRY_AGAIN = 30 * 24 * 60 * 60 * 1000; // it may have been a bad day
const TOO_SLOW = 45; // frames a second
const CHANCES = 2; // one bad switch can be anything

let isRunning = false;
let slowInARow = 0;

// Whether the browser is moving the page by itself right now
export const isBlending = () => isRunning;

// Whether a switch was too slow. One that was cut short says nothing.
export const isSlow = (frames, ms) => ms > 200 && (frames / ms) * 1000 < TOO_SLOW;

function wasTooSlow() {
    try {
        return Date.now() - Number(localStorage.getItem(KEY)) < TRY_AGAIN;
    } catch {
        return false; // storage is blocked
    }
}

// Without a graphics card, the browser refuses this
function hasGraphicsCard() {
    const context = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
}

// React Router uses view transitions if the browser has them, also for Back.
// Without the function it just switches, and then the card moves itself.
function stopBlending() {
    document.startViewTransition = undefined;
}

// Counts the frames that are really shown
async function watch(transition) {
    await transition.ready;
    const start = performance.now();
    let frames = 0;
    let isOver = false;
    const count = () => {
        if (isOver) return;
        frames++;
        requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    await transition.finished;
    isOver = true;
    if (document.hidden) return;

    slowInARow = isSlow(frames, performance.now() - start) ? slowInARow + 1 : 0;
    if (slowInARow < CHANCES) return;
    stopBlending();
    try {
        localStorage.setItem(KEY, Date.now());
    } catch {
        // It finds out again next time
    }
}

// Picks the way for this device. Call it once, before the router is there.
export function prepareBlending() {
    const start = document.startViewTransition;
    if (!start) return;
    if (wasTooSlow() || !hasGraphicsCard()) {
        stopBlending();
        return;
    }
    document.startViewTransition = (update) => {
        isRunning = true;
        const transition = start.call(document, update);
        const end = () => { isRunning = false; };
        transition.finished.then(end, end);
        // It rejects when another switch gets in between
        watch(transition).catch(() => {});
        return transition;
    };
}
