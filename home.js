const $ = (q) => document.querySelector(q),
    $$ = (q) => [...document.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const out = 'cubic-bezier(.16,1,.3,1)';
let paused = false;

// Fires play() once when el reaches the middle of the screen. arm() sets the start state, so no-JS and reduced motion keep the finished picture.
const once = (el, arm, play) => {
    if (still) return;
    arm();
    new IntersectionObserver(
        (e, o) => {
            if (e.some((x) => x.isIntersecting)) {
                o.disconnect();
                play();
            }
        },
        { rootMargin: '-28% 0px -28%' },
    ).observe(el);
};
// Ambient loops only run while visible and not paused.
const loops = [];
const loop = (el, start, stop) => {
    const l = {
        on: false,
        vis: false,
        sync() {
            const go = l.vis && !paused && !document.hidden;
            if (go !== l.on) {
                l.on = go;
                go ? start() : stop();
            }
        },
    };
    loops.push(l);
    new IntersectionObserver((e) => {
        l.vis = e.at(-1).isIntersecting;
        l.sync();
    }).observe(el);
};
const syncAll = () => loops.forEach((l) => l.sync());
document.addEventListener('visibilitychange', syncAll);
const tween = (ms, step, done) => {
    if (paused) {
        step(1);
        done?.();
        return;
    }
    const t0 = performance.now();
    const f = (t) => {
        const p = paused ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
        step(p);
        p < 1 ? requestAnimationFrame(f) : done?.();
    };
    requestAnimationFrame(f);
};
const cover = (g, img, w, h, px = 0.5, py = 0.5) => {
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight),
        iw = img.naturalWidth * k,
        ih = img.naturalHeight * k;
    g.drawImage(img, (w - iw) * px, (h - ih) * py, iw, ih);
};

// Screenshots replay themselves: patches in the screenshot's own pixels hide each part until its turn.
const replay = (id, W, H, parts) => {
    const fig = $(id);
    let els;
    const add = ([x, y, w, h, c]) => {
        const i = document.createElement('i');
        i.style.cssText = `left:${(x / W) * 100}%;top:${(y / H) * 100}%;width:${(w / W) * 100}%;height:${(h / H) * 100}%;background:${c}`;
        fig.append(i);
        return i;
    };
    once(
        fig,
        () => (els = parts.map((p) => add(p.r))),
        () =>
            parts.forEach((p, n) => {
                if (paused) return els[n].remove();
                els[n].animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], {
                    delay: p.at,
                    duration: p.ms || 1,
                    easing: p.n ? `steps(${p.n})` : 'linear',
                    fill: 'both',
                }).onfinish = () => els[n].remove();
            }),
    );
};
const editorBg = '#191612',
    panelBg = '#1a1713';
replay('#f-java', 960, 528, [
    { r: [69, 223, 164, 17, editorBg], at: 200, ms: 330, n: 25 },
    { r: [69, 241, 284, 16, editorBg], at: 530, ms: 560, n: 44 },
    { r: [69, 258, 296, 16, editorBg], at: 1090, ms: 580, n: 45 },
    { r: [69, 275, 40, 16, editorBg], at: 1690, ms: 60, n: 2 },
    { r: [69, 292, 14, 16, editorBg], at: 1770 },
    { r: [545, 181, 210, 60, panelBg], at: 4000 },
    { r: [551, 250, 211, 7, '#211e1a'], at: 2150, ms: 1760 },
    { r: [868, 289, 48, 15, panelBg], at: 3830 },
    { r: [868, 311, 48, 15, panelBg], at: 3910 },
    { r: [882, 405, 42, 18, '#211e1a'], at: 4050 },
    { r: [543, 440, 110, 20, editorBg], at: 4000 },
]);
once(
    $('#f-java'),
    () => {},
    () => {
        if (paused) return;
        const b = document.createElement('i');
        b.style.cssText = `left:${472 / 9.6}%;top:${179 / 5.28}%;width:${43 / 9.6}%;height:${28 / 5.28}%;border-radius:.4rem;background:#ffd9a8;opacity:0`;
        $('#f-java').append(b);
        b.animate([{ opacity: 0 }, { opacity: 0.75 }, { opacity: 0 }], {
            delay: 1950,
            duration: 260,
        }).onfinish = () => b.remove();
    },
);
const terminalBg = '#1e1e1e';
replay('#f-frc', 1500, 804, [
    { r: [350, 501, 280, 17, terminalBg], at: 300, ms: 1100, n: 47 },
    { r: [308, 518, 165, 16, terminalBg], at: 1500 },
    { r: [308, 547, 185, 16, terminalBg], at: 1900 },
    { r: [308, 563, 70, 16, terminalBg], at: 2500 },
    { r: [308, 592, 150, 16, terminalBg], at: 2850 },
    { r: [308, 608, 60, 18, terminalBg], at: 2950 },
]);
const pageBg = '#f5f9f3';
replay('#f-yt', 560, 560, [
    ...[140, 168, 196, 224].map((y, n) => ({ r: [47, y - 11, 140, 22, pageBg], at: 300 + n * 550, ms: 200 })),
    { r: [44, 248, 458, 94, pageBg], at: 2650, ms: 350 },
]);

