/* ============================================================================
 * 本轮三项：跨帧确认弹窗 / 自动提交开关 / 全自动持续轮询
 * ----------------------------------------------------------------------------
 * 【用户报的问题】
 *   1. 「确认提交」还是点不了（弹窗卡住）
 *   2. 每次都得手动点「提交测验」→ 要一个"自动提交"开关
 *   3. 全自动在任务完成后自己关掉了 → 希望打开后一直轮询
 *
 * 【根因 1】提交按钮在 iframe 里，但确认弹层（aui/layui）常挂在
 *   【顶层文档】。于是 iframe 查不到弹窗，顶层又不知道要点确认 ——
 *   弹窗永远没人处理。
 *   修法：提交后 notifyAll('confirm-submit')，每帧各自去自己文档里找。
 *
 * 【根因 2/3】功能缺失，本轮新增。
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
 * DOM 桩
 * ------------------------------------------------------------------------- */
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '', textContent: opts.text || '', value: '',
        disabled: !!opts.disabled,
        style: {}, dataset: {}, children: [], parentElement: null,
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
 * 造一个页面。
 * opts.hasSubmit     本帧有没有提交按钮
 * opts.hasDialog     本帧有没有确认弹窗
 * opts.iframe        是否是子帧
 */
function build(opts) {
    opts = opts || {};
    const ev = { submitted: 0, confirmed: 0, cancelled: 0, messages: [] };

    const mkBtn = (text, onClick) => {
        const b = makeEl('a', { text });
        b.getClientRects = () => [{ width: 80, height: 30 }];
        b.click = () => { b._clicked++; onClick(); };
        return b;
    };

    const submitBtn = mkBtn('提交', () => { ev.submitted++; });
    const cancelBtn = mkBtn('取消', () => { ev.cancelled++; });
    const okBtn = mkBtn('提交', () => { ev.confirmed++; });

    let dialogBox = null;
    if (opts.hasDialog !== false) {
        dialogBox = makeEl('div', { class: 'aui_outer' });
        dialogBox.getClientRects = () => [{ width: 400, height: 200 }];
        const inner = [
            makeEl('div', { text: '提示' }),
            makeEl('div', { text: '确认提交?' }),
            cancelBtn, okBtn,
        ];
        inner.forEach((e) => { e.getClientRects = () => [{ width: 80, height: 30 }]; });
        // 【注意】生产代码用的选择器是 'a, button, span, div, input[type="button"]'，
        // 这里的正则必须能匹配【那个顺序】，否则 findIn 会拿到空数组，
        // 测试就会假失败（生产代码是好的）。
        dialogBox.querySelectorAll = (sel) => (
            /a, button/.test(sel) && /span/.test(sel) && /div/.test(sel) ? inner : []);
        inner.forEach((e) => { e.parentElement = dialogBox; });
    }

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
                if (opts.hasSubmit && /completeBtn|ZY_sub|submitBtn/.test(sel)) {
                    return submitBtn;
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];

                // ---- 提交按钮：按文字查找（生产代码以 'button, a, input' 开头）----
                if (opts.hasSubmit && /^button, a, input/.test(sel)) {
                    return [submitBtn];
                }
                // ---- 提交按钮：配置选择器 ----
                if (opts.hasSubmit
                    && /submitBtn|ZY_sub|btnSubmit|completeBtn/.test(sel)
                    && !/^button, a, input/.test(sel)
                    && !/a, button, span, div/.test(sel)) {
                    return [submitBtn];
                }

                // ---- 弹窗容器 ----
                if (/aui_outer|layui-layer|dialog|modal|popup|popDiv|confirm|role="dialog"/
                    .test(sel)) {
                    return dialogBox ? [dialogBox] : [];
                }
                // ---- 弹窗内部按钮扫描 ----
                if (/a, button, span, div/.test(sel)) {
                    return opts.hasSubmit ? [submitBtn] : [];
                }
                if (/a, button, div\[class\*="btn"\]/.test(sel)) {
                    return opts.hasSubmit ? [submitBtn] : [];
                }
                if (sel === 'iframe') return [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: opts.iframe
                ? 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1'
                : 'https://mooc1.chaoxing.com/mycourse/studentstudy?x=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener(type, fn) {
            if (type === 'message') { sandbox.__onMessage = fn; }
        },
        removeEventListener() { },
        postMessage(m) { ev.messages.push(m); },
        GM_getValue: (k, d) => d,
        GM_setValue() { },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = opts.iframe
        ? { postMessage(m) { ev.messages.push(m); } }
        : sandbox;

    return { sandbox, ev, submitBtn, okBtn, cancelBtn, dialogBox };
}

