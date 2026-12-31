import { useRef, useState } from 'react';
import { compressImage } from '../utils.js';

// Shows one item's date, photos and notes. Without onSave it is read-only;
// without onUnmark the item isn't marked yet.
export default function CompletionModal({ title, details, saveLabel, onSave, onUnmark, onViewPhoto, onClose }) {
    const [date, setDate] = useState(details.date || '');
    const [notes, setNotes] = useState(details.notes || '');
    const [photos, setPhotos] = useState(details.photos || []);
    const [saving, setSaving] = useState(false);
    const photoInput = useRef(null);
    const readOnly = !onSave;

    async function handlePhotoUpload(event) {
        const files = [...event.target.files];
        // Reset input so the same file can be selected again
        event.target.value = '';

        for (const file of files) {
            try {
                const photo = await compressImage(file);
                setPhotos(current => [...current, photo]);
            } catch (error) {
                console.error('Error reading photo:', error);
                alert(`Could not read ${file.name}. Please try a different image.`);
            }
        }
    }

    async function handleSave() {
        setSaving(true);
        try {
            await onSave({ photos, date, notes });
            onClose();
        } catch (error) {
            console.error('Error saving completion details:', error);
            alert('Failed to save details. Please try again. Error: ' + error.message);
            setSaving(false);
        }
    }

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <div className="modal-zone">
                        <div className="modal-field">
                            <label htmlFor="completionDate">📅 Completion Date</label>
                            <input
                                type="date"
                                id="completionDate"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                disabled={readOnly}
                            />
                        </div>
                    </div>
                    {(!readOnly || photos.length > 0) && (
                        <div className="modal-zone">
                            <div className="modal-field">
                                <label>📷 Photos{readOnly ? '' : ' (Optional)'}</label>
                                {!readOnly && (
                                    <div className="photo-upload-area" onClick={() => photoInput.current.click()}>
                                        <input
                                            type="file"
                                            ref={photoInput}
                                            accept="image/*"
                                            multiple
                                            onClick={e => e.stopPropagation()}
                                            onChange={handlePhotoUpload}
                                        />
                                        <span className="photo-upload-icon">📸</span>
                                        <span className="photo-upload-label">Click to upload photos</span>
                                        <div className="photo-upload-hint">You can upload multiple photos</div>
                                    </div>
                                )}
                                <div className="photo-preview-grid">
                                    {photos.map((photo, index) => (
                                        <div key={index} className="photo-preview-item">
                                            <img
                                                src={photo}
                                                alt={`Photo ${index + 1}`}
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => onViewPhoto(photos, index)}
                                            />
                                            {!readOnly && (
                                                <button
                                                    className="photo-preview-remove"
                                                    onClick={() => setPhotos(photos.filter((_, i) => i !== index))}
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    {(!readOnly || notes) && (
                        <div className="modal-zone">
                            <div className="modal-field">
                                <label htmlFor="completionNotes">
                                    📝 Notes & Story{readOnly ? '' : ' (Optional)'}
                                </label>
                                <textarea
                                    id="completionNotes"
                                    placeholder="Tell the story of how you completed this item..."
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    disabled={readOnly}
                                />
                            </div>
                        </div>
                    )}
                </div>
                <div className="modal-actions">
                    <button className="btn btn-ghost btn-fill" onClick={onClose}>Cancel</button>
                    {!readOnly && (
                        <button
                            className={`btn btn-secondary btn-fill ${saving ? 'loading' : ''}`}
                            onClick={handleSave}
                            disabled={saving}
                        >
                            {saving ? <><span className="spinner" /> Saving...</> : saveLabel}
                        </button>
                    )}
                </div>
                {onUnmark && (
                    <div className="modal-actions" style={{ marginTop: 10 }}>
                        <button className="btn btn-danger btn-fill" onClick={onUnmark}>Unmark This Item</button>
                    </div>
                )}
            </div>
        </div>
    );
}
