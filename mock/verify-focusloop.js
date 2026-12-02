/* ============================================================================
 * 「页面回到前台」刷屏 + 进度两端跳 回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   日志每秒刷一条「页面回到前台，立即重新同步状态」，
 *   恢复播放次数 3 → 2 → 4 乱跳（两个计数器交错），
 *   进度在 1 分钟和 22 分钟之间来回跳。
 *
 * 【根因】
 *   `_attachVisibility()` 同时监听了 window 的 focus 事件：
 *
 *     document.addEventListener('visibilitychange', cb);
 *     window.addEventListener('focus', cb);          // ← 元凶
 *
 *   而 focus 极其嘈杂 —— 播放器内部任何元素获得焦点都会触发 window focus。
 *   更糟的是回调里的 `_forceResync` 会调用 `play()`，
 *   `play()` 又可能让播放器重新聚焦 → 再次 focus → 再次 play…
 *
 *   形成每秒一次的自我循环：
 *     页面回到前台 → 恢复播放 → 页面回到前台 → 恢复播放 …
 *   每次 play() 都打断学习通的播放器、让它重同步位置，
 *   表现就是【进度在两个位置之间来回跳】。
 *
 * 【修法】
 *   1. 不再监听 window focus，只用 visibilitychange
 *   2. `_forceResync` 加硬性节流（resyncMinGapMs，默认 3 秒），
 *      不管谁触发都不可能成环
 *   3. 启动时打印最终选中的播放器（便于以后定位）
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
function makeVideo() {
    const handlers = {};
    const v = {
        tagName: 'VIDEO', id: 'vjs_video_3', duration: 2678,
        currentTime: 1320, paused: false, ended: false,
        readyState: 4, playbackRate: 1, playCalls: 0,
        play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
        pause() { this.paused = true; },
        load() { },
        addEventListener(t, fn) { (handlers[t] = handlers[t] || []).push(fn); },
        removeEventListener(t, fn) {
            if (handlers[t]) handlers[t] = handlers[t].filter(f => f !== fn);
        },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 900, height: 506, right: 900, bottom: 506 };
        },
        scrollIntoView() { },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
        _fire(type) { (handlers[type] || []).forEach(fn => { try { fn(); } catch (e) { } }); },
    };
    return v;
}

function load() {
    const gmStore = {};
    const video = makeVideo();
    const docListeners = {};
    const winListeners = {};

    const mkEl = (tag) => ({
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [],
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        get innerHTML() { return ''; },
        set innerHTML(v) { },
        textContent: '', value: '', disabled: false,
        querySelector() { return null; },
        querySelectorAll() { return []; },
        appendChild(c) { return c; },
        removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
    });

    const body = mkEl('body'), head = mkEl('head');

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat, isFinite,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: {
            readyState: 'complete', hidden: false, head, body,
            createElement: mkEl,
            querySelector(sel) {
                if (typeof sel === 'string' && sel.includes('video')) return video;
                return null;
            },
            querySelectorAll(sel) {
                if (sel === 'video') return [video];
                if (sel === '*' || sel === 'iframe') return [];
                return [];
            },
            addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); },
            removeEventListener(t, fn) {
                if (docListeners[t]) docListeners[t] = docListeners[t].filter(f => f !== fn);
            },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mycourse/studentstudy?x=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener(t, fn) { (winListeners[t] = winListeners[t] || []).push(fn); },
        removeEventListener(t, fn) {
            if (winListeners[t]) winListeners[t] = winListeners[t].filter(f => f !== fn);
        },
        postMessage() { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;

    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;

    return { CX, video, docListeners, winListeners };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「页面回到前台」刷屏 / 进度两端跳 回归验证\n' + '='.repeat(60));

    /* ---------- 1. 不再监听 window focus ---------- */
    console.log('\n1. ★ 不再监听 window 的 focus 事件');

    {
        const { CX, winListeners } = load();
        CX.VideoModule.video = makeVideo();
        CX.VideoModule._stopVisibilityProbe = true;
        CX.VideoModule._attachVisibility();

        const focusCount = (winListeners['focus'] || []).length;
        check('★ window 上没有绑定 focus 监听', focusCount === 0,
            `实际 ${focusCount} 个`);

        const visCount = (await (async () => {
            const { docListeners } = load();
            return 0;
        })()) || 0;
        // 单独验证 document 上确实绑了 visibilitychange
        const env2 = load();
        env2.CX.VideoModule.video = makeVideo();
        env2.CX.VideoModule._attachVisibility();
        check('★ document 上绑定了 visibilitychange',
            (env2.docListeners['visibilitychange'] || []).length >= 1,
            String((env2.docListeners['visibilitychange'] || []).length));
    }

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 源码里没有 window.addEventListener(\'focus\'',
            !/window\.addEventListener\('focus'/.test(codeOnly),
            '仍有绑定');
    }

    /* ---------- 2. _forceResync 节流 ---------- */
    console.log('\n2. ★ _forceResync 有硬性节流，不可能成环');

    {
        const { CX, video } = load();
        const VM = CX.VideoModule;
        VM.video = video;
        VM._stopped = false;
        VM._lastResyncAt = 0;
        video.paused = true;
        video.playCalls = 0;

        check('配置里有 resyncMinGapMs',
            typeof CX.CFG.human.resyncMinGapMs === 'number',
            String(CX.CFG.human.resyncMinGapMs));

        // 模拟被疯狂触发 20 次（focus 风暴那种）
        for (let i = 0; i < 20; i++) {
            VM._forceResync('测试');
            await sleep(5);
        }
        await sleep(60);

        check('★ 连续触发 20 次，实际只同步了 1 次',
            video.playCalls <= 1, `play 被调用 ${video.playCalls} 次`);
    }

    {
        // 间隔够了应该能再次同步
        const { CX, video } = load();
        const VM = CX.VideoModule;
        VM.video = video;
        VM._stopped = false;
        CX.CFG.human.resyncMinGapMs = 30;   // 测试里缩短
        CX.CFG.human.resumeDelayMs = 1;     // 恢复延迟也缩短
        VM._lastResyncAt = 0;
        video.paused = true;
        video.playCalls = 0;

        VM._forceResync('第一次');
        await sleep(150);
        video.paused = true;
        VM._forceResync('第二次');
        await sleep(150);

        check('★ 间隔足够时可以再次同步',
            video.playCalls >= 2, `play 被调用 ${video.playCalls} 次`);
    }

    /* ---------- 3. 启动时打印选中的播放器 ---------- */
    console.log('\n3. 启动时会打印最终选中的播放器（便于定位）');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 有「监控播放器」诊断日志',
            codeOnly.includes('监控播放器'));
        check('诊断里包含尺寸/位置/暂停状态',
            codeOnly.includes('当前位置')
            && codeOnly.includes('已暂停'));
    }

    /* ---------- 4. 状态字段 ---------- */
    console.log('\n4. 新增状态字段齐全');

    {
        const { CX } = load();
        check('★ 有 _lastResyncAt', '_lastResyncAt' in CX.VideoModule,
            String(CX.VideoModule._lastResyncAt));
        check('有 _gaveUpLogged', '_gaveUpLogged' in CX.VideoModule,
            String(CX.VideoModule._gaveUpLogged));
    }

    /* ---------- 5. 节流不影响正常恢复 ---------- */
    console.log('\n5. 节流不会挡住正常的恢复播放');

    {
        const { CX, video } = load();
        const VM = CX.VideoModule;
        VM.video = video;
        VM._stopped = false;
        VM._resumeAttempts = 0;
        VM._resumeWindow = [];
        VM._lastResyncAt = 0;
        CX.CFG.human.resumeDelayMs = 1;
        video.paused = true;
        video.playCalls = 0;

        VM._scheduleResume('pause 事件');
        await sleep(60);

        check('★ 正常 pause 后仍会恢复播放', video.playCalls >= 1,
            String(video.playCalls));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「页面回到前台」刷屏 回归验证全部通过 ✓');
    process.exit(0);
})();
