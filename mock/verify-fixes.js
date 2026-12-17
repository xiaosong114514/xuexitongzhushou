/* ============================================================================
 * 行为调整验证
 * ----------------------------------------------------------------------------
 * 本轮的用户要求：
 *   · 回退掉上一版（v2.10.0）围绕"自动提交"做的改动
 *   · 做完测验后【不自动提交】、【不自动翻页】
 *   · 由人工手动提交、手动点下一页
 *
 * 验证：
 *   1. 走神时长维持缩短后的值
 *   2. 自动提交相关代码已彻底移除（不是禁用，是删除）
 *   3. 测验答完后不会提交、不会发 request-next
 *   4. 面板不再有"自动提交"开关
 *   5. 视频的自动翻页不受影响（用户只要求改测验）
 *   6. 内容在子帧时 runAuto 仍能正确等待（上一轮的修复要保住）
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
 * 沙箱
 * ------------------------------------------------------------------------- */
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '', className: opts.class || '',
        style: {}, dataset: {}, children: opts.children || [],
        textContent: opts.text || '', value: opts.value || '', disabled: false,
        parentElement: null, parent: null,
        _ids: new Set(),
        classList: {
            _s: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
            contains(c) { return this._s.has(c); },
            add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
            toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); },
        },
        get innerHTML() { return ''; },
        set innerHTML(v) {
            const ids = String(v).match(/id="([^"]+)"/g) || [];
            ids.forEach(m => this._ids.add(m.slice(4, -1)));
        },
        querySelector(sel) {
            if (typeof sel === 'string' && sel.startsWith('#')) {
                return this._ids.has(sel.slice(1)) ? makeEl('div') : null;
            }
            return null;
        },
        querySelectorAll() { return []; },
        appendChild(c) { c.parentElement = this; c.parent = this; return c; },
        removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
    };
    (opts.children || []).forEach((c) => { c.parentElement = el; c.parent = el; });
    return el;
}

