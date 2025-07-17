import { randint, randElem, arrayEq, arrayFilled, deepCopy, removeFrom, ease } from "../../../../../lib/huaji-query.js";
import pixeler from "../../../../../lib/pixeler.js";
import { touchX, touchY, sliding, puzzleState, frame, routeCurPos } from "./witness.js"; // global

const HORIZONAL = 0;
const VERTICAL = 1;

const UNCOMPLETED = -2;
const NEARCOMPLETED = -1;
const FAILURE = 0;
const SUCCESS = 1;

function getPos(n, w) {
    return [n % w, Math.floor(n / w)];
}
function getExtPos(n, w, h) {
    // just for graphing points
    let en = n - w*h;
    if (en < 0) {
        return getPos(n, w);
    } else if (en % (w*2 - 1) < w - 1) {
        return [en % (w*2 - 1) + 0.5, Math.floor(en / (w*2 - 1))];
    } else {
        return [en % (w*2 - 1) - w + 1, Math.floor((en - w + 1) / (w*2 - 1)) + 0.5];
    }
}
function getIndex(pos, w) {
    return pos[1]*w + pos[0];
}
function gridToBlock(gridIndex, w) {
    // right down block. grid[w]
    return gridIndex - Math.floor(gridIndex / w);
}
function blockToGrid(blockIndex, w) {
    // left top grid. block[w]
    return blockIndex + Math.floor(blockIndex / w);
}
function pointsOfArea(area, w, h) {
    // grid[w, h]
    // Points that has blocks around in area are filtered
    // points on route are also included
    let points = [];
    for (const b of area) {
        let n = blockToGrid(b, w-1);
        let toInclude = [n, n+1, n+w, n+w+1,
            indexBtw(n, n+1, w, h), indexBtw(n, n+w, w, h), indexBtw(n+w, n+w+1, w, h), indexBtw(n+1, n+w+1, w, h)];
        toInclude.forEach( n => {
            if (!points.includes(n)) points.push(n);
        });
    }
    return points;
}
function indexBtw(a, b ,w, h) {
    return a > b ? indexBtw(b, a, w, h) : w * h + a + b - b % w - Math.floor(b / w);
}
function getBoundIndex(size) {
    let [w, h] = [...size];
    let bound = [];
    for (let i = 0; i < w; i++) {
        bound.push(i, w * h - 1 - i);
    }
    for (let i = 1; i < h-1; i++) {
        bound.push(w * i, w * (i + 1) - 1);
    }
    return bound;
}
function routeGrow(route, size, routeMinLen) {
    // grid[w, h]
    routeMinLen ||= 0;
    let [w, h] = size;
    let growFrom = route.length;
    for (let _ = 0 ; _ < 256 ; _++) { // standard route
        let lastStep = route[route.length-1];
        let newStep;
        let avlSteps = []; // null*4

        if (lastStep % (w) != 0) { // left
            newStep = lastStep - 1;
            if (!route.includes(newStep)) { avlSteps.push(newStep); }
        } else { avlSteps.push(-1); }

        if ((lastStep + 1) % (w) != 0) { // right
            newStep = lastStep + 1;
            if (!route.includes(newStep)) { avlSteps.push(newStep); }
        } else { avlSteps.push(-1); }

        if (lastStep > w) { // up
            newStep = lastStep - w;
            if (!route.includes(newStep)) { avlSteps.push(newStep); }
        } else { avlSteps.push(-1); }

        if (lastStep < w*(h - 1)) { // down
            newStep = lastStep + w;
            if (!route.includes(newStep)) { avlSteps.push(newStep); }
        } else { avlSteps.push(-1); }

        // select direct from `avlSteps`
        if (avlSteps.length > 0) {
            let newStep = randElem(avlSteps);
            if (newStep >= 0) {
                route.push(newStep);
            } else if (route.length >= routeMinLen) {
                break;
            }
        } else {
            route.splice(growFrom); // si hu tong
        }
    }
}
function areaSplitByRoute(size, route) {
    // grid[w, h]
    let [w, h] = size;
    let leftRouted = [];
    let topRouted = [];
    for (let i = 0; i < route.length-1; i++) {
        const stepCur = route[i];
        const stepNext = route[i+1];
        let stepPos = getExtPos(indexBtw(stepCur, stepNext, w, h), w, h);
        if (Number.isInteger(stepPos[0])) {
            if (stepPos[0] != w-1) leftRouted.push( getIndex( [stepPos[0], Math.floor(stepPos[1])] , w-1) );
        } else {
            if (stepPos[1] != h-1) topRouted.push( getIndex( [Math.floor(stepPos[0]), stepPos[1]] , w-1) );
        }
    }
    
    // Two ways search
    let areas = [];
    let areaOf = new Array((w-1)*(h-1));
    let appendTo = 0;
    for (let y = 0; y < h-1; y++) {
        for (let x = 0; x < w-1; x++) {
            // block[x,y]
            let block = y*(w-1) + x;
            if (x == 0 || leftRouted.includes(block)) {
                // new area
                appendTo = areas.length; // appendTo++
                areas.push([]);
            }
            areas[appendTo].push(block);
            areaOf[block] = appendTo;

            // Combine areas
            if (y > 0 && !topRouted.includes(block) && appendTo != areaOf[block - w + 1]) {
                let oldArea = areas.splice(appendTo, 1, [])[0];
                appendTo = areaOf[block - w + 1];
                oldArea.forEach(n => (areaOf[n] = appendTo));
                areas[appendTo] = areas[appendTo].concat(oldArea);
            }
        }
    }
    areas = areas.filter(a => a.length > 0);
    for (let i = 0; i < areas.length; i++) {
        for (const n of areas[i]) areaOf[n] = i;
    }
    return [areas, areaOf];
}
function getRoutePass(size, route) {
    // grid [w, h]
    let [w, h] = [...size];
    let routePass = (new Array((w-1)*(h-1))).fill(0);
    for (let i = 0; i < route.length-1; i++) {
        let stepPos = getExtPos(indexBtw(route[i], route[i+1], w, h), w, h);
        let cornerPos = [Math.floor(stepPos[0]), Math.floor(stepPos[1])];
        if (Number.isInteger(stepPos[0])) {
            if (stepPos[0] != 0) routePass[getIndex([cornerPos[0]-1, cornerPos[1]], w-1)] += 1; // left
            if (stepPos[0] != w-1) routePass[getIndex(cornerPos, w-1)] += 1; // right
        } else {
            if (stepPos[1] != 0) routePass[getIndex([cornerPos[0], cornerPos[1]-1], w-1)] += 1; // up
            if (stepPos[1] != h-1) routePass[getIndex(cornerPos, w-1)] += 1; // down
        }
    }
    return routePass;
}
function tetrisCanCover(pixels, tetrisArray) {
    // Judge partsCount yourself. In avoid of repeated judgement.
    // console.log("pixels: \n%s \ntetrisArray: \n%o", pixeler.stringed(pixels), tetrisArray);
    let pixelsCur = pixeler.copy(pixels);
    let curSize = pixeler.sizeOf(pixelsCur);
    let curCount = pixeler.count(pixelsCur);
    if (curCount == 0 && tetrisArray.length == 0) return true;
    let ttrClear = tetrisArray[0];
    let clearSize = pixeler.sizeOf(ttrClear);
    let clearCount = pixeler.count(ttrClear);
    for (let x = 0; x <= curSize[0] - clearSize[0]; x++) {
        for (let y = 0; y <= curSize[1] - clearSize[1]; y++) {
            let ttrMoved = pixeler.move(ttrClear, x, y, true);
            let ttrCleared = pixeler.xor(pixelsCur, ttrMoved);
            if (pixeler.count(ttrCleared) == curCount - clearCount) {
                if (tetrisCanCover(ttrCleared, tetrisArray.slice(1))) return true;
            }
            continue;
        }
    }
    return false;
}

