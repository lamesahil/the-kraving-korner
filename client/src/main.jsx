import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import './index.css';
import App from './App';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

function AppRoot() {
  const [gsiStatus, setGsiStatus] = useState(googleClientId ? 'loading' : 'unconfigured');

  const content = (
    <AuthProvider gsiStatus={gsiStatus}>
      <App />
    </AuthProvider>
  );

  if (!googleClientId) {
    return content;
  }

  return (
    <GoogleOAuthProvider
      clientId={googleClientId}
      onScriptLoadSuccess={() => setGsiStatus('ready')}
      onScriptLoadError={() => setGsiStatus('error')}
    >
      {content}
    </GoogleOAuthProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppRoot />
  </StrictMode>
);
