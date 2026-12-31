import { useEffect, useState } from 'react';
import * as api from './api.js';
import CompletionModal from './components/CompletionModal.jsx';
import DevPanel from './components/DevPanel.jsx';
import FullscreenCard from './components/FullscreenCard.jsx';
import Navigation from './components/Navigation.jsx';
import PhotoViewer from './components/PhotoViewer.jsx';
import { SAMPLE_ITEMS } from './sampleItems.js';
import { useBingoCard } from './useBingoCard.js';
import { useDarkMode } from './useDarkMode.js';
import { downloadJson, pickJsonFile, today } from './utils.js';
import ActivityView from './views/ActivityView.jsx';
import CardView from './views/CardView.jsx';
import CreatorView from './views/CreatorView.jsx';
import OverviewView from './views/OverviewView.jsx';
import UsersView from './views/UsersView.jsx';

const CURRENT_USER_KEY = 'currentUserId';

export default function App() {
    const [isDark, toggleDarkMode] = useDarkMode();
    const [view, setView] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [devMode, setDevMode] = useState(false);
    const bingo = useBingoCard();
    const { card } = bingo;

    // Overlays, from bottom to top. Each is null when closed.
    const [fullscreenCard, setFullscreenCard] = useState(null);
    const [itemModal, setItemModal] = useState(null);
    const [photoViewer, setPhotoViewer] = useState(null);

    // Choose the first view: the saved user's card if there is one
    useEffect(() => {
        async function start() {
            let users = [];
            try {
                users = await api.getUsers();
            } catch (error) {
                console.error('Error fetching users:', error);
            }

            const savedUserId = localStorage.getItem(CURRENT_USER_KEY);
            if (users.length === 0) {
                setView('creator');
            } else if (users.some(user => user.id === savedUserId)) {
                await selectUser(savedUserId);
                setView('card');
            } else {
                localStorage.removeItem(CURRENT_USER_KEY);
                setView('users');
            }
        }
        start();
    }, []);

    // Escape closes the topmost overlay
    useEffect(() => {
        function handleKey(event) {
            if (event.key !== 'Escape') return;
            if (photoViewer) setPhotoViewer(null);
            else if (itemModal) setItemModal(null);
            else setFullscreenCard(null);
        }
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [photoViewer, itemModal]);

    // ===== Users =====

    async function selectUser(userId) {
        setCurrentUserId(userId);
        if (userId) localStorage.setItem(CURRENT_USER_KEY, userId);
        else localStorage.removeItem(CURRENT_USER_KEY);
        await bingo.loadCard(userId);
    }

    // Create a user and make them current. Returns whether it worked.
    async function createUser(bingoData, progress) {
        try {
            const { user } = await api.createUser(bingoData);
            if (progress) await api.updateProgress(user.id, progress);
            await selectUser(user.id);
            return true;
        } catch (error) {
            console.error('Error creating user:', error);
            alert('Failed to create user. Please try again.');
            return false;
        }
    }

    // Returns the remaining users, or null if deleting failed
    async function deleteUser(userId) {
        try {
            await api.deleteUser(userId);
            const remaining = await api.getUsers();
            if (userId === currentUserId) await selectUser(remaining[0]?.id ?? null);
            if (remaining.length === 0) setView('creator');
            return remaining;
        } catch (error) {
            console.error('Error deleting user:', error);
            alert('Failed to delete user. Please try again.');
            return null;
        }
    }

    // ===== Card actions =====

    async function openOwnItem(itemIndex) {
        if (!card.progress.randomized) {
            alert('Please randomize your card first before marking items as complete!');
            return;
        }

        try {
            const text = card.data.items[itemIndex];
            const isMarked = card.progress.markedCells.includes(itemIndex);
            const existing = isMarked ? await api.getCellDetails(card.userId, itemIndex) : null;

            let title = `Complete: ${text}`;
            let saveLabel = 'Save & Mark Complete';
            if (existing) {
                title = 'View/Edit Details';
                saveLabel = 'Update Details';
            } else if (isMarked) {
                title = `Add Details: ${text}`;
                saveLabel = 'Add Details';
            }

            setItemModal({
                title,
                saveLabel,
                details: existing || { date: today() },
                onSave: details => bingo.completeItem(itemIndex, details),
                onUnmark: isMarked ? () => unmarkItem(itemIndex) : undefined
            });
        } catch (error) {
            console.error('Error opening item:', error);
            alert('Failed to load this item. Please try again.');
        }
    }

    async function unmarkItem(itemIndex) {
        try {
            const details = await api.getCellDetails(card.userId, itemIndex);
            const hasContent = details?.photos?.length || details?.notes?.trim();
            if (hasContent
                && !confirm('Are you sure you want to unmark this item? This will delete all photos and notes.')) {
                return;
            }
            await bingo.unmarkItem(itemIndex);
            setItemModal(null);
        } catch (error) {
            console.error('Error unmarking item:', error);
            alert('Failed to unmark item. Please try again. Error: ' + error.message);
        }
    }

    // Show anyone's completed item, read-only
    async function openItemReadOnly(userId, itemIndex, title) {
        try {
            const details = await api.getCellDetails(userId, itemIndex);
            if (details) setItemModal({ title, details });
            else alert('No details available for this item.');
        } catch (error) {
            console.error('Error opening item:', error);
            alert('Failed to load this item. Please try again.');
        }
    }

    async function randomizeCard() {
        if (!currentUserId) {
            alert('No user selected! Please create a user first.');
            return;
        }

        // Ask the server, as another device may have randomized this card
        if (!devMode) {
            try {
                if ((await api.getProgress(currentUserId)).randomized) {
                    alert('You have already randomized this card once. You cannot randomize it again.');
                    await bingo.loadCard(currentUserId);
                    return;
                }
            } catch (error) {
                console.error('Error checking card:', error);
                alert('Failed to randomize the card. Please try again.');
                return;
            }
        }
        await bingo.shuffleCard();
    }

    async function resetProgress() {
        if (!currentUserId || !confirm('Are you sure you want to reset all your progress?')) return;
        try {
            await bingo.resetProgress();
        } catch (error) {
            console.error('Error resetting progress:', error);
            alert('Failed to reset progress. Please try again.');
        }
    }

    async function clearCard() {
        if (!currentUserId) return;
        if (confirm('Are you sure you want to delete this bingo card? This will remove your user and all data.')) {
            await deleteUser(currentUserId);
        }
    }

    // ===== Developer mode =====

    async function randomizeInstantly() {
        if (!currentUserId) {
            alert('No user selected!');
            return;
        }
        try {
            await bingo.shuffleInstantly();
            alert('Card randomized instantly! 🎲');
        } catch (error) {
            console.error('Error randomizing card:', error);
            alert('Failed to randomize the card. Please try again.');
        }
    }

    async function fillRandomItems() {
        const created = await createUser({
            userName: 'Demo User',
            items: SAMPLE_ITEMS,
            year: new Date().getFullYear()
        });
        if (created) alert('Card filled with sample items! 📝');
    }

    async function exportData() {
        if (!currentUserId) {
            alert('No user selected!');
            return;
        }
        try {
            const [user, bingoData, progress] = await Promise.all([
                api.getUser(currentUserId),
                api.getBingoData(currentUserId),
                api.getProgress(currentUserId)
            ]);
            downloadJson(`bingo-${user.name}-data.json`, {
                user,
                bingoData,
                progress: progress.markedCells,
                randomized: progress.randomized
            });
        } catch (error) {
            console.error('Error exporting data:', error);
            alert('Failed to export data. Please try again.');
        }
    }

    async function importData() {
        try {
            const text = await pickJsonFile();
            if (text === null) return;
            const { user, bingoData, progress, randomized } = JSON.parse(text);
            if (!user || !bingoData) throw new Error('this is not an exported bingo card');

            const created = await createUser(bingoData, {
                markedCells: progress || [],
                randomized: randomized || false
            });
            if (created) alert('Data imported successfully! 📥');
        } catch (error) {
            alert('Error importing data: ' + error.message);
        }
    }

    function renderDevPanel(extraActions = []) {
        if (!devMode) return null;
        return (
            <DevPanel
                disabled={bingo.shuffling}
                actions={[
                    ['Visual Randomizer', randomizeCard],
                    ['Instant Randomize', randomizeInstantly],
                    ['Fill Random Items', fillRandomItems],
                    ['Export Data (JSON)', exportData],
                    ['Import Data (JSON)', importData],
                    ...extraActions,
                    ['Close Dev Mode', () => setDevMode(false)]
                ]}
            />
        );
    }

    return (
        <>
            <div className="page-header no-print">
                <h1>Bucket List Bingo!</h1>
            </div>

            <Navigation
                view={view}
                hasUser={Boolean(currentUserId)}
                isDark={isDark}
                onNavigate={setView}
                onToggleDark={toggleDarkMode}
            />

            <div className="main-content">
                {/* These two stay mounted: the card can be mid-shuffle, and the form can be half filled in. */}
                <CardView
                    active={view === 'card'}
                    bingo={bingo}
                    onOpenItem={openOwnItem}
                    onRandomize={randomizeCard}
                    onReset={resetProgress}
                    onClear={clearCard}
                    onToggleDevMode={() => setDevMode(!devMode)}
                >
                    {renderDevPanel()}
                </CardView>
                <CreatorView
                    active={view === 'creator'}
                    onCreate={async bingoData => { if (await createUser(bingoData)) setView('card'); }}
                    renderDevPanel={renderDevPanel}
                />

                {view === 'users' && (
                    <UsersView
                        currentUserId={currentUserId}
                        onSelect={async userId => { await selectUser(userId); setView('card'); }}
                        onDelete={deleteUser}
                        onCreate={() => setView('creator')}
                    />
                )}
                {view === 'statistics' && (
                    <OverviewView onOpenCard={setFullscreenCard} onCreate={() => setView('creator')} />
                )}
                {view === 'activity' && (
                    <ActivityView onOpenItem={openItemReadOnly} onGoToCard={() => setView('card')} />
                )}
            </div>

            {fullscreenCard && (
                <FullscreenCard
                    user={fullscreenCard.user}
                    data={fullscreenCard.data}
                    progress={fullscreenCard.progress}
                    onOpenItem={openItemReadOnly}
                    onClose={() => setFullscreenCard(null)}
                />
            )}
            {itemModal && (
                <CompletionModal
                    {...itemModal}
                    onViewPhoto={(photos, startIndex) => setPhotoViewer({ photos, startIndex })}
                    onClose={() => setItemModal(null)}
                />
            )}
            {photoViewer && <PhotoViewer {...photoViewer} onClose={() => setPhotoViewer(null)} />}
        </>
    );
}
