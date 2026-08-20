// ============================================================
// GVC MECHANISM V1
// 2D Gear Mechanism Editor
// ============================================================

const canvas = document.getElementById("mechanism-canvas");
const ctx = canvas.getContext("2d");
const canvasWrap = document.getElementById("canvas-wrap");

// ============================================================
// UI
// ============================================================

const inputX = document.getElementById("position-x");
const inputY = document.getElementById("position-y");
const inputTeeth = document.getElementById("teeth");
const inputRadius = document.getElementById("radius");
const inputRPM = document.getElementById("rpm");

const directionButtons =
    document.querySelectorAll(".direction-button");

const playToggle = document.getElementById("play-toggle");
const simulationStatus =
    document.getElementById("simulation-status");

const zoomReadout =
    document.getElementById("zoom-readout");

// ============================================================
// CANVAS
// ============================================================

let width = 0;
let height = 0;
let dpr = window.devicePixelRatio || 1;

// ============================================================
// CAMERA
// ============================================================

const camera = {
    x: 0,
    y: 0,
    zoom: 1
};

// ============================================================
// GEAR
// ============================================================

class Gear {

    constructor({
        id,
        x,
        y,
        teeth,
        radius,
        rpm,
        direction
    }) {

        this.id = id;

        this.x = x;
        this.y = y;

        this.teeth = teeth;
        this.radius = radius;

        this.rpm = rpm;
        this.direction = direction;

        this.angle = 0;
    }

    update(deltaTime) {

        if (!simulationRunning) return;

        const revolutionsPerSecond =
            this.rpm / 60;

        const radiansPerSecond =
            revolutionsPerSecond * Math.PI * 2;

        const direction =
            this.direction === "CW"
                ? 1
                : -1;

        this.angle +=
            radiansPerSecond *
            direction *
            deltaTime;
    }

