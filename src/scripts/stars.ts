// 让星空保持接近原有的点线密度。超大视口由 CSS 等比铺开背景，正文仍按设备分辨率绘制。
const pixelBudget = 1920 * 1080;
const radius = 100;
const interval = 1000 / 30;

function star(width: number, height: number) {
    return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2 + 0.5,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
        opacity: Math.random() * 0.3 + 0.1,
    };
}
type Star = ReturnType<typeof star>;

export function mountStars(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, reduced: MediaQueryList) {
    let stars: Star[] = [];
    let cells: Star[][] = [];
    let columns = 0;
    let frame: number | undefined;
    let previous = 0;
    let next = 0;
    let needsResize = true;
    let active = true;
    let still = reduced.matches;

    function resize() {
        const scale = Math.min(1, Math.sqrt(pixelBudget / (innerWidth * innerHeight)));
        const width = Math.max(1, Math.floor(innerWidth * scale));
        const height = Math.max(1, Math.floor(innerHeight * scale));
        for (const point of stars) {
            point.x *= width / canvas.width;
            point.y *= height / canvas.height;
        }
        canvas.width = width;
        canvas.height = height;
        const count = Math.ceil(width * height / 9000);
        stars.length = Math.min(count, stars.length);
        while (stars.length < count) stars.push(star(width, height));

        // 四周各留一个空格，边缘粒子也可直接遍历九宫格。
        columns = Math.ceil(width / radius) + 2;
        const rows = Math.ceil(height / radius) + 2;
        cells = Array.from({ length: columns * rows }, () => []);
        ctx.fillStyle = ctx.strokeStyle = '#fff';
        ctx.lineWidth = 0.5;
        needsResize = false;
    }

    function draw(seconds: number) {
        const { width, height } = canvas;
        ctx.clearRect(0, 0, width, height);
        for (const cell of cells) cell.length = 0;

        for (const point of stars) {
            point.x += point.vx * seconds;
            point.y += point.vy * seconds;
            if (point.x < 0 || point.x >= width) point.vx *= -1;
            if (point.y < 0 || point.y >= height) point.vy *= -1;
            const x = point.x = Math.max(0, Math.min(width - 0.001, point.x));
            const y = point.y = Math.max(0, Math.min(height - 0.001, point.y));

            ctx.globalAlpha = point.opacity;
            ctx.beginPath();
            ctx.arc(x, y, point.size, 0, Math.PI * 2);
            ctx.fill();

            // 只查询已经入格的点，避免自身连线和重复计算。
            const cell = (Math.floor(y / radius) + 1) * columns + Math.floor(x / radius) + 1;
            for (let row = cell - columns; row <= cell + columns; row += columns) {
                for (let index = row - 1; index <= row + 1; index++) {
                    for (const other of cells[index]) {
                        const dx = x - other.x;
                        const dy = y - other.y;
                        const squared = dx * dx + dy * dy;
                        if (squared >= radius * radius) continue;
                        ctx.globalAlpha = 0.1 * (1 - Math.sqrt(squared) / radius);
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(other.x, other.y);
                        ctx.stroke();
                    }
                }
            }
            cells[cell].push(point);
        }
    }

    function tick(now: number) {
        frame = undefined;
        if (document.hidden || !active) return;
        if (needsResize || now >= next - 1) {
            if (needsResize) resize();
            draw(previous ? Math.min(now - previous, 100) / 1000 : 0);
            previous = now;
            next = now - next >= interval ? now + interval : next + interval;
        }
        if (!still) frame = requestAnimationFrame(tick);
    }

    function refresh() {
        if (frame !== undefined) cancelAnimationFrame(frame);
        frame = undefined;
        previous = next = 0;
        if (active && !document.hidden) frame = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', () => {
        if (needsResize) return;
        needsResize = true;
        refresh();
    });
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', event => {
        still = event.matches;
        refresh();
    });
    window.addEventListener('pagehide', () => { active = false; refresh(); });
    window.addEventListener('pageshow', () => { active = true; refresh(); });
    refresh();
}