let themes = [];
fetch("../../assets/js/pages/things/witness/themes.json")
    .then(response => response.json())
    .then(data => {
        let defaultTheme = data["default"];
        for (const theme in data) {
            if (theme == "default") continue;
            themes.push(data[theme]);
        }
        for (let i = 0; i < themes.length; i++) {
            themes[i].bgInner ??= themes[i].bg;
            for (const item in defaultTheme) {
                themes[i][item] ??= defaultTheme[item];
            }
        }
    }).catch(err => console.error(err));
function option(name) {
    return document.querySelector(`.pzl-options input[name="pzl-${name}"]`);
}
var drawGeo = {
    drawHexagon: (ctx, x, y, r) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.moveTo(r, 0);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            ctx.rotate(1.047);
            ctx.lineTo(r, 0);
        }
        ctx.fill();
        ctx.restore();
    },
    drawRoundRect: (ctx, x, y, a) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.arc(0, 0, 0.62 * a, 0, 6.29);
        ctx.clip();
        ctx.fillRect(-0.5 * a, -0.5 * a, a, a);
        ctx.restore();
    },
    draw8angle: (ctx, x, y, a) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillRect(-0.5 * a, -0.5 * a, a, a);
        ctx.rotate(0.785);
        ctx.fillRect(-0.5 * a, -0.5 * a, a, a);
        ctx.restore();
    },
    drawTriangle: (ctx, x, y, r) => {
        ctx.save();
        ctx.translate(x, y + 0.25 * r);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(-0.867 * r, 0.5 * r);
        ctx.lineTo(0.867 * r, 0.5 * r);
        ctx.fill();
        ctx.restore();
    },
    drawClover: (ctx, x, y, r) => {
        ctx.save();
        ctx.lineWidth = 0.506 * r;
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.rotate(0.524);
        for (let _ = 0; _ < 3; _++) {
            ctx.moveTo(0, 0);
            ctx.rotate(2.094);
            ctx.lineTo(r, 0);
        }
        ctx.stroke();
        ctx.restore();
    }
}

