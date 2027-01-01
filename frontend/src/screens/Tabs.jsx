import { Link, useMatch } from 'react-router';
import { useUser } from '../data/queries.js';
import { usePrepareEveryone } from '../everyone/usePrepareEveryone.js';
import styles from './Tabs.module.css';

// The places in the app, kept to the same year when going between them
export default function Tabs({ me }) {
    const { data: user = me } = useUser(me.id);
    const cardPage = useMatch('/cards/:userId/:year');
    const everyonePage = useMatch('/everyone/:year?');
    const year = Number((cardPage ?? everyonePage)?.params.year);
    usePrepareEveryone(year);
    const tabs = [
        ['My card', user.years.includes(year) ? `/cards/${me.id}/${year}` : '/', cardPage?.params.userId === me.id],
        ['Everyone', year ? `/everyone/${year}` : '/everyone', Boolean(everyonePage)]
    ];
    return (
        <nav className={styles.tabs} aria-label="Main">
            {tabs.map(([label, to, isHere]) => (
                <Link key={label} to={to} className={styles.tab} aria-current={isHere ? 'page' : undefined} viewTransition>
                    {label}
                </Link>
            ))}
        </nav>
    );
}
