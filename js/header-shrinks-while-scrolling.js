function limitBetweenZeroAndOne(value) {
    return Math.min(1, Math.max(0, value));
}

function returnToTheOpening() {
    window.scrollTo({ top: 0, behavior: "instant" });
}

function startEveryLoadAtTheOpening() {
    /**
     * Makes a reload show the dark opening again instead of where the visitor had scrolled to.
     *
     * Browsers otherwise restore the previous scroll position, and jump to the part of the
     * page named after a # in the address, which the scroll hint leaves there. Removes that
     * part from the address and scrolls to the top, once now and once when loading is done.
     */
    history.scrollRestoration = "manual";
    if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    returnToTheOpening();
    window.addEventListener("load", returnToTheOpening);
}

function shrinkHeaderWhileScrolling() {
    /**
     * Turns the full-window opening into a slim bar at the top as the visitor scrolls.
     *
     * Publishes two numbers between 0 and 1 as custom properties on the root element, which
     * the stylesheet uses: how far the dark opening has slid away, and how far the lamp and
     * name have shrunk. Marks the root element once the header is more bar than opening, so
     * the stylesheet can rearrange it. Visitors who asked for reduced motion get the small header at once
     * instead of a gradual shrink. Without this script the opening simply scrolls away.
     */
    const root = document.documentElement;
    const content = document.getElementById("workshop-content");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    root.classList.add("header-follows-scrolling");

    function publishScrollProgress() {
        const rootStyle = getComputedStyle(root);
        const barHeight = parseFloat(rootStyle.getPropertyValue("--header-bar-height")) * parseFloat(rootStyle.fontSize);
        const scrollDistance = content.offsetTop - barHeight;
        const progress = limitBetweenZeroAndOne(window.scrollY / scrollDistance);
        const shrink = reducedMotion.matches ? Math.ceil(progress) : progress;
        root.style.setProperty("--opening-slides-away", progress.toFixed(4));
        root.style.setProperty("--header-shrinks", shrink.toFixed(4));
        root.classList.toggle("header-is-a-bar", shrink > 0.5);
    }

    window.addEventListener("scroll", publishScrollProgress, { passive: true });
    window.addEventListener("resize", publishScrollProgress);
    publishScrollProgress();
}

startEveryLoadAtTheOpening();
shrinkHeaderWhileScrolling();
