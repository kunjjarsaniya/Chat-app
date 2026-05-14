import { useUIStore } from '../store/useUIStore.js';

const ThemeToggle = ({ className = '' }) => {
    const { theme, setTheme } = useUIStore();

    return (
        <div className={`theme-toggle ${className}`.trim()}>
            <button
                type="button"
                onClick={() => setTheme('dark')}
                className={theme === 'dark' ? 'is-active' : ''}
            >
                Dark
            </button>
            <button
                type="button"
                onClick={() => setTheme('light')}
                className={theme === 'light' ? 'is-active' : ''}
            >
                Light
            </button>
        </div>
    );
};

export default ThemeToggle;
