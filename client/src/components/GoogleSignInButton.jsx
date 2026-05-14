import { useEffect, useRef, useState } from 'react';

const GOOGLE_SCRIPT_ID = 'gappa-google-identity';
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

const loadGoogleScript = () => {
    if (window.google?.accounts?.id) {
        return Promise.resolve();
    }

    const existingScript = document.getElementById(GOOGLE_SCRIPT_ID);

    if (existingScript) {
        return new Promise((resolve, reject) => {
            existingScript.addEventListener('load', resolve, { once: true });
            existingScript.addEventListener('error', reject, { once: true });
        });
    }

    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.id = GOOGLE_SCRIPT_ID;
        script.src = GOOGLE_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
    });
};

const GoogleSignInButton = ({ clientId, onCredential }) => {
    const buttonRef = useRef(null);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (!clientId) {
            setErrorMessage('Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in.');
            return undefined;
        }

        let isActive = true;

        const renderGoogleButton = async () => {
            try {
                await loadGoogleScript();

                if (!isActive || !buttonRef.current || !window.google?.accounts?.id) {
                    return;
                }

                buttonRef.current.innerHTML = '';

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: ({ credential }) => {
                        if (credential) {
                            onCredential(credential);
                        }
                    },
                });

                window.google.accounts.id.renderButton(buttonRef.current, {
                    theme: 'outline',
                    size: 'large',
                    text: 'continue_with',
                    shape: 'pill',
                    width: buttonRef.current.offsetWidth || 320,
                });

                setErrorMessage('');
            } catch (error) {
                console.error("Google sign-in script loading error:", error);
                if (isActive) {
                    setErrorMessage('Google sign-in could not be loaded right now.');
                }
            }
        };

        renderGoogleButton();

        return () => {
            isActive = false;
        };
    }, [clientId, onCredential]);

    return (
        <div className='space-y-3'>
            <div
                ref={buttonRef}
                className='flex min-h-11 w-full items-center justify-center overflow-hidden rounded-[16px]'
            />
            {errorMessage && (
                <p className='text-center text-xs text-[rgb(var(--text-muted))]'>
                    {errorMessage}
                </p>
            )}
        </div>
    );
};

export default GoogleSignInButton;
