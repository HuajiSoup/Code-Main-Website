// main
import {clamp, randint, arrayFilled, offsetEq, arrayEq} from "../../../../../lib/huaji-query.js";
import {PuzzleManager, Puzzle, themes, getPos, getExtPos, getIndex} from "./witness_class.js";

const HORIZONAL = 0;
const VERTICAL = 1;

const UNCOMPLETED = -2;
const NEARCOMPLETED = -1;
const FAILURE = 0;
const SUCCESS = 1;

var sliding = false;
var routeCurPos = [];
var touchX;
var touchY;
var puzzleState = UNCOMPLETED;
var frame = 0;
var puzzles = [];
var puzzleCur = -1;

function includesPos(array, pos) {
    for (let i = 0; i < array.length; i++) {
        if (pos[0] == array[i][0] && pos[1] == array[i][1]) return true;
    }
    return false;
}
function routeComplete(route) {
    // route = [[x1, y1], [x1, y2], [x2, y2]...]
    if (route.length == 0) return [];
    let res = [[...route[0]], ];
    for (let i = 0; i < route.length-1; i++) {
        if (route[i][0] != route[i+1][0]) {
            if (route[i][0] < route[i+1][0]) {
                for (let j = route[i][0]+1; j <= route[i+1][0]; j++) {
                    res.push([j, route[i][1]]);
                }
            } else {
                for (let j = route[i][0]-1; j >= route[i+1][0]; j--) {
                    res.push([j, route[i][1]]);
                }
            }
        } else {
            if (route[i][1] < route[i+1][1]) {
                for (let j = route[i][1]+1; j <= route[i+1][1]; j++) {
                    res.push([route[i][0], j]);
                }
            } else {
                for (let j = route[i][1]-1; j >= route[i+1][1]; j--) {
                    res.push([route[i][0], j]);
                }
            }
        }
    }
    return res;
}
function createPuzzleSize() {
    let size;
    if (Math.random() < 0.75) {
        size = arrayFilled(2, randint(3, 8));
    } else {
        size = [randint(3, 8), randint(3, 8)];
    }
    if (option("size-width").valueAsNumber > 0) size[0] = option("size-width").valueAsNumber;
    if (option("size-height").valueAsNumber > 0) size[1] = option("size-height").valueAsNumber;
    return size;
}
function option(name) {
    return document.querySelector(`.pzl-options input[name="pzl-${name}"]`);
}

// DOM

