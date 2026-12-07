/* ============================================================================
 * 「多个视频来回横跳 + 抢播放进度」回归验证（v2.40）
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   一直来回切换；还和学习通抢播放进度。
 *
 * 【根因 1：一个播放器有两个管理者】
 *   脚本在所有帧里都跑一份。`_collectVideos()` 会递归进同源 iframe，
 *   于是【顶层帧】和【播放器所在帧】都能看到同一个 <video>，
 *   两个 VideoModule 同时 play / pause / 判播完 → 来回横跳。
 *   修法：`_collectOwnVideos()` 只看本帧文档；本帧没有播放器但子帧有时，
 *   `run()` 直接让位返回，“一个播放器只允许一个管理者”。
 *
 * 【根因 2：无条件把进度拽回 0】
 *   `restartFromStart()` 先前只要被叫到就 currentTime = 0，
 *   而平台按服务端记录续播，于是互相拉扯。
 *   修法：30 秒内只重播一次；只有真的播到结尾才拽回 0，
 *   中途保留进度继续播。
 *
 * 【根因 3：评分偏向“谁在播”】
 *   `_scoreVideo` 给 !paused 加 25 分，平台一切换评分就反转。
 *   修法：降到 5 分，主要按尺寸/时长判断。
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
        duration: o.duration !== undefined ? o.duration : 600,
        currentTime: o.currentTime || 0,
        paused: o.paused !== undefined ? o.paused : true,
        ended: !!o.ended,
        readyState: o.readyState !== undefined ? o.readyState : 4,
        isConnected: o.isConnected !== undefined ? o.isConnected : true,
        playbackRate: 1,
        playCalls: 0,
        seekedTo: null,
        play() { this.playCalls++; this.paused = false; this.ended = false; return Promise.resolve(); },
        pause() { this.paused = true; },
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
        get() { return o._t || 0; },
        set(x) { v.seekedTo = x; o._t = x; },
    });
    if (o.currentTime) o._t = o.currentTime;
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

/**
 * @param opts.ownVideos     本帧文档里的 video
 * @param opts.childVideos   同源 iframe 里的 video
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const own = opts.ownVideos || [];
    const child = opts.childVideos || [];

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
                if (sel === '*' || sel === 'div, p, h3, h4, h5, section, li') return [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        };
    }

    const childDoc = makeDoc(child, []);
    const iframes = child.length
        ? [Object.assign(makeEl('iframe'), { contentDocument: childDoc })]
        : [];
    const doc = makeDoc(own, iframes);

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
            href: 'https://mooc1.chaoxing.com/ananas/modules/video/index.html',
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
    return { CX, doc, own, child };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「多视频横跳 / 抢进度」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 本帧 vs 子帧的收集范围 ---------- */
    console.log('\n1. ★ 收集范围：本帧只认自己的文档');

    {
        const mine = makeVideo({ duration: 600 });
        const theirs = makeVideo({ duration: 900 });
        const { CX, doc } = load({ ownVideos: [mine], childVideos: [theirs] });
        const VM = CX.VideoModule;

        const own = VM._collectOwnVideos();
        check('★ _collectOwnVideos 只返回本帧的视频',
            own.length === 1 && own[0] === mine, `拿到 ${own.length} 个`);

        const deep = [];
        VM._collectVideos(doc, deep, 0, 3);
        check('★ 递归扫描仍能看到子帧的（只读用）',
            deep.length === 2, `拿到 ${deep.length} 个`);

        // 【v2.41 契约变更】顶层要负责整章排队，所以队列【含】子帧视频；
        // 子帧（非顶层）才只看自己。
        const qTop = VM._videoQueue();
        check('★ 顶层的队列包含子帧视频（v2.41 排队用）',
            qTop.length === 2, `队列 ${qTop.length} 个`);

        const un = VM._unfinishedVideos(null);
        check('★ _unfinishedVideos 只看本帧（子帧的由队列管）',
            un.length === 1 && un[0] === mine, `未完成 ${un.length} 个`);

        const deepUn = VM._unfinishedVideosDeep();
        check('★ _unfinishedVideosDeep 含子帧视频',
            deepUn.length === 2, `深度未完成 ${deepUn.length} 个`);
    }

    {
        // 子帧视角：队列只看自己
        const mine = makeVideo({ duration: 600 });
        const theirs = makeVideo({ duration: 900 });
        const { CX } = load({ ownVideos: [mine], childVideos: [theirs] });
        const VM = CX.VideoModule;
        CX.Frame.isTop = () => false;

        const q = VM._videoQueue();
        check('★ 子帧的队列只看自己',
            q.length === 1 && q[0] === mine, `队列 ${q.length} 个`);
    }

    /* ---------- 2. 顶层接管队列 ---------- */
    console.log('\n2. ★ 顶层统一排队：子帧里的播放器由顶层接管');

    {
        const theirs = makeVideo({ duration: 900 });
        const { CX } = load({ ownVideos: [], childVideos: [theirs] });
        const VM = CX.VideoModule;

        check('本帧确实没有视频', VM._collectOwnVideos().length === 0);
        check('★ 顶层能看到子帧的播放器并纳入队列',
            VM._pickActiveVideo() === theirs,
            String(VM._pickActiveVideo() && VM._pickActiveVideo().id));

        let r;
        try { r = await VM.run(); } catch (e) { r = 'error:' + e.message; }
        check('★ 顶层接管（返回 true）', r === true, String(r));
        check('★ 接管后标记 _ownedByTop',
            VM._ownedByTop === true, String(VM._ownedByTop));
        check('★ 队列里就是子帧那个播放器',
            (VM._queueState()[0] || {}).v === theirs);
    }

    /* ---------- 3. 评分不再偏爱“正在播” ---------- */
    console.log('\n3. ★ 评分：谁在播几乎不影响选择');

    {
        const a = makeVideo({ duration: 600, paused: true });
        const b = makeVideo({ duration: 600, paused: false });
        const { CX } = load({ ownVideos: [a, b] });
        const VM = CX.VideoModule;
        const sa = VM._scoreVideo(a);
        const sb = VM._scoreVideo(b);
        check('★ 播放/暂停的分差 ≤ 10', Math.abs(sb - sa) <= 10,
            `暂停 ${sa} / 播放 ${sb}`);
    }

    /* ---------- 4. 不抢进度：中途不拽回 0 ---------- */
    console.log('\n4. ★ restartFromStart：中途保留进度');

    {
        const v = makeVideo({ duration: 600, currentTime: 240 });
        const { CX } = load({ ownVideos: [v] });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._lastRestartAt = 0;

        let r;
        try { r = await VM.restartFromStart(); } catch (e) { r = 'error:' + e.message; }

        check('★ 没有把 progress 拽回 0', v.seekedTo === null, String(v.seekedTo));
        check('★ 也没有改 currentTime', v.currentTime === 240, String(v.currentTime));
        check('没有抛异常', typeof r === 'boolean', String(r));
    }

    {
        // 播到结尾 → 允许回到 0（这是正当的重播）
        const v = makeVideo({ duration: 600, currentTime: 599 });
        const { CX } = load({ ownVideos: [v] });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._lastRestartAt = 0;

        await VM.restartFromStart();
        check('★ 播到结尾时允许回到 0', v.seekedTo === 0, String(v.seekedTo));
    }

    /* ---------- 5. 重播节流 ---------- */
    console.log('\n5. ★ restartFromStart：30 秒内只重播一次');

    {
        const v = makeVideo({ duration: 600, currentTime: 599 });
        const { CX } = load({ ownVideos: [v] });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._lastRestartAt = 0;

        await VM.restartFromStart();          // 第一次：允许
        const firstSeek = v.seekedTo;

        // 让它再次接近结尾
        v.currentTime = 599;
        v.seekedTo = null;
        const r2 = await VM.restartFromStart();   // 第二次：应被节流

        check('第一次允许回到 0', firstSeek === 0, String(firstSeek));
        check('★ 30 秒内第二次被拦', r2 === false, String(r2));
        check('★ 被拦时不再写 currentTime', v.seekedTo === null, String(v.seekedTo));
    }

    /* ---------- 6. 源码层面 ---------- */
    console.log('\n6. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _collectOwnVideos', codeOnly.includes('_collectOwnVideos()'));
        check('★ 有 _pickOwnVideo', codeOnly.includes('_pickOwnVideo('));
        check('★ 有 _unfinishedVideosDeep', codeOnly.includes('_unfinishedVideosDeep('));
        check('★ run() 里有让位逻辑', codeOnly.includes('本帧不接管'));
        check('★ _videoQueue 用本帧收集',
            new RegExp('_videoQueue\\(\\)\\s*\\{[\\s\\S]{0,200}_collectOwnVideos\\(\\)').test(codeOnly));
        check('★ _unfinishedVideos 用本帧收集',
            new RegExp('_unfinishedVideos\\(exceptEl\\)\\s*\\{[\\s\\S]{0,300}_collectOwnVideos\\(\\)').test(codeOnly));
        check('★ 重播有 30 秒节流', /_lastRestartAt[\s\S]{0,120}30000/.test(codeOnly));
        check('★ 播到结尾才回 0', codeOnly.includes('nearEnd'));
        check('★ 评分里播放加分 ≤ 5',
            /if \(!v\.paused\) s \+= 5/.test(codeOnly));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「多视频横跳 / 抢进度」回归验证全部通过 ✓');
    process.exit(0);
})();
