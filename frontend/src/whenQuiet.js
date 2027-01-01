// Calls back when the browser has nothing else to do, or after a while anyway.
// Safari can't tell. Returns a function that calls it off.
export function whenQuiet(callback, timeout = 1500) {
    if (!window.requestIdleCallback) {
        const timer = setTimeout(callback, 200);
        return () => clearTimeout(timer);
    }
    const request = requestIdleCallback(callback, { timeout });
    return () => cancelIdleCallback(request);
}
