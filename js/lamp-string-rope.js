function readMillisecondsFromStyle(element, propertyName) {
    return parseFloat(getComputedStyle(element).getPropertyValue(propertyName));
}

function findPointOnScreen(svgElement, x, y) {
    return new DOMPoint(x, y).matrixTransform(svgElement.getScreenCTM());
}

function createRopeHangingFrom(attachPoint, segmentLength, segmentCount) {
    const rope = [];
    for (let index = 0; index <= segmentCount; index += 1) {
        const y = attachPoint.y + index * segmentLength;
        rope.push({ x: attachPoint.x, y: y, previousX: attachPoint.x, previousY: y });
    }
    return rope;
}

function moveRopeUnderGravity(rope, gravity, stepSeconds) {
    const keptSpeed = 0.992;
    for (const point of rope) {
        const nextX = point.x + (point.x - point.previousX) * keptSpeed;
        const nextY = point.y + (point.y - point.previousY) * keptSpeed + gravity * stepSeconds * stepSeconds;
        point.previousX = point.x;
        point.previousY = point.y;
        point.x = nextX;
        point.y = nextY;
    }
}

function restoreSegmentLength(upperPoint, lowerPoint, segmentLength, upperIsHeld, lowerIsHeld) {
    const offsetX = lowerPoint.x - upperPoint.x;
    const offsetY = lowerPoint.y - upperPoint.y;
    const distance = Math.hypot(offsetX, offsetY) || 0.0001;
    const excess = (distance - segmentLength) / distance;
    const upperShare = upperIsHeld ? 0 : (lowerIsHeld ? 1 : 0.5);
    const lowerShare = lowerIsHeld ? 0 : (upperIsHeld ? 1 : 0.5);
    upperPoint.x += offsetX * excess * upperShare;
    upperPoint.y += offsetY * excess * upperShare;
    lowerPoint.x -= offsetX * excess * lowerShare;
    lowerPoint.y -= offsetY * excess * lowerShare;
}

function holdRopeTogether(rope, attachPoint, segmentLength, pinnedBeadPoint) {
    const beadIndex = rope.length - 1;
    for (let pass = 0; pass < 12; pass += 1) {
        rope[0].x = attachPoint.x;
        rope[0].y = attachPoint.y;
        if (pinnedBeadPoint) {
            rope[beadIndex].x = pinnedBeadPoint.x;
            rope[beadIndex].y = pinnedBeadPoint.y;
        }
        for (let index = 0; index < beadIndex; index += 1) {
            const lowerIsHeld = Boolean(pinnedBeadPoint) && index + 1 === beadIndex;
            restoreSegmentLength(rope[index], rope[index + 1], segmentLength, index === 0, lowerIsHeld);
        }
    }
}

function drawBeadTowards(rope, targetPoint, strength) {
    const bead = rope[rope.length - 1];
    bead.x += (targetPoint.x - bead.x) * strength;
    bead.y += (targetPoint.y - bead.y) * strength;
    bead.previousX = bead.x;
    bead.previousY = bead.y;
}

function flingRopeUpwards(rope, lampHeight, stepSeconds) {
    const beadIndex = rope.length - 1;
    for (let index = 1; index <= beadIndex; index += 1) {
        const shareOfBeadSpeed = index / beadIndex;
        rope[index].previousX = rope[index].x - 2.5 * lampHeight * stepSeconds * shareOfBeadSpeed;
        rope[index].previousY = rope[index].y + 8 * lampHeight * stepSeconds * shareOfBeadSpeed;
    }
}

function carryRopeAlongWithLamp(rope, attachPoint, segmentLength, sharedMotion) {
    const moveX = attachPoint.x - rope[0].x;
    const moveY = attachPoint.y - rope[0].y;
    const lampJumped = Math.hypot(moveX, moveY) >= 3 * segmentLength;
    const share = lampJumped ? 1 : sharedMotion;
    for (const point of rope) {
        point.x += moveX * share;
        point.y += moveY * share;
        point.previousX += moveX * share;
        point.previousY += moveY * share;
    }
}

function resizeRopeWithLamp(rope, sizeRatio) {
    const attachPoint = rope[0];
    for (const point of rope.slice(1)) {
        point.x = attachPoint.x + (point.x - attachPoint.x) * sizeRatio;
        point.y = attachPoint.y + (point.y - attachPoint.y) * sizeRatio;
        point.previousX = attachPoint.x + (point.previousX - attachPoint.x) * sizeRatio;
        point.previousY = attachPoint.y + (point.previousY - attachPoint.y) * sizeRatio;
    }
}

function ropeIsStillMoving(rope, lampHeight) {
    const smallestNoticeableMove = lampHeight * 0.0001;
    return rope.some((point) => Math.hypot(point.x - point.previousX, point.y - point.previousY) > smallestNoticeableMove);
}

