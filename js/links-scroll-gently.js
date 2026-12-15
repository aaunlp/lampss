function easeInAndOut(progress) {
    return progress < 0.5 ? 4 * progress ** 3 : 1 - ((-2 * progress + 2) ** 3) / 2;
}

function findScrollPositionOf(link) {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) {
        return 0;
    }
    const spaceForHeaderBar = parseFloat(getComputedStyle(target).scrollMarginTop);
    return target.getBoundingClientRect().top + window.scrollY - spaceForHeaderBar;
}

function scrollGentlyWhenLinksAreClicked() {
    /**
     * Replaces the browser's quick jump for links within the page with a slower glide.
     *
     * Applies to the arrows, the blocks for passed sections and the link back to the opening.
     * Snapping is switched off while the glide runs, because the browser would otherwise pull
     * every step to the nearest section, and switched on again when it ends. Visitors who
     * asked for reduced motion are taken to the target at once. Without this script the links
     * still work, at the browser's own speed.
     */
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const glideMilliseconds = 1200;
    let currentGlide = 0;

    function glideTo(targetPosition) {
        const startPosition = window.scrollY;
        const startTime = performance.now();
        const thisGlide = currentGlide + 1;
        currentGlide = thisGlide;
        root.style.scrollSnapType = "none";

        function moveOneFrame(frameTime) {
            if (thisGlide !== currentGlide) {
                return;
            }
            const progress = Math.min(1, (frameTime - startTime) / glideMilliseconds);
            const position = startPosition + (targetPosition - startPosition) * easeInAndOut(progress);
            window.scrollTo({ top: position, behavior: "instant" });
            if (progress < 1) {
                requestAnimationFrame(moveOneFrame);
                return;
            }
            root.style.scrollSnapType = "";
        }

        requestAnimationFrame(moveOneFrame);
    }

    function glideInsteadOfJumping(event) {
        const link = event.target.closest('a[href^="#"]');
        if (!link) {
            return;
        }
        event.preventDefault();
        const targetPosition = findScrollPositionOf(link);
        if (reducedMotion.matches) {
            window.scrollTo({ top: targetPosition, behavior: "instant" });
            return;
        }
        glideTo(targetPosition);
    }

    document.addEventListener("click", glideInsteadOfJumping);
}

scrollGentlyWhenLinksAreClicked();
