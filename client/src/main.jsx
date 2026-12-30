import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import './index.css';
import App from './App';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

const rootContent = (
  <AuthProvider>
    <App />
  </AuthProvider>
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {googleClientId ? (
      <GoogleOAuthProvider clientId={googleClientId}>{rootContent}</GoogleOAuthProvider>
    ) : (
      rootContent
    )}
  </StrictMode>
);
