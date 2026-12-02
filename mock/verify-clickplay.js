/* ============================================================================
 * 「需要手动点一下才开始播放」回归验证（v2.34.2 的修复）
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   全自动开始后，视频画面不动，必须自己手动点一下播放键才播。
 *
 * 【原因】
 *   浏览器的自动播放策略：没有【用户手势】时，即使静音，
 *   有些播放器（学习通用 video.js）也不会真正开始。
 *   仅仅 `video.play()` 会 resolve，但画面不动。
 *
 * 【修法（v2.34.2）】
 *   `play()` 之后等 1.2 秒，若仍处于暂停：
 *     1. 调 `_clickPlay()` —— 真去点 `.vjs-big-play-button`
 *        / `.vjs-play-control` / 播放遮罩（这是一次真实点击 = 用户手势）
 *     2. 再补一次 `play()`
 *
 * 另外 v2.34.2 把 `hasUnfinishedVideo()` 换成了更聪明的 `_videoBlocking()`：
 * 本章任务点已完成时【不再】以"视频没播完"为由拦截翻页
 * （学习通常把播完的视频挂在 DOM 里，以免死循环）。
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT = path.join(__dirname, '..', 'chaoxing-auto.install.user.js');
const src = fs.readFileSync(OUT, 'utf8');

let passed = 0, failed = 0;
function check(name, cond, extra) {
    if (cond) { passed++; console.log(`  ✓ ${name}`); }
    else { failed++; console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------------------
 * 桩
 * ------------------------------------------------------------------------- */
function makeVideo(opts) {
    opts = opts || {};
    const v = {
        tagName: 'VIDEO', id: opts.id || 'vjs_video_3',
        duration: opts.duration !== undefined ? opts.duration : 600,
        currentTime: opts.currentTime || 0,
        paused: opts.paused !== undefined ? opts.paused : true,
        ended: false, readyState: 4, playbackRate: 1,
        playCalls: 0, clickCalls: 0,
        // play() 是否真的能让它播起来
        playStarts: opts.playStarts !== undefined ? opts.playStarts : true,
        play() {
            this.playCalls++;
            if (this.playStarts) this.paused = false;
            return Promise.resolve();
        },
        pause() { this.paused = true; },
        load() { },
        click() { this.clickCalls++; if (this.playStarts) this.paused = false; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 900, height: 500 };
        },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
    };
    return v;
}

