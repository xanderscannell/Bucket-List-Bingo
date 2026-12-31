import { Navigate, useOutletContext } from 'react-router';
import { defaultYear } from '../years.js';

// Opens on your own card
export default function Home() {
    const { user } = useOutletContext();
    const year = defaultYear(user.years) ?? new Date().getFullYear();
    return <Navigate to={`/cards/${user.id}/${year}`} replace />;
}
