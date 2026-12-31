// Uneven widths, so that the placeholders look like real text
const WIDTHS = ['62%', '45%', '70%', '53%'];

const times = (count, render) => Array.from({ length: count }, (_, i) => render(i));

export function UsersSkeleton() {
    return times(3, i => (
        <div key={i} className="skeleton-user-card">
            <div className="skeleton-user-info">
                <div className="skeleton skeleton-heading" style={{ width: WIDTHS[i] }} />
                <div className="skeleton skeleton-text-short" />
            </div>
            <div className="skeleton skeleton-user-btn" />
        </div>
    ));
}

export function LeaderboardSkeleton() {
    return times(3, i => (
        <div key={i} className="skeleton-leaderboard-item">
            <div className="skeleton skeleton-rank" />
            <div className="skeleton skeleton-name" style={{ width: WIDTHS[i] }} />
            <div className="skeleton skeleton-score" />
        </div>
    ));
}

export function ActivitySkeleton() {
    return times(3, i => (
        <div key={i} className="skeleton-activity-card">
            <div className="skeleton skeleton-thumbnail" />
            <div className="skeleton-activity-content">
                <div className="skeleton skeleton-text-short" />
                <div className="skeleton skeleton-text" style={{ width: WIDTHS[i] }} />
                <div className="skeleton skeleton-text-short" style={{ width: '30%' }} />
            </div>
        </div>
    ));
}

export function CardsSkeleton() {
    return (
        <div className="skeleton-statistics-grid">
            {times(4, i => (
                <div key={i} className="skeleton-stats-card">
                    <div className="skeleton skeleton-heading" style={{ width: WIDTHS[i] }} />
                    <div className="skeleton-mini-grid">
                        {times(25, cell => <div key={cell} className="skeleton skeleton-mini-cell" />)}
                    </div>
                </div>
            ))}
        </div>
    );
}
