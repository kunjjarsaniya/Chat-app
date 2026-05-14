export function formatMessageTime(date) {
    return new Date(date).toLocaleString('in-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });
}

export function formatLastSeen(date) {
    if (!date) return 'Offline';
    const now = new Date();
    const seen = new Date(date);
    const diffMs = now - seen;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Online';
    if (diffMin < 60) return `Last seen ${diffMin}m ago`;
    if (diffHour < 24) return `Last seen ${diffHour}h ago`;
    if (diffDay < 7) return `Last seen ${diffDay}d ago`;
    return `Last seen ${seen.toLocaleDateString('in-IN', { day: 'numeric', month: 'short' })}`;
}

export function normalizeEnvValue(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value.trim().replace(/^['"]|['"]$/g, '');
}

export function getApiErrorMessage(error, fallbackMessage = 'Something went wrong') {
    return (
        error?.response?.data?.message ||
        error?.message ||
        fallbackMessage
    );
}
