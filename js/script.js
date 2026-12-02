const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const backToTop = document.getElementById('backToTop');
const navbar = document.querySelector('.navbar');
const background = document.querySelector('.page-background');
const sections = Array.from(document.querySelectorAll('.nav-link[href^="#"]'), link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
})).filter(({ section }) => section);

if (themeToggle) {
    const themeLabel = themeToggle.querySelector('.theme-label');

    function updateThemeButton() {
        const isDark = root.classList.contains('dark');
        themeToggle.setAttribute('aria-pressed', String(isDark));
        themeLabel.textContent = isDark ? 'Light' : 'Dark';
    }

    themeToggle.addEventListener('click', () => {
        const isDark = root.classList.toggle('dark');
        updateThemeButton();
        try {
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        } catch {
            // The current theme still applies when storage is unavailable.
        }
    });

    updateThemeButton();
    themeToggle.hidden = false;
}

const newsArchive = document.getElementById('news-archive');
if (newsArchive) {
    const olderNews = Array.from(document.getElementById('news-list').children).slice(6);
    if (olderNews.length > 0) {
        newsArchive.querySelector('.news-list').append(...olderNews);
        newsArchive.hidden = false;
        newsArchive.addEventListener('toggle', scheduleScrollUpdate);
    }
}

let scrollFrame;
function updateScrollState() {
    scrollFrame = undefined;
    const scrollTop = window.scrollY;
    const navBottom = navbar?.getBoundingClientRect().bottom ?? 0;
    const visibleSection = sections.findLast(({ section }) =>
        section.getBoundingClientRect().top <= navBottom + 48
    );
    const atBottom = scrollTop > 0 && scrollTop + window.innerHeight >= root.scrollHeight - 2;
    const current = atBottom ? sections.at(-1) : visibleSection ?? sections[0];

    for (const entry of sections) {
        entry.link.classList.toggle('active', entry === current);
        if (entry === current) {
            entry.link.setAttribute('aria-current', 'location');
        } else {
            entry.link.removeAttribute('aria-current');
        }
    }

    if (backToTop) {
        backToTop.hidden = scrollTop < 360;
    }

    background?.style.setProperty('--scroll-shift', `${Math.min(scrollTop * .04, 105)}px`);
}

function scheduleScrollUpdate() {
    scrollFrame ??= requestAnimationFrame(updateScrollState);
}

window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', scheduleScrollUpdate);
updateScrollState();

backToTop?.addEventListener('click', () => {
    if (window.location.hash) history.replaceState(history.state, '', '#home');
    document.getElementById('main').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
});

if (background) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointerFrame;

    function clearSpotlight() {
        cancelAnimationFrame(pointerFrame);
        pointerFrame = undefined;
        background.classList.remove('has-pointer');
    }

    window.addEventListener('pointermove', event => {
        if (reduceMotion.matches || event.pointerType === 'touch') return;
        cancelAnimationFrame(pointerFrame);
        pointerFrame = requestAnimationFrame(() => {
            background.style.setProperty('--pointer-x', `${event.clientX}px`);
            background.style.setProperty('--pointer-y', `${event.clientY}px`);
            background.classList.add('has-pointer');
        });
    }, { passive: true });

    root.addEventListener('pointerleave', clearSpotlight);
    window.addEventListener('blur', clearSpotlight);
    window.addEventListener('resize', clearSpotlight);

    window.addEventListener('click', event => {
        if (reduceMotion.matches || event.detail === 0 ||
            event.target.closest('a, button, summary, input, select, textarea, [contenteditable]')) return;

        const ripple = document.createElement('span');
        ripple.className = 'background-ripple';
        ripple.style.setProperty('--ripple-x', `${event.clientX}px`);
        ripple.style.setProperty('--ripple-y', `${event.clientY}px`);
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
        background.append(ripple);
    });

    reduceMotion.addEventListener('change', () => {
        clearSpotlight();
        background.querySelectorAll('.background-ripple').forEach(ripple => ripple.remove());
    });
}
