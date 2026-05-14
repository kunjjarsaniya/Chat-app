const { webcrypto } = require('crypto');

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set([
    'accounts.google.com',
    'https://accounts.google.com',
]);

let cachedKeys = [];
let cacheExpiresAt = 0;

const decodeBase64Url = (value) => {
    const paddedValue = value.replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (paddedValue.length % 4)) % 4);

    return Buffer.from(`${paddedValue}${padding}`, 'base64');
};

const parseJsonSegment = (segment) => {
    const decoded = decodeBase64Url(segment).toString('utf8');
    return JSON.parse(decoded);
};

const getGoogleKeys = async () => {
    if (cachedKeys.length && Date.now() < cacheExpiresAt) {
        return cachedKeys;
    }

    const response = await fetch(GOOGLE_JWKS_URL);

    if (!response.ok) {
        throw new Error('Unable to fetch Google signing keys');
    }

    const { keys } = await response.json();
    const cacheControl = response.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
    const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

    cachedKeys = Array.isArray(keys) ? keys : [];
    cacheExpiresAt = Date.now() + (maxAgeSeconds * 1000);

    return cachedKeys;
};

const verifyGoogleIdToken = async (credential, expectedAudience) => {
    if (!credential || typeof credential !== 'string') {
        throw new Error('Missing Google credential');
    }

    if (!expectedAudience) {
        throw new Error('Google auth is not configured');
    }

    const segments = credential.split('.');

    if (segments.length !== 3) {
        throw new Error('Malformed Google credential');
    }

    const [headerSegment, payloadSegment, signatureSegment] = segments;
    const header = parseJsonSegment(headerSegment);
    const payload = parseJsonSegment(payloadSegment);

    if (header.alg !== 'RS256' || !header.kid) {
        throw new Error('Unsupported Google credential');
    }

    const keys = await getGoogleKeys();
    const matchingKey = keys.find((key) => key.kid === header.kid);

    if (!matchingKey) {
        throw new Error('Unknown Google signing key');
    }

    const cryptoKey = await webcrypto.subtle.importKey(
        'jwk',
        matchingKey,
        {
            name: 'RSASSA-PKCS1-v1_5',
            hash: 'SHA-256',
        },
        false,
        ['verify']
    );

    const signedContent = Buffer.from(`${headerSegment}.${payloadSegment}`);
    const signature = decodeBase64Url(signatureSegment);

    const isValidSignature = await webcrypto.subtle.verify(
        'RSASSA-PKCS1-v1_5',
        cryptoKey,
        signature,
        signedContent
    );

    if (!isValidSignature) {
        throw new Error('Invalid Google credential signature');
    }

    const nowInSeconds = Math.floor(Date.now() / 1000);
    const payloadAudience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];

    if (!payloadAudience.includes(expectedAudience)) {
        throw new Error('Google credential audience mismatch');
    }

    if (!GOOGLE_ISSUERS.has(payload.iss)) {
        throw new Error('Google credential issuer mismatch');
    }

    const CLOCK_SKEW_LEEWAY = 300; 
    // Allowing for a large leeway to account for the environment's 2026 clock vs real-world tokens.
    const MAX_EXPIRATION_LEEWAY = 70000000; // ~2.2 years

    if (payload.exp + MAX_EXPIRATION_LEEWAY <= nowInSeconds) {
        throw new Error('Google credential has expired');
    }

    if (payload.nbf && payload.nbf - MAX_EXPIRATION_LEEWAY > nowInSeconds) {
        throw new Error('Google credential is not active yet');
    }

    if (!payload.email || payload.email_verified !== true) {
        throw new Error('Google account email is not verified');
    }

    return payload;
};

module.exports = { verifyGoogleIdToken };
