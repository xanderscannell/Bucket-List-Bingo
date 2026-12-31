import Desk from '../paper/Desk.jsx';
import styles from './Message.module.css';

// A sheet that only says something
export default function Message({ color, title, children }) {
    return (
        <Desk color={color}>
            <title>{title}</title>
            <div className={styles.message}>
                <h1>{title}</h1>
                {children}
            </div>
        </Desk>
    );
}