    draw() {

        const position =
            worldToScreen(
                this.x,
                this.y
            );

        const innerRadius =
            this.radius * 0.86;

        const outerRadius =
            this.radius;

        const toothRadius =
            this.radius * 1.14;

        const step =
            Math.PI * 2 / this.teeth;

        ctx.save();

        ctx.translate(
            position.x,
            position.y
        );

        ctx.rotate(this.angle);

        // ----------------------------------------------------
        // GEAR SHAPE
        // ----------------------------------------------------

        ctx.beginPath();

        for (let i = 0; i < this.teeth; i++) {

            const base =
                i * step;

            const points = [
                [innerRadius, base],
                [outerRadius, base + step * 0.18],
                [toothRadius, base + step * 0.25],
                [toothRadius, base + step * 0.75],
                [outerRadius, base + step * 0.82],
                [innerRadius, base + step]
            ];

            for (const [radius, angle] of points) {

                const x =
                    Math.cos(angle) * radius;

                const y =
                    Math.sin(angle) * radius;

                if (
                    i === 0 &&
                    angle === base
                ) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
        }

        ctx.closePath();

        ctx.fillStyle = "#e96b46";
        ctx.fill();

        ctx.strokeStyle = "#be4930";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // ----------------------------------------------------
        // CENTER HOLE
        // ----------------------------------------------------

        ctx.beginPath();

        ctx.arc(
            0,
            0,
            this.radius * 0.23,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#edf1ed";
        ctx.fill();

        ctx.strokeStyle = "#be4930";
        ctx.lineWidth = 2;
        ctx.stroke();

        // ----------------------------------------------------
        // CENTER SHAFT
        // ----------------------------------------------------

        ctx.beginPath();

        ctx.arc(
            0,
            0,
            this.radius * 0.07,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#287b77";
        ctx.fill();

        // ----------------------------------------------------
        // ROTATION MARKER
        // ----------------------------------------------------

        ctx.beginPath();

        ctx.moveTo(
            0,
            -this.radius * 0.55
        );

        ctx.lineTo(
            this.radius * 0.10,
            -this.radius * 0.40
        );

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

        // ----------------------------------------------------
        // SELECTION
        // ----------------------------------------------------

        if (selectedGear === this) {

            ctx.save();

            ctx.setLineDash([
                5,
                5
            ]);

            ctx.beginPath();

            ctx.arc(
                position.x,
                position.y,
                toothRadius + 8,
                0,
                Math.PI * 2
            );

            ctx.strokeStyle = "#287b77";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.restore();

            // Label
            ctx.save();

            ctx.fillStyle = "#162326";

            ctx.font =
                "11px Cascadia Mono, monospace";

            ctx.textAlign = "center";

            ctx.fillText(
                this.id,
                position.x,
                position.y -
                    toothRadius -
                    14
            );

            ctx.restore();
        }
    }
}

// ============================================================
// GEARS
// ============================================================

const gears = [
    new Gear({
        id: "G1",
        x: 0,
        y: 0,
        teeth: 20,
        radius: 60,
        rpm: 60,
        direction: "CW"
    })
];

let selectedGear = gears[0];

let gearNumber = 1;

const gearList =
    document.getElementById("gear-list");

const addGearButton =
    document.getElementById("add-gear");

const selectionBadge =
    document.getElementById("selection-badge");

// ============================================================
// SIMULATION
// ============================================================

let simulationRunning = false;

let previousTime =
    performance.now();

function animationLoop(currentTime) {

    const deltaTime =
        Math.min(
            (currentTime - previousTime) / 1000,
            0.1
        );

    previousTime =
        currentTime;

    update(deltaTime);
    draw();

    requestAnimationFrame(
        animationLoop
    );
}

function update(deltaTime) {

    for (const gear of gears) {
        gear.update(deltaTime);
    }
}

// ============================================================
// DRAW
// ============================================================

function draw() {

    ctx.clearRect(
        0,
        0,
        width,
        height
    );

    drawBackground();
    drawGrid();
    drawAxes();

    for (const gear of gears) {
        gear.draw();
    }
}

// ============================================================
// BACKGROUND
// ============================================================

function drawBackground() {

    ctx.fillStyle =
        "#edf1ed";

    ctx.fillRect(
        0,
        0,
        width,
        height
    );
}

// ============================================================
// GRID
// ============================================================

function drawGrid() {

    const gridSize =
        20 * camera.zoom;

    if (gridSize < 5) return;

    const origin =
        worldToScreen(
            0,
            0
        );

    ctx.save();

    ctx.strokeStyle =
        "#d9e1df";

    ctx.lineWidth = 1;

    // Vertical
    let startX =
        ((origin.x % gridSize) +
            gridSize) %
        gridSize;

    for (
        let x = startX;
        x <= width;
        x += gridSize
    ) {

        ctx.beginPath();

        ctx.moveTo(
            Math.round(x) + 0.5,
            0
        );

        ctx.lineTo(
            Math.round(x) + 0.5,
            height
        );

        ctx.stroke();
    }

    // Horizontal
    let startY =
        ((origin.y % gridSize) +
            gridSize) %
        gridSize;

    for (
        let y = startY;
        y <= height;
        y += gridSize
    ) {

        ctx.beginPath();

        ctx.moveTo(
            0,
            Math.round(y) + 0.5
        );

        ctx.lineTo(
            width,
            Math.round(y) + 0.5
        );

        ctx.stroke();
    }

    ctx.restore();
}

// ============================================================
// AXES
// ============================================================

function drawAxes() {

    const origin =
        worldToScreen(
            0,
            0
        );

    ctx.save();

    ctx.strokeStyle =
        "#287b77";

    ctx.lineWidth = 1.5;

    // X axis
    ctx.beginPath();

    ctx.moveTo(
        0,
        origin.y
    );

    ctx.lineTo(
        width,
        origin.y
    );

    ctx.stroke();

    // Y axis
    ctx.beginPath();

    ctx.moveTo(
        origin.x,
        0
    );

    ctx.lineTo(
        origin.x,
        height
    );

    ctx.stroke();

    // Origin
    ctx.beginPath();

    ctx.arc(
        origin.x,
        origin.y,
        4,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "#287b77";

    ctx.fill();

    // X label
    ctx.fillStyle =
        "#287b77";

    ctx.font =
        "10px Cascadia Mono, monospace";

    ctx.fillText(
        "X",
        width - 18,
        origin.y - 8
    );

    // Y label
    ctx.fillText(
        "Y",
        origin.x + 8,
        14
    );

    // Origin
    ctx.fillStyle =
        "#718083";

    ctx.fillText(
        "0,0",
        origin.x + 8,
        origin.y + 15
    );

    ctx.restore();
}

// ============================================================
// COORDINATE CONVERSION
// ============================================================

function worldToScreen(x, y) {

    return {

        x:
            width / 2 +
            (x - camera.x) *
            camera.zoom,

        y:
            height / 2 -
            (y - camera.y) *
            camera.zoom

    };
}

function screenToWorld(x, y) {

    return {

        x:
            camera.x +
            (x - width / 2) /
            camera.zoom,

        y:
            camera.y -
            (y - height / 2) /
            camera.zoom

    };
}

// ============================================================
// RESIZE
// ============================================================

function resizeCanvas() {

    const rect =
        canvasWrap.getBoundingClientRect();

    width =
        rect.width;

    height =
        rect.height;

    dpr =
        window.devicePixelRatio || 1;

    canvas.width =
        width * dpr;

    canvas.height =
        height * dpr;

    canvas.style.width =
        `${width}px`;

    canvas.style.height =
        `${height}px`;

    ctx.setTransform(
        dpr,
        0,
        0,
        dpr,
        0,
        0
    );

    draw();
}

window.addEventListener(
    "resize",
    resizeCanvas
);

// ============================================================
// INSPECTOR
// ============================================================

function updateInspector() {

    if (!selectedGear) return;

    inputX.value =
        selectedGear.x.toFixed(1);

    inputY.value =
        selectedGear.y.toFixed(1);

    inputTeeth.value =
        selectedGear.teeth;

    inputRadius.value =
        selectedGear.radius;

    inputRPM.value =
        selectedGear.rpm;

    directionButtons.forEach(
        button => {

            button.classList.toggle(
                "active",
                button.dataset.direction ===
                selectedGear.direction
            );

        }
    );
}

// X
inputX.addEventListener(
    "input",
    () => {

        selectedGear.x =
            Number(inputX.value) || 0;

        draw();
    }
);

// Y
inputY.addEventListener(
    "input",
    () => {

        selectedGear.y =
            Number(inputY.value) || 0;

        draw();
    }
);

// Teeth
inputTeeth.addEventListener(
    "input",
    () => {

        selectedGear.teeth =
            Math.max(
                4,
                Number(inputTeeth.value) || 4
            );

        draw();
    }
);

// Radius
inputRadius.addEventListener(
    "input",
    () => {

        selectedGear.radius =
            Math.max(
                1,
                Number(inputRadius.value) || 1
            );

        draw();
    }
);

// RPM
inputRPM.addEventListener(
    "input",
    () => {

        selectedGear.rpm =
            Math.max(
                0,
                Number(inputRPM.value) || 0
            );
    }
);

// Direction
directionButtons.forEach(
    button => {

        button.addEventListener(
            "click",
            () => {

                selectedGear.direction =
                    button.dataset.direction;

                updateInspector();
                draw();
            }
        );

    }
);

// ============================================================
// SELECT GEAR
// ============================================================

canvas.addEventListener(
    "click",
    event => {

        if (isPanning) return;

        const rect =
            canvas.getBoundingClientRect();

        const mouseX =
            event.clientX -
            rect.left;

        const mouseY =
            event.clientY -
            rect.top;

        const world =
            screenToWorld(
                mouseX,
                mouseY
            );

        for (
            let i = gears.length - 1;
            i >= 0;
            i--
        ) {

            const gear =
                gears[i];

            const dx =
                world.x -
                gear.x;

            const dy =
                world.y -
                gear.y;

            const distance =
                Math.sqrt(
                    dx * dx +
                    dy * dy
                );

            if (
                distance <=
                gear.radius * 1.2
            ) {

                selectedGear =
                    gear;

                updateInspector();
                draw();

                return;
            }
        }
    }
);

// ============================================================
// ZOOM
// ============================================================

canvas.addEventListener(
    "wheel",
    event => {

        event.preventDefault();

        const rect =
            canvas.getBoundingClientRect();

        const mouseX =
            event.clientX -
            rect.left;

        const mouseY =
            event.clientY -
            rect.top;

        const before =
            screenToWorld(
                mouseX,
                mouseY
            );

        const zoomFactor =
            event.deltaY < 0
                ? 1.1
                : 0.9;

        camera.zoom *=
            zoomFactor;

        camera.zoom =
            Math.max(
                0.15,
                Math.min(
                    5,
                    camera.zoom
                )
            );

        const after =
            screenToWorld(
                mouseX,
                mouseY
            );

        camera.x +=
            before.x -
            after.x;

        camera.y +=
            before.y -
            after.y;

        updateZoomReadout();
        draw();

    },
    {
        passive: false
    }
);

function updateZoomReadout() {

    zoomReadout.textContent =
        `${Math.round(camera.zoom * 100)}%`;
}

// ============================================================
// PAN
// ============================================================

let isPanning = false;

let lastMouseX = 0;
let lastMouseY = 0;

canvas.addEventListener(
    "mousedown",
    event => {

        if (event.button !== 1) return;

        event.preventDefault();

        isPanning = true;

        lastMouseX =
            event.clientX;

        lastMouseY =
            event.clientY;

        canvas.classList.add(
            "is-panning"
        );
    }
);

window.addEventListener(
    "mousemove",
    event => {

        if (!isPanning) return;

        const dx =
            event.clientX -
            lastMouseX;

        const dy =
            event.clientY -
            lastMouseY;

        camera.x -=
            dx /
            camera.zoom;

        camera.y +=
            dy /
            camera.zoom;

        lastMouseX =
            event.clientX;

        lastMouseY =
            event.clientY;

        draw();
    }
);

window.addEventListener(
    "mouseup",
    event => {

        if (event.button !== 1) return;

        isPanning = false;

        canvas.classList.remove(
            "is-panning"
        );
    }
);

// ============================================================
// PLAY / PAUSE
// ============================================================

playToggle.addEventListener(
    "click",
    () => {

        simulationRunning =
            !simulationRunning;

        if (simulationRunning) {

            playToggle.innerHTML =
                `<span class="play-icon">&#10074;&#10074;</span> Pause`;

            simulationStatus.textContent =
                "Running";

        } else {

            playToggle.innerHTML =
                `<span class="play-icon">&#9654;</span> Play`;

            simulationStatus.textContent =
                "Paused";
        }
    }
);

// ============================================================
// START
// ============================================================
function renderGearList() {

    gearList.innerHTML = "";

    for (const gear of gears) {

        const item = document.createElement("div");

        item.className =
            "gear-item" +
            (gear === selectedGear ? " active" : "");

        item.innerHTML = `
            <button
                class="gear-select-button"
                type="button"
            >
                <span class="gear-item-info">
                    <span class="gear-item-icon">⚙</span>
                    ${gear.id}
                </span>

                <span>
                    ${gear.teeth}T
                </span>
            </button>

            <button
                class="gear-delete-button"
                type="button"
                title="Delete ${gear.id}"
                ${gear.id === "G1" ? "disabled" : ""}
            >
                ×
            </button>
        `;

        // PILIH GEAR
        const selectButton =
            item.querySelector(".gear-select-button");

        selectButton.addEventListener(
            "click",
            () => {

                selectedGear = gear;

                updateInspector();
                renderGearList();
                draw();
            }
        );

        // HAPUS GEAR
        const deleteButton =
            item.querySelector(".gear-delete-button");

        deleteButton.addEventListener(
            "click",
            () => {

                if (gear.id === "G1") {
                    return;
                }

                const index =
                    gears.indexOf(gear);

                if (index !== -1) {
                    gears.splice(index, 1);
                }

                // Kalau gear yang dihapus sedang dipilih,
                // pilih gear sebelumnya / G1
                if (selectedGear === gear) {

                    selectedGear =
                        gears[Math.max(0, index - 1)]
                        || gears[0];
                }

                updateInspector();
                renderGearList();
                draw();
            }
        );

        gearList.appendChild(item);
    }

    selectionBadge.textContent =
        selectedGear.id;
}
addGearButton.addEventListener(
    "click",
    () => {

        gearNumber++;

        const newGear =
            new Gear({
                id: `G${gearNumber}`,

                // Geser gear baru sedikit
                // agar langsung terlihat
                x: gearNumber * 140,

                y: 0,

                teeth: 20,

                radius: 60,

                rpm: 60,

                direction: "CW"
            });

        gears.push(newGear);

        selectedGear = newGear;

        updateInspector();

        renderGearList();

        draw();
    }
);
function initialize() {

    resizeCanvas();

    updateInspector();

    updateZoomReadout();

    renderGearList();

    requestAnimationFrame(
        animationLoop
    );
}

initialize();