document.addEventListener("DOMContentLoaded", () => {
    let layers = document.querySelector("main .canvas-layers");
    let layerPanel = layers.querySelector("canvas#layer-panel");
    let layerLine  = layers.querySelector("canvas#layer-line");
    let ctxPanel = layerPanel.getContext("2d");
    let ctxLine = layerLine.getContext("2d");
    let panelBox = document.querySelector("main #panel-box");
    let settingsBox = document.querySelector("main #settings-box");
    let allSettings = document.querySelectorAll("#panel-box input, #settings-box input");
    let settingsDisability = [];
    let isTouchDevice = "ontouchstart" in window || "ontouchstart" in document.documentElement;
    let layerLeft, layerTop; // only for touch device
    const MODE_SUBMIT = 0;
    const MODE_NEW_GAME = 1;

    let size, compOrig, compStep, compSize, compPnlSize, elems, beginPos, endPos, compBeginPos, compEndPos, compEndOffset;
    let touchMark, touchMarkAt, touchDirect;
    let lineWalls = [], hasLineCuts = [[], []];

    function resizeCanvas(canvas, box) {
        canvas.width = box.clientWidth;
        canvas.height = box.clientHeight;
    }
    function puzzleInit(pzl) {
        pzl.resize(layers);
        ({size, compOrig, compStep, compSize, compPnlSize, compEndPos, compEndOffset, elems} = pzl);
        beginPos = getPos(elems.route[0], size[0]);
        endPos = getPos(elems.route[elems.route.length-1], size[0]);
        compBeginPos = [beginPos[0]*compStep, beginPos[1]*compStep];
        routeCurPos = [];
        hasLineCuts = [new Array(size[1]), new Array(size[0])];
        for (const l of hasLineCuts) {
            for (let i = 0; i < l.length; i++) l[i] = [];
        }
        for (const n of elems.pzlCut) {
            let pos = getExtPos(n, size[0], size[1]);
            if (Number.isInteger(pos[0])) {
                hasLineCuts[VERTICAL][pos[0]].push(Math.floor(pos[1]));
            } else {
                hasLineCuts[HORIZONAL][pos[1]].push(Math.floor(pos[0]));
            }
        }
    }
    function cursorMove(ex, ey) {
        // triggered only when moved.
        // Need improve
        let touchMarkLast = touchMark;
        let posLast = routeCurPos[routeCurPos.length - 1];
        let touchPos = [Math.round(touchX / compStep), Math.round(touchY / compStep)]; // multiple threads considered
        
        let offsetX = ex - compOrig[0];
        let offsetY = ey - compOrig[1];
        if (touchPos[0] == endPos[0] && touchPos[1] == endPos[1]) {
            offsetX = clamp(-compEndOffset, ex - compOrig[0], compSize[0]+compEndOffset);
            offsetY = clamp(-compEndOffset, ey - compOrig[1], compSize[1]+compEndOffset);
            puzzleState = (touchX == compEndPos[0] && touchY == compEndPos[1]) ? NEARCOMPLETED : UNCOMPLETED;
        } else {
            offsetX = clamp(0, offsetX, compSize[0]);
            offsetY = clamp(0, offsetY, compSize[1]);
        }
        if (lineWalls[getIndex(touchPos, size[0])]) {
            // gaps
            let compTouchPos = [touchPos[0]*compStep, touchPos[1]*compStep];
            if (touchX < compTouchPos[0]) {
                offsetX = Math.min(offsetX, compTouchPos[0]-20);
            } else if (touchX > compTouchPos[0]) {
                offsetX = Math.max(offsetX, compTouchPos[0]+20);
            } else if (touchY < compTouchPos[1]) {
                offsetY = Math.min(offsetY, compTouchPos[1]-20);
            } else if (touchY > compTouchPos[1]) {
                offsetY = Math.max(offsetY, compTouchPos[1]+20);
            }
        }

        let touchXPre = touchX; // restrict by
        let touchYPre = touchY;
        if (touchDirect == VERTICAL) {
            for (const n of hasLineCuts[1][touchPos[0]]) {
                if (touchY < (n+0.5)*compStep) {
                    offsetY = Math.min(offsetY, (n+0.35)*compStep-10);
                } else {
                    offsetY = Math.max(offsetY, (n+0.75)*compStep+10);
                }
            }
            touchYPre += clamp(-20, offsetY - touchY, 20);
            touchXPre = posLast[0] * compStep;
        } else {
            for (const n of hasLineCuts[0][touchPos[1]]) {
                if (touchX < (n+0.5)*compStep) {
                    offsetX = Math.min(offsetX, (n+0.35)*compStep-10);
                } else {
                    offsetX = Math.max(offsetX, (n+0.75)*compStep+10);
                }
            }
            touchXPre += clamp(-20, offsetX - touchX, 20);
            touchYPre = posLast[1] * compStep;
        }
        touchX = touchXPre;
        touchY = touchYPre;
        
        touchMark = (offsetEq((touchX+10) % compStep, 10, 10) && offsetEq((touchY+10) % compStep, 10, 10)); // at corner
        if (touchMark) {
            if (!touchMarkLast) {
                touchMarkAt = [...touchPos];
                if (touchPos[0] != posLast[0] || touchPos[1] != posLast[1]) {
                    routeCurPos.push(touchPos);
                    lineWalls = lineWalls.fill(0);
                    let lineWallsPos = routeComplete(routeCurPos.slice(0, -1));
                    for (const p of lineWallsPos) lineWalls[getIndex(p, size[0])] = 1;
                }
            }
            touchMark &&= (touchPos[0] == touchMarkAt[0] && touchPos[1] == touchMarkAt[1]); // pos leap!! !!

            if (offsetEq(offsetX, posLast[0]*compStep, 10)) {
                touchDirect = VERTICAL;
            } else if (offsetEq(offsetY, posLast[1]*compStep, 10)) {
                touchDirect = HORIZONAL;
            }
        }

        if (!touchMark && touchMarkLast && routeCurPos.length > 1) {
            let touchDirectLast = routeCurPos[routeCurPos.length - 2][1] == posLast[1] ? HORIZONAL : VERTICAL;
            if (touchDirect == touchDirectLast) {
                routeCurPos.pop();
                lineWalls = lineWalls.fill(0);
                let lineWallsPos = routeComplete(routeCurPos.slice(0, -1));
                for (const p of lineWallsPos) lineWalls[getIndex(p, size[0])] = 1;
            }
        }
    }
    function layersClick(mode, ex, ey) {
        if (mode == MODE_NEW_GAME) {
            let offsetX = ex - compOrig[0];
            let offsetY = ey - compOrig[1];
            if (offsetEq(offsetX, compBeginPos[0], 35) && offsetEq(offsetY, compBeginPos[1], 35)) {
                // hit on begin pt, then
                touchX = beginPos[0]*compStep; 
                touchY = beginPos[1]*compStep;
                touchMark = true;
                touchMarkAt = beginPos;
                touchDirect = HORIZONAL; // random default :)
                routeCurPos = [beginPos];
                lineWalls = new Array(size[0] * size[1]);
                puzzleState = UNCOMPLETED;
                settingsDisability = Array.from(allSettings).reduce( (pre, cur) => {
                    pre.push([cur, cur.disabled]);
                    return pre;
                }, []);
                allSettings.forEach(s => (s.disabled = true));
                sliding = true;
            }
        } else if (mode == MODE_SUBMIT) {
            if (touchX == compEndPos[0] && touchY == compEndPos[1]) {
                if (!arrayEq(routeCurPos[routeCurPos.length-1], endPos)) routeCurPos.push(endPos);
                routeCurPos = routeComplete(routeCurPos);
                // console.log("routeCurPos: %o", routeCurPos);
                let route = [];
                routeCurPos.forEach(p => route.push(getIndex(p, puzzles[puzzleCur].size[0])) );
                puzzleState = puzzles[puzzleCur].check(route);
            }
            touchMark = false;
            touchMarkAt = null;
            touchDirect = null;
            lineWalls = [];
            settingsDisability.forEach(sd => sd[0].disabled = sd[1]);
            sliding = false;
        }
    }

    // PC | phones
    if (isTouchDevice) {
        layers.addEventListener("touchstart", (e) => {
            if (puzzles.length == 0) return;
            if (!sliding) {
                frame = 0;
                layerLeft = layers.offsetLeft;
                layerTop = layers.offsetTop;
                layersClick(MODE_NEW_GAME, e.targetTouches[0].pageX - layerLeft, e.targetTouches[0].pageY - layerTop);
            }
        });
        layers.addEventListener("touchend", (e) => {
            if (sliding) layersClick(MODE_SUBMIT);
        });
        layers.addEventListener("touchmove", (e) => {
            if (sliding) {
                e.preventDefault();
                cursorMove(e.targetTouches[0].pageX - layerLeft, e.targetTouches[0].pageY - layerTop);
            }
        }, true);
    } else {
        layers.addEventListener("click", (e) => {
            if (puzzles.length == 0) return;
            frame = 0;
            if (sliding) {
                layersClick(MODE_SUBMIT);
            } else {
                layersClick(MODE_NEW_GAME, e.offsetX, e.offsetY);
            }
        });
        layers.addEventListener("mousemove", (e) => {
            if (sliding) cursorMove(e.offsetX, e.offsetY);
        }, true);
    }

    // general
    panelBox.querySelector("input#next-pzl").addEventListener("click", () => {
        if (++puzzleCur >= puzzles.length) {
            let size = createPuzzleSize();
            let puzzler = new PuzzleManager(size);
            let elems = puzzler.createPuzzleElems();
            // (w-1)*(h-1) blocks; w*h*3 - w - h pts.
    
            puzzles.push(new Puzzle(
                size,
                elems,
                randint(0, themes.length - 1)
            ));
        }
        if (puzzleCur != 0) panelBox.querySelector("input#last-pzl").disabled = false;
        panelBox.querySelector("span#pzl-index").innerHTML = `第 ${puzzleCur + 1} / ${puzzles.length} 题`;
        puzzleInit(puzzles[puzzleCur]);
        puzzles[puzzleCur].drawPuzzle(ctxPanel);
    });
    panelBox.querySelector("input#last-pzl").addEventListener("click", () => {
        if (puzzleCur >= 1) {
            if (--puzzleCur == 0) panelBox.querySelector("input#last-pzl").disabled = true;
            panelBox.querySelector("span#pzl-index").innerHTML = `第 ${puzzleCur + 1} / ${puzzles.length} 题`;
            puzzleInit(puzzles[puzzleCur]);
            puzzles[puzzleCur].drawPuzzle(ctxPanel);
        }
    });
    panelBox.querySelector("input#check-ans").addEventListener("click", () => {
        routeCurPos = [];
        puzzles[puzzleCur].elems.route.forEach(n => routeCurPos.push(getPos(n, size[0])));
        [touchX, touchY] = compEndPos;
        puzzleState = SUCCESS;
    });
    window.addEventListener("resize", () => {
        resizeCanvas(layerPanel, layers);
        resizeCanvas(layerLine, layers);
        if (puzzleCur >= 0) {
            puzzleInit(puzzles[puzzleCur]);
            puzzles[puzzleCur].drawPuzzle(ctxPanel);
        }
    });
    option("tetris").addEventListener("click", () => {
        option("tetris-rotate").disabled = option("tetris-clear").disabled = !option("tetris").checked;
    });

    function animate() {
        if (sliding || puzzleState == SUCCESS || frame < 115) frame = ++frame % 120;
        if (puzzleCur >= 0) {puzzles[puzzleCur].drawLines(ctxLine);}
        requestAnimationFrame(animate);
    }
    resizeCanvas(layerPanel, layers);
    resizeCanvas(layerLine, layers);
    animate();
});

export {sliding, routeCurPos, touchX, touchY, puzzleState, frame};