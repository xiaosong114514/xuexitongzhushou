/* ============================================================================
 * 任务点完成状态辅助校验（v2.42）验证
 * ----------------------------------------------------------------------------
 * 【用户报的问题】
 *   还是识别不清：多个视频分不清哪个播完了。
 *
 * 【根因】队列此前只按 currentTime 判断"播完"：
 *   · 上次看过的视频，重新打开时 currentTime 可能是 0 → 被当成没看过重播
 *   · 进度到了结尾但平台没记账的情况也常见
 *
 * 【修法】加一路更权威的信号：任务点是否完成
 *   1) 播放器所在帧的 window.isUnFinishJob()  → false 表示本任务点已完成
 *   2) 往上找 .ans-job-finished 祖先（学习通加在图标或它的父级上）
 *   两路都读不到时返回 null，仍然退回按进度判断。
 *
 * 本套件验证：
 *   · 进度 0 但任务点已完成 → 判为完成 ✓
 *   · 进度到头但任务点未完成 → 判为完成（但日志会提示需重播）
 *   · 两路信号都读不到 → 退回按进度
 *   · 队列展示带上任务点标记
 *   · 选下一个视频时跳过"任务点已完成"的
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
function makeJobEl(cls, parent) {
    const el = {
        className: cls || '',
        classList: {
            contains(c) { return String(cls || '').split(/\s+/).indexOf(c) >= 0; },
            add() { }, remove() { }, toggle() { },
        },
        parentElement: parent || null,
        style: {}, dataset: {}, children: [],
        querySelector() { return null; }, querySelectorAll() { return []; },
        addEventListener() { }, removeEventListener() { },
        getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; },
        getClientRects() { return []; },
    };
    return el;
}

/**
 * @param opts.tp         'done' | 'pending' | null   → isUnFinishJob 的返回值
 * @param opts.parentEl   直接给祖先元素（用于测 .ans-job-finished 路线）
 * @param opts.frameEl    模拟 iframe：让 win.frameElement 指过来
 */
