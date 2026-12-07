/* ============================================================================
 * 「视频在播，脚本却一直报错」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   视频明明正常播放，面板却一直刷：
 *     「恢复播放连续失败，已放弃（可手动点一下播放键）」
 *
 * 【根因】
 *   `findVideo()` 的早期写法是：
 *     本帧找到 → 直接 return；本帧找不到 → 才去 iframe 找
 *
 *   所以顶层只要有个残留/占位的 <video>（暂停的、隐藏的），
 *   就会【永久遮蔽】iframe 里真正在播的播放器。
 *   于是脚本一直对着那个暂停元素 play()，失败 8 次后放弃，
 *   而且每个 pause 事件都刷一条日志。
 *
 * 【修法】
 *   1. findVideo 把【本帧 + 所有同源 iframe】的候选全收集起来，
 *      再按「可见/尺寸/时长/是否在播」统一打分挑最好的
 *   2. 「已放弃」只提示一次
 *   3. 连 8 次播不起来 → 判定可能抓错元素，去复核并切换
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
    const handlers = {};
    const v = {
        tagName: 'VIDEO',
        id: opts.id || '',
        duration: opts.duration !== undefined ? opts.duration : 1500,
        currentTime: opts.currentTime || 0,
        paused: opts.paused !== undefined ? opts.paused : true,
        ended: false,
        readyState: opts.readyState !== undefined ? opts.readyState : 4,
        playbackRate: 1,
        playCalls: 0,
        play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
        pause() { this.paused = true; },
        load() { this.loadCalls = (this.loadCalls || 0) + 1; this.currentTime = 0; },
        addEventListener(t, fn) { (handlers[t] = handlers[t] || []).push(fn); },
        removeEventListener(t, fn) {
            if (handlers[t]) handlers[t] = handlers[t].filter(f => f !== fn);
        },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            const w = opts.width !== undefined ? opts.width : 640;
            const h = opts.height !== undefined ? opts.height : 360;
            return { left: 0, top: 0, width: w, height: h, right: w, bottom: h };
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

/**
 * @param opts.decoyInTop  顶层放一个暂停的小 video（模拟残留占位）
 * @param opts.realInFrame 真正在播的 video 放在 iframe 里
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const handlers = {};

    const decoy = opts.decoyInTop ? makeVideo({
        id: 'decoy', paused: true, width: 0, height: 0, duration: 0, readyState: 0,
    }) : null;
    const real = makeVideo({
        id: 'real', paused: true, currentTime: 10, width: 800, height: 450,
        duration: 2600, readyState: 4,
    });

    // 真正在播的那个（帧内）
    const realPlaying = opts.framePlaying !== false;

    const innerDoc = {
        querySelector(sel) {
            if (sel === 'video') return real;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return [real];
            if (sel === 'iframe') return [];
            if (sel === '*') return [];
            return [];
        },
    };
    const fakeIframe = {
        id: 'videoFrame',
        src: 'https://mooc1.chaoxing.com/ananas/modules/video/index.html',
        contentDocument: opts.realInFrame ? innerDoc : null,
        contentWindow: { location: { href: 'https://mooc1.chaoxing.com/ananas/x' } },
    };

    const mkEl = (tag) => ({
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [],
        _ids: new Set(),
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
            readyState: 'complete', head, body,
            createElement: mkEl,
            querySelector(sel) {
                if (typeof sel === 'string' && sel.includes('video')) {
                    return opts.decoyInTop ? decoy : null;
                }
                return null;
            },
            querySelectorAll(sel) {
                if (sel === 'video') return opts.decoyInTop ? [decoy] : [];
                if (sel === 'iframe') return opts.realInFrame ? [fakeIframe] : [];
                if (sel === '*') return [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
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

    // 让"真播放器"处于播放中
    if (realPlaying) real.paused = false;

    return { CX, decoy, real, doc: sandbox.document };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「视频在播却一直报错」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 顶层有占位元素时，要选 iframe 里真正在播的 ---------- */
    console.log('\n1. ★ 顶层占位 video 不能遮蔽 iframe 里真正在播的');

    {
        const { CX, decoy, real } = load({ decoyInTop: true, realInFrame: true });
        const got = CX.VideoModule.findVideo();

        check('★ 选中的不是顶层的占位元素', got !== decoy,
            got === decoy ? '选中了 decoy' : 'ok');
        check('★ 选中的是 iframe 里那个真正在播的', got === real,
            got ? (got.id || '(无 id)') : 'null');
    }

    {
        // 反向：只有一个时正常返回
        const { CX, real } = load({ decoyInTop: false, realInFrame: true });
        check('没有占位元素时也能找到', CX.VideoModule.findVideo() === real);
    }

    /* ---------- 2. 打分逻辑 ---------- */
    console.log('\n2. ★ 打分：播放中 / 大尺寸 / 有时长的分更高');

    {
        const { CX } = load({});
        const VM = CX.VideoModule;

        const hidden = makeVideo({
            paused: true, width: 0, height: 0, duration: 0, readyState: 0,
        });
        const playing = makeVideo({
            paused: false, width: 800, height: 450, duration: 2600, currentTime: 30,
        });

        const sHidden = VM._scoreVideo(hidden);
        const sPlaying = VM._scoreVideo(playing);
        check('★ 正在播的大播放器得分明显更高',
            sPlaying > sHidden + 25, `${sPlaying} vs ${sHidden}`);

        check('_pickBestVideo 选中播放中的那个',
            VM._pickBestVideo([hidden, playing]) === playing);
        check('_pickBestVideo 空数组返回 null',
            VM._pickBestVideo([]) === null);
        check('_pickBestVideo 单个直接返回',
            VM._pickBestVideo([hidden]) === hidden);
    }

    /* ---------- 3. 跨帧收集 ---------- */
    console.log('\n3. ★ findVideo 会跨帧收集候选');

    {
        const { CX, decoy, real, doc } = load({ decoyInTop: true, realInFrame: true });
        const VM = CX.VideoModule;
        const cands = [];
        VM._collectVideos(doc, cands, 0, 3);

        check('★ 收集到两个候选（本帧 1 + 帧内 1）', cands.length === 2,
            String(cands.length));
        check('★ 两个都在里面', cands.includes(decoy) && cands.includes(real));
    }

    /* ---------- 4. 「已放弃」只提示一次 ---------- */
    console.log('\n4. ★ 「恢复播放连续失败」只提示一次，不刷屏');

    {
        // 注意：这里【不能】放一个更好的候选视频，否则放弃时会切过去，
        // 而切换会重置"已放弃"标记（那是 v2.30 起的新行为，是合理的）。
        // 所以只放一个候选，专测"只提示一次"。
        const { CX, decoy } = load({ decoyInTop: true, realInFrame: false });
        const VM = CX.VideoModule;
        VM.video = decoy;
        VM._stopped = false;
        VM._resumeAttempts = 8;       // 已达上限
        VM._gaveUpLogged = false;
        CX.CFG.human.resumeDelayMs = 1;
        CX.CFG.human.maxResumePerMinute = 999;   // 关掉限流，单独测"只提示一次"

        // 连续触发 5 次
        for (let i = 0; i < 5; i++) {
            VM._resumeTimer = null;
            VM._scheduleResume('测试');
            await sleep(25);
        }

        check('★ 已放弃后不再重复尝试 play', decoy.playCalls === 0,
            String(decoy.playCalls));
        check('★ _gaveUpLogged 被置位（只提示一次）',
            VM._gaveUpLogged === true, String(VM._gaveUpLogged));
    }

    /* ---------- 5. 放弃时去复核元素 ---------- */
    console.log('\n5. ★ 连 8 次失败后会去复核是不是抓错元素');

    {
        const { CX, decoy, real } = load({ decoyInTop: true, realInFrame: true });
        const VM = CX.VideoModule;
        // 模拟"抓错了"：当前盯着 decoy
        VM.video = decoy;
        VM._stopped = false;
        VM._resumeAttempts = 8;
        VM._gaveUpLogged = false;
        CX.CFG.human.resumeDelayMs = 1;
        CX.CFG.human.maxResumePerMinute = 999;

        VM._resumeTimer = null;
        VM._scheduleResume('测试');
        await sleep(60);

        check('★ 不抢子帧里的播放器（那是另一个管理者的活，v2.40）',
            VM.video === decoy,
            VM.video ? (VM.video.id || '(无 id)') : 'null');

        // 真正该做的是：本帧只有假播放器、真正的在子帧里 → 整个让位
        let yielded = null;
        try { yielded = await VM.run(); } catch (e) { yielded = 'error:' + e.message; }
        check('★ 假播放器 + 子帧有真播放器 → 本帧让位',
            yielded === false && VM.running === false,
            `run=${yielded} running=${VM.running}`);
    }

    /* ---------- 6. _maybeSwitchVideo 不抖动 ---------- */
    console.log('\n6. 分差不够大时不来回切换');

    {
        const { CX, decoy, real } = load({ decoyInTop: false, realInFrame: true });
        const VM = CX.VideoModule;
        VM.video = real;
        // 只有它自己和它自己 → 不应切换
        check('★ 当前就是最优时返回 false',
            VM._maybeSwitchVideo() === false, String(VM._maybeSwitchVideo()));
    }

    /* ---------- 7. 不再调用 load() ---------- */
    console.log('\n7. ★ 卡住时不再调用 load()（避免播放器被重置导致进度跳）');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 代码里没有 v.load() 调用',
            !/v\.load\(\)/.test(codeOnly), '仍有 v.load()');
        check('★ 卡住时改为重新 play()',
            codeOnly.includes('播放停滞约 20 秒'));
    }

    /* ---------- 8. 源码层面 ---------- */
    console.log('\n8. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 用 _collectVideos 统一收集', codeOnly.includes('_collectVideos(document, cands'));
        check('★ 有 _scoreVideo 打分', codeOnly.includes('_scoreVideo(v)'));
        check('★ 有 _pickBestVideo', codeOnly.includes('_pickBestVideo(cands)'));
        check('★ 有 _maybeSwitchVideo', codeOnly.includes('_maybeSwitchVideo()'));
        check('★ findVideo 不再"本帧找到就 return"',
            !/const own = this\._findVideoInDoc\(document\);\s*\n\s*if \(own\) return own;/
                .test(codeOnly));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「视频在播却一直报错」回归验证全部通过 ✓');
    process.exit(0);
})();
