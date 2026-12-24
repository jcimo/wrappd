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

initBackToTop();
