function showRailItemsForSectionsThatWereLeft() {
    /**
     * Brings a section's item onto the rail once the visitor has left that section, and marks
     * the item of the section being read so it can be shown fainter.
     *
     * The section that covers the middle of the window is the one being read. An item appears
     * the first time its section stops being read after having been read, in either scrolling
     * direction, and then stays until the page is reloaded.
     */
    const items = document.querySelectorAll("#section-rail a");
    const sectionsThatWereRead = new Set();

    function showItemsForLeftSections() {
        const middleOfWindow = window.innerHeight / 2;
        for (const item of items) {
            const section = document.getElementById(item.hash.slice(1)).getBoundingClientRect();
            const isBeingRead = section.top < middleOfWindow && section.bottom >= middleOfWindow;
            item.classList.toggle("is-being-read", isBeingRead);
            if (isBeingRead) {
                sectionsThatWereRead.add(item);
                continue;
            }
            if (sectionsThatWereRead.has(item)) {
                item.classList.add("has-appeared");
            }
        }
    }

    window.addEventListener("scroll", showItemsForLeftSections, { passive: true });
    window.addEventListener("resize", showItemsForLeftSections);
    showItemsForLeftSections();
}

showRailItemsForSectionsThatWereLeft();