class PuzzleManager {
    size;
    route;
    extRoute;
    areas;
    areaOf;
    routePass;
    constructor(size, route) {
        this.size = size;
        if (route) {
            this.route = [...route];
        } else {
            let begin = getIndex([randint(0, size[0]-1), randint(0, size[1]-1)], size[0]);
            this.route = [begin];
            let routeMinLen = Math.min(5 + randint(-3, 3), size[0] + size[1] - 1);
            routeGrow(this.route, size, routeMinLen);
            routeGrow(this.route.reverse(), size);
            let finalPos = getPos(this.route[this.route.length-1], size[0]);
            if (finalPos[0] != 0 && finalPos[0] != size[0]-1 && finalPos[1] != 0 && finalPos[1] != size[1]-1) this.route.reverse();
        }
        this.extRoute = [...this.route];
        for (let i = this.extRoute.length-1; i > 0; i--) {
            this.extRoute.splice(i, 0, indexBtw(this.extRoute[i], this.extRoute[i-1], size[0], size[1]));
        }
        [this.areas, this.areaOf] = areaSplitByRoute(this.size, this.route);
        this.routePass = getRoutePass(this.size, this.route);
    }
    createPuzzleElems() {
        const {size, route, extRoute, areas, areaOf, routePass} = this; // convenient
        const [w, h] = [...size];
        let elems = {
            route: route, // n
            pzlCut: [], // n(ext)
            pzlPoint: [], // n(ext)
            pzlColorSplit: [], // b, color#max3
            pzlTeam: [], // b, color#max2
            pzlPass: [], // b, times
            pzlTetris: [], // b, tetris([][]), type(0=norm, 1=rotated, 2=clear)
            pzlRemove: [], // b
        };
    
        let numRules = 0;
        let avlRulesName = [];
        for (const rule of document.querySelectorAll(".pzl-options#pzl-elems input[type='checkbox']")) {
            if (!rule.disabled && rule.checked) {
                avlRulesName.push(rule.getAttribute("name"));
                numRules++;
            }
        }
        let avlAreas = deepCopy(areas);
        let areaIndexList = [];
        for (let i = 0; i < areas.length; i++) areaIndexList.push(i);
    
        let numFullIndex = w * h * 3 - w - h;
        // pzlCut
        if (option("cut").checked) {
            let numCut = randint(0, Math.min(12, (numFullIndex - w * h - extRoute.length)/2));
            for (let _ = 0; _ < numCut; _++) {
                let cutAt = randint(w * h, numFullIndex-1);
                if (!extRoute.includes(cutAt)) elems.pzlCut.push(cutAt);
            }
        }
        // pzlPoint
        if (option("point").checked) {
            let numPoint = randint(1, Math.min(9 - numRules, route.length / 3));
            elems.pzlPoint = randElems(extRoute, numPoint);
        }

        // pzlTeam
        let areaTeamsColor = arrayFilled(areas.length, []);
        if (option("teamer").checked) {
            let numTeamColor = (numRules > 2 ? 1 : 2);
            for (let i = 0; i < numTeamColor; i++) {
                let numTeam = randint(1, 2); // how many groups(2) for this color
                let teamerColor = i;
                let teamerAvlAreas = randElems(areaIndexList, numTeam);
                for (const a of teamerAvlAreas) {
                    if (avlAreas[a].length > 2) {
                        let teamerAt = randElems(avlAreas[a], 2);
                        elems.pzlTeam.push([teamerAt[0], teamerColor], [teamerAt[1], teamerColor]);
                        areaTeamsColor[a].push(teamerColor);
                        removeFrom(avlAreas[a], ...teamerAt);
                    }
                }
            }
    
            if (option("color-split").checked && Math.random() < 0.8) {
                // turn COLOR_TEAM to COLOR_BLOCK
                for (let a = 0; a < areas.length; a++) {
                    if (areaTeamsColor[a].length == 1) {
                        // only 1 teamer of this color here
                        let toChange = elems.pzlTeam.findIndex(d => (areaOf[d[0]] == a && d[1] == areaTeamsColor[a][0]));
                        elems.pzlColorSplit.push(elems.pzlTeam.splice(toChange, 1)[0]);
                    }
                    if (Math.random() < 0.42) break;
                }
            }
        }
        // pzlColorSplit
        let areaColor = new Array(areas.length);
        if (option("color-split").checked && areas.length > 1) {
            let numColors = (numRules > 2 ? 2 : 3);
            let numColorSquares = randint(2, numColors*3);
            let colorSquareAt = [];
            for (let _ = 0; _ < numColorSquares; _++) colorSquareAt.push(randint(0, (w-1)*(h-1)-1));
            for (const b of colorSquareAt) {
                const area = areaOf[b];
                const color = area % numColors;
                if (areaTeamsColor[area].length == 0 && avlAreas[area].includes(b)) {
                    elems.pzlColorSplit.push([b, color]);
                    areaColor[area] = color;
                    removeFrom(avlAreas[area], b);
                }
            }
        }
        // pzlPass
        if (option("pass").checked) {
            let numPass = numRules > 3 ? 2 : Math.min(randint(0, route.length / 4) + 2, 5);
            let passAvlBlocks = [];
            for (let i = 0; i < routePass.length; i++) {
                if (routePass[i] > 0) passAvlBlocks.push(i);
            }
            let passAt = randElems(passAvlBlocks, numPass); // choose from passed blocks
            for (const b of passAt) {
                const area = areaOf[b];
                if (avlAreas[area].includes(b)) {
                    elems.pzlPass.push([b, routePass[b]]);
                    removeFrom(avlAreas[area], b);
                }
            }
        }
        // pzlTetris
        if (option("tetris").checked) {
            let ttrRotateEnabled = option("tetris-rotate").checked;
            let ttrClearEnabled = option("tetris-clear").checked;

            // normal tetris
            let ttrArea = areas.reduce((preIndex, curArea, index) => (
                (Math.abs(areas[preIndex].length - 7) > Math.abs(curArea.length - 7)) ? index : preIndex
            ), 0);
            let ttrBlocks = areas[ttrArea];
            let ttrPxs = pixeler.create(w-1, h-1);
            for (const b of ttrBlocks) {
                let p = getPos(b, w-1);
                ttrPxs[p[0]][p[1]] = true;
            }
            ttrPxs = pixeler.minized(ttrPxs);
            let ttrSize = pixeler.sizeOf(ttrPxs);
            let ttrCount = pixeler.count(ttrPxs);

            // try clear tetris
            // let ttrClearPxs;
            // if (ttrClearEnabled) {
            //     ttrPxs = pixeler.get(ttrPxs, -1, ttrSize[0]+1, -1, ttrSize[1]+1); // expand bound
            //     ttrClearPxs = pixeler.create(2, 2);
            //     let clearAt = [randint(0, ttrSize[0]), randint(0, ttrSize[1])];
            //     ttrClearPxs[0][0] = true;
            //     pixeler.forEach(ttrClearPxs, (x, y) => {
            //         if (Math.random() < 0.25) ttrClearPxs[x][y] = true;
            //     });
            //     ttrClearPxs = pixeler.isolate(ttrClearPxs)[0];
            //     pixeler.forEach(ttrClearPxs, (x, y) => {
            //         ttrClearPxs[x][y] = ttrClearPxs[x][y] && !ttrPxs[clearAt[0]+x][clearAt[1]+y]
            //     })
            //     ttrPxs = pixeler.or(ttrPxs, pixeler.move(ttrClearPxs, clearAt[0], clearAt[1], true)); // merge
            //     if (pixeler.count(ttrClearPxs) > 0) {
            //         ttrClearPxs = pixeler.minized(ttrClearPxs);
            //     } else {
            //         ttrClearPxs = undefined;
            //     }
            // }
            let ttrSplits = [ttrPxs, ];

            // split tetris grid (most blocks first)
            for (let _ = 0; _ < 8; _++) {
                if (ttrSplits.length * 5 > ttrCount) break;

                let maxCountIndex, maxCount = 0;
                for (let i = 0; i < ttrSplits.length; i++) {
                    let count = pixeler.count(ttrSplits[i]);
                    if (count > maxCount) {
                        maxCount = count;
                        maxCountIndex = i;
                    }
                }
                let ttrCurPxs = ttrSplits[maxCountIndex];

                let ttrCurSize = pixeler.sizeOf(ttrCurPxs);
                let ttrCurGridSize = [ttrCurSize[0]+1, ttrCurSize[1]+1];
                let splitRouteBegin = getIndex([randint(0, ttrCurGridSize[0] - 1), randint(0, ttrCurGridSize[1] - 1)], ttrCurGridSize[0]);
                let splitRoute = [splitRouteBegin, ];
                routeGrow(splitRoute, ttrCurGridSize, Math.min(ttrCurSize[0]+ttrCurSize[1], 5));
                routeGrow(splitRoute.reverse(), ttrCurGridSize);
                let ttrAreas = areaSplitByRoute(ttrCurGridSize, splitRoute)[0];
                let ttrCurSplits = [];
                for (const area of ttrAreas) {
                    let partPxs = pixeler.create(ttrCurSize[0], ttrCurSize[1]);
                    for (const b of area) {
                        let [bx, by] = getPos(b, ttrCurSize[0]);
                        if (ttrCurPxs[bx][by]) partPxs[bx][by] = true;
                    }
                    let ttrIsoParts = pixeler.isolate(partPxs);
                    for (const part of ttrIsoParts) {
                        ttrCurSplits.push(pixeler.minized(part));
                    }
                }
                ttrSplits.splice(maxCountIndex, 1, ...ttrCurSplits);
            }
            
            if (avlAreas[ttrArea].length >= ttrSplits.length) {
                for (const split of ttrSplits) {
                    let ttrAt = randElem(avlAreas[ttrArea]);
                    if (ttrRotateEnabled && Math.random() < 0.25) {
                        elems.pzlTetris.push([ttrAt, pixeler.rotate(split, randint(0, 3) ), 1]);
                    } else {
                        elems.pzlTetris.push([ttrAt, split, 0]);
                    }
                    removeFrom(avlAreas[ttrArea], ttrAt);
                }
                // if (ttrClearPxs) {
                //     let ttrClearAt = randElem(avlAreas[ttrArea]);
                //     elems.pzlTetris.push([ttrClearAt, ttrClearPxs, 2]);
                //     removeFrom(avlAreas[ttrArea], ttrClearAt);
                // }
            }
        }
        // pzlRemove
        if (option("remove").checked) {
            // TOFIX: MUST INCORRECT TO ADD.
            let removeArea = randElem(areaIndexList);
            if (avlAreas[removeArea].length >= 2) {
                let removeElem;
                do {
                    removeElem = randElem(avlRulesName).slice(4);
                } while (removeElem == "remove");
                let [removeAt, removedAt] = randElems(avlAreas[removeArea], 2);
                let newValue;
                switch (removeElem) {
                    case "point":
                        let avlPoints = pointsOfArea(areas[removeArea], w, h).filter(n => !extRoute.includes(n));
                        if (avlPoints.length > 0) {
                            elems.pzlPoint.push(randElem(avlPoints));
                            elems.pzlRemove.push(removeAt);
                        }
                        break;
                    case "color-split":
                        if (areaColor[removeArea]) {
                            newValue = (areaColor[removeArea] + randint(1, 2)) % 3;
                            elems.pzlColorSplit.push([removedAt, newValue]);
                            elems.pzlRemove.push(removeAt);
                        }
                        break;
                    case "teamer":
                        newValue = randint(0, 2);
                        elems.pzlTeam.push([removedAt, newValue]);
                        elems.pzlRemove.push(removeAt);
                        break;
                    case "pass":
                        newValue = 1;
                        while (newValue == routePass[removedAt]) newValue = randint(1, 3);
                        elems.pzlPass.push([removedAt, newValue]);
                        elems.pzlRemove.push(removeAt);
                        break;
                    case "tetris":
                    case "tetris-rotate":
                    case "tetris-clear":
                        newValue = pixeler.create(randint(1, 2), randint(1, 2));
                        newValue[0][0] = true;
                        pixeler.forEach(newValue, (x, y) => {
                            if (Math.random() < 0.32) newValue[x][y] = true;
                        });
                        newValue = pixeler.minized(pixeler.isolate(newValue)[0]);
                        elems.pzlTetris.push([removedAt, newValue, 0]);
                        elems.pzlRemove.push(removeAt);
                        break;
                    case "remove":
                        // Good. But i dont like it. Maybe later.
                        break;
                    default:
                        break;
                }
            }
        }
    
        // console.log("elems of pzl: %o", elems);
        return elems;
    }
    checkAns(elems) {
        const {areas, areaOf, route, extRoute} = this;
        const [w, h] = [...this.size];

        // pzlRemove. It stops normal answer checking.
        if (elems.pzlRemove.length > 0) {
            for (let i = 0; i < elems.pzlRemove.length; i++) {
                let removedArea = areaOf[elems.pzlRemove[i]];
                let editedElems = deepCopy(elems);
                editedElems.pzlRemove.splice(i, 1);
                if (this.checkAns(editedElems)) return FAILURE;

                let elemsToRemove = [];
                for (const pzlName in editedElems) {
                    if (pzlName != "pzlPoint") {
                        for (const d of editedElems[pzlName]) {
                            if (areaOf[d[0]] == removedArea) {
                                elemsToRemove.push([pzlName, d]);
                            }
                        }
                    }
                }
                pointsOfArea(areas[removedArea], w, h).filter(n => !extRoute.includes(n)).forEach(n => {
                    if (editedElems.pzlPoint.includes(n)) elemsToRemove.push(["pzlPoint", n]);
                });
                for (const elem of elemsToRemove) {
                    const pzlName = elem[0];
                    const d = elem[1];
                    removeFrom(editedElems[pzlName], d);
                    if (this.checkAns(editedElems)) return SUCCESS;
                    editedElems[pzlName].push(d);
                }
                return FAILURE;
            }
        }

        // pzlPoint
        for (let i = 0; i < route.length-1; i++) extRoute.push(indexBtw(route[i], route[i+1], w, h));
        for (const n of elems.pzlPoint) {
            if (!extRoute.includes(n)) {
                return FAILURE;
            }
        }

        // pzlColorSplit
        let coloredElems = [].concat(elems.pzlColorSplit, elems.pzlTeam);
        let areaColors = arrayFilled(areas.length, [0, 0, 0]); // max 3 colors(0, 1, 2) in total
        for (const d of coloredElems) areaColors[areaOf[d[0]]][d[1]] += 1;
        let areasToCheck = [];
        for (const d of elems.pzlColorSplit) {
            let area = areaOf[d[0]];
            let color = d[1];
            if (!areasToCheck.includes(area)) {
                areasToCheck.push(area);
                // if (areaColors[area][d[1]] != areaColors[area].reduce( (pre, cur) => (pre + cur), 0)) {
                if (areaColors[area].some( (value, index) => (index != color && value > 0) )) {
                    // if has other colors, then
                    return FAILURE;
                }
            }
        }
        // pzlTeam
        areasToCheck = [];
        for (const d of elems.pzlTeam) {
            let area = areaOf[d[0]];
            if (!areasToCheck.includes(area)) {
                areasToCheck.push(area);
                if (areaColors[area].some( (value) => (value != 0 && value != 2) )) {
                    return FAILURE;
                }
            }
        }
        // pzlPass
        for (const d of elems.pzlPass) {
            if (this.routePass[d[0]] != d[1]) {
                return FAILURE;
            }
        }
        // pzlTetris
        let ttrSorted = elems.pzlTetris.filter((ttr) => ttr[2] != 2).sort((ttrA, ttrB) => pixeler.count(ttrB[1]) - pixeler.count(ttrA[1]));
        let ttrClearSorted = elems.pzlTetris.filter((ttr) => ttr[2] == 2).sort((ttrA, ttrB) => pixeler.count(ttrB[1]) - pixeler.count(ttrA[1]));
        let ttrOfAreas = arrayFilled(areas.length, []);
        let rotateables = arrayFilled(areas.length, []);
        let ttrClearOfAreas = arrayFilled(areas.length, []);
        for (const d of ttrSorted) {
            let area = areaOf[d[0]];
            ttrOfAreas[area].push(d[1]);
            if (d[2] == 1) {
                let indexCur = ttrOfAreas[area].length-1;
                rotateables[area].push(indexCur);
            }
        }
        for (const d of ttrClearSorted) {
            let area = areaOf[d[0]];
            ttrClearOfAreas[area].push(d[1]);
        }
        for (let a = 0; a < areas.length; a++) {
            let partsOfArea = ttrOfAreas[a];
            let rosOfArea = rotateables[a];
            if (partsOfArea.length == 0) continue;
            
            let ttrArea = pixeler.create(w-1, h-1);
            for (const b of areas[a]) {
                let p = getPos(b, w-1);
                ttrArea[p[0]][p[1]] = true;
            }
            ttrArea = pixeler.minized(ttrArea);
            let ttrAreaSize = pixeler.sizeOf(ttrArea);
            let ttrAreaCount = pixeler.count(ttrArea);
            let partsCount = partsOfArea.reduce((pre, cur) => (pre+pixeler.count(cur)), 0);
            if (partsCount != ttrAreaCount) return FAILURE;

            if (rosOfArea.length == 0) {
                if (!tetrisCanCover(ttrArea, partsOfArea)) return FAILURE;
            } else {
                let rotateState = {};
                rosOfArea.forEach((ttrIndex) => rotateState[ttrIndex] = 0);
                let last = rosOfArea.slice(-1)[0];
                while (rotateState[last] < 4) {
                    if (tetrisCanCover(ttrArea, partsOfArea)) break;

                    // simulate multi-FOR structure
                    rotateState[rosOfArea[0]]++;
                    partsOfArea[rosOfArea[0]] = pixeler.rotate90(partsOfArea[rosOfArea[0]]);
                    for (let i = 0; i < rosOfArea.length-1; i++) {
                        if (rotateState[rosOfArea[i]] == 4) {
                            rotateState[rosOfArea[i]] = 0;
                            rotateState[rosOfArea[i+1]]++;
                            partsOfArea[rosOfArea[i+1]] = pixeler.rotate90(partsOfArea[rosOfArea[i+1]]);
                        }
                    }
                }
                if (rotateState[last] == 4) return FAILURE;
            }
        }

        return SUCCESS;
    }
}