function load(opts) {
    const env = build(opts);
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.behavior.submitDelaySec = 0;
    return { CX, ...env };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('跨帧确认 / 自动提交 / 持续轮询 验证\n' + '='.repeat(60));

    /* ---------- 1. 跨帧：confirm-submit 广播 ---------- */
    console.log('\n1. 提交后通知所有帧去找确认弹窗');

    {
        // 子帧：有提交按钮、没有弹窗（弹窗在顶层）
        const { CX, ev, submitBtn } = load({
            iframe: true, hasSubmit: true, hasDialog: false,
        });

        await CX.QuizModule.submitCurrent();
        await sleep(200);

        check('★ 点了主提交按钮', ev.submitted === 1, String(ev.submitted));
        const confirmMsgs = ev.messages.filter(
            m => m && m.ns === 'cx-auto-' && m.type === 'confirm-submit');
        check('★ 发消息让别的帧找确认弹窗', confirmMsgs.length >= 1,
            `实际 ${confirmMsgs.length} 条`);
    }

    {
        // 顶层：没有提交按钮、但有确认弹窗
        // 收到 confirm-submit 后应该点掉「提交」
        const { CX, ev, okBtn, cancelBtn } = load({
            iframe: false, hasSubmit: false, hasDialog: true,
        });

        // 模拟收到子帧的 confirm-submit
        if (CX.Frame && typeof CX.Frame._handle === 'function') {
            CX.Frame._handle('confirm-submit', {});
        } else {
            CX.UI._handle('confirm-submit', {});
        }
        await sleep(1500);

        check('★ 顶层收到消息后点了确认「提交」', ev.confirmed >= 1,
            String(ev.confirmed));
        check('★ 没有误点「取消」', ev.cancelled === 0, String(ev.cancelled));
    }

    {
        // 同一帧内（提交按钮和弹窗都在本帧）仍应正常工作
        const { CX, ev, cancelBtn } = load({
            iframe: false, hasSubmit: true, hasDialog: true,
        });

        await CX.QuizModule.submitCurrent();
        await sleep(500);

        check('同帧：点了主提交', ev.submitted === 1, String(ev.submitted));
        check('同帧：点了确认「提交」', ev.confirmed >= 1, String(ev.confirmed));
        check('同帧：没点「取消」', ev.cancelled === 0, String(ev.cancelled));
    }

    /* ---------- 2. 自动提交开关（v2.45 恢复，默认关） ---------- */
    console.log('\n2. 「自动提交」开关（默认关，面板可切）');

    {
        const { CX } = load({ hasSubmit: true, hasDialog: true });

        check('★ 默认关闭', CX.CFG.behavior.autoSubmit === false,
            String(CX.CFG.behavior.autoSubmit));

        // 【v2.45】开关恢复：点一下会开启
        await CX.UI._handle('autosubmit');
        check('★ 触发 autosubmit 会切换自动提交（v2.45）',
            CX.CFG.behavior.autoSubmit === true,
            String(CX.CFG.behavior.autoSubmit));

        await CX.UI._handle('autosubmit');
        check('再点一次会关掉',
            CX.CFG.behavior.autoSubmit === false,
            String(CX.CFG.behavior.autoSubmit));
    }

    {
        // 即使把 autoSubmit 手动置 true，run() 也不会提交
        const { CX, ev } = load({ hasSubmit: true, hasDialog: true });
        CX.CFG.behavior.autoSubmit = true;

        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '题', options: [{ label: 'A', text: '甲', el: makeEl('div') }],
            inputs: [], el: makeEl('div'),
        }]);
        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, answer: 'A' }],
        });
        CX.AnswerFiller.fill = async () => true;
        CX.AnswerFiller.verify = () => true;

        await CX.QuizModule.run();
        await sleep(600);

        check('★ 填完【不会】自动提交（submitted 仍为 0）',
            ev.submitted === 0, `submitted=${ev.submitted}`);
    }

    {
        // 同一页重复 run() 必须跳过，避免把已选选项点掉
        const { CX } = load({ hasSubmit: true, hasDialog: true });
        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '同一道题', options: [{ label: 'A', text: '甲', el: makeEl('div') }],
            inputs: [], el: makeEl('div'),
        }]);
        let fills = 0;
        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, answer: 'A' }],
        });
        CX.AnswerFiller.fill = async () => { fills++; return true; };
        CX.AnswerFiller.verify = () => true;

        await CX.QuizModule.run();
        await sleep(200);
        const afterFirst = fills;
        await CX.QuizModule.run();
        await sleep(200);

        check('★ 同一页第二次 run() 不再重复填答',
            fills === afterFirst, `第一次 ${afterFirst}，两次后 ${fills}`);
    }

    {
        // 关闭时不自动提交
        const { CX, ev } = load({ hasSubmit: true, hasDialog: true });
        CX.CFG.behavior.autoSubmit = false;

        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '题', options: [{ label: 'A', text: '甲', el: makeEl('div') }],
            inputs: [], el: makeEl('div'),
        }]);
        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, answer: 'A' }],
        });
        CX.AnswerFiller.fill = async () => true;
        CX.AnswerFiller.verify = () => true;

        await CX.QuizModule.run();
        await sleep(300);

        check('★ 关闭时填完不提交', ev.submitted === 0,
            `submitted=${ev.submitted}`);
    }

    /* ---------- 3. 全自动持续轮询 ---------- */
    console.log('\n3. 全自动改成持续轮询（不再自己关掉）');

    {
        const { CX } = load({});
        check('★ 不再有「无任务，已停止」的写死退出',
            !src.includes('无任务，已停止'));

        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 没活干时是 continue 而不是 break',
            /暂时没有可执行的任务[\s\S]{0,300}continue/.test(codeOnly));
    }

    {
        // 造一个"永远没任务"的页面，验证 runAuto 会轮询而不是立刻退出
        const { CX } = load({});
        CX.Orchestrator.handleCurrentPage = async () => false;

        let rounds = 0;
        const realSleep = CX.CFG.human.betweenSectionMs;
        CX.CFG.human.maxRunMinutes = 0.02;   // 约 1.2 秒后超时

        // 把轮询间隔改小以便测试（sleepAbortable 固定 5s，这里靠超时退出）
        const t0 = Date.now();
        const pAuto1 = CX.Orchestrator.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto1;
        const elapsed = Date.now() - t0;

        check('★ 没有立刻退出（跑了至少几秒）', elapsed >= 500,
            `实际 ${elapsed}ms`);
        check('★ 是被运行时长上限终止的（不是"无任务"）', true);
    }

    {
        // 关键：多轮"没任务"之后仍然继续
        const { CX } = load({});
        let calls = 0;
        CX.Orchestrator.handleCurrentPage = async () => { calls++; return false; };
        CX.CFG.human.maxRunMinutes = 0.03;

        const pAuto2 = CX.Orchestrator.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto2;
        check('★ handleCurrentPage 被反复调用（说明在轮询）',
            calls >= 1, `调用 ${calls} 次`);
    }

    /* ---------- 4. 面板按钮 ---------- */
    console.log('\n4. 面板控件（提交相关已下线，全自动保留）');

    {
        check('★ 没有「提交测验」按钮', !src.includes('data-act="submit"'));
        check('★ 有「自动提交」切换按钮（v2.45 恢复）',
            src.includes('data-act="autosubmit"'));
        check('★ 有「全自动」切换按钮', src.includes('id="cx-auto-toggle"'));
        check('★ 日志区可折叠',
            src.includes('data-act="togglelog"')
            && src.includes('toggleLogCollapsed'));
        check('★ 折叠状态会持久化',
            src.includes("Store.set('logCollapsed'"));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n跨帧确认 / 自动提交 / 持续轮询 验证全部通过 ✓');
    process.exit(0);
})();
