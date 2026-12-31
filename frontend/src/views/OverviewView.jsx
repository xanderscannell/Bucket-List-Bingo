import { useEffect, useState } from 'react';
import * as api from '../api.js';
import { countBingos, FREE_POSITION, hasPhotos, ITEM_COUNT, POSITIONS, toItemIndex } from '../bingo.js';
import EmptyState from '../components/EmptyState.jsx';
import { CardsSkeleton, LeaderboardSkeleton } from '../components/Skeletons.jsx';
import YearPicker from '../components/YearPicker.jsx';
import { userColorIndex } from '../utils.js';
import { defaultYear } from '../years.js';

const MEDALS = ['🥇', '🥈', '🥉'];
const AVATAR_COLORS = ['var(--terracotta)', 'var(--sage)', 'var(--golden)', 'var(--dusty-rose)'];

async function fetchCards(users, year) {
    const withCard = users.filter(user => user.years.includes(year));
    return Promise.all(withCard.map(async user => {
        const card = await api.getCard(user.id, year);
        return {
            user,
            data: card,
            progress: card,
            completed: card.markedCells.length,
            bingos: countBingos(card.markedCells)
        };
    }));
}

// maxScore is the score that fills the progress bar
function Leaderboard({ cards, scoreKey, maxScore, formatScore }) {
    const ranked = cards.filter(card => card[scoreKey] > 0).sort((a, b) => b[scoreKey] - a[scoreKey]);

    if (ranked.length === 0) {
        return (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
                <span className="empty-state-icon" style={{ fontSize: '2em' }}>🏆</span>
                <p className="empty-state-desc" style={{ margin: 0 }}>No completions yet</p>
            </div>
        );
    }

    return ranked.map(({ user, [scoreKey]: score }, index) => (
        <div key={user.id} className="leaderboard-item">
            <span className="leaderboard-rank">{MEDALS[index] ?? `#${index + 1}`}</span>
            <div className="leaderboard-avatar" style={{ background: AVATAR_COLORS[userColorIndex(user.name)] }}>
                {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="leaderboard-info">
                <div className="leaderboard-name">{user.name}</div>
                <div className="leaderboard-progress-bar">
                    <div
                        className="leaderboard-progress-fill"
                        style={{ width: `${Math.round((score / (maxScore ?? ranked[0][scoreKey])) * 100)}%` }}
                    />
                </div>
            </div>
            <span className="leaderboard-score">{formatScore(score)}</span>
        </div>
    ));
}

function MiniCard({ card, onClick }) {
    const { user, data, progress, completed, bingos } = card;

    function renderCell(position) {
        if (position === FREE_POSITION) {
            return <div key={position} className="mini-bingo-cell mini-free-space">FREE<br />★</div>;
        }
        const itemIndex = toItemIndex(position);
        const classes = [
            'mini-bingo-cell',
            progress.markedCells.includes(itemIndex) && 'marked',
            hasPhotos(progress.cellDetails[itemIndex]) && 'mini-has-photo'
        ];
        return (
            <div key={position} className={classes.filter(Boolean).join(' ')}>{data.items[itemIndex]}</div>
        );
    }

    return (
        <div className="user-bingo-card-container" style={{ cursor: 'pointer' }} onClick={onClick}>
            <h3>{user.name}</h3>
            <div className="mini-bingo-card">{POSITIONS.map(renderCell)}</div>
            <div className="user-stats">
                <div className="stat-item">
                    <span className="stat-label">Items Completed:</span>
                    <span className="stat-value">{completed}/{ITEM_COUNT}</span>
                </div>
                <div className="stat-item">
                    <span className="stat-label">Bingos:</span>
                    <span className="stat-value">{bingos}</span>
                </div>
            </div>
        </div>
    );
}

export default function OverviewView({ onOpenCard, onCreate }) {
    const [users, setUsers] = useState(null);
    const [chosenYear, setChosenYear] = useState(null);
    const [cards, setCards] = useState(null);
    const [failed, setFailed] = useState(false);

    const years = [...new Set(users?.flatMap(user => user.years))].sort();
    const year = chosenYear ?? defaultYear(years);

    function handleError(error) {
        console.error('Error loading overview:', error);
        setFailed(true);
    }

    useEffect(() => {
        api.getUsers().then(setUsers, handleError);
    }, []);

    useEffect(() => {
        if (!users) return;
        let isCurrent = true;
        setCards(null);
        fetchCards(users, year).then(loaded => { if (isCurrent) setCards(loaded); }, handleError);
        return () => { isCurrent = false; };
    }, [users, year]);

    function renderLeaderboard(emptyTitle, emptyDescription, props) {
        if (failed) return null;
        if (!cards) return <LeaderboardSkeleton />;
        if (cards.length === 0) return <EmptyState icon="🏆" title={emptyTitle} description={emptyDescription} />;
        return <Leaderboard cards={cards} {...props} />;
    }

    function renderCards() {
        if (failed) return <div className="no-users-message">Error loading overview. Please try again.</div>;
        if (!cards) return <CardsSkeleton />;
        if (cards.length === 0) {
            return (
                <EmptyState icon="🎯" title="No cards yet!" description="Create a bingo card to see the overview.">
                    <button className="btn btn-primary" onClick={onCreate}>Create a Card</button>
                </EmptyState>
            );
        }
        return (
            <div className="statistics-grid">
                {cards.map(card => <MiniCard key={card.user.id} card={card} onClick={() => onOpenCard(card)} />)}
            </div>
        );
    }

    return (
        <div className="view active">
            <div className="container" style={{ maxWidth: 1400 }}>
                {years.length > 1 && <YearPicker years={years} selected={year} onSelect={setChosenYear} />}

                <div className="section-divider" style={{ marginTop: 0 }}>
                    <h2>Leaderboard</h2>
                </div>

                <div className="leaderboard-section">
                    <div className="leaderboard-container">
                        <div className="leaderboard">
                            <h3>🏆 Items Completed</h3>
                            <div className="leaderboard-list">
                                {renderLeaderboard('No completions yet', 'Start checking off items!', {
                                    scoreKey: 'completed',
                                    maxScore: ITEM_COUNT,
                                    formatScore: score => `${score}/${ITEM_COUNT}`
                                })}
                            </div>
                        </div>
                        <div className="leaderboard">
                            <h3>🎯 Bingos</h3>
                            <div className="leaderboard-list">
                                {renderLeaderboard('No bingos yet', 'Get 5 in a row!', {
                                    scoreKey: 'bingos',
                                    formatScore: String
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="section-divider">
                    <h2>All Bingo Cards</h2>
                    <p className="statistics-hint">Click on any card to view in fullscreen</p>
                </div>

                {renderCards()}
            </div>
        </div>
    );
}