class Puzzle {
    size;   // grid[w, h]
    elems;  // {}
    theme;
    compPnlSize;
    compStep;
    compSize;
    compWidth;
    compOrig;
    compEndPos;
    compEndOffset;
    constructor(size, elems, color) {
        this.size = size;
        this.elems = elems;
        this.theme = themes[color];
    }
    resize(panel) {
        this.compPnlSize = panel.clientWidth; // = panel.clientHeight
        this.compStep = Math.floor(Math.min(this.compPnlSize / (this.size[0]-1), this.compPnlSize / (this.size[1]-1)) * 0.8);
        this.compSize = [(this.size[0]-1) * this.compStep, (this.size[1]-1) * this.compStep];
        this.compWidth = Math.floor(Math.min(this.compStep * 0.25, this.compPnlSize * 0.033));
        this.compOrig = [Math.ceil((this.compPnlSize - this.compSize[0]) / 2), Math.ceil((this.compPnlSize - this.compSize[1]) / 2)];
        let endPos = getPos(this.elems.route[this.elems.route.length-1], this.size[0]);
        this.compEndPos = [endPos[0]*this.compStep, endPos[1]*this.compStep];
        this.compEndOffset = Math.min(this.compPnlSize*0.041, (this.compStep-this.compWidth)*0.82);
        if (endPos[0] == 0) {
            this.compEndPos[0] -= this.compEndOffset;
        } else if (endPos[0] == this.size[0]-1) {
            this.compEndPos[0] += this.compEndOffset;
        } else if (endPos[1] == 0) {
            this.compEndPos[1] -= this.compEndOffset;
        } else if (endPos[1] == this.size[1]-1) {
            this.compEndPos[1] += this.compEndOffset;
        }
    }
    check(route) {
        if (arrayEq(route, this.elems.route)) return SUCCESS;
        let checker = new PuzzleManager(this.size, route);
        return checker.checkAns(this.elems);
    }
    drawPuzzle(ctx) {
        let beginPos = getPos(this.elems.route[0], this.size[0]);
        let endPos = getPos(this.elems.route[this.elems.route.length-1], this.size[0]);

        let layerBg = document.querySelector(".canvas-layers .layer-bg");
        layerBg.style["background-color"] = this.theme.bgInner;
        layerBg.style["border-color"] = this.theme.bg;
        layerBg.style["border-width"] = `${(this.compPnlSize - this.compSize[1])/2}px ${(this.compPnlSize - this.compSize[0])/2}px`;

        ctx.save();
        ctx.clearRect(0, 0, this.compPnlSize, this.compPnlSize);
        ctx.translate(this.compOrig[0], this.compOrig[1]);
        ctx.strokeStyle = this.theme.lnBg;
        ctx.lineWidth = this.compWidth;
        ctx.lineCap = "round";
        
        // grid
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < this.size[0]; i++) {
            ctx.moveTo(0, 0);
            ctx.lineTo(0, this.compSize[1]);
            ctx.translate(this.compStep, 0);
        }
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath()
        for (let i = 0; i < this.size[1]; i++) {
            ctx.moveTo(0, 0);
            ctx.lineTo(this.compSize[0], 0);
            ctx.translate(0, this.compStep);
        }
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(beginPos[0] * this.compStep, beginPos[1] * this.compStep, this.compWidth*1.4, 0, 6.29);
        ctx.fill();
        ctx.beginPath();
        ctx.translate(endPos[0] * this.compStep, endPos[1] * this.compStep);
        if (endPos[0] == 0 || endPos[0] == this.size[0] - 1) {
            ctx.moveTo(-this.compEndOffset, 0);
            ctx.lineTo(this.compEndOffset, 0);
        } else {
            ctx.moveTo(0, -this.compEndOffset);
            ctx.lineTo(0, this.compEndOffset);
        }
        ctx.stroke();
        ctx.restore();

