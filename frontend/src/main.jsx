import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import '@fontsource-variable/shantell-sans/full.css';
import './tokens.css';
import { queryClient } from './data/queries.js';
import { showLook } from './theme.js';
import { prepareGlitter } from './scratch/glitter.js';
import { preparePaper } from './ink/tooth.js';
import CardScreen from './screens/CardScreen.jsx';
import Home from './screens/Home.jsx';
import JoinScreen from './screens/JoinScreen.jsx';
import SignedIn from './screens/SignedIn.jsx';

showLook();
preparePaper();
prepareGlitter();

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <Routes>
                    <Route path="/join" element={<JoinScreen />} />
                    <Route element={<SignedIn />}>
                        <Route index element={<Home />} />
                        <Route path="/cards/:userId/:year" element={<CardScreen />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </QueryClientProvider>
    </StrictMode>
);
