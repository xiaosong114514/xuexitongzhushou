/* ============================================================================
 * 「提交后出现确认框 → 识别不到 → 又重新作答」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   有时候点提交后弹出「确认提交」框，脚本识别不到，
 *   然后就【重新开始做题】。
 *
 * 【分析】
 *   v2.27.0 起提交已交由人工，脚本不再处理确认框 —— 这是预期行为。
 *   真正的问题是【又会去点选项】：
 *     1. 确认框开着时脚本仍在填答，可能把刚提交的答案改掉
 *     2. "已作答"记录只存在内存里：提交后页面/iframe 一重载，
 *        脚本就"失忆"，于是把同一页重新答一遍
 *
 * 【修法】
 *   1. 屏幕上只要有弹层（含同源父文档）→ 一律不动选项
 *   2. "已作答"指纹写进 GM 存储（answeredSig，30 分钟内有效），
 *      刷新、换帧都不再重复作答
 *   3. 手动点「做测验」时带 force，忽略记录 —— 想强制重做仍然可以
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
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '',
        textContent: opts.text || '',
        value: '', disabled: false,
        style: {}, dataset: {}, children: [], parentElement: null,
        _c: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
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
    el.focus = () => { };
    el.blur = () => { };
    el.click = () => { };
    el.getClientRects = () => (opts.hidden ? [] : [{}]);
    el.getBoundingClientRect = () => (opts.hidden
        ? { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 }
        : { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360 });
    el.scrollIntoView = () => { };
    el.closest = (sel) => (opts.inDialog ? (opts.dialogEl || el) : null);
    el.setAttribute = () => { };
    el.getAttribute = () => null;
    el.contains = () => false;
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * @param opts.gmStore  共用同一个存储（模拟"刷新后"）
 * @param opts.dialogVisible  页面上有可见弹层
 * @param opts.parentDialog   弹层在父文档里
 */