        // pzlCut
        this.elems.pzlCut.forEach(n => {
            let p = getExtPos(n, this.size[0], this.size[1]);
            ctx.clearRect((p[0]-0.15)*this.compStep, (p[1]-0.15)*this.compStep, 0.3*this.compStep, 0.3*this.compStep);
        })
        // pzlPoint
        ctx.lineWidth = 0;
        ctx.fillStyle = this.theme.point;
        this.elems.pzlPoint.forEach(n => {
            let p = getExtPos(n, this.size[0], this.size[1]);
            drawGeo.drawHexagon(ctx, p[0]*this.compStep, p[1]*this.compStep, this.compWidth*0.5);
        });

        ctx.save();
        ctx.translate(this.compStep * 0.5, this.compStep * 0.5);
        // pzlColorSplit
        let elemSize = Math.min(this.compPnlSize*0.05, (this.compStep-this.compWidth)*0.8);
        this.elems.pzlColorSplit.forEach(d => {
            ctx.fillStyle = this.elems.pzlTeam.length > 0 ? this.theme.colorSplit[4-d[1]] : this.theme.colorSplit[d[1]];
            let p = getPos(d[0], this.size[0] - 1);
            drawGeo.drawRoundRect(ctx, p[0]*this.compStep, p[1]*this.compStep, elemSize);
        });
        // pzlTeam
        elemSize = Math.min(this.compPnlSize*0.0417, (this.compStep-this.compWidth)*0.67);
        this.elems.pzlTeam.forEach(d => {
            ctx.fillStyle = this.theme.colorSplit[4-d[1]];
            let p = getPos(d[0], this.size[0] - 1);
            drawGeo.draw8angle(ctx, p[0]*this.compStep, p[1]*this.compStep, elemSize);
        });
        // pzlPass
        ctx.fillStyle = this.theme.pass;
        elemSize = Math.min(this.compStep - this.compWidth, this.compPnlSize*0.3);
        this.elems.pzlPass.forEach(d => {
            let p = getPos(d[0], this.size[0] - 1);
            let step = 0.333 * elemSize;
            let r = 0.164 * elemSize;
            let x = p[0]*this.compStep - (d[1]-1)*step*0.5;
            let y = p[1]*this.compStep;
            for (let i = 0; i < d[1]; i++) {
                // many triangles
                drawGeo.drawTriangle(ctx, x+i*step, y, r);
            }
        });
        // pzlTetris
        ctx.fillStyle = this.theme.tetris;
        ctx.strokeStyle = this.theme.tetrisClear;
        ctx.lineWidth = 4;
        let maxHeight = this.elems.pzlTetris.reduce((pre, cur) => {
            let [xh, yh] = pixeler.sizeOf(cur[1]);
            return Math.max(pre, xh, yh);
        }, 0);
        const step = Math.min(Math.min(this.compStep - this.compWidth - 20, this.compPnlSize*0.267) / maxHeight, 20);
        const ostStroke = this.compPnlSize * 0.0041;
        const ostFill = this.compPnlSize * 0.0016;
        this.elems.pzlTetris.forEach(d => {
            let p = getPos(d[0], this.size[0] - 1);
            let [xh, yh] = pixeler.sizeOf(d[1]);
            let ox = -xh*step*0.5;
            let oy = -yh*step*0.5;
            ctx.save();
            ctx.translate(p[0]*this.compStep, p[1]*this.compStep);
            if (d[2] == 1) ctx.rotate(-0.4);
            pixeler.forEach(d[1], (x, y) => {
                if (d[1][x][y]) {
                    if (d[2] == 2) {
                        ctx.strokeRect(ox+x*step+ostStroke, oy+y*step+ostStroke, step-ostStroke*2, step-ostStroke*2);
                    } else {
                        ctx.fillRect(ox+x*step+ostFill, oy+y*step+ostFill, step-ostFill*2, step-ostFill*2);
                    }
                }
            });
            ctx.restore();
        })
        // pzlRemove
        elemSize = Math.min(this.compPnlSize*0.032, (this.compStep-this.compWidth)*0.35);
        ctx.strokeStyle = this.theme.remove;
        ctx.lineCap = "butt";
        this.elems.pzlRemove.forEach(d => {
            let p = getPos(d, this.size[0] - 1);
            drawGeo.drawClover(ctx, p[0]*this.compStep, p[1]*this.compStep, elemSize);
        });

