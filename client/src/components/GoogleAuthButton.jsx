import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';

export default function GoogleAuthButton({
  size = 'medium',
  text = 'signin_with',
  onSuccessCallback,
  onErrorCallback,
  compact = false,
}) {
  const { googleConfigured, gsiStatus, signIn, setAuthError } = useAuth();

  if (!googleConfigured) {
    const msg = 'Google Sign-In is not configured for this build (missing VITE_GOOGLE_CLIENT_ID).';
    return (
      <button
        type="button"
        onClick={() => {
          setAuthError(msg);
          if (onErrorCallback) onErrorCallback(msg);
        }}
        className={`inline-flex items-center border border-[#111111] bg-[#F8F8F6] text-[#666666] hover:text-[#111111] font-mono uppercase tracking-[0.08em] ${
          compact ? 'px-2.5 h-8 text-[10px]' : 'px-4 py-2 text-xs'
        }`}
        title={msg}
      >
        Google OAuth Unconfigured
      </button>
    );
  }

  if (gsiStatus === 'error') {
    const msg =
      'Could not load Google Sign-In script (accounts.google.com/gsi/client). Check ad blockers or network and refresh.';
    return (
      <button
        type="button"
        onClick={() => {
          setAuthError(msg);
          if (onErrorCallback) onErrorCallback(msg);
        }}
        className={`inline-flex items-center border border-[#C86D51] bg-white text-[#C86D51] hover:bg-[#EFECE6] font-mono uppercase tracking-[0.08em] ${
          compact ? 'px-2.5 h-8 text-[10px]' : 'px-4 py-2 text-xs'
        }`}
      >
        Sign-In Unavailable
      </button>
    );
  }

  return (
    <div className="relative z-10 inline-flex items-center min-h-[32px]">
      {gsiStatus === 'loading' && (
        <span
          className={`inline-flex items-center border border-[#C5BEB5] bg-[#F8F8F6] text-[#666666] font-mono uppercase tracking-[0.08em] mr-1 ${
            compact ? 'px-2 h-8 text-[10px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          Loading...
        </span>
      )}
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          try {
            if (!credentialResponse || !credentialResponse.credential) {
              throw new Error('No Google credential received.');
            }
            const signedInUser = await signIn(credentialResponse.credential);
            if (onSuccessCallback) onSuccessCallback(signedInUser);
          } catch (err) {
            const msg = err.message || 'Sign-in failed.';
            setAuthError(msg);
            if (onErrorCallback) onErrorCallback(msg);
          }
        }}
        onError={() => {
          const msg =
            'Google sign-in popup failed or was blocked. Allow popups for this site and try again.';
          setAuthError(msg);
          if (onErrorCallback) onErrorCallback(msg);
        }}
        theme="outline"
        size={size}
        text={text}
        shape="rectangular"
        useOneTap={false}
      />
    </div>
  );
}
