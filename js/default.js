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

const parseSpotifyTrackUri = (url) => {
    const match = url?.match(/open\.spotify\.com\/track\/([A-Za-z0-9]+)/);
    return match ? `spotify:track:${match[1]}` : null;
};

let spotifyApiPromise = null;

const loadSpotifyIframeApi = () => {
    if (spotifyApiPromise) return spotifyApiPromise;

    spotifyApiPromise = new Promise((resolve, reject) => {
        const prevReady = window.onSpotifyIframeApiReady;
        window.onSpotifyIframeApiReady = (IFrameAPI) => {
            if (typeof prevReady === "function") prevReady(IFrameAPI);
            resolve(IFrameAPI);
        };

        const script = document.createElement("script");
        script.src = "https://open.spotify.com/embed/iframe-api/v1";
        script.async = true;
        script.onerror = () => {
            spotifyApiPromise = null;
            reject(new Error("Failed to load Spotify IFrame API"));
        };
        document.head.appendChild(script);
    });

    return spotifyApiPromise;
};

const initSpotifyDock = () => {
    const dock = document.getElementById("spotifyDock");
    const rankEl = document.getElementById("spotifyDockRank");
    const closeBtn = document.getElementById("spotifyDockClose");
    const frameWrap = document.getElementById("spotifyDockFrameWrap");

    if (!dock || !frameWrap) return;

    let controller = null;
    let isCreating = false;
    let pendingUri = null;
    let currentUri = null;

    const ensureEmbedHost = () => {
        let host = document.getElementById("spotifyDockEmbed");
        if (!host) {
            frameWrap.replaceChildren();
            host = document.createElement("div");
            host.id = "spotifyDockEmbed";
            frameWrap.appendChild(host);
        }
        return host;
    };

    const loadTrack = (uri) => {
        if (!uri) return;
        currentUri = uri;

        if (controller) {
            controller.loadUri(uri, false, 0);
            controller.play();
            return;
        }

        pendingUri = uri;
        if (isCreating) return;
        isCreating = true;

        loadSpotifyIframeApi()
            .then((IFrameAPI) => {
                if (dock.hidden || !pendingUri) {
                    isCreating = false;
                    return;
                }

                const initialUri = pendingUri;
                pendingUri = null;
                currentUri = initialUri;

                const host = ensureEmbedHost();
                IFrameAPI.createController(
                    host,
                    {
                        uri: initialUri,
                        width: "100%",
                        height: "152",
                        theme: "dark",
                    },
                    (embedController) => {
                        isCreating = false;
                        if (dock.hidden) {
                            embedController.destroy?.();
                            return;
                        }

                        controller = embedController;
                        embedController.addListener("ready", () => {
                            if (dock.hidden) return;
                            embedController.play();
                        });

                        if (pendingUri && pendingUri !== currentUri) {
                            const nextUri = pendingUri;
                            pendingUri = null;
                            currentUri = nextUri;
                            controller.loadUri(nextUri, false, 0);
                            controller.play();
                        } else {
                            embedController.play();
                        }
                    }
                );
            })
            .catch(() => {
                isCreating = false;
            });
    };

    const openTrack = (trackBtn) => {
        const uri = parseSpotifyTrackUri(trackBtn.dataset.spotifyTrackUrl);
        const card = trackBtn.closest(".release-card");
        if (!uri || !card) return;

        const rank = card.dataset.releaseRank || "";
        const trackName = trackBtn.dataset.trackName || trackBtn.textContent.trim();
        const artist = card.dataset.releaseArtist || "";

        rankEl.replaceChildren();
        if (rank) {
            const num = document.createElement("strong");
            num.textContent = rank;
            rankEl.append("# ", num);
        }

        dock.setAttribute("aria-label", `Spotify player: ${trackName} — ${artist}`);
        dock.hidden = false;
        document.body.classList.add("has-spotify-dock");
        loadTrack(uri);
    };

    const closeDock = () => {
        pendingUri = null;
        currentUri = null;
        dock.hidden = true;
        document.body.classList.remove("has-spotify-dock");

        if (controller) {
            controller.pause?.();
            controller.destroy?.();
            controller = null;
        }
        frameWrap.replaceChildren();
    };

    document.querySelectorAll(".release-track-btn").forEach((trackBtn) => {
        trackBtn.addEventListener("click", () => openTrack(trackBtn));
    });

    closeBtn?.addEventListener("click", closeDock);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !dock.hidden) {
            closeDock();
        }
    });
};

initBackToTop();
initRankCopy();
initSpotifyDock();
