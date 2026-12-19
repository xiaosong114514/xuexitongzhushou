/* ============================================================================
 * 「点下一节才弹出任务点未完成」+「先检测多任务点」验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   视频播完 → 脚本点「下一节」→ 弹出「当前章节还有任务点未完成」 →
 *   脚本【没有点「去学习」】，卡在弹窗上。
 *   而且脚本【没有先切到本章的章节测验】。
 *
 * 【根因 1】弹窗是【点完「下一节」之后】才出现的。
 *   `_handleUnfinishedDialog()` 在点击【之前】检查，那时弹窗还不存在，
 *   所以永远查不到 → 没人处理 → 卡死。
 *
 * 【根因 2】任务点判断原先只写在 runAuto 的视频分支里，
 *   而视频播完真正走的是 VideoModule._finishAndNext → Navigator.next()，
 *   绕过了那个分支。
 *
 * 【修法】
 *   1. Navigator.next() 【第 0 步】就检查本章还有没有别的任务点，
 *      有就切过去、不翻页（所有翻页来源都受益）
 *   2. 点完「下一节」若 URL 未变，【再查一次】弹窗（带轮询等待渲染）
 *   3. 新增内容版本号 Navigator.epoch —— 切任务点 URL 不变，
 *      等待方靠它识别"内容换了"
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
 * DOM 桩：可以模拟「点下一节后才弹出弹窗」
 * ------------------------------------------------------------------------- */
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '',
        textContent: opts.text || '',
        value: '', disabled: !!opts.disabled,
        style: {}, dataset: {}, children: [],
        parentElement: null,
        _c: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
        _clicked: 0,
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
        ({ left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 });
    el.scrollIntoView = () => { };
    el.closest = () => null;
    el.setAttribute = () => { };
    el.getAttribute = () => null;
    el.contains = (n) => el === n;
    el.click = () => { el._clicked++; };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * 造一个章节页：顶部有「1 视频」「2 章节测验」两个标签，
 * 底部有「下一节」按钮；点「下一节」会【弹出】任务点未完成弹窗。
 */
function buildChapter(opts) {
    opts = opts || {};
    const ev = {
        clickedTabs: [],
        clickedNext: 0,
        clickedGo: 0,
        clickedDialogNext: 0,
        dialogOpen: false,
        curTab: opts.curTab || 1,
    };

    const mkBtn = (text, onClick, cls) => {
        const b = makeEl('a', { text, class: cls || '' });
        b.getClientRects = () => [{ width: 80, height: 30 }];
        b.click = () => { b._clicked++; onClick(); };
        return b;
    };

    // 标签
    const tab1 = mkBtn('1 视频', () => { ev.clickedTabs.push(1); }, 'tab');
    const tab2 = mkBtn('2 章节测验', () => { ev.clickedTabs.push(2); }, 'tab');
    if (ev.curTab === 1) tab1._c.add('cur'); else tab2._c.add('cur');

    // 弹窗按钮
    const goBtn = mkBtn('去学习', () => { ev.clickedGo++; ev.dialogOpen = false; });
    const dlgNextBtn = mkBtn('下一节', () => { ev.clickedDialogNext++; ev.dialogOpen = false; });

    const dlgTitle = makeEl('div', { text: '提示' });
    const dlgText = makeEl('div', { text: '当前章节还有任务点未完成，是否去完成？' });
    const dlgInner = [dlgTitle, dlgText, goBtn, dlgNextBtn];
    dlgInner.forEach((e) => { e.getClientRects = () => [{ width: 80, height: 30 }]; });

    const dialogBox = makeEl('div', { class: 'aui_outer' });
    dialogBox.getClientRects = () => [{ width: 400, height: 200 }];
    dialogBox.querySelectorAll = (sel) => (/a, button, div, span/.test(sel) ? dlgInner : []);
    // 【重要】真实 DOM 里按钮和文本是同一个弹窗容器下的兄弟节点，
    // 生产代码靠 parentElement 向上逐层找「去学习」。
    // 桩里必须把父子关系补上，否则那条路径永远走不通（测试会假失败）。
    dlgInner.forEach((e) => { e.parentElement = dialogBox; });

    // 「下一节」按钮：点了之后弹窗才出现
    const nextBtn = mkBtn('下一节', () => {
        ev.clickedNext++;
        // 【关键】弹窗在点击之后才出现
        if (opts.showDialogOnNext !== false) ev.dialogOpen = true;
        else ev.curTab = 2;
    }, 'prev_next next');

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
            head: makeEl('head'), body: makeEl('body'),
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel !== 'string') return null;
                if (/prevNextFocusNext|prev_next/.test(sel)) return nextBtn;
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];
                // 任务点标签候选
                if (/^a, div, li, span, button$/.test(sel)) {
                    return opts.noTabs ? [] : [tab1, tab2];
                }
                // 弹窗文本扫描
                if (/div, p, span, h3/.test(sel)) {
                    return ev.dialogOpen ? dlgInner : [];
                }
                // 弹窗容器
                if (/aui_outer|layui-layer|dialog|modal|popup/.test(sel)) {
                    return ev.dialogOpen ? [dialogBox] : [];
                }
                // 弹窗按钮扫描
                if (/a, button, div, span/.test(sel)) {
                    return ev.dialogOpen ? dlgInner : [];
                }
                if (/a, button, span, div, input/.test(sel)) {
                    return ev.dialogOpen ? dlgInner : [];
                }
                if (sel === 'iframe') return [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mycourse/studentstudy?chapterId=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener() { }, removeEventListener() { },
        postMessage() { },
        GM_getValue: (k, d) => d,
        GM_setValue() { },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;

    return { sandbox, ev, tab1, tab2, nextBtn, goBtn, dlgNextBtn };
}

