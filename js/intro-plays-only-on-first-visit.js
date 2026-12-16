function playIntroOnlyOnFirstVisit() {
    /**
     * Shows returning visitors the opening as it looks after the intro, without playing it.
     *
     * Must be loaded in the head without defer, so the mark is on the page before it is first
     * drawn and the intro never flashes. The browser remembers a finished intro in its local
     * storage; a visitor who leaves before the end sees it again. When storage is unavailable,
     * as in some private windows, the intro simply plays on every visit.
     */
    const nameOfTheNote = "lampss-intro-was-seen";
    const lastAnimationOfTheIntro = "introduction-and-scroll-hint-fade-in";

    function rememberTheIntroWhenItEnds(event) {
        if (event.animationName !== lastAnimationOfTheIntro) {
            return;
        }
        try {
            localStorage.setItem(nameOfTheNote, "yes");
        } catch {
            return;
        }
    }

    let introWasSeen = false;
    try {
        introWasSeen = localStorage.getItem(nameOfTheNote) === "yes";
    } catch {
        introWasSeen = false;
    }
    if (introWasSeen) {
        document.documentElement.classList.add("intro-was-already-seen");
        return;
    }
    document.addEventListener("animationend", rememberTheIntroWhenItEnds);
}

playIntroOnlyOnFirstVisit();
