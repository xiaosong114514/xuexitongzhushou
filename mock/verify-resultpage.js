/* ============================================================================
 * 「交卷后卡在批阅页，既不下一节也不动」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   交卷后停在「我的答案 / 33.3 分」那一页，面板一直是「轮询中…」，
 *   既不点下一节，也没有别的动作。
 *   日志里还反复刷「播放停滞约 20 秒」。
 *
 * 【根因 1】批阅页被当成"还没答的测验"
 *   交卷后题目和选项仍在 DOM 里 → isQuizPage() 为 true
 *   → 调 QuizModule.run() → 被"本页已作答"挡住 → 返回 false
 *   → runAuto 认为"没活干" → 永远轮询。
 *
 * 【根因 2】视频监控没停
 *   翻页后旧的 <video> 已被移除，currentTime 永远不动，
 *   于是每 20 秒刷一条「播放停滞」。
 *
 * 【修法】
 *   1. 新增 QuizModule.isResultPage()：识别「我的答案 / 得分 / 重新测验」等特征
 *   2. handleCurrentPage() 在测验判断之前先看它，
 *      是结果页就返回 'result'，让 runAuto 走到「翻页」分支
 *   3. _tick() 发现播放器已不在文档里 → 自己 stop()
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

function makeEl(tag, text) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        textContent: text || '',
        value: '', disabled: false,
        style: {}, dataset: {}, children: [], parentElement: null,
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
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
        contains() { return false; },
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * @param opts.pageText   页面正文（模拟批阅页/普通页）
 * @param opts.withVideo  页面里是否有一个 video
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const body = makeEl('body', opts.pageText || '');
    const video = opts.withVideo ? {
        tagName: 'VIDEO', duration: 600, currentTime: 100,
        paused: false, ended: false, readyState: 4, playbackRate: 1,
        // 【v2.36 起】判断"播放器还在不在"用的是 isConnected，
        // 不是 document.contains（后者在同源 iframe 里会误判）
        isConnected: opts.videoConnected !== false,
        playCalls: 0,
        play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
        pause() { this.paused = true; },
        load() { },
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
    } : null;

    const doc = {
        readyState: 'complete', hidden: false,
        head: makeEl('head'), body,
        createElement: (t) => makeEl(t),
        contains(el) { return opts.videoConnected !== false && el === video; },
        querySelector(sel) {
            if (typeof sel === 'string' && sel.includes('video')) return video;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return video ? [video] : [];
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
            // 交卷后 URL 仍然是测验页 —— 这正是被误判的原因
            href: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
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

    return { CX, video, body };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「交卷后卡住」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 结果页识别 ---------- */
    console.log('\n1. ★ 能识别"已交卷的批阅页"');

    {
        const { CX } = load({
            pageText: '3【判断题】行为主义人工智能强调模拟人类内部心理活动。'
                + '我的答案: 错 33.4 分 上一节 下一节',
        });
        check('★ 含「我的答案」→ 认作结果页',
            CX.QuizModule.isResultPage() === true,
            String(CX.QuizModule.isResultPage()));
    }

    {
        const { CX } = load({ pageText: '本次作业 得分: 88.5 分' });
        check('★ 含「得分: 88.5」→ 认作结果页',
            CX.QuizModule.isResultPage() === true);
    }

    {
        const { CX } = load({ pageText: '已交卷 你可以重新测验或查看详情' });
        check('★ 含「重新测验 / 已交卷」→ 认作结果页',
            CX.QuizModule.isResultPage() === true);
    }

    {
        const { CX } = load({
            pageText: '1【单选题】以下哪个是符号主义 的 基础? A. 逻辑主义 B. 行为主义',
        });
        check('★ 普通答题页【不】误判为结果页',
            CX.QuizModule.isResultPage() === false,
            String(CX.QuizModule.isResultPage()));
    }

    /* ---------- 2. handleCurrentPage 走翻页分支 ---------- */
    console.log('\n2. ★ 结果页不再被当成"待作答的测验"');

    {
        const { CX } = load({
            pageText: '我的答案: B 33.3 分 下一节',
        });
        // 让 isQuizPage 为 true（URL 命中），模拟被误判的条件
        check('前提：这页 isQuizPage() 确实为 true',
            CX.QuizModule.isQuizPage() === true);

        // run() 不该被调用
        let runCalled = 0;
        CX.QuizModule.run = async () => { runCalled++; return true; };

        const r = await CX.Orchestrator.handleCurrentPage();

        check('★ 没有跑作答流程', runCalled === 0, `run 被调 ${runCalled} 次`);
        check('★ 返回 "result"（调用方会去翻页）', r === 'result', String(r));
    }

    {
        // 对照：普通答题页仍然会跑 run()
        const { CX } = load({
            pageText: '1【单选题】以下哪个是符号主义? A. 逻辑主义 B. 行为主义',
        });
        let runCalled = 0;
        CX.QuizModule.run = async () => { runCalled++; return true; };

        const r = await CX.Orchestrator.handleCurrentPage();
        check('普通页仍会作答', runCalled === 1, `run 被调 ${runCalled} 次`);
        check('普通页返回 quiz', r === 'quiz', String(r));
    }

    /* ---------- 3. runAuto 遇到 'result' 会翻页 ---------- */
    console.log('\n3. ★ runAuto 收到 result 后会调用翻页');

    {
        const { CX } = load({ pageText: '我的答案: 错 33.4 分' });

        let nextCalled = 0;
        CX.Navigator.next = async () => { nextCalled++; return true; };
        CX.CFG.human.maxRunMinutes = 0.02;
        CX.CFG.human.pageLoadMs = [1, 2];

        const pAuto = CX.Orchestrator.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto;
        check('★ 调用了 Navigator.next', nextCalled >= 1,
            `next 被调 ${nextCalled} 次`);
    }

    /* ---------- 4. 播放器被移除后自己停 ---------- */
    console.log('\n4. ★ 翻页后播放器消失 → 视频监控自动停止');

    {
        const { CX, video } = load({
            pageText: '我的答案: 错',
            withVideo: true,
            videoConnected: false,      // 模拟：元素已不在文档里
        });
        const VM = CX.VideoModule;
        VM.video = video;
        VM._stopped = false;
        VM._lastTime = 100;
        VM._stuckCount = 0;

        await VM._tick();

        check('★ 监控已停止', VM._stopped === true, String(VM._stopped));
    }

    {
        // 对照：播放器还在文档里时不该停
        const { CX, video } = load({
            pageText: '正常视频页',
            withVideo: true,
            videoConnected: true,
        });
        const VM = CX.VideoModule;
        VM.video = video;
        VM._stopped = false;
        VM._lastTime = 100;

        await VM._tick();
        check('播放器还在时不停监控', VM._stopped === false, String(VM._stopped));
    }

    /* ---------- 5. 源码层面 ---------- */
    console.log('\n5. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 isResultPage', codeOnly.includes('isResultPage()'));
        check('★ handleCurrentPage 里先判结果页',
            /handleCurrentPage[\s\S]{0,3000}isResultPage\(\)/.test(codeOnly));
        check('★ 结果页返回 result',
            /isResultPage\(\)[\s\S]{0,300}return 'result'/.test(codeOnly));
        // 【v2.54】本页测验之前就已经答过 → 也要按已交卷处理，别原地轮询
        check('★ 已答过的测验按已交卷处理',
            codeOnly.includes('按已交卷处理，去下一节'));
        check('★ _tick 检查播放器是否还在文档里',
            codeOnly.includes('document.contains') &&
            codeOnly.includes('播放器已从页面移除'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「交卷后卡住」回归验证全部通过 ✓');
    process.exit(0);
})();
