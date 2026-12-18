function keepStorageChoiceInCookieCorner() {
    /**
     * Lets a visitor see what the site stores in the browser and switch it off.
     *
     * The only thing stored is the note that the lamp intro was seen. Switching the memory
     * off removes that note and stores the refusal instead, so later visits can respect it;
     * switching it on again removes the refusal and stores the note. When storage is
     * unavailable, as in some private windows, the switch stays disabled, since nothing is
     * stored then. The panel closes on Escape and on a click outside it.
     */
    const corner = document.getElementById("cookie-corner");
    const introIsRemembered = document.getElementById("intro-is-remembered");
    const noteThatMemoryIsOff = document.getElementById("intro-memory-is-off-note");
    const nameOfTheIntroNote = "lampss-intro-was-seen";
    const nameOfTheRefusal = "lampss-intro-memory-is-off";

    function showTheChoice(memoryIsOff) {
        introIsRemembered.checked = !memoryIsOff;
        noteThatMemoryIsOff.hidden = !memoryIsOff;
    }

    function storeTheChoice() {
        const memoryIsOff = !introIsRemembered.checked;
        try {
            if (memoryIsOff) {
                localStorage.setItem(nameOfTheRefusal, "yes");
                localStorage.removeItem(nameOfTheIntroNote);
            } else {
                localStorage.removeItem(nameOfTheRefusal);
                localStorage.setItem(nameOfTheIntroNote, "yes");
            }
        } catch {
            introIsRemembered.disabled = true;
            return;
        }
        showTheChoice(memoryIsOff);
    }

    function closeOnEscape(event) {
        if (event.key === "Escape") {
            corner.open = false;
        }
    }

    function closeOnClickOutside(event) {
        if (!corner.contains(event.target)) {
            corner.open = false;
        }
    }

    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeOnClickOutside);

    let memoryIsOff = false;
    try {
        memoryIsOff = localStorage.getItem(nameOfTheRefusal) === "yes";
    } catch {
        return;
    }
    showTheChoice(memoryIsOff);
    introIsRemembered.disabled = false;
    introIsRemembered.addEventListener("change", storeTheChoice);
}

keepStorageChoiceInCookieCorner();
