/* ============================================================================
 * 视频队列（v2.41）验证
 * ----------------------------------------------------------------------------
 * 【用户要的】把一页多个视频搞成队列，自动检查每个视频的播放进度和完成情况。
 *
 * 【设计】
 *   顶层帧负责排队：`_collectAllVideos()` 扫本帧 + 同源子帧，按文档顺序成队。
 *   子帧一律待命（收到 video-owned 广播后交出播放权），
 *   同一时刻只允许一个视频在播（切换时把其它暂停）。
 *
 * 【本套件】用「1 个顶层 + 2 个子帧」的模拟环境验证：
 *   · 队列能跨帧收集，且保持顺序
 *   · 每个视频的 进度 / 时长 / 是否完成 能读出来
 *   · 队列状态能格式化成一行（1✓ 2:00/2:00 | 2▶ 0:30/3:00）
 *   · 子帧收到接管通知后不再自己播
 *   · 切换到下一个时，其它正在播的会被暂停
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
    const state = { t: o.currentTime || 0 };
    const v = {
        tagName: 'VIDEO',
        duration: o.duration !== undefined ? o.duration : 600,
        paused: o.paused !== undefined ? o.paused : true,
        ended: !!o.ended,
        readyState: o.readyState !== undefined ? o.readyState : 4,
        isConnected: o.isConnected !== undefined ? o.isConnected : true,
        playbackRate: 1,
        id: o.id || '',
        playCalls: 0, pauseCalls: 0, seekedTo: null,
        play() { this.playCalls++; this.paused = false; this.ended = false; return Promise.resolve(); },
        pause() { this.pauseCalls++; this.paused = true; },
        load() { }, click() { },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 900, height: 500 }; },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
    };
    Object.defineProperty(v, 'currentTime', {
        get() { return state.t; },
        set(x) { state.t = x; v.seekedTo = x; },
    });
    return v;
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
    Object.defineProperty(el, 'innerHTML', { get() { return ''; }, set() { }, configurable: true });
    return el;
}

function makeDoc(videos, iframes) {
    return {
        readyState: 'complete', hidden: false,
        head: makeEl('head'), body: makeEl('body'),
        createElement: (t) => makeEl(t),
        contains(el) { return videos.indexOf(el) >= 0; },
        querySelector(sel) {
            if (typeof sel === 'string' && sel.includes('video')) return videos[0] || null;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return videos;
            if (sel === 'iframe') return iframes || [];
            if (sel === '*') return [];
            return [];
        },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        defaultView: { __native: true },
    };
}

/**
 * 造一个「顶层 + N 个同源子帧」的环境。
 * @param opts.childVideos  每个子帧里的 video（二维数组）
 * @param opts.ownVideos    顶层自己的 video
 * @param opts.isTop        是否当作顶层（Frame.isTop 的桩）
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const own = opts.ownVideos || [];
    const childGroups = opts.childVideos || [];

    const childIframes = childGroups.map((videos, gi) => {
        const d = makeDoc(videos, []);
        const fe = Object.assign(makeEl('iframe'), { contentDocument: d });
        if (opts.hiddenGroups && opts.hiddenGroups[gi]) {
            fe.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 });
        }
        // 让 video 能顺着 ownerDocument.defaultView.frameElement 找到自己的 iframe
        videos.forEach((v) => {
            v.ownerDocument = { defaultView: { frameElement: fe } };
        });
        return fe;
    });

    const doc = makeDoc(own, childIframes);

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
    sandbox.parent = sandbox;

    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;

    // Frame.isTop 的打桩（生产代码里用真实现）
    if (opts.isTop !== undefined) {
        try { CX.Frame.isTop = () => opts.isTop; } catch (e) { /* 忽略 */ }
    }

    return { CX, doc, own, childGroups, sandbox };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('视频队列（v2.41）验证\n' + '='.repeat(60));

    /* ---------- 1. 跨帧收集与顺序 ---------- */
    console.log('\n1. ★ 顶层能收集整章所有视频，且保持顺序');

    {
        const a = makeVideo({ id: 'A', duration: 120 });
        const b = makeVideo({ id: 'B', duration: 180 });
        const { CX } = load({ ownVideos: [], childVideos: [[a], [b]], isTop: true });
        const VM = CX.VideoModule;

        const all = VM._collectAllVideos();
        check('★ 跨帧共收集到 2 个', all.length === 2, `实际 ${all.length}`);
        check('★ 顺序按帧顺序 A→B',
            all[0] === a && all[1] === b,
            all.map(v => v.id).join('→'));

        const q = VM._videoQueue();
        check('★ 队列长度 2（时长已知）', q.length === 2, `实际 ${q.length}`);
    }

    /* ---------- 2. 每个视频的进度 / 完成情况 ---------- */
    console.log('\n2. ★ 队列能读出每个视频的进度和完成情况');

    {
        const a = makeVideo({ id: 'A', duration: 120, currentTime: 120 });  // 已播完
        const b = makeVideo({ id: 'B', duration: 180, currentTime: 30, paused: false });
        const c = makeVideo({ id: 'C', duration: 240, currentTime: 0 });
        const { CX } = load({ ownVideos: [], childVideos: [[a], [b, c]], isTop: true });
        const VM = CX.VideoModule;

        const st = VM._queueState();
        check('★ 队列有 3 项', st.length === 3, `实际 ${st.length}`);
        check('★ 第 1 个判定为已完成', st[0].done === true, String(st[0].done));
        check('★ 第 2 个进度 30/180',
            st[1].cur === 30 && st[1].dur === 180,
            `${st[1].cur}/${st[1].dur}`);
        check('★ 第 2 个判定为未完成', st[1].done === false, String(st[1].done));
        check('★ 第 2 个标记为正在播', st[1].paused === false, String(st[1].paused));
        check('★ 第 3 个还没开始', st[2].cur === 0, String(st[2].cur));

        const line = VM._queueLine(st);
        console.log(`     队列展示：${line}`);
        check('★ 一行能表示完整队列',
            /1✓/.test(line) && /2▶/.test(line) && /3○/.test(line), line);
        check('★ 带进度（x/y 形式）', /\d+:\d\d\/\d+:\d\d/.test(line), line);
    }

    /* ---------- 3. 子帧待命 ---------- */
    console.log('\n3. ★ 顶层接管后，子帧不再自己播');

    {
        const a = makeVideo({ id: 'A', duration: 120 });
        const { CX } = load({ ownVideos: [a], childVideos: [], isTop: false });
        const VM = CX.VideoModule;

        check('子帧有自己的视频', VM._collectOwnVideos().length === 1);

        VM._yieldToTop = true;
        let r;
        try { r = await VM.run(); } catch (e) { r = 'error:' + e.message; }
        check('★ 子帧 run() 直接返回 false（待命）', r === false, String(r));
        check('★ 不会去播自己的视频', VM.video !== a);
        check('待命状态保留', VM._yieldToTop === true);
    }

    /* ---------- 4. 同时只播一个 ---------- */
    console.log('\n4. ★ 切换时把队列里其它正在播的暂停');

    {
        const a = makeVideo({ id: 'A', duration: 120, currentTime: 120, paused: false });
        const b = makeVideo({ id: 'B', duration: 180, currentTime: 10, paused: false });
        const c = makeVideo({ id: 'C', duration: 240, currentTime: 0, paused: false });
        const { CX } = load({ ownVideos: [], childVideos: [[a], [b], [c]], isTop: true });
        const VM = CX.VideoModule;

        VM._switchTo(b);
        check('★ 切过去后 b 是当前视频', VM.video === b, VM.video && VM.video.id);
        check('★ a 被暂停了', a.paused === true, `paused=${a.paused}`);
        check('★ c 被暂停了', c.paused === true, `paused=${c.paused}`);
        check('★ 目标 b 没有被暂停', b.paused === false, `paused=${b.paused}`);
    }

    /* ---------- 5. 队列推进：跳过已完成的 ---------- */
    console.log('\n5. ★ 播完一个后，推进到下一个未完成的');

    {
        const a = makeVideo({ id: 'A', duration: 120, currentTime: 120, ended: true });
        const b = makeVideo({ id: 'B', duration: 180, currentTime: 10 });
        const c = makeVideo({ id: 'C', duration: 240, currentTime: 0 });
        const { CX } = load({ ownVideos: [], childVideos: [[a], [b], [c]], isTop: true });
        const VM = CX.VideoModule;
        VM.video = a;
        VM._lastSwitchAt = 0;

        const switched = VM._maybeSwitchVideo();
        check('★ 从已播完的 a 推进到 b', switched === true && VM.video === b,
            VM.video ? VM.video.id : 'null');
        check('★ a 被标记为已完成', VM._isDoneV(a) === true, String(VM._isDoneV(a)));
    }

    /* ---------- 5.5 隐藏标签页里的视频不进队列（v2.44） ---------- */
    console.log('\n5.5 ★ 隐藏的任务点标签页里的视频不进队列（v2.44）');

    {
        const a = makeVideo({ id: 'A', duration: 600 });
        const b = makeVideo({ id: 'B', duration: 600 });
        const { CX } = load({
            ownVideos: [], childVideos: [[a], [b]],
            hiddenGroups: [false, true], isTop: true,
        });
        const VM = CX.VideoModule;

        const q = VM._videoQueue();
        check('★ 只保留可见的那个（A）',
            q.length === 1 && q[0] === a, `队列 ${q.length} 个`);
        check('★ 隐藏标签里的 B 不在队列', q.indexOf(b) < 0);

        const all = VM._collectAllVideos();
        check('★ _collectAllVideos 也过滤掉隐藏的',
            all.length === 1 && all[0] === a, `共 ${all.length} 个`);
    }

    /* ---------- 6.5 duration 未知时也要能选中播放器（v2.45.2） ---------- */
    console.log('\n6.5 ★ duration 还没读出来（NaN）时也要能选中播放器（v2.45.2）');

    {
        const a = makeVideo({ id: 'X', duration: NaN });
        const { CX } = load({ ownVideos: [], childVideos: [[a]], isTop: true });
        const VM = CX.VideoModule;

        check('_videoQueue 排除 NaN 时长（旧行为不变）',
            VM._videoQueue().length === 0, `${VM._videoQueue().length} 个`);
        check('★ duration 未知时 _pickActiveVideo 仍然返回它',
            VM._pickActiveVideo() === a,
            VM._pickActiveVideo() ? VM._pickActiveVideo().id : 'null');
    }

    /* ---------- 6.6 ★ 只剩隐藏视频时不能退回"全部视频"（v2.46.1） ---------- */
    console.log('\n6.6 ★ 只剩隐藏标签里的视频时，不能把它当候选（v2.46.1）');

    {
        const h = makeVideo({ id: 'H', duration: 600 });
        const { CX } = load({
            ownVideos: [], childVideos: [[h]],
            hiddenGroups: [true], isTop: true,
        });
        const VM = CX.VideoModule;

        check('★ 隐藏视频不进 _collectAllVideos',
            VM._collectAllVideos().length === 0,
            `${VM._collectAllVideos().length} 个`);
        check('★ _videoQueue 也为空', VM._videoQueue().length === 0);
        check('★ _pickActiveVideo 不会选中隐藏视频',
            VM._pickActiveVideo() === null);
    }

    /* ---------- 6.7 ★ 换元素后仍按队列顺序往后（v2.62） ---------- */
    console.log('\n6.7 ★ 当前视频元素被重建后，仍按队列顺序往后走');

    {
        const a = makeVideo({ id: 'A', duration: 2800, currentTime: 300 });
        const b = makeVideo({ id: 'B', duration: 2800, currentTime: 310 });
        const b2 = makeVideo({ id: 'B2', duration: 2800, currentTime: 0 });
        const { CX } = load({ ownVideos: [], childVideos: [[a, b, b2]], isTop: true });
        const VM = CX.VideoModule;

        VM.video = b;
        check('当前视频在队列里 → 返回它自己', VM._pickActiveVideo() === b);

        // 平台重建了 b 的 <video>：旧的脱离文档，新元素 b2 在同一位置
        b.isConnected = false;
        const picked = VM._pickActiveVideo();
        check('★ 换元素后继续往后（b2），不回第一个 a',
            picked === b2, picked && picked.id);
    }

    /* ---------- 7. 源码层面 ---------- */
    console.log('\n6. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _collectAllVideos', codeOnly.includes('_collectAllVideos()'));
        check('★ 有 _queueState', codeOnly.includes('_queueState('));
        check('★ 有 _queueLine', codeOnly.includes('_queueLine('));
        check('★ 有 _logQueue', codeOnly.includes('_logQueue('));
        check('★ 顶层接管并广播', codeOnly.includes("Frame.broadcast('video-owned')"));
        check('★ 子帧响应 video-owned', codeOnly.includes("d.type === 'video-owned'"));
        check('★ 子帧待命标志', codeOnly.includes('_yieldToTop'));
        check('★ 切换前暂停其它', /_switchTo\(v\)[\s\S]{0,600}other\.pause\(\)/.test(codeOnly));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n视频队列验证全部通过 ✓');
    process.exit(0);
})();