function describeRopeAsPath(rope, screenToLamp) {
    const points = rope.map((point) => new DOMPoint(point.x, point.y).matrixTransform(screenToLamp));
    let path = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    for (let index = 1; index < points.length - 1; index += 1) {
        const middleX = (points[index].x + points[index + 1].x) / 2;
        const middleY = (points[index].y + points[index + 1].y) / 2;
        path += ` Q${points[index].x.toFixed(1)},${points[index].y.toFixed(1)} ${middleX.toFixed(1)},${middleY.toFixed(1)}`;
    }
    const beadPoint = points[points.length - 1];
    return { path: `${path} L${beadPoint.x.toFixed(1)},${beadPoint.y.toFixed(1)}`, beadPoint: beadPoint };
}

function animateLampStringAsRope() {
    /**
     * Simulates the lamp's pull string as a rope so it bends and swings with the lamp.
     *
     * The rope hangs from the rim of the shade and follows the intro animation, which is
     * written in CSS. While the lamp stands on the bead the end of the rope is pinned under
     * the base; when the string snaps free the bead is flung upwards. The rope is resized when the lamp changes size, as it does
     * when the header shrinks. Does nothing when the
     * intro animation is not running, such as for visitors who asked for reduced motion.
     * Stops once the intro is over and the rope has hung still for half a second.
     */
    const lamp = document.getElementById("workshop-lamp");
    const drawing = document.getElementById("lamp-drawing");
    const shade = document.getElementById("lamp-shade-drawing");
    const cord = document.getElementById("lamp-string-cord");
    const beadCircle = document.getElementById("lamp-string-bead");
    const introAnimation = lamp.getAnimations()[0];
    if (!introAnimation) {
        return;
    }

    const drawnUnderBaseFrom = readMillisecondsFromStyle(lamp, "--string-is-drawn-under-the-base-from");
    const pinnedFrom = readMillisecondsFromStyle(lamp, "--string-is-pinned-from");
    const releasedAt = readMillisecondsFromStyle(lamp, "--string-is-released-at");
    const swingsFreelyFrom = readMillisecondsFromStyle(lamp, "--string-swings-freely-from");
    let lampHeight = parseFloat(getComputedStyle(lamp).height);
    const segmentCount = 10;
    let segmentLength = (50 * lampHeight / 142) / segmentCount;
    let gravity = 22 * lampHeight;
    const stepSeconds = 1 / 120;

    const rope = createRopeHangingFrom(findPointOnScreen(shade, 131, 104), segmentLength, segmentCount);
    let previousFrameTime = performance.now();
    let unsimulatedSeconds = 0;
    let beadWasFlung = false;
    let stepsRopeHasHungStill = 0;

    function simulateOneStep(introTime) {
        const attachPoint = findPointOnScreen(shade, 131, 104);
        const pointUnderBase = findPointOnScreen(drawing, 128, 178);
        const isPinned = introTime >= pinnedFrom && introTime < releasedAt;
        carryRopeAlongWithLamp(rope, attachPoint, segmentLength, introTime < swingsFreelyFrom ? 0.87 : 0);
        moveRopeUnderGravity(rope, gravity, stepSeconds);
        if (introTime >= drawnUnderBaseFrom && introTime < pinnedFrom) {
            drawBeadTowards(rope, pointUnderBase, (introTime - drawnUnderBaseFrom) / (pinnedFrom - drawnUnderBaseFrom));
        }
        holdRopeTogether(rope, attachPoint, segmentLength, isPinned ? pointUnderBase : null);
        if (introTime >= releasedAt && !beadWasFlung) {
            flingRopeUpwards(rope, lampHeight, stepSeconds);
            beadWasFlung = true;
        }
        stepsRopeHasHungStill = ropeIsStillMoving(rope, lampHeight) ? 0 : stepsRopeHasHungStill + 1;
    }

    function followLampSize() {
        const currentLampHeight = parseFloat(getComputedStyle(lamp).height);
        if (currentLampHeight === lampHeight) {
            return;
        }
        resizeRopeWithLamp(rope, currentLampHeight / lampHeight);
        lampHeight = currentLampHeight;
        segmentLength = (50 * lampHeight / 142) / segmentCount;
        gravity = 22 * lampHeight;
    }

    function drawNextFrame(frameTime) {
        followLampSize();
        const introTime = introAnimation.currentTime;
        unsimulatedSeconds += Math.min((frameTime - previousFrameTime) / 1000, 0.05);
        previousFrameTime = frameTime;
        while (unsimulatedSeconds >= stepSeconds) {
            simulateOneStep(introTime);
            unsimulatedSeconds -= stepSeconds;
        }
        const ropeDrawing = describeRopeAsPath(rope, drawing.getScreenCTM().inverse());
        cord.setAttribute("d", ropeDrawing.path);
        beadCircle.setAttribute("cx", ropeDrawing.beadPoint.x.toFixed(1));
        beadCircle.setAttribute("cy", ropeDrawing.beadPoint.y.toFixed(1));
        const ropeHasSettled = introAnimation.playState === "finished" && stepsRopeHasHungStill * stepSeconds >= 0.5;
        if (!ropeHasSettled) {
            requestAnimationFrame(drawNextFrame);
        }
    }

    requestAnimationFrame(drawNextFrame);
}

animateLampStringAsRope();