        ctx.restore();
        ctx.restore();
    }
    drawLines(ctx) {
        ctx.clearRect(0, 0, this.compPnlSize, this.compPnlSize);
        if (routeCurPos.length == 0) return;

        ctx.save();
        let colorCur;
        if (!sliding && puzzleState != SUCCESS) {
            ctx.globalAlpha = (120-frame)/120;
            colorCur = (puzzleState == FAILURE) ? "#000" : this.theme.ln;
        }
        ctx.strokeStyle = ctx.fillStyle = colorCur || this.theme.ln;
        ctx.lineWidth = this.compWidth;
        ctx.lineCap = ctx.lineJoin = "round";

        ctx.translate(this.compOrig[0], this.compOrig[1]);
        ctx.beginPath();
        routeCurPos.forEach(pos => ctx.lineTo(pos[0] * this.compStep, pos[1] * this.compStep));
        ctx.lineTo(touchX, touchY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(routeCurPos[0][0] * this.compStep, routeCurPos[0][1] * this.compStep, this.compWidth * 1.4, 0, 6.29);
        ctx.fill();
        ctx.beginPath();
        // ctx.arc(touchX, touchY, this.compWidth * 1.4, 0, 6.29);
        // ctx.fill();
        if (sliding) {
            if (frame < 60) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${(60-frame)/60})`;
                ctx.lineWidth = 2;
                ctx.arc(this.compEndPos[0], this.compEndPos[1], frame * 0.4, 0, 6.29);
                ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-atop";
            if (puzzleState == UNCOMPLETED) {
                ctx.fillStyle = "#fff3";
            } else { // NEARCOMPLETED
                ctx.fillStyle = `rgba(255, 255, 255, ${ease.quadBack((frame%60)/60)*0.5 + 0.1})`;
            }
            ctx.fillRect(-35, -35, this.compSize[0]+70, this.compSize[1]+70);
        }
        ctx.restore();
    }
}

export {PuzzleManager, Puzzle};
export {themes, getPos, getExtPos, getIndex};