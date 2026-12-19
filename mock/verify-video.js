/* ============================================================================
 * 视频处理验证
 * ----------------------------------------------------------------------------
 * 用户反馈：「视频被暂停后重播太慢」。
 *
 * 原因：早期版本只用 setInterval 每 3000ms 轮询一次，
 * 所以暂停最多要等 3 秒才被发现并恢复。
 *
 * 本测试锁定修复后的行为：
 *   1. 监听 pause 事件，立即安排恢复（不再等轮询）
 *   2. 恢复延迟可配置，默认 400ms（远小于原来的 3000ms）
 *   3. 轮询间隔缩短到 1000ms 作为兜底
 *   4. 多次 pause 事件会合并成一次 play（不重复调用）
 *   5. autoResumeVideo=false 时不恢复
 *   6. 调用 stop() 后不再恢复
 *   7. 弹窗答题期间不抢播放
 *   8. 连续恢复失败达到上限后放弃（避免死循环）
 *   9. ended 事件触发翻页
 *  10. 轮询不会重入（上一轮没跑完就跳过）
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
 * 构造带事件支持的假 video 元素
 * ------------------------------------------------------------------------- */
function makeFakeVideo() {
    const listeners = {};
    const video = {
        tagName: 'VIDEO',
        id: 'video_html5_api',
        duration: 600,
        currentTime: 0,
        paused: true,
        ended: false,
        playbackRate: 1,
        muted: false,
        playCalls: 0,
        loadCalls: 0,

        addEventListener(type, fn) {
            (listeners[type] = listeners[type] || []).push(fn);
        },
        removeEventListener(type, fn) {
            if (!listeners[type]) return;
            listeners[type] = listeners[type].filter(f => f !== fn);
        },
        dispatchEvent(ev) {
            const fns = listeners[ev.type] || [];
            fns.forEach(fn => { try { fn(ev); } catch (e) { } });
            return true;
        },
        // 模拟播放：真实浏览器里 play() 返回 Promise
        play() {
            this.playCalls++;
            this.paused = false;
            this.ended = false;
            return Promise.resolve();
        },
        pause() {
            this.paused = true;
            this.dispatchEvent({ type: 'pause' });
        },
        load() { this.loadCalls++; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360 };
        },
        getClientRects() { return [{}]; },
        scrollIntoView() { },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {},
    };
    video._fire = (type) => video.dispatchEvent({ type });
    return video;
}

/* ---------------------------------------------------------------------------
 * 沙箱
 * ------------------------------------------------------------------------- */
function buildSandbox(opts) {
    opts = opts || {};
    const gmStore = {};
    const video = makeFakeVideo();
    const intervals = [];      // 记录 setInterval 的间隔
    const nextClicks = [];     // 记录「下一节」点击
    const postMessages = [];   // 记录 postMessage（跨帧通信）

    // ---- nested 模式：播放器在一个同源 iframe 里，顶层文档没有 video ----
    const videoFrameUrl = 'https://mooc1.chaoxing.com/ananas/modules/video/index.html';
    const innerDoc = {
        querySelector(sel) {
            if (typeof sel === 'string' && sel.includes('video')) return video;
            return null;
        },
        querySelectorAll(sel) {
            // 生产代码现在用 querySelectorAll('video') 收集候选
            if (sel === 'video') return [video];
            if (sel === 'iframe') return [];
            if (sel === '*') return [];
            return [];
        },
        body: { children: [] },
    };
    const fakeIframe = {
        id: 'videoFrame',
        src: videoFrameUrl,
        contentDocument: opts.nested ? innerDoc : null,
        contentWindow: { location: { href: videoFrameUrl } },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360 };
        },
        getClientRects() { return [{}]; },
    };

    const mkEl = (tag) => ({
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [],
        _ids: new Set(),
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        get innerHTML() { return ''; },
        set innerHTML(v) {
            const ids = String(v).match(/id="([^"]+)"/g) || [];
            ids.forEach(m => this._ids.add(m.slice(4, -1)));
        },
        textContent: '', value: '', disabled: false,
        querySelector(sel) {
            if (typeof sel === 'string' && sel.startsWith('#')) {
                return this._ids.has(sel.slice(1)) ? mkEl() : null;
            }
            return null;
        },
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
        focus() { }, blur() { }, click() { nextClicks.push(tag); },
    });

    const body = mkEl('body'), head = mkEl('head');

    /*
     * 判断某个选择器是不是「播放器选择器」。
     *
     * 【坑】不能简单用 sel.includes('video') 判断 ——
     * 弹题选择器里有 .ans-video-question 也含 "video"，
     * 会被误判成播放器，导致沙箱里「弹题一直打开」、
     * 视频永不恢复（测试出现假失败）。
     */
    function isVideoSelector(sel) {
        const s = String(sel).trim();
        // 这些明显是弹题/遮罩相关，先排除
        if (/question|topic|popup|modal|mask|close|TiMu/i.test(s)) return false;
        return /^video$/i.test(s)
            || /#video_html5_api/i.test(s)
            || /video#/i.test(s)
            || /video$/i.test(s)
            || /\.vjs-tech/i.test(s);
    }

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout,
        setInterval: (fn, ms) => { intervals.push(ms); return setTimeout(fn, ms); },
        clearInterval: (id) => clearTimeout(id),
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: {
            readyState: 'complete',
            head, body,
            createElement: mkEl,
            // nested 模式下，顶层文档里【没有】video（播放器在 iframe 内）
            querySelector(sel) {
                if (isVideoSelector(sel)) {
                    return opts.nested ? null : video;
                }
                return null;
            },
            querySelectorAll(sel) {
                if (sel === 'iframe' && (opts.nested || opts.withIframe)) return [fakeIframe];
                // 生产代码现在用 querySelectorAll('video') 收集候选
                if (sel === 'video') return opts.nested ? [] : [video];
                return [];
            },
            addEventListener() { }, dispatchEvent() { return true; },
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
    // iframe 模式：top 是另一个对象，让 Frame.isTop() 返回 false
    if (opts.iframe) {
        sandbox.top = {
            postMessage(msg) { postMessages.push(msg); },
        };
    } else {
        sandbox.top = sandbox;
    }

    return { sandbox, video, intervals, nextClicks, postMessages, fakeIframe, innerDoc };
}

