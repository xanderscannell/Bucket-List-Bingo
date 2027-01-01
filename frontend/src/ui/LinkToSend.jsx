import { useRef, useState } from 'react';
import Button from './Button.jsx';
import styles from './LinkToSend.module.css';

// A personal link, to copy or to pass on with the phone's own share menu
export default function LinkToSend({ path, children }) {
    const field = useRef(null);
    const [copied, setCopied] = useState(null); // true, false if it failed, or null
    const url = location.origin + path;

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch (error) {
            console.error('Error copying link:', error);
            field.current.select();
            setCopied(false);
        }
    }

    return (
        <div className={styles.link}>
            <label>
                {children}
                <input ref={field} readOnly value={url} onFocus={event => event.target.select()} />
            </label>
            <div className={styles.buttons}>
                <Button kind="hand" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
                {/* It rejects when the menu is closed without choosing anything */}
                {navigator.share && <Button onClick={() => navigator.share({ url }).catch(() => {})}>Share</Button>}
            </div>
            {copied === false && <p role="alert">Couldn’t copy it. The link is selected, so you can copy it yourself.</p>}
        </div>
    );
}
