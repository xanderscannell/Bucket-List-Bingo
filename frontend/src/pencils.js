// The colored pencils. `text` is what can be read on top of the color.
const PAPER = '#f4f6f3';
const GRAPHITE = '#2a2c31';

export const PENCILS = {
    tomato: { color: '#e23d28', text: PAPER },
    cobalt: { color: '#2457d6', text: PAPER },
    grass: { color: '#1f8a4c', text: PAPER },
    marigold: { color: '#f2a900', text: GRAPHITE },
    bubblegum: { color: '#e0569b', text: PAPER },
    violet: { color: '#7446c7', text: PAPER }
};

// For a desk whose player isn't known yet
const PLAIN = { color: '#8b9099', text: GRAPHITE };

export const pencil = (name) => PENCILS[name] ?? PLAIN;

export const pencilStyle = (name) => ({ '--pencil': pencil(name).color, '--on-pencil': pencil(name).text });

// The desk behind scratch art, which is the same for everyone
export const DARK_DESK = '#2a2b31';