function load(opts) {
    const env = buildChapter(opts);
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    // 加速：去掉所有等待
    CX.CFG.human.betweenSectionMs = [1, 2];
    CX.CFG.human.actionGapMs = [1, 2];
    CX.CFG.human.perQuestionMs = [1, 2];
    CX.CFG.human.idleChance = 0;
    return { CX, ...env };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('多任务点 + 迟到弹窗 验证\n' + '='.repeat(60));

    /* ---------- 1. 先查任务点：有就切，不翻页 ---------- */
    console.log('\n1. 翻页前先检查本章是否还有任务点');

    {
        const { CX, ev, tab2, nextBtn } = load({ curTab: 1 });
        // 【v2.53】在视频任务点上，要视频已播完才允许切去测验
        CX.VideoModule._collectAllVideos = () => [{ duration: 100, currentTime: 100 }];

        const moved = await CX.Navigator.next();
        await sleep(80);

        check('★ 检测到下一个任务点并切过去了',
            ev.clickedTabs.includes(2), JSON.stringify(ev.clickedTabs));
        check('★ 没有点「下一节」（先不翻页）',
            ev.clickedNext === 0, String(ev.clickedNext));
        check('next() 返回 true（视为"有进展"）', moved === true, String(moved));
        check('点了的是第 2 个标签', tab2._clicked === 1, String(tab2._clicked));
    }

    /* ---------- 2. 只有一个任务点 → 正常翻页 ---------- */
    console.log('\n2. 本章只有一个任务点 → 正常翻页');

    {
        const { CX, ev } = load({ curTab: 1, noTabs: true, showDialogOnNext: false });

        await CX.Navigator.next();
        await sleep(80);

        check('★ 没有任务点可切', ev.clickedTabs.length === 0,
            JSON.stringify(ev.clickedTabs));
        check('★ 正常点了「下一节」', ev.clickedNext === 1, String(ev.clickedNext));
    }

    /* ---------- 3. 弹窗迟到：点完才出现，也要能处理 ---------- */
    console.log('\n3. ★ 弹窗在点「下一节」之后才出现（核心）');

    {
        const { CX, ev } = load({ curTab: 2, noTabs: true, showDialogOnNext: true });

        const moved = await CX.Navigator.next();
        await sleep(200);

        check('★ 点了「下一节」', ev.clickedNext === 1, String(ev.clickedNext));
        check('★ 弹窗出现后被处理了（点了「去学习」）',
            ev.clickedGo === 1, String(ev.clickedGo));
        check('★ 没有去点弹窗里的「下一节」',
            ev.clickedDialogNext === 0, String(ev.clickedDialogNext));
        check('next() 返回 false（本次没翻页）', moved === false, String(moved));
    }

    /* ---------- 4. 对照：点前检查是查不到的 ---------- */
    console.log('\n4. 对照：点之前检查确实查不到弹窗（证实根因）');

    {
        const { CX, ev } = load({ curTab: 2, noTabs: true, showDialogOnNext: true });

        // 点之前弹窗还没出现
        check('点之前 dialogOpen = false', ev.dialogOpen === false);
        const before = await CX.Navigator._handleUnfinishedDialog();
        check('★ 点之前调用 _handleUnfinishedDialog 返回 false',
            before === false, String(before));
        check('所以旧代码（只在点前检查）必然漏掉', true);
    }

    /* ---------- 5. 内容版本号 ---------- */
    console.log('\n5. 内容版本号（切任务点时 URL 不变，靠它识别）');

    {
        const { CX } = load({ curTab: 1 });
        // 【v2.53】在视频任务点上，要视频已播完才允许切去测验
        CX.VideoModule._collectAllVideos = () => [{ duration: 100, currentTime: 100 }];
        check('★ 有 epoch 机制', typeof CX.Navigator.epoch === 'number',
            String(CX.Navigator.epoch));

        const e0 = CX.Navigator.epoch;
        await CX.Navigator.next();       // 切换任务点 → 应该 bump
        await sleep(80);

        check('★ 切换任务点后 epoch 增加了',
            CX.Navigator.epoch > e0,
            `${e0} → ${CX.Navigator.epoch}`);
    }

    {
        const { CX } = load({ curTab: 1, noTabs: true, showDialogOnNext: false });
        const e0 = CX.Navigator.epoch;
        await CX.Navigator.next();
        await sleep(100);
        check('局部刷新时也会 bump', CX.Navigator.epoch > e0,
            `${e0} → ${CX.Navigator.epoch}`);
    }

    /* ---------- 6. 等待方能识别"切换" ---------- */
    console.log('\n6. 等待方能识别"内容切换"（否则会傻等到超时）');

    {
        const { CX } = load({ curTab: 1 });

        const p = CX.Orchestrator._waitForDelegated();
        // 200ms 后模拟"切了任务点"
        setTimeout(() => CX.Navigator.bumpEpoch('测试'), 200);
        const r = await p;

        check('★ _waitForDelegated 返回 switched', r === 'switched', String(r));
    }

    {
        const { CX } = load({ curTab: 1 });
        // 视频模块"没在跑"，但如果 epoch 变了应优先返回 switched
        CX.VideoModule.running = true;
        const p = CX.Orchestrator._waitForVideoDone();
        setTimeout(() => CX.Navigator.bumpEpoch('测试'), 200);
        const r = await p;
        check('★ _waitForVideoDone 返回 switched', r === 'switched', String(r));
    }

    /* ---------- 7. 源码层面 ---------- */
    console.log('\n7. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ Navigator.next 里先调任务点检查',
            codeOnly.includes('await Orchestrator._gotoNextTaskTab()'));
        check('★ 有"点完再查弹窗"的逻辑',
            codeOnly.includes('_waitAndHandleDialog'));
        check('★ 有轮询等待弹窗的实现',
            codeOnly.includes('async _waitAndHandleDialog('));
        check('★ 有内容版本号', codeOnly.includes('bumpEpoch'));
        check('★ runAuto 不再重复调 _gotoNextTaskTab',
            !codeOnly.includes('await this._gotoNextTaskTab()'));
        check('runAuto 能处理 switched 结果',
            codeOnly.includes("r === 'switched'"));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n多任务点 + 迟到弹窗 验证全部通过 ✓');
    process.exit(0);
})();