// Pixel resolve: big blocks sharpen into the retroview picture.
const resolve = (view, px, py, after) => {
    const img = view.querySelector('img'),
        cv = view.querySelector('.px'),
        g = cv.getContext('2d'),
        steps = [56, 40, 28, 18, 11, 6, 3];
    let last = -1;
    const draw = (n) => {
        if (n === last) return;
        last = n;
        const s = steps[n];
        cv.width = Math.ceil(cv.clientWidth / s);
        cv.height = Math.ceil(cv.clientHeight / s);
        cover(g, img, cv.width, cv.height, px, py);
    };
    return {
        arm: () => img.decode().then(() => last < 0 && draw(0)),
        play: () =>
            img.decode().then(() => {
                draw(0);
                tween(
                    950,
                    (p) => draw(Math.min(steps.length - 1, Math.floor(p * steps.length))),
                    () => {
                        cv.width = 0;
                        after?.();
                    },
                );
            }),
    };
};
if (!still) {
    resolve($('#forest'), 0.6, 0.5).play();
    $('.open .cut').animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
        delay: 150,
        duration: 800,
        easing: out,
        fill: 'backwards',
    });
    const end = resolve($('#path'), 0.5, 0.4);
    once($('#path'), end.arm, end.play);
}

// Leaves blow off the birches, on a coarse grid at 12 frames a second.
{
    const cv = $('#leaves'),
        g = cv.getContext('2d'),
        tint = ['#8fae5a', '#6f9145', '#b9c77a', '#d8d48c'];
    let timer,
        L = [];
    const seed = (a) => ({
        x: Math.random() * 1.25,
        y: a ? Math.random() : -0.05,
        v: 0.0035 + Math.random() * 0.004,
        s: Math.random() * 6,
        c: tint[(Math.random() * 4) | 0],
        b: Math.random() < 0.4 ? 2 : 1,
    });
    const tick = () => {
        const w = Math.ceil(cv.clientWidth / 4),
            h = Math.ceil(cv.clientHeight / 4);
        if (cv.width !== w || cv.height !== h) {
            cv.width = w;
            cv.height = h;
        }
        g.clearRect(0, 0, w, h);
        L.forEach((l, i) => {
            l.y += l.v;
            l.s += 0.16;
            l.x -= 0.0016 + Math.sin(l.s) * 0.0016;
            if (l.y > 1.05 || l.x < -0.05) L[i] = l = seed();
            g.fillStyle = l.c;
            g.fillRect((l.x * w) | 0, (l.y * h) | 0, Math.sin(l.s * 1.7) > 0 ? l.b + 1 : l.b, l.b);
        });
    };
    if (!still)
        loop(
            $('#forest'),
            () => {
                if (!L.length) L = Array.from({ length: innerWidth < 820 ? 14 : 30 }, () => seed(1));
                timer = setInterval(tick, 83);
            },
            () => clearInterval(timer),
        );
}

// retroview scenes dissolve block by block; they advance alone until the visitor picks one.
{
    const pics = $$('#stage img'),
        btns = $$('#scenes button'),
        cv = $('#dissolve'),
        g = cv.getContext('2d');
    let run = 0,
        auto = !still,
        bar;
    const show = (i) => {
        const old = pics.findIndex((p) => p.classList.contains('on'));
        if (old === i) return;
        const me = ++run;
        btns.forEach((x, j) => x.setAttribute('aria-pressed', i === j));
        const swap = () => {
            pics[old].classList.remove('on');
            pics[i].classList.add('on');
        };
        if (still) {
            swap();
            return;
        }
        const w = (cv.width = cv.clientWidth),
            h = (cv.height = cv.clientHeight),
            b = Math.ceil(w / 36),
            nx = 36,
            ny = Math.ceil(h / b),
            cells = Array.from({ length: nx * ny }, (_, n) => n);
        for (let n = cells.length; n > 1;) {
            const m = (Math.random() * n--) | 0;
            [cells[n], cells[m]] = [cells[m], cells[n]];
        }
        const to = document.createElement('canvas');
        to.width = w;
        to.height = h;
        cover(to.getContext('2d'), pics[i], w, h);
        cover(g, pics[old], w, h);
        swap();
        let done = 0;
        tween(
            650,
            (p) => {
                if (me !== run) return;
                const n = Math.ceil(p * cells.length);
                for (; done < n; done++) {
                    const x = (cells[done] % nx) * b,
                        y = ((cells[done] / nx) | 0) * b;
                    g.clearRect(x, y, b, b);
                    g.drawImage(to, x, y, b, b, x, y, b, b);
                }
            },
            () => {
                if (me === run) cv.width = 0;
            },
        );
    };
    const advance = () => {
        const i = btns.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
        bar = btns[i]
            .querySelector('i')
            .animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 4500 });
        bar.onfinish = () => {
            show((i + 1) % btns.length);
            advance();
        };
    };
    btns.forEach((b, i) => {
        b.insertBefore(document.createElement('i'), b.lastElementChild);
        b.onclick = () => {
            auto = false;
            bar?.cancel();
            show(i);
        };
    });
    if (auto)
        loop(
            $('#stage'),
            () => {
                if (auto) bar ? bar.play() : advance();
            },
            () => auto && bar?.pause(),
        );
}

