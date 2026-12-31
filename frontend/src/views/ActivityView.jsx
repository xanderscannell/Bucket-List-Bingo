import { useEffect, useState } from 'react';
import * as api from '../api.js';
import EmptyState from '../components/EmptyState.jsx';
import { ActivitySkeleton } from '../components/Skeletons.jsx';
import { timeAgo, userColorIndex } from '../utils.js';

function ActivityCard({ activity, onClick }) {
    const color = userColorIndex(activity.userName);
    const notes = activity.notes?.trim();

    return (
        <div className="activity-card" data-user-color={color} onClick={onClick}>
            {activity.photoThumbnail && (
                <img src={activity.photoThumbnail} alt="Completion photo" className="activity-thumbnail" />
            )}
            <div className="activity-content">
                <div className="activity-user-chip" data-color={color}>
                    <span className="activity-user-initial">{activity.userName.charAt(0).toUpperCase()}</span>
                    {' '}{activity.userName}
                </div>
                <div className="activity-item">{activity.itemText}</div>
                {notes && <div className="activity-notes-preview">"{notes}"</div>}
                <div className="activity-date">{timeAgo(activity.date)}</div>
            </div>
        </div>
    );
}

export default function ActivityView({ onOpenItem, onGoToCard }) {
    const [activities, setActivities] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        api.getActivityFeed().then(setActivities, error => {
            console.error('Error loading activity feed:', error);
            setFailed(true);
        });
    }, []);

    function renderFeed() {
        if (failed) {
            return (
                <EmptyState
                    icon="⚠️"
                    title="Oops!"
                    description="Could not load the activity feed. Try refreshing."
                />
            );
        }
        if (!activities) return <ActivitySkeleton />;
        return activities.map(activity => (
            <ActivityCard
                key={`${activity.userId}-${activity.year}-${activity.cellIndex}`}
                activity={activity}
                onClick={() => onOpenItem(
                    activity,
                    activity.cellIndex,
                    `${activity.userName}'s Completion: ${activity.itemText}`
                )}
            />
        ));
    }

    return (
        <div className="view active">
            <div className="container" style={{ maxWidth: 900 }}>
                <h1>Activity Feed</h1>
                <div className="subtitle">Recent completions from all users</div>

                <div className="activity-feed-container">{renderFeed()}</div>

                {activities?.length === 0 && (
                    <EmptyState
                        icon="📸"
                        title="No adventures yet!"
                        description="Complete items on your bingo card to see them here."
                    >
                        <button className="btn btn-primary" onClick={onGoToCard}>Go to My Card</button>
                    </EmptyState>
                )}
            </div>
        </div>
    );
}
