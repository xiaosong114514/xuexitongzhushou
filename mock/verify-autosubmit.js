/* ============================================================================
 * 自动提交开关（v2.45）验证
 * ----------------------------------------------------------------------------
 * 【用户要求】
 *   把自动提交修好；再加一个能开关自动提交的按钮。
 *
 * 【设计】
 *   · 面板按钮「📤 自动提交：关/开」，默认关，点一下切换并记住（Store）
 *   · 开着时：测验填完 → submitCurrent()（含「确认提交?」二次确认）→ 请求翻页
 *   · 关着时：和以前一样，只填答案，提示用户自己点提交
 *   · 通过 postMessage 同步到所有帧（答题在子帧里）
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
    Object.defineProperty(el, 'innerHTML', { get: () => '', set() { }, configurable: true });
    return el;
}

function load() {
    const gmStore = {};
    const doc = {
        readyState: 'complete', hidden: false,
        head: makeEl('head'), body: makeEl('body'),
        createElement: (t) => makeEl(t),
        contains() { return false; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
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
    return { CX, gmStore };
}

(async function main() {
    console.log('自动提交开关（v2.45）验证\n' + '='.repeat(60));

    /* ---------- 1. 默认关 + 面板按钮 ---------- */
    console.log('\n1. ★ 默认关闭，面板有开关按钮');

    {
        const { CX } = load();
        check('★ 默认 autoSubmit = false',
            CX.CFG.behavior.autoSubmit === false, String(CX.CFG.behavior.autoSubmit));
        check('★ 面板 HTML 有自动提交按钮',
            src.includes('id="cx-autosubmit-toggle"') && src.includes('data-act="autosubmit"'));
        check('★ 按钮文案带当前状态',
            src.includes('📤 自动提交：开') && src.includes('📤 自动提交：关'));
    }

    /* ---------- 2. 点一下开 / 再点关 ---------- */
    console.log('\n2. ★ 点按钮切换开关并持久化');

    {
        const { CX, gmStore } = load();

        await CX.UI._handle('autosubmit');
        check('★ 第一次点：开启', CX.CFG.behavior.autoSubmit === true,
            String(CX.CFG.behavior.autoSubmit));
        check('★ 写入 Store（刷新后保持）', gmStore['cx_set_autoSubmit'] === 'true',
            String(gmStore['cx_set_autoSubmit']));

        await CX.UI._handle('autosubmit');
        check('★ 第二次点：关闭', CX.CFG.behavior.autoSubmit === false,
            String(CX.CFG.behavior.autoSubmit));
        check('★ Store 也更新', gmStore['cx_set_autoSubmit'] === 'false',
            String(gmStore['cx_set_autoSubmit']));
    }

    /* ---------- 3. 关着时：填完不提交 ---------- */
    console.log('\n3. ★ 关着时：填完不自动提交（保持原行为）');

    {
        const { CX } = load();
        let submits = 0;
        CX.QuizModule.submitCurrent = async () => { submits++; return true; };
        CX.QuizModule.stats = { total: 3, filled: 3 };

        const r = await CX.Orchestrator.afterQuizDone();
        check('★ 没有调用 submitCurrent', submits === 0, `调用 ${submits} 次`);
        check('★ 返回 false', r === false, String(r));
    }

    /* ---------- 4. 开着时：填完自动提交 ---------- */
    console.log('\n4. ★ 开着时：填完自动提交并请求翻页');

    {
        const { CX } = load();
        CX.CFG.behavior.autoSubmit = true;

        let submits = 0;
        let reqNext = 0;
        CX.QuizModule.submitCurrent = async () => { submits++; return true; };
        CX.QuizModule.stats = { total: 3, filled: 3 };
        CX.Frame.reportToTop = (t) => { if (t === 'request-next') reqNext++; };

        const r = await CX.Orchestrator.afterQuizDone();
        check('★ 调用了 submitCurrent', submits === 1, `调用 ${submits} 次`);
        check('★ 返回 true（已处理）', r === true, String(r));
        check('★ 提交后请求顶层翻页', reqNext === 1, `request-next ${reqNext} 次`);
    }

    /* ---------- 5. 开着时提交失败 → 退回手动 ---------- */
    console.log('\n5. ★ 开着时提交失败：退回「待手动提交」');

    {
        const { CX } = load();
        CX.CFG.behavior.autoSubmit = true;

        let submits = 0;
        CX.QuizModule.submitCurrent = async () => { submits++; return false; };
        CX.QuizModule.stats = { total: 3, filled: 3 };
        CX.Frame.reportToTop = () => { };

        const r = await CX.Orchestrator.afterQuizDone();
        check('★ 尝试过一次提交', submits === 1, `调用 ${submits} 次`);
        check('★ 返回 false（没成功）', r === false, String(r));
    }

    /* ---------- 6. 考试页不自动提交 ---------- */
    console.log('\n6. ★ 考试页不自动提交（只考章节测验）');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 自动提交只挂在测验相关分支',
            /_autoSubmitQuiz\(\)/.test(codeOnly));
        check('★ 考试分支仍写着「等手动交卷」',
            codeOnly.includes('考试已逐屏作答完毕，脚本停下等你手动交卷'));
    }

    /* ---------- 7. 源码层面 ---------- */
    console.log('\n7. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _autoSubmitQuiz 方法', codeOnly.includes('_autoSubmitQuiz()'));
        check('★ 开关持久化到 Store',
            /Store\.set\('autoSubmit'/.test(codeOnly));
        check('★ 开关状态同步到各帧',
            codeOnly.includes("Frame.broadcast('autosubmit'"));
        check('★ 子帧会收到并应用开关',
            /d\.type === 'autosubmit'[\s\S]{0,200}CFG\.behavior\.autoSubmit = on/.test(codeOnly));
        check('★ 提交失败会退回手动提示',
            codeOnly.includes('自动提交没成功'));

        // 【v2.45.2】全自动开关也持久化，翻页刷新后自动恢复
        check('★ 全自动开关写入 Store', codeOnly.includes("Store.set('autoOn'"));
        check('★ 启动时读 Store 恢复全自动', codeOnly.includes("Store.get('autoOn'"));

        // 【v2.48】提交前答案校验（防止交白卷）
        check('★ 有提交前答案校验方法', codeOnly.includes('_validateBeforeSubmit()'));
        check('★ 校验不通过就取消提交',
            /提交前校验未通过[\s\S]{0,400}return false;/.test(codeOnly));
        check('★ 默认要求全部作答', codeOnly.includes('submitRequireAllAnswered'));
        check('★ 校验在点击提交之前',
            codeOnly.indexOf('_validateBeforeSubmit()')
            < codeOnly.indexOf('log.info(\'点击提交\')'));

        // 【v2.49】高正确率模式
        check('★ 高正确率强制思考 max', codeOnly.includes("reasoning_effort = highAcc ? 'max'"));
        check('★ 有多次独立作答 + 多数票', codeOnly.includes('_solveBatchHighAccuracy('));
        // 【v2.50】平时也不故意答错了 —— 答案流水线里不该再有 shouldFakeWrong 调用
        check('★ 不再故意答错（没有 shouldFakeWrong 调用）',
            !/Humanizer\.shouldFakeWrong\(\)/.test(codeOnly));
    }

    /* ---------- 8. ★ 高正确率模式（v2.49） ---------- */
    console.log('\n8. ★ 高正确率模式开关与投票');

    {
        const { CX, gmStore } = load();
        check('默认 highAccuracy = false', CX.CFG.behavior.highAccuracy === false);
        check('面板有高正确率按钮',
            src.includes('id="cx-accuracy-toggle"') && src.includes('data-act="accuracy"'));

        await CX.UI._handle('accuracy');
        check('★ 点一下开启', CX.CFG.behavior.highAccuracy === true,
            String(CX.CFG.behavior.highAccuracy));
        check('★ 写入 Store（刷新后保持）', gmStore['cx_set_highAccuracy'] === 'true',
            String(gmStore['cx_set_highAccuracy']));

        await CX.UI._handle('accuracy');
        check('★ 再点关闭', CX.CFG.behavior.highAccuracy === false,
            String(CX.CFG.behavior.highAccuracy));
    }

    {
        const { CX } = load();
        const QM = CX.QuizModule;
        check('★ 判断题「对」→ A', QM._voteKey({ type: 'judge' }, { answer: '对' }) === 'A');
        check('★ 判断题「错」→ B', QM._voteKey({ type: 'judge' }, { answer: '错' }) === 'B');
        check('★ 填空去空白', QM._voteKey({ type: 'fill' }, { answer: ['中 国'] }) === '中国',
            String(QM._voteKey({ type: 'fill' }, { answer: ['中 国'] })));
    }

    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) { console.log('\n有失败项'); process.exit(1); }
    console.log('\n自动提交开关 验证通过 ✓');
    process.exit(0);
})();