// ffmpeg.wasm: the sample clip goes from blocky to clean as the convert button fills.
{
    const fig = $('#f-ff'),
        img = fig.querySelector('img');
    let cv;
    once(
        fig,
        () => {
            cv = document.createElement('canvas');
            cv.width = 30;
            cv.height = 17;
            cv.style.cssText = `left:${654 / 12}%;top:${138 / 7.5}%;width:${450 / 12}%;height:${253 / 7.5}%;image-rendering:pixelated`;
            fig.append(cv);
            img.decode().then(() => cv.getContext('2d').drawImage(img, 654, 138, 450, 253, 0, 0, 30, 17));
        },
        () => {
            if (paused) return cv.remove();
            cv.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 0 100%)' }], {
                delay: 400,
                duration: 2400,
                easing: 'linear',
                fill: 'both',
            }).onfinish = () => cv.remove();
        },
    );
    replay('#f-ff', 1200, 750, [{ r: [654, 404, 143, 34, 'rgb(255 255 255/.45)'], at: 400, ms: 2400 }]);
}
once(
    $('.prow'),
    () => {},
    () =>
        paused ||
        $('.prow').animate(
            [0, -4, 3.2, -2.4, 1.6, -0.8, 0].map((d) => ({ transform: `rotate(${d}deg)` })),
            { duration: 4200, easing: 'ease-in-out' },
        ),
);

// EV3: the install command types itself.
{
    const pre = $('#apt'),
        text = pre.textContent;
    let ch;
    once(
        pre,
        () => {
            pre.setAttribute('role', 'img');
            pre.setAttribute('aria-label', text);
            pre.replaceChildren(
                ...text.split(/(?<= )/).map((w) => {
                    const s = document.createElement('span');
                    s.append(
                        ...[...w].map((c) => {
                            const e = document.createElement('span');
                            e.textContent = c;
                            e.style.visibility = 'hidden';
                            return e;
                        }),
                    );
                    return s;
                }),
            );
            ch = [...pre.querySelectorAll('span>span')];
        },
        () => {
            let n = 0;
            tween(
                1500,
                (p) => {
                    for (const k = Math.round(p * ch.length); n < k; n++) ch[n].style.visibility = '';
                },
                () => {
                    pre.removeAttribute('role');
                    pre.removeAttribute('aria-label');
                    pre.textContent = text;
                },
            );
        },
    );
}

// Spectrum: a robot drives the route drawn on the strategy board.
{
    const path = $('#route'),
        bot = $('#bot'),
        len = path.getTotalLength(),
        map = $('.spec .map');
    let follow = true;
    ['pointerdown', 'wheel', 'keydown'].forEach((t) =>
        map.addEventListener(t, () => (follow = false), { passive: true }),
    );
    const at = (p) => {
        const d = p * len,
            a = path.getPointAtLength(Math.max(0, d - 3)),
            b = path.getPointAtLength(Math.min(len, d + 3));
        path.style.strokeDasharray = `${d} ${len + 20}`;
        const c = path.getPointAtLength(d);
        if (follow) map.scrollLeft = (c.x / 1500) * map.scrollWidth - map.clientWidth / 2;
        bot.style.transform = `translate(${c.x}px,${c.y}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`;
    };
    once(
        $('#f-field'),
        () => at(0),
        () =>
            tween(
                4600,
                (p) => at(p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2),
                () => {
                    path.style.strokeDasharray = '';
                    follow = false;
                },
            ),
    );
}

