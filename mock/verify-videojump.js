/* ============================================================================
 * 视频「来回跳进度」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】看视频时进度一直在来回跳。
 *
 * 【根因】恢复播放形成了【无限拉锯】：
 *   学习通在页面不可见/被判定挂机时会反复暂停视频，
 *   而脚本每次都硬顶回去；更糟的是 `_onPlay` 里
 *   `this._resumeAttempts = 0` —— 一 play 就清零，
 *   于是"最多恢复 8 次"的上限【永远不会触发】。
 *
 *   每轮拉锯学习通都会重新同步播放器 → 进度被拉回。
 *
 * 【修法】
 *   1. `_onPlay` 不再立刻清零，要【连续播够 playingResetMs】才清零
 *   2. 新增 `_allowResume()` 滑动窗口限流：
 *      resumeWindowSec 内超过 maxResumePerMinute 次就停止强行恢复
 *   3. `_forceResync` 不再无条件清零计数
 *   4. 新增进度回退诊断（累计次数 + 限流日志）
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
function makeEl(tag) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: '', textContent: '', value: '', disabled: false,
        style: {}, dataset: {}, children: [], parentElement: null,
        _c: new Set(),
    };
    Object.defineProperty(el, 'className', {
        get() { return Array.from(el._c).join(' '); },
        set(v) { el._c = new Set(String(v).split(/\s+/).filter(Boolean)); },
        configurable: true,
    });
    Object.defineProperty(el, 'classList', {
        get() {
            return {
                contains: (c) => el._c.has(c),
                add: (c) => el._c.add(c),
                remove: (c) => el._c.delete(c),
                toggle: (c) => (el._c.has(c) ? el._c.delete(c) : el._c.add(c)),
            };
        },
        configurable: true,
    });
    el.querySelector = () => null;
    el.querySelectorAll = () => [];
    el.appendChild = (c) => c;
    el.removeChild = (c) => c;
    el.addEventListener = () => { };
    el.removeEventListener = () => { };
    el.dispatchEvent = () => true;
    el.getClientRects = () => [{}];
    el.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360 });
    el.scrollIntoView = () => { };
    el.closest = () => null;
    el.setAttribute = () => { };
    el.getAttribute = () => null;
    el.contains = () => false;
    el.click = () => { };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/** 造一个可控的 video 元素 */
function makeVideo() {
    const handlers = {};
    const v = {
        tagName: 'VIDEO', id: 'v', duration: 2100, currentTime: 0,
        paused: true, ended: false, playbackRate: 1,
        playCalls: 0, pauseCalls: 0, loadCalls: 0,
        play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
        pause() { this.pauseCalls++; this.paused = true; },
        load() { this.loadCalls++; this.currentTime = 0; },
        addEventListener(t, fn) { (handlers[t] = handlers[t] || []).push(fn); },
        removeEventListener(t, fn) {
            if (handlers[t]) handlers[t] = handlers[t].filter(f => f !== fn);
        },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 640, height: 360 };
        },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {},
        _fire(type) { (handlers[type] || []).forEach(fn => { try { fn(); } catch (e) { } }); },
    };
    return v;
}

