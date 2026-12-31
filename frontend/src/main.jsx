import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import SignIn from './components/SignIn.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <SignIn>{session => <App session={session} />}</SignIn>
    </StrictMode>
);