// rebuilt-fuel: the box is drawn around the ball, then the bars fill.
{
    const fig = $('#f-fuel');
    let clean, svg;
    once(
        fig,
        () => {
            clean = new Image();
            clean.className = 'clean';
            clean.alt = '';
            clean.src = 'assets/home/fuel-clean.webp';
            fig.append(clean);
            fig.insertAdjacentHTML(
                'beforeend',
                '<svg class="found" viewBox="0 0 700 700" aria-hidden="true"><rect x="40" y="2" width="628" height="602"/></svg>',
            );
            svg = fig.lastElementChild;
            svg.style.opacity = 0;
        },
        () => {
            const end = () => {
                clean.remove();
                svg.remove();
            };
            if (paused) return end();
            svg.style.opacity = '';
            const r = svg.firstElementChild;
            r.style.transformOrigin = '40px 2px';
            r.animate(
                [
                    [1.09, 1.13, -30, 40],
                    [0.55, 0.6, 150, 170],
                    [0.8, 0.7, 20, 110],
                    [0.96, 1.04, 14, -8],
                    [1, 1, 0, 0],
                ].map(([a, b, x, y]) => ({
                    transform: `translate(${x}px,${y}px) scale(${a},${b})`,
                    easing: out,
                })),
                { duration: 1700, fill: 'both' },
            ).onfinish = end;
        },
    );
}
{
    const bars = $$('.bars i');
    once(
        $('.bars'),
        () => bars.forEach((b) => (b.style.transform = 'scaleX(0)')),
        () =>
            bars.forEach((b, n) => {
                b.style.transform = '';
                paused ||
                    b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
                        delay: n * 180,
                        duration: 900,
                        easing: out,
                        fill: 'backwards',
                    });
            }),
    );
}

// Microwave-Man walks as you scroll and picks up coins; click him to jump.
{
    const tiles = new Image(),
        cv = $('#ground');
    const draw = () => {
        const w = Math.ceil(cv.clientWidth / 3);
        cv.width = w;
        cv.height = 32;
        const g = cv.getContext('2d');
        for (let x = 0; x < w; x += 16) {
            g.drawImage(tiles, 7, 6, 16, 16, x, 0, 16, 16);
            g.drawImage(tiles, 28, 6, 16, 16, x, 16, 16, 16);
        }
    };
    tiles.onload = () => {
        draw();
        addEventListener('resize', draw);
    };
    tiles.src = 'assets/home/mm-unnamed.png';
    const mm = $('#mm'),
        body = mm.firstElementChild,
        coins = $$('.coin'),
        idle = body.getAttribute('src'),
        lit = 'assets/home/mm-PlayerFrame3.png';
    let x = 0,
        face = 1,
        rest,
        busy = false;
    const walk = () => {
        busy = false;
        const r = cv.getBoundingClientRect();
        if (paused || r.top > innerHeight * 1.3 || r.bottom < -200) return;
        const p = Math.min(1, Math.max(0, (innerHeight - r.bottom) / (innerHeight * 0.7))),
            nx = Math.round((p * (cv.clientWidth - mm.offsetLeft * 2 - 90)) / 3) * 3;
        if (nx === x) return;
        face = nx > x ? 1 : -1;
        x = nx;
        mm.style.transform = `translateX(${x}px)`;
        body.style.transform = `scaleX(${face})`;
        if (body.getAttribute('src') !== lit) body.src = lit;
        clearTimeout(rest);
        rest = setTimeout(() => (body.src = idle), 180);
        coins.forEach((c) => {
            const got = mm.offsetLeft + x + 60 > c.offsetLeft;
            if (got === !!c.got) return;
            c.got = got;
            c.getAnimations().forEach((a) => a.cancel());
            c.style.opacity = got ? 0 : 1;
            if (got)
                c.animate(
                    [
                        { opacity: 1, transform: 'none' },
                        { opacity: 0, transform: 'translateY(-72px)' },
                    ],
                    { duration: 420, easing: out },
                );
        });
    };
    if (still) mm.disabled = true;
    else {
        const ask = () => {
            if (!busy) {
                busy = true;
                requestAnimationFrame(walk);
            }
        };
        addEventListener('scroll', ask, { passive: true });
        addEventListener('resize', ask);
        walk();
        mm.onclick = () => {
            if (mm.getAnimations().length) return;
            mm.animate(
                [
                    { translate: '0 0', easing: 'cubic-bezier(.2,.7,.4,1)' },
                    { translate: '0 -110px', easing: 'cubic-bezier(.6,0,.8,.3)' },
                    { translate: '0 0' },
                ],
                { duration: 620 },
            );
        };
    }
}

if (!still) {
    const b = $('#motion');
    b.hidden = false;
    b.onclick = () => {
        paused = !paused;
        b.textContent = paused ? 'Play animation' : 'Pause animation';
        if (paused)
            document.getAnimations().forEach((a) => {
                if (!a.effect?.target?.closest('.scenes')) a.finish();
            });
        syncAll();
    };
}

$('#year').textContent = new Date().getFullYear();