function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const body = makeEl('body');

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: {
            readyState: 'complete', hidden: false, title: '',
            head: makeEl('head'), body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mooc-ans/knowledge/cards?x=1',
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

    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    return CX;
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('视频「来回跳进度」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 限流器存在 ---------- */
    console.log('\n1. 恢复播放的限流器');

    {
        const CX = load();
        check('★ 有 _allowResume 方法',
            typeof CX.VideoModule._allowResume === 'function');
        check('有 resumeWindowSec 配置',
            typeof CX.CFG.human.resumeWindowSec === 'number',
            String(CX.CFG.human.resumeWindowSec));
        check('有 maxResumePerMinute 配置',
            typeof CX.CFG.human.maxResumePerMinute === 'number',
            String(CX.CFG.human.maxResumePerMinute));
        check('有 playingResetMs 配置',
            typeof CX.CFG.human.playingResetMs === 'number',
            String(CX.CFG.human.playingResetMs));
    }

    /* ---------- 2. 窗口内超限就拒绝 ---------- */
    console.log('\n2. ★ 1 分钟内恢复次数超限后停止强行恢复');

    {
        const CX = load();
        const VM = CX.VideoModule;
        VM._resumeWindow = [];
        VM._resumePaused = false;

        const limit = CX.CFG.human.maxResumePerMinute;
        let allowed = 0;
        for (let i = 0; i < limit; i++) {
            if (VM._allowResume()) allowed++;
        }
        check(`★ 前 ${limit} 次允许`, allowed === limit, String(allowed));

        const afterLimit = VM._allowResume();
        check('★ 第 N+1 次被拒绝（停止硬顶）', afterLimit === false,
            String(afterLimit));
        check('★ 拒绝后标记 _resumePaused', VM._resumePaused === true);
    }

    /* ---------- 3. 窗口滑过后恢复 ---------- */
    console.log('\n3. 窗口滑过后重新允许');

    {
        const CX = load();
        const VM = CX.VideoModule;
        const winMs = CX.CFG.human.resumeWindowSec * 1000;
        // 造一批"很久以前"的记录
        VM._resumeWindow = Array.from(
            { length: CX.CFG.human.maxResumePerMinute + 5 },
            () => Date.now() - winMs - 1000);
        VM._resumePaused = true;

        check('★ 旧记录过期后重新允许', VM._allowResume() === true);
    }

    /* ---------- 4. play 不再立刻清零计数（核心） ---------- */
    console.log('\n4. ★ play 事件不再立刻清零恢复计数（这是拉锯的根源）');

    {
        const CX = load();
        const VM = CX.VideoModule;
        const v = makeVideo();
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 5;

        VM._attachEvents();

        // 触发一次 play 事件
        v._fire('play');
        await sleep(100);

        check('★ play 之后计数没有立刻变成 0（仍是 5）',
            VM._resumeAttempts === 5, String(VM._resumeAttempts));

        // 清理定时器
        if (VM._playResetTimer) { clearTimeout(VM._playResetTimer); VM._playResetTimer = null; }
        VM._detachEvents();
    }

    {
        // 反过来：真的连续播够时间后才清零
        const CX = load();
        const VM = CX.VideoModule;
        CX.CFG.human.playingResetMs = 200;      // 测试里缩短
        const v = makeVideo();
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 5;

        VM._attachEvents();
        v.paused = false;                        // 真的在播
        v._fire('play');
        await sleep(450);

        check('★ 连续播够 playingResetMs 后才清零',
            VM._resumeAttempts === 0, String(VM._resumeAttempts));

        if (VM._playResetTimer) { clearTimeout(VM._playResetTimer); VM._playResetTimer = null; }
        VM._detachEvents();
    }

    {
        // 播到一半又被暂停 → 不该清零
        const CX = load();
        const VM = CX.VideoModule;
        CX.CFG.human.playingResetMs = 200;
        const v = makeVideo();
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 5;

        VM._attachEvents();
        v.paused = false;
        v._fire('play');
        await sleep(80);
        v.paused = true;          // 又被平台暂停了
        await sleep(400);

        check('★ 播一半又被暂停时【不】清零',
            VM._resumeAttempts === 5, String(VM._resumeAttempts));

        if (VM._playResetTimer) { clearTimeout(VM._playResetTimer); VM._playResetTimer = null; }
        VM._detachEvents();
    }

    /* ---------- 5. 上限真的能触发 ---------- */
    console.log('\n5. ★ 反复暂停/恢复时上限能真正生效');

    {
        const CX = load();
        const VM = CX.VideoModule;
        const v = makeVideo();
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 0;
        VM._resumeWindow = [];
        CX.CFG.human.resumeDelayMs = 1;      // 几乎立即
        CX.CFG.human.maxResumePerMinute = 5;

        // 模拟平台疯狂暂停 12 次
        for (let i = 0; i < 12; i++) {
            v.paused = true;
            VM._scheduleResume('测试');
            await sleep(30);
        }

        check('★ 恢复次数被限流器截住（<= 上限）',
            v.playCalls <= 5, `实际 play ${v.playCalls} 次`);
        check('★ 触发了"停止强行恢复"标记',
            VM._resumePaused === true, String(VM._resumePaused));
    }

    /* ---------- 6. 进度回退诊断 ---------- */
    console.log('\n6. ★ 进度回退会被记录（诊断）');

    {
        const CX = load();
        const VM = CX.VideoModule;
        const v = makeVideo();
        v.duration = 2100;
        v.currentTime = 100;
        v.paused = false;
        VM.video = v;
        VM._stopped = false;
        VM._lastTime = 100;

        // 进度突然退到 40
        v.currentTime = 40;
        await VM._tick();

        check('★ 检测到回退并累计次数', VM._backJumps >= 1,
            String(VM._backJumps));
        check('记录了回退时间（用于日志限流）',
            VM._lastBackLogAt > 0, String(VM._lastBackLogAt));
    }

    {
        // 正常前进不误报
        const CX = load();
        const VM = CX.VideoModule;
        const v = makeVideo();
        v.currentTime = 100; v.paused = false;
        VM.video = v; VM._stopped = false; VM._lastTime = 100;
        v.currentTime = 101;
        await VM._tick();
        check('正常前进不误报', (VM._backJumps || 0) === 0,
            String(VM._backJumps));
    }

    /* ---------- 7. _forceResync 不再无条件清零 ---------- */
    console.log('\n7. _forceResync 不再无条件清零计数');

    {
        const CX = load();
        const VM = CX.VideoModule;
        const v = makeVideo();
        v.paused = true;
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 8;      // 已达上限
        VM._resumeWindow = [];
        CX.CFG.human.maxResumePerMinute = 1;

        // 先用掉窗口额度
        VM._allowResume();

        VM._forceResync('测试');
        check('★ 达上限且窗口已满时不清零',
            VM._resumeAttempts === 8, String(VM._resumeAttempts));
    }

    /* ---------- 8. 源码层面 ---------- */
    console.log('\n8. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ _onPlay 里不再直接 _resumeAttempts = 0',
            !/_onPlay = \(\) => \{[\s\S]{0,200}this\._resumeAttempts = 0/.test(codeOnly));
        check('★ 用 _allowResume 做限流',
            codeOnly.includes('if (!this._allowResume()) return;'));
        check('★ 有进度回退诊断',
            codeOnly.includes('检测到进度回退'));
        check('★ 会提示"页面保持前台可见"',
            codeOnly.includes('请让学习通标签保持可见')
            || codeOnly.includes('请让学习通页面保持'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n视频「来回跳进度」回归验证全部通过 ✓');
    process.exit(0);
})();
