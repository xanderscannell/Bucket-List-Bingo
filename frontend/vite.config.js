import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
    plugins: [react()],
    // Flask serves the built files under /static.
    base: command === 'build' ? '/static/' : '/',
    server: {
        proxy: { '/api': 'http://127.0.0.1:5000' }
    }
}));