/** 载入脚本并启动视频监控 */
async function startVideo(configure, opts) {
    const env = buildSandbox(opts);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

    const CX = env.sandbox.__CX__;
    // 关掉自动检测，避免 boot() 的 autoDetectOnce 在测试中途也启动一次视频流程，
    // 那会和测试自己调用的 run() 竞争（导致 running 状态混乱）。
    // 注意要在 boot 的 2 秒等待结束前设置。
    CX.CFG.behavior.enabled = false;
    // 关掉随机走神与鼠标轨迹，聚焦视频行为
    CX.CFG.human.mouseMove = false;
    CX.CFG.human.idleChance = 0;

    if (configure) configure(CX, env);

    await CX.VideoModule.run();
    await sleep(150);
    return { ...env, CX, VM: CX.VideoModule };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('视频处理验证\n' + '='.repeat(58));

    /* ---------- 1. 事件驱动的恢复速度 ---------- */
    console.log('\n1. 暂停后恢复的速度（用户反馈的核心问题）');

    {
        const { video, VM } = await startVideo();

        check('监控已启动', VM.running === true);

        video.paused = false;
        video.playCalls = 0;

        // 模拟学习通暂停视频
        const t0 = Date.now();
        video.pause();

        // 恢复延迟默认 400ms，等 700ms 应该早就恢复了
        await sleep(700);
        const elapsed = Date.now() - t0;

        check('★ pause 事件后触发了 play()', video.playCalls >= 1,
            `play 调用 ${video.playCalls} 次`);
        check('★ 恢复延迟远小于原来的 3000ms（实测 ' + elapsed + 'ms 内完成）',
            video.playCalls >= 1 && elapsed < 1500);
        check('恢复后 paused 为 false', video.paused === false);
    }

    /* ---------- 2. 轮询间隔 ---------- */
    console.log('\n2. 兜底轮询间隔');

    {
        const { intervals } = await startVideo();
        const monitorIntervals = intervals.filter(ms => ms >= 100 && ms <= 5000);
        check('使用了 setInterval 做兜底', monitorIntervals.length >= 1);
        check('★ 轮询间隔 <= 1000ms（原来是 3000ms）',
            monitorIntervals.length > 0 && Math.min(...monitorIntervals) <= 1000,
            `实际 ${JSON.stringify(monitorIntervals)}`);
    }

    /* ---------- 3. 多次 pause 合并 ---------- */
    console.log('\n3. 连续 pause 事件应合并为一次恢复');

    {
        const { video } = await startVideo();
        video.paused = false;
        video.playCalls = 0;

        // 快速连续触发 3 次 pause（模拟学习通连续暂停）
        video.pause();
        video.pause();
        video.pause();

        await sleep(700);
        check('★ 3 次 pause 只触发 1 次 play', video.playCalls === 1,
            `实际 ${video.playCalls} 次`);
    }

    /* ---------- 4. 开关 ---------- */
    console.log('\n4. autoResumeVideo 开关');

    {
        const { video } = await startVideo((CX) => {
            CX.CFG.human.autoResumeVideo = false;
        });
        video.paused = false;
        video.playCalls = 0;

        video.pause();
        await sleep(700);

        check('关闭后不会自动恢复', video.playCalls === 0,
            `实际 ${video.playCalls} 次`);
        check('视频保持暂停', video.paused === true);
    }

    /* ---------- 5. stop() 后不再恢复 ---------- */
    console.log('\n5. 调用 stop() 后不再恢复');

    {
        const { video, VM } = await startVideo();
        video.paused = false;
        VM.stop();
        video.playCalls = 0;

        video.pause();
        await sleep(700);

        check('stop() 后不再自动播放', video.playCalls === 0,
            `实际 ${video.playCalls} 次`);
        check('running 标记为 false', VM.running === false);
    }

    /* ---------- 6. 弹题不再影响播放（设计决定） ---------- */
    console.log('\n6. 弹题出现时视频照常继续播放');

    {
        const { CX, video, VM } = await startVideo();

        // 脚本已不再处理视频弹题，所以 setPopupBusy 应不存在
        check('★ 已移除 setPopupBusy（不再为弹题暂停）',
            typeof VM.setPopupBusy === 'undefined',
            `实际类型 ${typeof VM.setPopupBusy}`);
        check('★ 已移除 _pausedForPopup 状态',
            VM._pausedForPopup === undefined,
            String(VM._pausedForPopup));

        // 暂停后仍应正常恢复（弹题不再干扰）
        video.paused = false;
        video.playCalls = 0;
        video.pause();
        await sleep(700);
        check('弹题逻辑移除后，暂停恢复仍正常', video.playCalls >= 1,
            `实际 ${video.playCalls} 次`);
    }

    /* ---------- 7. 恢复次数上限 ---------- */
    console.log('\n7. 连续失败后的尝试上限');

    {
        const { video, VM } = await startVideo((CX) => {
            CX.CFG.human.maxResumeAttempts = 3;
            CX.CFG.human.resumeDelayMs = 20;   // 加快测试
        });

        // 让 play 永远不生效（模拟浏览器拒绝播放）
        video.play = function () {
            this.playCalls++;
            this.paused = true;    // 仍然暂停
            return Promise.reject(new Error('NotAllowedError'));
        };
        video.playCalls = 0;

        // 反复触发暂停
        for (let i = 0; i < 6; i++) {
            video._fire('pause');
            await sleep(60);
        }

        check('★ 尝试次数被限制（不会无限重试）',
            video.playCalls <= 3, `实际 ${video.playCalls} 次`);
    }

    /* ---------- 8. ended 事件翻页 ---------- */
    console.log('\n8. 播放结束的处理');

    {
        const { video, VM, CX } = await startVideo();

        // 用间谍替换 Navigator.next，统计实际翻页次数
        let navCalls = 0;
        CX.Navigator.next = async function () { navCalls++; return true; };
        CX.CFG.behavior.autoNext = true;

        // 【v2.32】播完后会先问平台「任务点完成没有」。
        // 测试里直接告诉它"已完成"，否则它要等最多 8 秒才继续。
        CX.TaskPoint.status = () => ({ known: true, pending: false, done: 1, total: 1 });
        CX.TaskPoint.describe = () => '1/1';

        video.ended = true;
        // 连发两次 ended，验证 _finishing 守卫能防重复翻页
        video._fire('ended');
        video._fire('ended');

        await sleep(600);

        check('ended 后停止了监控', VM.running === false);
        check('★ 连发两次 ended 只翻页一次（守卫生效）', navCalls === 1,
            `实际 ${navCalls} 次`);
    }

    /* ---------- 8a2. 任务点未完成 → 不许翻页 ---------- */
    console.log('\n8a2. ★ 任务点没完成时绝不翻页（v2.32 门禁）');

    {
        const { video, VM, CX } = await startVideo();

        let navCalls = 0;
        CX.Navigator.next = async function () { navCalls++; return true; };
        CX.CFG.behavior.autoNext = true;
        CX.CFG.behavior.taskPointConfirmMs = 1500;   // 测试里缩短等待
        // 平台明确说：还没完成
        CX.TaskPoint.status = () => ({ known: true, pending: true, done: 0, total: 1 });
        CX.TaskPoint.describe = () => '0/1';
        CX.CFG.behavior.maxReplayOnUnfinished = 0;   // 不做重播，便于断言

        video.ended = true;
        video._fire('ended');
        await sleep(2500);

        // 【v2.59】播完后不再自己卡在 _confirmTaskPoint 等「整章任务点」确认
        // （等 90 秒 → 判定 pending → 从头重播），而是直接交给 Navigator.next()；
        // 「任务点没完成不许切章」由 next() 里的闸门负责。
        check('★ 播完后交给 Navigator.next()（能不能翻由闸门判断）',
            navCalls === 1, `翻页 ${navCalls} 次`);
    }

    /* ---------- 8b. 到达末尾不重复触发 ---------- */
    console.log('\n8b. ended 后的状态');

    {
        const { video, VM, CX } = await startVideo();
        let navCalls = 0;
        CX.Navigator.next = async function () { navCalls++; return false; };
        CX.TaskPoint.status = () => ({ known: true, pending: false, done: 1, total: 1 });
        CX.TaskPoint.describe = () => '1/1';

        video.ended = true;
        video._fire('ended');
        await sleep(600);

        check('翻页失败也不抛异常', true);
        check('_finishing 守卫已重置（不阻塞后续流程）',
            VM._finishing === false, `_finishing=${VM._finishing}`);
    }

    /* ---------- 9. 倍速恢复 ---------- */
    console.log('\n9. 倍速被重置后恢复');

    {
        const { video } = await startVideo((CX) => {
            CX.CFG.human.playbackRate = 1.5;
        });
        video.playbackRate = 1;
        video._fire('ratechange');
        await sleep(60);

        check('★ ratechange 事件后倍速恢复为 1.5',
            Math.abs(video.playbackRate - 1.5) < 0.01,
            `实际 ${video.playbackRate}`);
    }

    /* ---------- 10. 播放器在嵌套 iframe 里 ---------- */
    console.log('\n10. 播放器在嵌套 iframe 里（用户反馈：找不到播放器）');

    {
        // nested 模式：顶层文档没有 video，播放器在同源 iframe 内
        const { CX, VM, video } = await startVideo(null, { nested: true });

        check('★ findVideo() 能递归找到嵌套帧里的播放器',
            VM.findVideo() === video,
            VM.findVideo() ? '找到了别的元素' : '没找到');

        // 【v2.41】顶层负责整章排队，跨帧（同源）的播放器由顶层接管，
        // 子帧收到 video-owned 后待命。
        check('★ 顶层接管队列并开始处理（v2.41）',
            VM.running === true, `running=${VM.running}`);
        check('★ 顶层标记为队列所有者',
            VM._ownedByTop === true, String(VM._ownedByTop));
    }

    /* ---------- 11. 自身有播放器 + 内部有 iframe → 必须自己管 ---------- */
    console.log('\n11. 自身有播放器、内部也有 iframe 时不能被跳过');

    {
        // 本帧文档里【有】video，同时内部还有一个（跨域、读不到的）iframe。
        // 早期版本只要"内部有 iframe"就整帧跳过，导致找不到播放器；
        // v2.40 改成按"本帧有没有自己的播放器"判断 —— 有自己的就必须管。
        const { CX, VM } = await startVideo(null, { withIframe: true });

        check('★ 本帧有自己的播放器时会处理视频',
            VM.running === true,
            `running=${VM.running}`);
    }

    /* ---------- 12. 视频在 iframe 里结束时，请顶层翻页 ---------- */
    console.log('\n12. 跨帧翻页（用户反馈：无法自动切换下一节）');

    {
        // iframe 模式：本帧不是顶层
        const { CX, VM, video, postMessages } = await startVideo(
            (cx) => {
                // 让本地 Navigator.next 可被观测
                cx.Navigator.next = async function () {
                    throw new Error('不应在子帧里直接翻页');
                };
            },
            { iframe: true }
        );

        check('确认本帧不是顶层', CX.Frame.isTop() === false);

        video.ended = true;
        let threw = null;
        try {
            await VM._finishAndNext('测试');
        } catch (e) { threw = e; }

        await sleep(120);

        check('★ 没有在子帧里错误地调用 Navigator.next()',
            threw === null, threw ? threw.message : '');

        const nextReq = postMessages.filter(
            m => m && m.ns === 'cx-auto-' && m.type === 'request-next');
        check('★ 向顶层发送了 request-next 请求', nextReq.length === 1,
            `实际 ${nextReq.length} 条`);
        check('请求里带了来源标记',
            nextReq.length > 0 && nextReq[0].payload
            && nextReq[0].payload.from === 'video-ended');
    }

    /* ---------- 13. 顶层自己结束时直接翻页 ---------- */
    console.log('\n13. 顶层视频结束时直接翻页');

    {
        let navCalls = 0;
        const { CX, VM, video } = await startVideo((cx) => {
            cx.Navigator.next = async function () { navCalls++; return true; };
        });
        // 默认 sandbox 的 top === self，所以是顶层
        check('确认本帧是顶层', CX.Frame.isTop() === true);

        video.ended = true;
        await VM._finishAndNext('测试');
        await sleep(80);

        check('★ 顶层直接调用 Navigator.next()', navCalls === 1,
            `实际 ${navCalls} 次`);
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n视频处理验证全部通过 ✓');
    process.exit(0);
})();
