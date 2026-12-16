function widthOfLensRow(rowNumber, numberOfRows, cloudWidth) {
    const distanceFromMiddle = (rowNumber - (numberOfRows - 1) / 2) / (numberOfRows / 2);
    return cloudWidth * (0.15 + 0.85 * Math.sqrt(1 - distanceFromMiddle * distanceFromMiddle));
}

function rowsFromTheMiddleOutwards(numberOfRows) {
    const rowNumbers = [...Array(numberOfRows).keys()];
    const middle = (numberOfRows - 1) / 2;
    rowNumbers.sort((first, second) => Math.abs(first - middle) - Math.abs(second - middle));
    return rowNumbers;
}

function fitWordsIntoLensRows(wordSizes, numberOfRows, cloudWidth) {
    /**
     * Puts each word, largest first, into the row closest to the middle that still has room
     * for it, so the large words end up in the wide middle rows. Within a row the words are
     * added on alternating sides, which keeps the largest word of the row in its centre.
     *
     * Returns the rows from top to bottom, or null when a word found no row.
     */
    const spaceBetweenWords = 7;
    const rows = [...Array(numberOfRows).keys()].map((rowNumber) => ({
        words: [],
        usedWidth: 0,
        widestAllowed: widthOfLensRow(rowNumber, numberOfRows, cloudWidth),
    }));
    const rowOrder = rowsFromTheMiddleOutwards(numberOfRows);
    for (const wordSize of wordSizes) {
        const neededWidth = wordSize.width + spaceBetweenWords;
        const row = rowOrder.map((rowNumber) => rows[rowNumber]).find((candidate) => candidate.usedWidth + neededWidth <= candidate.widestAllowed + spaceBetweenWords);
        if (!row) {
            return null;
        }
        if (row.words.length % 2 === 0) {
            row.words.push(wordSize);
        } else {
            row.words.unshift(wordSize);
        }
        row.usedWidth += neededWidth;
    }
    return rows.filter((row) => row.words.length > 0);
}

function arrangeWordsAsLens(cloud) {
    const shownWords = [...cloud.children].filter((word) => word.offsetWidth > 0);
    const wordSizes = shownWords.map((word) => ({ word, width: word.offsetWidth, height: word.offsetHeight }));
    wordSizes.sort((first, second) => second.height - first.height || second.width - first.width);
    const widestLensInPixels = 384;
    const lensWidth = Math.min(cloud.clientWidth, widestLensInPixels);
    for (let numberOfRows = 1; numberOfRows <= wordSizes.length; numberOfRows += 1) {
        const rows = fitWordsIntoLensRows(wordSizes, numberOfRows, lensWidth);
        if (rows) {
            return rows;
        }
    }
    return wordSizes.map((wordSize) => ({ words: [wordSize], usedWidth: wordSize.width + 7 }));
}

function placeLensRows(cloud, rows) {
    const spaceBetweenWords = 7;
    const spaceBetweenRows = 2;
    let top = 0;
    for (const row of rows) {
        const rowHeight = Math.max(...row.words.map((wordSize) => wordSize.height));
        let left = (cloud.clientWidth - (row.usedWidth - spaceBetweenWords)) / 2;
        for (const wordSize of row.words) {
            wordSize.word.style.left = `${left}px`;
            wordSize.word.style.top = `${top + (rowHeight - wordSize.height) / 2}px`;
            left += wordSize.width + spaceBetweenWords;
        }
        top += rowHeight + spaceBetweenRows;
    }
    cloud.style.height = `${Math.max(0, top - spaceBetweenRows)}px`;
}

function heightTheSectionIsTooTall(section) {
    const heightOfOneScreen = parseFloat(getComputedStyle(section).minHeight);
    return section.getBoundingClientRect().height - heightOfOneScreen;
}

function dropOuterRowsUntilTheSectionFitsOneScreen(cloud, rows) {
    /**
     * Hides the outermost rows of the cloud, bottom and top in turn, while the section
     * around it is taller than one screen. The middle rows, which hold the large words,
     * stay, and at least three rows are always kept.
     */
    const section = cloud.closest("section");
    let dropFromTheBottom = true;
    while (rows.length > 3 && heightTheSectionIsTooTall(section) > 0.5) {
        const droppedRow = dropFromTheBottom ? rows.pop() : rows.shift();
        for (const wordSize of droppedRow.words) {
            wordSize.word.classList.add("dropped-to-fit-the-screen");
        }
        dropFromTheBottom = !dropFromTheBottom;
        placeLensRows(cloud, rows);
    }
}

function returnWordsToTheirRows(cloud) {
    cloud.classList.remove("is-packed-as-a-cloud");
    cloud.style.height = "";
    for (const word of cloud.children) {
        word.classList.remove("dropped-to-fit-the-screen");
        word.style.left = "";
        word.style.top = "";
    }
}

function packWordsIntoCloud(cloud) {
    /**
     * Lays the topics out as a lens: level words in centred rows, widest in the middle.
     * Sizes are measured from the page, so the rows follow the loaded typeface and the
     * width of the screen, and rows are dropped when the screen is too short for all.
     */
    returnWordsToTheirRows(cloud);
    cloud.classList.add("is-packed-as-a-cloud");
    const rows = arrangeWordsAsLens(cloud);
    placeLensRows(cloud, rows);
    dropOuterRowsUntilTheSectionFitsOneScreen(cloud, rows);
}

function keepWordCloudPackedOnPhones() {
    /**
     * Packs the topics into a cloud on phone-width screens and leaves them in rows on wider
     * ones, where the stylesheet lays them out.
     *
     * Packs again when the typeface has loaded and when the width or the height of one
     * screen changes, because each changes what fits. Without this script the words stay
     * in rows.
     */
    const cloud = document.getElementById("topics-word-cloud");
    const phoneWidth = window.matchMedia("(max-width: 47.99rem)");
    let screenAtLastPacking = "";

    function describeScreen() {
        return `${cloud.clientWidth} wide, ${getComputedStyle(cloud.closest("section")).minHeight} high`;
    }

    function packOrUnpack() {
        if (!phoneWidth.matches) {
            returnWordsToTheirRows(cloud);
            screenAtLastPacking = "";
            return;
        }
        packWordsIntoCloud(cloud);
        screenAtLastPacking = describeScreen();
    }

    function packAgainWhenTheScreenChanged() {
        if (phoneWidth.matches && describeScreen() !== screenAtLastPacking) {
            packOrUnpack();
        }
    }

    packOrUnpack();
    document.fonts.ready.then(packOrUnpack);
    phoneWidth.addEventListener("change", packOrUnpack);
    window.addEventListener("resize", packAgainWhenTheScreenChanged);
}

keepWordCloudPackedOnPhones();
