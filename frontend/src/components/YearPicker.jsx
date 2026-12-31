export default function YearPicker({ years, selected, onSelect, children }) {
    return (
        <div className="buttons no-print" style={{ marginBottom: 15 }}>
            {years.map(year => (
                <button
                    key={year}
                    className={`btn btn-ghost btn-sm ${year === selected ? 'active' : ''}`}
                    onClick={() => onSelect(year)}
                >
                    {year}
                </button>
            ))}
            {children}
        </div>
    );
}
