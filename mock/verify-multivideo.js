/* ============================================================================
 * 「一页两个视频，分不清哪个播完」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   一个章节里有两个视频任务点（上下排布在同一页），
 *   脚本分不清哪个播完了、哪个还没播。
 *
 * 【根因】
 *   VideoModule 只盯【一个】 <video>：
 *     · findVideo() 返回一个（打分最高的）
 *     · 它播放结束 → _finishAndNext() 【直接翻页】
 *   于是同一页的第二个视频根本没机会播。
 *
 * 【修法】
 *   1. `_unfinishedVideos()`：找出本页所有【还没播完】的视频
 *   2. `_pickActiveVideo()`：优先"正在播的" → "没播完的" → 打分最高
 *   3. `_finishAndNext()`：播完时先看还有没有别的没播完 ——
 *      有就【切换过去继续播】，一个都没有才翻页
 *   4. `_switchTo()`：滚动到视野 + play + 重新绑定事件 + 重置计数
 *   5. `_maybeSwitchVideo()` 也走同一套选择规则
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
function makeVideo(o) {
    o = o || {};
    const v = {
        tagName: 'VIDEO',
        id: o.id || '',
        duration: o.duration !== undefined ? o.duration : 2700,
        currentTime: o.currentTime || 0,
        paused: o.paused !== undefined ? o.paused : true,
        ended: !!o.ended,
        readyState: o.readyState !== undefined ? o.readyState : 4,
        playbackRate: 1,
        playCalls: 0,
        scrollCalls: 0,
        play() { this.playCalls++; this.paused = false; this.ended = false; return Promise.resolve(); },
        pause() { this.paused = true; },
        load() { },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            const w = o.width !== undefined ? o.width : 900;
            const h = o.height !== undefined ? o.height : 500;
            return { left: 0, top: 0, width: w, height: h, right: w, bottom: h };
        },
        scrollIntoView() { this.scrollCalls++; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
    };
    return v;
}

/**
 * @param opts.videos  要放进页面的 video 列表
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const videos = opts.videos || [];

    const mkAny = (tag) => ({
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
            return { left: 0, top: 0, width: 100, height: 20 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
        matches() { return false; },
    });

    const doc = {
        readyState: 'complete', hidden: false,
        head: mkAny('head'), body: mkAny('body'),
        createElement: mkAny,
        querySelector(sel) {
            if (typeof sel === 'string' && sel.includes('video')) return videos[0] || null;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return videos;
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
    CX.CFG.human.resumeDelayMs = 1;

    return { CX, gmStore, videos };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「一页两个视频」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 找出没播完的视频 ---------- */
    console.log('\n1. ★ 能区分"播完了"和"没播完"');

    {
        const done = makeVideo({ duration: 2700, currentTime: 2700, ended: true });
        const playing = makeVideo({ duration: 1800, currentTime: 120, paused: false });
        const { CX } = load({ videos: [done, playing] });
        const VM = CX.VideoModule;

        const rest = VM._unfinishedVideos(null);
        check('★ 播完的那个被排除', !rest.includes(done),
            `剩余 ${rest.length} 个`);
        check('★ 没播完的在列表里', rest.includes(playing));
    }

    {
        // currentTime 到了结尾但 ended 还没置位，也算播完
        const nearEnd = makeVideo({ duration: 600, currentTime: 599.8 });
        const { CX } = load({ videos: [nearEnd] });
        check('★ 差 0.2 秒结束也算播完',
            CX.VideoModule._unfinishedVideos(null).length === 0,
            String(CX.VideoModule._unfinishedVideos(null).length));
    }

    {
        // 时长未知（还没加载）→ 不算"没播完"，避免误切到占位元素
        const unknown = makeVideo({ duration: NaN, readyState: 0 });
        const { CX } = load({ videos: [unknown] });
        check('时长未知的不计入"没播完"',
            CX.VideoModule._unfinishedVideos(null).length === 0);
    }

    /* ---------- 2. 该盯哪个 ---------- */
    console.log('\n2. ★ 优先盯"正在播的"，其次"没播完的"');

    {
        const done = makeVideo({ duration: 2700, currentTime: 2700, ended: true });
        const playing = makeVideo({ duration: 1800, currentTime: 60, paused: false });
        const { CX } = load({ videos: [done, playing] });
        check('★ 选中正在播的那个',
            CX.VideoModule._pickActiveVideo() === playing);
    }

    {
        const done = makeVideo({ duration: 2700, currentTime: 2700, ended: true });
        const fresh = makeVideo({ duration: 1800, currentTime: 0, paused: true });
        const { CX } = load({ videos: [done, fresh] });
        check('★ 都暂停时选没播完的那个',
            CX.VideoModule._pickActiveVideo() === fresh);
    }

    {
        const a = makeVideo({ duration: 100, currentTime: 100, ended: true });
        const b = makeVideo({ duration: 100, currentTime: 100, ended: true });
        const { CX } = load({ videos: [a, b] });
        const picked = CX.VideoModule._pickActiveVideo();
        check('全播完时仍返回一个（不会 null）', !!picked,
            picked ? 'ok' : 'null');
    }

    /* ---------- 3. 播完一个先切下一个，不翻页 ---------- */
    console.log('\n3. ★ 第一个播完后【切换到第二个】而不是翻页');

    {
        const first = makeVideo({ id: 'v1', duration: 2700, currentTime: 2700, ended: true });
        const second = makeVideo({ id: 'v2', duration: 1800, currentTime: 0, paused: true });
        const { CX } = load({ videos: [first, second] });
        const VM = CX.VideoModule;

        VM.video = first;
        VM._stopped = false;
        VM._finishing = false;

        // 记录 Navigator.next 是否被调用
        let nextCalled = 0;
        CX.Navigator.next = async () => { nextCalled++; };

        await VM._finishAndNext('测试');
        await sleep(80);

        check('★ 没有翻页', nextCalled === 0, `next 被调 ${nextCalled} 次`);
        check('★ 切到了第二个视频', VM.video === second,
            VM.video ? VM.video.id : 'null');
        check('★ 对第二个调用了 play()', second.playCalls >= 1,
            String(second.playCalls));
        check('★ 把它滚到视野里', second.scrollCalls >= 1,
            String(second.scrollCalls));
    }

    /* ---------- 4. 全部播完才翻页 ---------- */
    console.log('\n4. ★ 本页视频全部播完才翻页');

    {
        const first = makeVideo({ id: 'v1', duration: 2700, currentTime: 2700, ended: true });
        const second = makeVideo({ id: 'v2', duration: 1800, currentTime: 1800, ended: true });
        const { CX } = load({ videos: [first, second] });
        const VM = CX.VideoModule;

        VM.video = first;
        VM._stopped = false;
        VM._finishing = false;

        let nextCalled = 0;
        CX.Navigator.next = async () => { nextCalled++; return true; };
        CX.CFG.behavior.autoNext = true;

        await VM._finishAndNext('测试');
        await sleep(80);

        check('★ 翻页了', nextCalled === 1, `next 被调 ${nextCalled} 次`);
    }

    /* ---------- 5. 切换后重置各种计数 ---------- */
    console.log('\n5. ★ 切换视频后重置计数与限流状态');

    {
        const first = makeVideo({ id: 'v1', duration: 2700, currentTime: 2700, ended: true });
        const second = makeVideo({ id: 'v2', duration: 1800, currentTime: 300, paused: true });
        const { CX } = load({ videos: [first, second] });
        const VM = CX.VideoModule;

        VM.video = first;
        VM._stopped = false;
        VM._finishing = false;
        VM._resumeAttempts = 7;
        VM._resumeWindow = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        VM._resumePaused = true;
        VM._gaveUpLogged = true;
        VM._lastTime = 2700;

        await VM._finishAndNext('测试');
        await sleep(80);

        check('★ _resumeAttempts 归零', VM._resumeAttempts === 0,
            String(VM._resumeAttempts));
        check('★ 限流窗口清空',
            !VM._resumeWindow || VM._resumeWindow.length === 0,
            String(VM._resumeWindow && VM._resumeWindow.length));
        check('★ 解除"已放弃"状态', VM._gaveUpLogged === false,
            String(VM._gaveUpLogged));
        check('★ _lastTime 重置', VM._lastTime === 0, String(VM._lastTime));
    }

    /* ---------- 6. 只有 1 个视频时行为不变 ---------- */
    console.log('\n6. 只有一个视频时行为跟以前一样');

    {
        const only = makeVideo({ id: 'v1', duration: 600, currentTime: 600, ended: true });
        const { CX } = load({ videos: [only] });
        const VM = CX.VideoModule;
        VM.video = only;
        VM._stopped = false;
        VM._finishing = false;

        let nextCalled = 0;
        CX.Navigator.next = async () => { nextCalled++; return true; };
        CX.CFG.behavior.autoNext = true;

        await VM._finishAndNext('测试');
        await sleep(80);

        check('★ 直接翻页', nextCalled === 1, `next 被调 ${nextCalled} 次`);
    }

    /* ---------- 7. 防重入 ---------- */
    console.log('\n7. 重复触发不会连翻两页');

    {
        const first = makeVideo({ id: 'v1', duration: 2700, currentTime: 2700, ended: true });
        const second = makeVideo({ id: 'v2', duration: 1800, currentTime: 1800, ended: true });
        const { CX } = load({ videos: [first, second] });
        const VM = CX.VideoModule;
        VM.video = first;
        VM._stopped = false;
        VM._finishing = false;

        let nextCalled = 0;
        CX.Navigator.next = async () => {
            nextCalled++;
            await sleep(60);
            return true;
        };
        CX.CFG.behavior.autoNext = true;

        await Promise.all([
            VM._finishAndNext('测试1'),
            VM._finishAndNext('测试2'),
        ]);
        await sleep(120);

        check('★ 并发触发只翻一次页', nextCalled === 1,
            `next 被调 ${nextCalled} 次`);
    }

    /* ---------- 8. 源码层面 ---------- */
    console.log('\n8. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _unfinishedVideos', codeOnly.includes('_unfinishedVideos(exceptEl)'));
        check('★ 有 _pickActiveVideo', codeOnly.includes('_pickActiveVideo()'));
        check('★ 有 _switchTo', codeOnly.includes('_switchTo(v)'));
        check('★ run() 用 _pickActiveVideo 选播放器',
            codeOnly.includes('this._pickActiveVideo()'));
        check('★ 播完时先检查别的视频',
            /_finishAndNext[\s\S]{0,900}_unfinishedVideos\(finished\)/.test(codeOnly));
        check('★ 有"本页还有 N 个视频没播完"的日志',
            codeOnly.includes('本页还有'));
        check('★ _maybeSwitchVideo 用顺序队列（只前进）',
            /_maybeSwitchVideo[\s\S]{0,1200}this\._videoQueue\(\)/.test(codeOnly));
        check('★ _maybeSwitchVideo 在当前还能播时不换（防横跳）',
            /curInQueue && !curDone && !allowStuck\) return false/.test(codeOnly));
        check('★ 有切换次数上限（防操作异常）',
            codeOnly.includes('maxVideoSwitches'));
        check('★ 有切换节流', codeOnly.includes('minSwitchGapMs'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「一页两个视频」回归验证全部通过 ✓');
    process.exit(0);
})();
