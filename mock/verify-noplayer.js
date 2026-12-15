/* ============================================================================
 * 「不是播放器帧」安静退出（v2.43.1）
 * ----------------------------------------------------------------------------
 * 【实测现象】
 *   学习通的教学视频页里有个 subtitle-bridge.html（字幕桥接，在 mooc-res 域下）。
 *   它也会被脚本匹配到，于是走完整的视频流程：
 *     干等 20 秒 → 「未找到播放器元素」→ 弹「⚠ 未找到视频播放器」
 *   面板里天天刷屏 —— 可它本来就不是播放器帧。
 *
 * 【修法】run() 里加一条：子帧既没有自己的 <video>、子帧里也没有可读的播放器
 *   → 直接 quiet 退出（running=false），不等待、不报警。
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

function makeEl(tag) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [], parentElement: null,
        textContent: '', className: '', id: '', disabled: false,
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        querySelector() { return null; }, querySelectorAll() { return []; },
        appendChild(c) { return c; }, removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 20 }; },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
        matches() { return false; }, contains() { return false; },
        isConnected: true,
    };
    Object.defineProperty(el, 'innerHTML', { get: () => '', set() { }, configurable: true });
    return el;
}

function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const iframes = opts.iframes || [];

    const doc = {
        readyState: 'complete', hidden: false,
        head: makeEl('head'), body: makeEl('body'),
        createElement: (t) => makeEl(t),
        contains() { return false; },
        querySelector() { return null; },
        querySelectorAll(sel) {
            if (sel === 'video') return [];
            if (sel === 'iframe') return iframes;
            if (sel === '*') return [];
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
            href: opts.url || 'https://mooc-res.chaoxing.com/ananas/modules/video/subtitle-bridge.html?v=202610261',
            origin: 'https://mooc-res.chaoxing.com',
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
    CX.Frame.isTop = () => !!opts.isTop;
    return { CX };
}

(async function main() {
    console.log('「不是播放器帧」安静退出（v2.43.1）\n' + '='.repeat(60));

    /* ---------- 1. 字幕桥接帧：不等待、不报警 ---------- */
    console.log('\n1. ★ 没有播放器的子帧（subtitle-bridge）直接退出');

    {
        const { CX } = load({ isTop: false });
        const VM = CX.VideoModule;

        let warned = 0;
        VM._reportNoVideo = () => { warned++; };

        const t0 = Date.now();
        let r;
        try { r = await VM.run(); } catch (e) { r = 'error:' + e.message; }
        const cost = Date.now() - t0;

        check('★ run() 返回 false', r === false, String(r));
        check('★ 没有等 20 秒', cost < 5000, `耗时 ${cost}ms`);
        check('★ 没有弹「未找到播放器」', warned === 0, `弹了 ${warned} 次`);
        check('★ running 复位', VM.running === false, String(VM.running));
    }

    /* ---------- 2. 顶层没有播放器时仍走原流程 ---------- */
    console.log('\n2. ★ 顶层帧没有播放器时不走这条快捷退出');

    {
        const { CX } = load({ isTop: true, url: 'https://mooc1.chaoxing.com/mycourse/studentstudy?x=1' });
        const VM = CX.VideoModule;

        let warned = 0;
        VM._reportNoVideo = () => { warned++; };
        CX.CFG.video = CX.CFG.video || {};

        // 用短的 waitFor 避免测试等 20 秒：直接看 _pickActiveVideo 也没用，
        // 这里只断言：顶层不会被"非播放器帧"这一条拦下（running 会进入等待流程）
        const p = VM.run();
        await new Promise(r => setTimeout(r, 800));
        const stillRunning = VM.running === true;
        // 停掉它，别等 20 秒
        try { VM.stop({ keepPlaying: false }); } catch (e) { /* 忽略 */ }
        try { await Promise.race([p, new Promise(r => setTimeout(r, 100))]); } catch (e) { /* 忽略 */ }

        check('★ 顶层没有被"不是播放器帧"拦下', stillRunning === true, `running=${VM.running}`);
    }

    /* ---------- 3. 源码层面 ---------- */
    console.log('\n3. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有非播放器帧的快捷退出',
            /!ownVideos\.length && !childVideos\.length && !Frame\.isTop\(\)/.test(codeOnly));
        check('★ 快捷退出是静默的（debug 而非 warn）',
            /不是播放器帧[\s\S]{0,200}log\.debug/.test(codeOnly) ||
            /log\.debug\([^)]*不是播放器帧/.test(codeOnly));
    }

    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) { console.log('\n有失败项'); process.exit(1); }
    console.log('\n「不是播放器帧」安静退出 验证通过 ✓');
    process.exit(0);
})();