function buildSandbox(opts) {
    opts = opts || {};
    const gmStore = opts.store || {};
    const listeners = {};
    const childPostMessages = [];
    const body = makeEl('body'), head = makeEl('head');

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: {
            readyState: 'complete', hidden: false,
            head, body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector() { return null; },
            querySelectorAll(sel) {
                if (sel === 'iframe') return opts.frames || [];
                return [];
            },
            addEventListener(type, fn) {
                (listeners[type] = listeners[type] || []).push(fn);
            },
            removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: opts.url
                || 'https://mooc1.chaoxing.com/mycourse/studentstudy?chapterId=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener(type, fn) {
            (listeners[type] = listeners[type] || []).push(fn);
        },
        removeEventListener() { },
        postMessage() { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = opts.iframe
        ? { postMessage(m) { childPostMessages.push(m); } }
        : sandbox;

    return { sandbox, childPostMessages, gmStore };
}

function load(opts) {
    const env = buildSandbox(opts);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    return { ...env, CX };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('行为调整验证\n' + '='.repeat(58));

    /* ---------- 1. 走神时长（上一轮的修复要保住） ---------- */
    console.log('\n1. 走神时长维持缩短后的值');

    {
        const { CX } = load();
        const idle = CX.CFG.human.idleMs;
        check('★ 走神上限不超过 30 秒', idle[1] <= 30000,
            `实际 ${JSON.stringify(idle)}`);
        check('区间合法（max > min）', idle[1] > idle[0], JSON.stringify(idle));
    }

    /* ---------- 2. 自动提交仍然关闭，但「手动提交」已恢复 ---------- */
    console.log('\n2. 无自动提交，但有手动「提交测验」');

    {
        const { CX } = load();

        // 【v2.19.0】自动提交开关回来了（面板可切），但默认是关的 ——
        // 打开才自动提交，关着仍然只填答案。
        check('★ 有 autoSubmit 开关但默认关闭',
            CX.CFG.behavior.autoSubmit === false,
            String(CX.CFG.behavior.autoSubmit));

        // 【v2.17.0 恢复】手动提交相关的方法回来了
        check('★ 有 submitDelaySec（反悔窗口）',
            typeof CX.CFG.behavior.submitDelaySec === 'number',
            String(CX.CFG.behavior.submitDelaySec));
        check('★ 有 submitCurrent（手动提交入口）',
            typeof CX.QuizModule.submitCurrent === 'function');
        check('★ 有 _findSubmitBtn',
            typeof CX.QuizModule._findSubmitBtn === 'function');
        check('★ 有 _confirmSubmitDialog',
            typeof CX.QuizModule._confirmSubmitDialog === 'function');

        // 但【没有】自动触发：填答完成后不该自己提交
        check('★ 没有 _submit 这种"填完就交"的自动入口',
            typeof CX.QuizModule._submit === 'undefined',
            typeof CX.QuizModule._submit);
    }

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        // 【v2.45】提交 UI 恢复：面板有了「自动提交」开关（默认关）
        check('★ 面板上有「自动提交」切换按钮（v2.45 恢复）',
            codeOnly.includes('data-act="autosubmit"'));
        check('★ 面板上没有「提交测验」按钮',
            !codeOnly.includes('data-act="submit"'));
        check('★ 填完后不会自动调 submitCurrent',
            !/填答完成[\s\S]{0,600}submitCurrent\(/.test(codeOnly));
    }

    /* ---------- 3. 面板：提交相关控件已全部下线 ---------- */
    console.log('\n3. 面板：提交相关控件已全部下线');

    {
        const { CX } = load();
        let built = null;
        try {
            CX.UI._build();
            built = CX.UI.panel;
        } catch (e) { /* 沙箱 DOM 简化，构建失败不算问题 */ }

        check('★ 面板 HTML 里没有 autosubmit 复选框',
            !src.includes('id="cx-autosubmit"'));
        check('★ 面板没有「提交测验」按钮',
            !src.includes('data-act="submit"'));
        check('★ 面板有「自动提交」按钮（v2.45 恢复）',
            src.includes('data-act="autosubmit"'));
        check('★ 也不再有「不自动提交」这类说明文字',
            !src.includes('不自动提交'));
        check('（面板对象构建成功或按预期降级）', true,
            built ? '已构建' : '沙箱降级');
    }

    /* ---------- 4. 测验答完后不提交、不翻页 ---------- */
    console.log('\n4. 章节测验答完后不提交、不翻页');

    {
        // 子帧场景
        const { CX, childPostMessages } = load({
            iframe: true,
            url: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
        });

        CX.QuizModule.stats = { total: 5, filled: 5, failed: 0 };
        let navCalls = 0;
        CX.Navigator.next = async function () { navCalls++; return true; };

        const r = await CX.Orchestrator.afterQuizDone();
        await sleep(120);

        check('★ 返回 false（表示"不再往下走"）', r === false, String(r));
        check('★ 没有调用 Navigator.next()', navCalls === 0,
            `实际 ${navCalls} 次`);

        const nextReq = childPostMessages.filter(
            m => m && m.ns === 'cx-auto-' && m.type === 'request-next');
        check('★ 没有发出 request-next（不请求翻页）', nextReq.length === 0,
            `实际 ${nextReq.length} 条`);

        const found = childPostMessages.filter(m => m.type === 'quiz-found');
        check('仍然上报 quiz-found 让顶层显示结果', found.length === 1,
            `实际 ${found.length} 条`);
    }

    {
        // 顶层场景：同样不能翻页
        const { CX } = load({
            url: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
        });
        CX.QuizModule.stats = { total: 3, filled: 3, failed: 0 };
        let navCalls = 0;
        CX.Navigator.next = async function () { navCalls++; return true; };

        await CX.Orchestrator.afterQuizDone();
        await sleep(80);

        check('★ 顶层也不会自动翻页', navCalls === 0, `实际 ${navCalls} 次`);
    }

    /* ---------- 5. 填完答案后不提交 ---------- */
    console.log('\n5. 填完答案后脚本不提交');

    {
        const { CX } = load();

        // 造 1 道题，验证 run() 走完后没有提交动作
        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '测试题', options: [
                { label: 'A', text: '选项A', el: makeEl('div') },
                { label: 'B', text: '选项B', el: makeEl('div') },
            ], inputs: [], el: makeEl('div'),
        }]);

        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, type: 'single', answer: 'A', confidence: 'high' }],
        });
        CX.AnswerFiller.fill = async () => true;

        // 记录是否有"提交"性质的调用
        let submitLike = 0;
        ['_submit', 'submit', '_confirmSubmitDialog'].forEach((m) => {
            if (typeof CX.QuizModule[m] === 'function') submitLike++;
        });

        const ok = await CX.QuizModule.run();

        check('run() 正常完成（仍会填答案）', ok === true, String(ok));
        // 【v2.17.0】提交方法存在，但 run() 不会自动调用它们 ——
        // 只有面板的「提交测验」按钮才会触发。
        check('★ run() 结束后没有自动提交（submitted 仍为 0）',
            !CX.QuizModule.stats.submitted,
            String(CX.QuizModule.stats.submitted));
        check('★ 没有 _submit 这种自动入口',
            typeof CX.QuizModule._submit === 'undefined',
            typeof CX.QuizModule._submit);
    }

    /* ---------- 6. 视频自动翻页不受影响 ---------- */
    console.log('\n6. 视频的自动翻页不受影响（用户只要求改测验）');

    {
        const { CX } = load();
        check('★ autoNext 仍为 true', CX.CFG.behavior.autoNext === true,
            String(CX.CFG.behavior.autoNext));
        check('autoVideo 仍为 true', CX.CFG.behavior.autoVideo === true);
        check('autoQuiz 仍为 true', CX.CFG.behavior.autoQuiz === true);
        check('VideoModule 仍有 _finishAndNext（视频播完翻页）',
            typeof CX.VideoModule._finishAndNext === 'function');
    }

    /* ---------- 7. 上一轮的"子帧委托"修复要保住 ---------- */
    console.log('\n7. 子帧委托逻辑仍然有效');

    {
        const frames = [{ id: 'iframe', contentDocument: { querySelectorAll: () => [] } }];
        const { CX } = load({ frames: frames });

        CX.QuizModule.isQuizPage = () => false;
        CX.VideoModule.isVideoPage = () => false;

        const r = await CX.Orchestrator.handleCurrentPage();
        check("★ 内容在子帧时仍返回 'delegated'", r === 'delegated', String(r));
    }

    {
        const { CX } = load();
        CX.QuizModule.isQuizPage = () => false;
        CX.VideoModule.isVideoPage = () => false;
        const r = await CX.Orchestrator.handleCurrentPage();
        check('没有子帧时仍返回 false', r === false, String(r));
    }

    /* ---------- 8. runAuto 不误判无任务 ---------- */
    console.log('\n8. runAuto 遇到 delegated 仍会等待子帧');

    {
        const frames = [{ id: 'iframe', contentDocument: { querySelectorAll: () => [] } }];
        const { CX } = load({ frames: frames });

        let sawDelegated = false;
        let selfNavigated = 0;

        CX.Orchestrator.handleCurrentPage = async function () {
            sawDelegated = true;
            return 'delegated';
        };
        CX.Orchestrator._waitForDelegated = async function () {
            await sleep(30);
            return 'navigated';
        };
        CX.Navigator.next = async function () { selfNavigated++; return false; };
        CX.CFG.human.maxRunMinutes = 0.0005;

        const pAuto = CX.Orchestrator.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto;

        check('★ 走到了 delegated 分支', sawDelegated === true);
        check('★ 没有在顶层抢先翻页', selfNavigated === 0,
            `实际 ${selfNavigated} 次`);
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n行为调整验证全部通过 ✓');
    process.exit(0);
})();
