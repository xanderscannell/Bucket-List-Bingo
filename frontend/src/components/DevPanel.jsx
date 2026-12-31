// Opened by clicking the free space five times
export default function DevPanel({ actions, disabled }) {
    return (
        <div className="dev-panel active no-print">
            <h3>Developer Mode</h3>
            {actions.map(([label, onClick]) => (
                <button
                    key={label}
                    className="btn btn-secondary btn-sm dev-button"
                    onClick={onClick}
                    disabled={disabled}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}
