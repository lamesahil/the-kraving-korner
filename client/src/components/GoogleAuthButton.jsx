import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';

export default function GoogleAuthButton({
  size = 'medium',
  text = 'signin_with',
  onSuccessCallback,
  onErrorCallback,
  compact = false,
}) {
  const { googleConfigured, signIn, setAuthError } = useAuth();

  if (!googleConfigured) {
    return (
      <span
        className={`inline-flex items-center border border-[#111111] bg-[#F8F8F6] text-[#666666] font-mono uppercase tracking-[0.08em] ${
          compact ? 'px-2.5 h-8 text-[10px]' : 'px-4 py-2 text-xs'
        }`}
        title="Set VITE_GOOGLE_CLIENT_ID in client/.env to enable Google Sign-In"
      >
        Google OAuth Unconfigured
      </span>
    );
  }

  return (
    <div className="inline-flex items-center">
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          try {
            if (!credentialResponse || !credentialResponse.credential) {
              throw new Error('No Google credential received.');
            }
            const signedInUser = await signIn(credentialResponse.credential);
            if (onSuccessCallback) onSuccessCallback(signedInUser);
          } catch (err) {
            if (onErrorCallback) onErrorCallback(err.message || 'Sign-in failed.');
          }
        }}
        onError={() => {
          const msg = 'Google sign-in popup failed or was cancelled.';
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
