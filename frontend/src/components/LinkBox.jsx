import { useState } from 'react';

// Shows a personal link to copy
export default function LinkBox({ path, description }) {
    const [copied, setCopied] = useState(false);
    const url = location.origin + path;

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch (error) {
            console.error('Error copying link:', error);
            alert('Could not copy. Select the link and copy it by hand.');
        }
    }

    return (
        <div className="form-section">
            <label htmlFor="personalLink">{description}</label>
            <input id="personalLink" readOnly value={url} onFocus={event => event.target.select()} />
            <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }} onClick={copy}>
                {copied ? 'Copied' : 'Copy link'}
            </button>
        </div>
    );
}
