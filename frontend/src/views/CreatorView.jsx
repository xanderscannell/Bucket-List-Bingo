import { useRef } from 'react';
import { SAMPLE_ITEMS } from '../sampleItems.js';

// userName is set when the card is for an existing user, and years are the ones to choose from
export default function CreatorView({ active, userName, years, onCreate, renderDevPanel }) {
    const form = useRef(null);

    async function handleSubmit(event) {
        event.preventDefault();
        const values = new FormData(form.current);
        const created = await onCreate({
            userName: userName || values.get('userName'),
            items: values.getAll('item'),
            year: Number(values.get('year'))
        });
        if (created) form.current.reset();
    }

    function fillWithSamples() {
        if (!userName) form.current.elements.userName.value = 'Demo User';
        [...form.current.elements.item].forEach((input, i) => { input.value = SAMPLE_ITEMS[i]; });
        alert('Form filled with sample data! 📝');
    }

    return (
        <div className={`view ${active ? 'active' : ''}`}>
            <div className="container">
                <h1>Create {userName ? `${userName}'s ${years[0]}` : 'Your'} Bingo Bucket List</h1>
                <div className="subtitle">
                    Fill in {userName ? '' : 'your name and '}24 bucket list items to create your personalized bingo card
                </div>

                <form ref={form} onSubmit={handleSubmit}>
                    {!userName && (
                        <div className="form-section">
                            <label htmlFor="userName">Name</label>
                            <input type="text" id="userName" name="userName" placeholder="Enter your name" pattern=".*\S.*" maxLength={100} required />
                        </div>
                    )}

                    <div className="form-section">
                        <label htmlFor="year">Year</label>
                        <select id="year" name="year" key={years.join()} defaultValue={years.at(-1)}>
                            {years.map(year => <option key={year}>{year}</option>)}
                        </select>
                    </div>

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