function makeVideo(o) {
    o = o || {};
    const state = { t: o.currentTime || 0 };

    const win = {};
    if (o.tp === 'done') win.isUnFinishJob = () => false;
    else if (o.tp === 'pending') win.isUnFinishJob = () => true;
    if (o.frameEl) win.frameElement = o.frameEl;

    const doc = { defaultView: win };

    const v = {
        tagName: 'VIDEO',
        duration: o.duration !== undefined ? o.duration : 600,
        paused: o.paused !== undefined ? o.paused : true,
        ended: !!o.ended,
        readyState: o.readyState !== undefined ? o.readyState : 4,
        isConnected: o.isConnected !== undefined ? o.isConnected : true,
        playbackRate: 1,
        id: o.id || '',
        ownerDocument: doc,
        parentElement: o.parentEl || null,
        playCalls: 0, pauseCalls: 0,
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
        set(x) { state.t = x; },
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

function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const videos = opts.videos || [];
    const doc = makeDoc(videos, opts.iframes || []);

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
    return { CX, doc };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('任务点完成状态辅助校验（v2.42）验证\n' + '='.repeat(60));

    /* ---------- 1. isUnFinishJob 路线 ---------- */
    console.log('\n1. ★ isUnFinishJob() —— 平台最权威的信号');

    {
        // 进度是 0，但平台说这个任务点已经完成 → 应该判为完成
        const v = makeVideo({ duration: 600, currentTime: 0, tp: 'done' });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 进度 0 但任务点已完成 → 判为完成',
            VM._isDoneV(v) === true, String(VM._isDoneV(v)));
        check('★ _tpDoneForVideo 返回 true',
            VM._tpDoneForVideo(v) === true, String(VM._tpDoneForVideo(v)));

        const st = VM._queueState();
        check('★ 队列里标为 done', st[0].done === true, String(st[0].done));
        check('★ 队列里带 tp 字段', st[0].tp === true, String(st[0].tp));
    }

    {
        // 平台说还没完成，进度也是 0 → 未完成
        const v = makeVideo({ duration: 600, currentTime: 0, tp: 'pending' });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 任务点未完成 + 进度 0 → 未完成',
            VM._isDoneV(v) === false, String(VM._isDoneV(v)));
        check('★ _tpDoneForVideo 返回 false',
            VM._tpDoneForVideo(v) === false, String(VM._tpDoneForVideo(v)));
    }

    {
        // 进度到头，但平台说未完成 → 仍然算"看完"，但日志能看出要重播
        const v = makeVideo({ duration: 600, currentTime: 600, tp: 'pending' });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;
        const line = VM._queueLine();

        check('★ 进度到头 → 判为看完', VM._isDoneV(v) === true, String(VM._isDoneV(v)));
        console.log(`     队列展示：${line}`);
        check('★ 队列里能看出「任务点未完成」', line.includes('任务点未完成'), line);
    }

    /* ---------- 2. .ans-job-finished 祖先路线 ---------- */
    console.log('\n2. ★ .ans-job-finished 祖先（视频在顶层文档时）');

    {
        const job = makeJobEl('ans-job-icon ans-job-finished');
        const v = makeVideo({ duration: 600, currentTime: 0, parentEl: job });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 祖先带 ans-job-finished → 判为完成',
            VM._isDoneV(v) === true, String(VM._isDoneV(v)));
    }

    {
        const job = makeJobEl('ans-job-icon');
        const v = makeVideo({ duration: 600, currentTime: 0, parentEl: job });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 没有完成标记 → 不算完成',
            VM._isDoneV(v) === false, String(VM._isDoneV(v)));
    }

    /* ---------- 3. 视频在 iframe 里：往上走到 frameElement ---------- */
    console.log('\n3. ★ 视频在 iframe 里 —— 顺着 frameElement 往上找');

    {
        const job = makeJobEl('ans-attach-ct ans-job-finished');
        const frameEl = makeEl('iframe');
        frameEl.className = 'ans-attach-ct';
        frameEl.parentElement = job;
        const v = makeVideo({ duration: 600, currentTime: 0, frameEl });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 通过 frameElement 找到任务点已完成',
            VM._tpDoneForVideo(v) === true, String(VM._tpDoneForVideo(v)));
        check('★ _isDoneV 也跟着判为完成',
            VM._isDoneV(v) === true, String(VM._isDoneV(v)));
    }

    /* ---------- 4. 没有任何信号 → 退回按进度 ---------- */
    console.log('\n4. ★ 两路信号都读不到 → 退回按进度判断');

    {
        const v = makeVideo({ duration: 600, currentTime: 0 });
        const { CX } = load({ videos: [v] });
        const VM = CX.VideoModule;

        check('★ 无信号时 _tpDoneForVideo 返回 null',
            VM._tpDoneForVideo(v) === null, String(VM._tpDoneForVideo(v)));
        check('★ 无信号 + 进度 0 → 未完成（退回进度）',
            VM._isDoneV(v) === false, String(VM._isDoneV(v)));

        const v2 = makeVideo({ duration: 600, currentTime: 600 });
        const r2 = load({ videos: [v2] });
        check('★ 无信号 + 进度到头 → 完成（退回进度）',
            r2.CX.VideoModule._isDoneV(v2) === true,
            String(r2.CX.VideoModule._isDoneV(v2)));
    }

    /* ---------- 5. 队列展示 ---------- */
    console.log('\n5. ★ 队列展示带任务点信息');

    {
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 0, tp: 'done' });     // 已完成
        const b = makeVideo({ id: 'B', duration: 600, currentTime: 300, tp: 'pending' }); // 正在看
        const c = makeVideo({ id: 'C', duration: 600, currentTime: 0, tp: 'pending' });   // 没看
        const { CX } = load({ videos: [a, b, c] });
        const VM = CX.VideoModule;

        const line = VM._queueLine();
        console.log(`     队列展示：${line}`);
        check('★ 第 1 个显示 ✓ 且带〔任务点✓〕',
            /1✓[^\|]*任务点/.test(line), line);
        check('★ 第 2 个显示进度 05:00/10:00', /2○ 05:00\/10:00/.test(line), line);
        check('★ 第 3 个是 ○', /3○/.test(line), line);
        check('★ 三个之间用 | 分隔', line.split('|').length === 3, String(line.split('|').length));
    }

    /* ---------- 6. 选下一个时跳过任务点已完成的 ---------- */
    console.log('\n6. ★ 选下一个视频时跳过"任务点已完成"的');

    {
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 0, tp: 'done' });
        const b = makeVideo({ id: 'B', duration: 600, currentTime: 0, tp: 'pending' });
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;

        const picked = VM._pickActiveVideo();
        check('★ _pickActiveVideo 跳过已完成的任务点，选 B',
            picked === b, picked ? picked.id : 'null');

        const un = VM._unfinishedVideos(null);
        check('★ _unfinishedVideos 也不包含 A',
            un.indexOf(a) < 0 && un.indexOf(b) >= 0,
            `共 ${un.length} 个`);
    }

    /* ---------- 7. 源码层面 ---------- */
    console.log('\n7. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _tpDoneForVideo', codeOnly.includes('_tpDoneForVideo('));
        check('★ 读 isUnFinishJob', codeOnly.includes('isUnFinishJob'));
        check('★ 找 ans-job-finished 类', codeOnly.includes('ans-job-finished'));
        check('★ _isDoneV 里用了任务点校验',
            /_isDoneV\(v\)[\s\S]{0,900}_tpDoneForVideo\(v\)/.test(codeOnly));
        check('★ 队列展示带任务点标注', codeOnly.includes('任务点未完成'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n任务点完成状态辅助校验 验证通过 ✓');
    process.exit(0);
})();
