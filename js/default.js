const initBackToTop = () => {
    const button = document.getElementById("backToTop");
    if (!button) return;

    const hasHero = Boolean(document.querySelector(".site-header"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateVisibility = () => {
        const threshold = hasHero ? window.innerHeight * 0.6 : 320;
        button.classList.toggle("is-visible", window.scrollY > threshold);
    };

    const scrollToTop = () => {
        if (window.location.hash) {
            history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
        }
        window.scrollTo({
            top: 0,
            behavior: reducedMotion.matches ? "auto" : "smooth",
        });
    };

    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility, { passive: true });
    button.addEventListener("click", scrollToTop);

    updateVisibility();
};

const copyText = (text) => {
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(text).catch(() => {});
};

const initRankCopy = () => {
    const links = document.querySelectorAll("[data-copy-anchor]");
    if (!links.length) return;

    const timers = new WeakMap();

    const triggerShake = (link) => {
        link.classList.remove("is-copied");
        void link.offsetWidth;
        link.classList.add("is-copied");

        clearTimeout(timers.get(link));
        timers.set(
            link,
            setTimeout(() => {
                link.classList.remove("is-copied");
            }, 420)
        );
    };

    links.forEach((link) => {
        link.addEventListener("click", (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();

            const hash = link.getAttribute("href");
            if (!hash) return;

            const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
            history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
            copyText(shareUrl);
            triggerShake(link);
        });
    });
};

initBackToTop();
initRankCopy();
