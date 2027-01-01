// Wraps an async function so that calls made while it is running share that run.
// The run is forgotten only after it has been remembered: an async function with
// nothing to wait for ends before its promise is assigned, and clearing it from
// inside would leave the finished run there for good.
export function oneAtATime(run) {
    let running = null;
    return () => {
        running ??= run().finally(() => { running = null; });
        return running;
    };
}
