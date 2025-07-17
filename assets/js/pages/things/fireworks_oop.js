// 我爱OOP，但是在网页中使用如此多的对象会导致严重卡顿，我选择数组 :(

var canvas = document.getElementById("fireworks-canvas");
var w, h;
const G = 0.04;
const PI2 = Math.PI*2;
var colors = [[255,0,0],[0,255,0],[0,255,255],[255,255,0],[255,0,255],
    [255,165,0],[255,0,165],[165,255,0],[165,0,255],[0,165,255],[0,255,165]];
var ptcs = [];
var ctx;

class Particle {
    constructor(x, y, vx, vy, r, color, alpha) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.r = r;
        this.color = `rgb(${clamp(0, color[0]+random(-30, 30), 255)}, ${
            clamp(0, color[1]+random(-30, 30), 255)
            }, ${clamp(0, color[2]+random(-30, 30), 255)})`;
        this.alpha = alpha;
    }
    move() {
        this.x += this.vx;
        this.vy += G;
        this.y += this.vy;
        this.alpha -= 0.01;
        return this.alpha > 0 && 0 < this.x < w && this.y < h; // exist
    }
    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, PI2);
        ctx.fill();
        ctx.restore();
    }
}

function drawSky(ctx) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < ptcs.length; i++) {
        let inScreen = ptcs[i].move();
        if (!inScreen) {
            ptcs.splice(i--, 1);
            continue;
        }
        ptcs[i].draw(ctx);
    }
    requestAnimationFrame(() => {
        if (Math.random() < 0.015) createFirework(random(0, w), random(0,h));
        drawSky(ctx);
    });
}
function createFirework(x, y) {
    let r = random(2.5, 4);
    let num = random(50, 180);
    let color = colors[Math.floor(Math.random()*11)];
    for (let i = 0; i < num; i++) {
        let vx = random(-r, r);
        let vy = Math.sqrt(r*r-vx*vx)*random(-1, 1);
        let pr = random(1.3, 4.2);
        let alpha = random(0.6, 1.1);
        ptcs.push(new Particle(x, y, vx, vy, pr, color, alpha));
    }
}
function resizeCanvas() {   
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
}
function clamp(min, value, max) {
    return value > min ? value < max ? value : max : min;
}
function random(from=0, to=1) {
    return from + Math.random() * (to - from);
}

resizeCanvas();
if (canvas.getContext) {
    ctx = canvas.getContext("2d");
    window.addEventListener("resize", resizeCanvas);
    document.addEventListener("click", function(e) {
        createFirework(e.pageX, e.pageY);
    });
    createFirework(w/2, h/2);
    drawSky(ctx);
}

