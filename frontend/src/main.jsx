import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, createRoutesFromElements, Navigate, Route } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/shantell-sans/full.css';
import './tokens.css';
import './paper/blending.css';
import './print/print.css';
import { queryClient } from './data/queries.js';
import { preparePrinting, showLook } from './theme.js';
import { preparePaper } from './ink/tooth.js';
import { prepareBlending } from './paper/blending.js';
import EveryoneScreen from './everyone/EveryoneScreen.jsx';
import CardScreen from './screens/CardScreen.jsx';
import Home from './screens/Home.jsx';
import JoinScreen from './screens/JoinScreen.jsx';
import SignedIn from './screens/SignedIn.jsx';

showLook();
preparePaper();
prepareBlending();
preparePrinting();

const router = createBrowserRouter(createRoutesFromElements(
    <>
        <Route path="/join" element={<JoinScreen />} />
        <Route element={<SignedIn />}>
            <Route index element={<Home />} />
            <Route path="/cards/:userId/:year" element={<CardScreen />} />
            <Route path="/everyone/:year?" element={<EveryoneScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
    </>
));

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
        </QueryClientProvider>
    </StrictMode>
);
