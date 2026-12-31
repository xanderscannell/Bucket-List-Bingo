// The next empty square after this one, going round to the start, or null
export function nextEmpty(items, after = -1) {
    for (let step = 1; step <= items.length; step++) {
        const index = (after + step + items.length) % items.length;
        if (!items[index].trim() && index !== after) return index;
    }
    return null;
}

// The lines of a pasted list, without bullets, numbers and checkboxes
export function listLines(text) {
    return text.split(/\r?\n/)
        .map(line => line.replace(/^\s*(?:[-*•]|\d+[.)])?\s*(?:\[[ x]?\]\s*)?/i, '').trim())
        .filter(Boolean);
}

// Puts each line of a list in its own square: this one, then the empty ones
export function spread(items, index, lines, maxLength) {
    const next = [...items];
    let at = index;
    for (const line of lines) {
        if (at === null) break;
        next[at] = line.slice(0, maxLength);
        at = nextEmpty(next, at);
    }
    return next;
}