function load(opts) {
    opts = opts || {};
    const gmStore = opts.gmStore || {};

    const questions = opts.questions || [{
        index: 1, type: 'single', typeLabel: '单选题',
        stem: '固定的题干内容',
        options: [{ label: 'A', text: '甲', el: makeEl('div') }],
        inputs: [], el: makeEl('div'),
    }];

    const dialogEl = opts.dialogVisible
        ? makeEl('div', { class: 'aui_outer', id: 'dlg' })
        : null;
    const parentDialogEl = opts.parentDialog
        ? makeEl('div', { class: 'aui_outer', id: 'pdialog' })
        : null;

    const body = makeEl('body');
    const doc = {
        readyState: 'complete', hidden: false, head: makeEl('head'), body,
        createElement: (t) => makeEl(t),
        querySelector(sel) {
            if (opts.dialogVisible && /aui_outer|layui|dialog|modal/.test(sel)) {
                return dialogEl;
            }
            return null;
        },
        querySelectorAll(sel) {
            if (typeof sel === 'string') {
                if (/aui_outer|layui-layer|dialog|modal|popup|popDiv|confirm|role="dialog"/
                    .test(sel)) {
                    return opts.dialogVisible && dialogEl ? [dialogEl] : [];
                }
                if (sel === 'video' || sel === '*' || sel === 'iframe') return [];
            }
            return [];
        },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        defaultView: { __native: true },
    };

    // 父文档（同源）：模拟弹层挂在顶层
    const parentDoc = {
        querySelectorAll(sel) {
            if (typeof sel === 'string'
                && /aui_outer|layui-layer|dialog|modal|popup|popDiv|confirm|role="dialog"/
                    .test(sel)) {
                return opts.parentDialog ? [parentDialogEl] : [];
            }
            return [];
        },
        querySelector() { return null; },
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
    // 顶帧场景：top 指向自己（Frame.isTop() 为 true）；
    // 但要测"弹层挂在父文档"，就得让 parent 指向一个【不同的】文档对象。
    sandbox.top = sandbox;
    if (opts.parentDialog) {
        sandbox.parent = { document: parentDoc };
    } else {
        sandbox.parent = sandbox;
    }

    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;

    // 题目 & 填答打桩
    CX.QuizParser.parseAll = () => questions;
    CX.DeepSeek.chatJSON = async () => ({
        answers: [{ index: 1, answer: 'A', confidence: 'high', reason: 'r' }],
    });
    CX.AnswerFiller.fill = async () => { (opts.onFill || (() => { }))(); return true; };
    CX.AnswerFiller.verify = () => true;

    return { CX, gmStore, doc };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「提交后重复作答」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 弹层检测 ---------- */
    console.log('\n1. ★ 能检测到屏幕上的弹层');

    {
        const { CX } = load({ dialogVisible: true });
        check('★ 有可见弹层时 _dialogOnScreen 为 true',
            CX.QuizModule._dialogOnScreen() === true,
            String(CX.QuizModule._dialogOnScreen()));
    }

    {
        const { CX } = load({});
        check('没有弹层时为 false',
            CX.QuizModule._dialogOnScreen() === false,
            String(CX.QuizModule._dialogOnScreen()));
    }

    /* ---------- 2. 弹层开着时绝不动选项 ---------- */
    console.log('\n2. ★ 确认框开着时不再作答（避免把已提交的答案改掉）');

    {
        let fills = 0;
        const { CX } = load({
            dialogVisible: true,
            onFill: () => { fills++; },
        });

        const r = await CX.QuizModule.run(true);   // 即使 force 也不该动
        await sleep(100);

        check('★ run() 返回 false', r === false, String(r));
        check('★ 一次填答都没发生', fills === 0, `fills=${fills}`);
    }

    /* ---------- 3. 弹层在父文档里也能拦住 ---------- */
    console.log('\n3. ★ 弹层挂在父文档（同源）时也能拦住');

    {
        let fills = 0;
        const { CX } = load({
            parentDialog: true,
            onFill: () => { fills++; },
        });

        const r = await CX.QuizModule.run(true);
        await sleep(100);
        check('★ 父文档有弹层时同样不动', r === false && fills === 0,
            `r=${r} fills=${fills}`);
    }

    /* ---------- 4. 已作答记录写进存储 ---------- */
    console.log('\n4. ★ 「已作答」写进 GM 存储（跨刷新有效）');

    {
        const gmStore = {};
        let fills = 0;
        const { CX } = load({ gmStore, onFill: () => { fills++; } });

        const r = await CX.QuizModule.run();
        await sleep(150);

        check('第一次正常作答', r === true, String(r));
        check('确实填了 1 次', fills === 1, String(fills));
        check('★ 存储里有 answeredSig',
            !!gmStore['cx_set_answeredSig'],
            String(gmStore['cx_set_answeredSig']));
        const rec = JSON.parse(gmStore['cx_set_answeredSig']);
        check('★ 记录里有 sig 和时间', !!rec.sig && !!rec.at,
            JSON.stringify(rec).slice(0, 60));
    }

    /* ---------- 5. 模拟刷新后仍然跳过 ---------- */
    console.log('\n5. ★ 页面/iframe 重载后不再重复作答（核心）');

    {
        const gmStore = {};
        let fills = 0;

        // 第一次：作答并写入存储
        const first = load({ gmStore, onFill: () => { fills++; } });
        await first.CX.QuizModule.run();
        await sleep(150);
        const firstFills = fills;
        check('第一次作答完成', firstFills === 1, String(firstFills));

        // 第二次：全新实例，但共用同一个存储 —— 模拟刷新
        const second = load({ gmStore, onFill: () => { fills++; } });
        const r2 = await second.CX.QuizModule.run();
        await sleep(150);

        check('★ 重载后 run() 返回 false（跳过）', r2 === false, String(r2));
        check('★ 重载后没有再填答一次', fills === firstFills,
            `${firstFills} → ${fills}`);
    }

    /* ---------- 6. force 能强制重做 ---------- */
    console.log('\n6. ★ 手动点「做测验」可以强制重做');

    {
        const gmStore = {};
        let fills = 0;
        const first = load({ gmStore, onFill: () => { fills++; } });
        await first.CX.QuizModule.run();
        await sleep(150);
        const before = fills;

        const second = load({ gmStore, onFill: () => { fills++; } });
        const r = await second.CX.QuizModule.run(true);   // force
        await sleep(150);

        check('★ force=true 时仍会重新作答', r === true && fills > before,
            `r=${r} fills ${before} → ${fills}`);
    }

    /* ---------- 7. 记录过期后允许重做 ---------- */
    console.log('\n7. 记录过期（30 分钟）后不再拦截');

    {
        const gmStore = {};
        // 手工写入一条很旧的记录
        const old = { sig: 'whatever#1#x', at: Date.now() - 31 * 60 * 1000 };
        gmStore['cx_set_answeredSig'] = JSON.stringify(old);

        let fills = 0;
        const { CX } = load({ gmStore, onFill: () => { fills++; } });
        const r = await CX.QuizModule.run();
        await sleep(150);

        check('★ 过期记录不影响作答', r === true && fills === 1,
            `r=${r} fills=${fills}`);
    }

    /* ---------- 8. 不同题目不会被误跳过 ---------- */
    console.log('\n8. ★ 换了一页新题不会被误跳过');

    {
        const gmStore = {};
        let fills = 0;
        const a = load({ gmStore, onFill: () => { fills++; } });
        await a.CX.QuizModule.run();
        await sleep(150);

        // 新题（题干不同）
        const b = load({
            gmStore,
            onFill: () => { fills++; },
            questions: [{
                index: 1, type: 'single', typeLabel: '单选题',
                stem: '完全不同的另一道题',
                options: [{ label: 'A', text: '甲', el: makeEl('div') }],
                inputs: [], el: makeEl('div'),
            }],
        });
        const r = await b.CX.QuizModule.run();
        await sleep(150);

        check('★ 新题照常作答', r === true && fills === 2,
            `r=${r} fills=${fills}`);
    }

    /* ---------- 9. 源码层面 ---------- */
    console.log('\n9. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 用存储保存已作答指纹',
            codeOnly.includes("_SIG_KEY: 'answeredSig'"));
        check('★ 有弹层守卫 _dialogOnScreen',
            codeOnly.includes('_dialogOnScreen()'));
        check('★ run() 支持 force 参数',
            /async run\(force\)/.test(codeOnly));
        check('★ 手动「做测验」传 force',
            codeOnly.includes('QuizModule.run(true)'));
        check('★ 跨帧广播带 force',
            /Frame\.broadcast\('run-quiz', \{ force: true \}\)/.test(codeOnly));
        check('★ 子帧收到 run-quiz 会读 force',
            codeOnly.includes('d.payload && d.payload.force'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「提交后重复作答」回归验证全部通过 ✓');
    process.exit(0);
})();
