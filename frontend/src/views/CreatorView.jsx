import { useRef } from 'react';
import { SAMPLE_ITEMS } from '../sampleItems.js';

export default function CreatorView({ active, userName, year, onCreate, renderDevPanel }) {
    const form = useRef(null);

    async function handleSubmit(event) {
        event.preventDefault();
        const values = new FormData(form.current);
        const created = await onCreate({
            items: values.getAll('item'),
            year
        });
        if (created) form.current.reset();
    }

    function fillWithSamples() {
        [...form.current.elements.item].forEach((input, i) => { input.value = SAMPLE_ITEMS[i]; });
        alert('Form filled with sample data! 📝');
    }

    return (
        <div className={`view ${active ? 'active' : ''}`}>
            <div className="container">
                <h1>Create {userName}'s {year} Bingo Bucket List</h1>
                <div className="subtitle">
                    Fill in 24 bucket list items to create your personalized bingo card
                </div>

                <form ref={form} onSubmit={handleSubmit}>
                    <div className="form-section">
                        <label>Your 24 Bucket List Items</label>
                        <div className="items-grid">
                            {SAMPLE_ITEMS.map((placeholder, i) => (
                                <div key={i} className="item-input">
                                    <label htmlFor={`item${i + 1}`}>Item {i + 1}</label>
                                    <input
                                        type="text"
                                        id={`item${i + 1}`}
                                        name="item"
                                        placeholder={placeholder}
                                        pattern=".*\S.*"
                                        maxLength={200}
                                        required
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg btn-block">Create My Bingo Card</button>

                    <div className="helper-text">The center space will automatically be a FREE SPACE</div>
                </form>

                {renderDevPanel([['Fill Form with Samples', fillWithSamples]])}
            </div>
        </div>
    );
}
