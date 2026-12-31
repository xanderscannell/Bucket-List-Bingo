import { useLayoutEffect, useState } from 'react';

export function useDarkMode() {
    const [isDark, setIsDark] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        return saved === null
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
            : saved === 'true';
    });

    useLayoutEffect(() => {
        document.body.classList.toggle('dark-mode', isDark);
    }, [isDark]);

    function toggleDarkMode() {
        localStorage.setItem('darkMode', String(!isDark));
        setIsDark(!isDark);
    }

    return [isDark, toggleDarkMode];
}