function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [], parentElement: null,
        textContent: opts.text || '', innerText: opts.text || '',
        value: '', disabled: false,
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        querySelector() { return null; }, querySelectorAll() { return []; },
        appendChild(c) { return c; }, removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return opts.hidden ? [] : [{}]; },
        getBoundingClientRect() {
            return opts.hidden
                ? { left: 0, top: 0, width: 0, height: 0 }
                : { left: 0, top: 0, width: 60, height: 60 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { },
        click() { (opts.onClick || (() => { }))(); },
        matches() { return false; }, contains() { return false; },
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * @param opts.videoStartsOnPlay  play() 能不能让它播起来
 * @param opts.playBtn            页面上有没有 .vjs-big-play-button
 * @param opts.taskPending        任务点是否未完成
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const video = makeVideo({
        playStarts: opts.videoStartsOnPlay !== undefined
            ? opts.videoStartsOnPlay : true,
    });

    const clickLog = [];
    const playBtn = opts.playBtn
        ? makeEl('button', { onClick: () => clickLog.push('bigplay') })
        : null;

    const bodyText = opts.bodyText || '';
    const body = makeEl('body', { text: bodyText });

    const doc = {
        readyState: 'complete', hidden: false,
        head: makeEl('head'), body,
        createElement: (t) => makeEl(t),
        contains(el) { return el === video; },
        querySelector(sel) {
            if (sel === '.vjs-big-play-button' || sel === '.vjs-play-control') {
                return playBtn;
            }
            if (typeof sel === 'string' && sel.includes('video')) return video;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return [video];
            if (sel === '*' || sel === 'iframe') return [];
            return [];
        },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        defaultView: { __native: true },
    };

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat, isFinite,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: doc,
        location: {
            href: 'https://mooc1.chaoxing.com/mycourse/studentstudy?x=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener() { }, removeEventListener() { },
        postMessage() { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;
    sandbox.parent = sandbox;

    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.human.idleChance = 0;

    return { CX, video, playBtn, clickLog, gmStore };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「需要手动点一下才播放」回归验证\n' + '='.repeat(60));

    /* ---------- 1. _clickPlay 能找到并点播放按钮 ---------- */
    console.log('\n1. ★ 能替用户点一下播放控件');

    {
        const { CX } = load({ playBtn: true });
        const VM = CX.VideoModule;
        const ok = VM._clickPlay(makeVideo());

        check('★ 返回 true', ok === true, String(ok));
    }

    {
        const { CX, playBtn, clickLog } = load({ playBtn: true });
        const VM = CX.VideoModule;
        VM._clickPlay(makeVideo());
        check('★ 点到的是那个播放按钮', clickLog.includes('bigplay'),
            clickLog.join(','));
    }

    {
        // 没有播放按钮 → 退回点视频元素本身
        const { CX, video } = load({ playBtn: false });
        const VM = CX.VideoModule;
        const ok = VM._clickPlay(video);
        check('没有播放按钮时退回点视频元素',
            ok === true && video.clickCalls >= 1,
            `ok=${ok} click=${video.clickCalls}`);
    }

    /* ---------- 2. play() 拨不动 → 自动点一下 ---------- */
    console.log('\n2. ★ 调了 play() 画面仍不动 → 自动替用户点一次');

    {
        const { CX, video, clickLog } = load({
            playBtn: true,
            videoStartsOnPlay: false,     // play() 不生效，模拟被浏览器拦截
        });
        const VM = CX.VideoModule;
        VM.running = false;
        VM._stopped = false;

        const spy = { called: 0 };
        const orig = VM._clickPlay.bind(VM);
        VM._clickPlay = (v) => { spy.called++; return orig(v); };

        await VM.run();
        await sleep(2600);   // run() 里等 1.2s + 0.8s

        check('★ 检测到"视频还没动"并调用了 _clickPlay',
            spy.called >= 1, `调用 ${spy.called} 次`);
        check('★ 确实点了播放按钮', clickLog.length >= 1,
            clickLog.join(','));
    }

    {
        // 对照组：play() 一下就播起来了 → 不该去点
        const { CX, video } = load({
            playBtn: true,
            videoStartsOnPlay: true,
        });
        const VM = CX.VideoModule;
        VM.running = false;
        VM._stopped = false;

        const spy = { called: 0 };
        const orig = VM._clickPlay.bind(VM);
        VM._clickPlay = (v) => { spy.called++; return orig(v); };

        await VM.run();
        await sleep(1600);

        check('正常播放时不会多点', spy.called === 0, `调用 ${spy.called} 次`);
    }

    /* ---------- 3. _videoBlocking 的判定 ---------- */
    console.log('\n3. ★ _videoBlocking：任务点已完成时不再拦翻页');

    {
        const { CX, video } = load({});
        const VM = CX.VideoModule;
        // 视频没播完
        video.currentTime = 100; video.duration = 600; video.paused = true;

        CX.TaskPoint.status = () => ({ known: true, pending: false, done: 1, total: 1 });
        check('★ 任务点已完成 → 不以视频为由拦截',
            VM._videoBlocking() === false, String(VM._videoBlocking()));
    }

    {
        const { CX, video } = load({});
        const VM = CX.VideoModule;
        video.currentTime = 100; video.duration = 600; video.paused = true;

        CX.TaskPoint.status = () => ({ known: true, pending: true, done: 0, total: 1 });
        check('任务点未完成 + 有没播完的视频 → 拦截',
            VM._videoBlocking() === true, String(VM._videoBlocking()));
    }

    {
        const { CX, video } = load({});
        const VM = CX.VideoModule;
        video.currentTime = 600; video.duration = 600;   // 已播完

        CX.TaskPoint.status = () => ({ known: true, pending: true, done: 0, total: 1 });
        check('视频已播完时不算拦截理由',
            VM._videoBlocking() === false, String(VM._videoBlocking()));
    }

    /* ---------- 4. 源码层面 ---------- */
    console.log('\n4. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _clickPlay', codeOnly.includes('_clickPlay(video)'));
        check('★ 点了 .vjs-big-play-button',
            codeOnly.includes('.vjs-big-play-button'));
        check('★ 有"视频还没动"的日志', codeOnly.includes('视频还没动'));
        check('★ _videoBlocking 会看任务点状态',
            /_videoBlocking[\s\S]{0,600}TaskPoint\.status\(\)/.test(codeOnly));
        check('★ 不再用旧的 hasUnfinishedVideo',
            !codeOnly.includes('hasUnfinishedVideo('));
        check('★ TaskPoint 已导出（便于测试/调试）',
            codeOnly.includes('ApiSettings, TaskPoint'));
        check('★ 翻页锁在任务点闸门之前（并发安全）',
            /this\._inFlight = true;\s*try \{\s*\/\/ ---- 守卫 3/.test(src));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「需要手动点一下才播放」回归验证全部通过 ✓');
    process.exit(0);
})();
