import { useState } from 'react';

function NavButtons({ view, hasUser, isDark, onNavigate, onToggleDark }) {
    const links = [
        ['users', 'Switch User'],
        hasUser && ['card', 'My Bingo Card'],
        ['statistics', 'Overview'],
        ['activity', 'Activity Feed'],
        view === 'creator' && ['creator', 'Create New Card']
    ].filter(Boolean);

    return (
        <>
            {links.map(([name, label]) => (
                <button
                    key={name}
                    className={`btn btn-ghost nav-button ${view === name ? 'active' : ''}`}
                    onClick={() => onNavigate(name)}
                >
                    {label}
                </button>
            ))}
            <button className="dark-mode-toggle" onClick={onToggleDark} title="Toggle dark mode">
                {isDark ? '☀️' : '🌙'}
            </button>
        </>
    );
}

export default function Navigation(props) {
    const [isOpen, setIsOpen] = useState(false);

    function navigateFromSidebar(view) {
        props.onNavigate(view);
        setIsOpen(false);
    }

    return (
        <>
            {/* Hamburger menu and sidebar (touch devices only) */}
            <button className="hamburger-menu no-print" onClick={() => setIsOpen(!isOpen)}>
                <span className="hamburger-icon">☰</span>
            </button>
            <div className={`sidebar no-print ${isOpen ? 'open' : ''}`}>
                <NavButtons {...props} onNavigate={navigateFromSidebar} />
            </div>
            <div
                className={`sidebar-backdrop no-print ${isOpen ? 'visible' : ''}`}
                onClick={() => setIsOpen(false)}
            />

            <div className="navbar no-print">
                <NavButtons {...props} />
            </div>
        </>
    );
}
