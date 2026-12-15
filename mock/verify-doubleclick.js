/* ============================================================================
 * 「同一题勾选 2 次 → 反而没选上」回归验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   有时候某个选项被点了两次，结果变成【没选中】。
 *
 * 【根因】
 *   学习通选项是「点击切换」：选中的再点一次 = 取消。
 *   而流程里有一条【校验失败就重试】的路径：
 *
 *     第一次点 A → A 选中（但样式我们不认识，verify 读不出来）
 *     → verify 返回 false（因为 _canDetectSelection 认为"有原生 radio 就能读"）
 *     → 重试 → 再点一次 A → 取消选中
 *
 *   结果就是"勾了两次，反而没选上"。
 *
 * 【修法】
 *   1. 记录本轮点过的选项（_markClicked）
 *   2. 点过的不再点第二次（_wasClicked 守卫）
 *   3. verify 遇到"点过但读不出状态"返回 null（禁止重试）
 *   4. _fillJudge 不再是"无条件点击"，已选中/已点过都跳过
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
 * 桩：选项的"选中状态"读不出来，但里面有原生 radio
 *      —— 这正是触发重复点击的条件
 * ------------------------------------------------------------------------- */
function makeOptionEl(label, opts) {
    opts = opts || {};
    const input = {
        tagName: 'INPUT',
        type: 'radio',
        checked: !!opts.checked,
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 20, height: 20 };
        },
        addEventListener() { }, dispatchEvent() { return true; },
        click() { if (opts.onClick) opts.onClick(); },
    };

    const el = {
        tagName: 'DIV',
        textContent: '选项' + label,
        _label: label,
        style: {}, dataset: {}, children: [], parentElement: null,
        className: '',
        classList: {
            add() { }, remove() { }, contains() { return false; }, toggle() { },
        },
        querySelector(sel) {
            // 只对"找原生输入控件"返回 input；
            // 对 :checked 这类选择器【永远返回 null】→ 模拟"样式读不出来"
            if (typeof sel === 'string' && sel === 'input') return input;
            if (typeof sel === 'string' && sel.indexOf(':checked') >= 0) return null;
            if (typeof sel === 'string'
                && sel.indexOf('input[type="radio"]') >= 0
                && sel.indexOf(':checked') < 0) {
                return input;
            }
            return null;
        },
        querySelectorAll() { return []; },
        matches() { return false; },       // 自身也不是选中样式
        closest() { return null; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 400, height: 40 };
        },
        scrollIntoView() { },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        focus() { },
        setAttribute() { }, getAttribute() { return null; },
        contains() { return false; },
        appendChild(c) { return c; },
    };
    if (opts.onClick) el.click = () => opts.onClick();
    else el.click = () => { };
    return el;
}

function load(opts) {
    opts = opts || {};
    const gmStore = opts.gmStore || {};
    const clickLog = opts.clickLog || [];

    const optA = makeOptionEl('A', {
        onClick: () => clickLog.push('A'),
    });
    const optB = makeOptionEl('B', {
        onClick: () => clickLog.push('B'),
    });

    const question = {
        index: 1,
        type: opts.type || 'single',
        typeLabel: '单选题',
        stem: '固定的题干',
        options: [
            { label: 'A', text: '甲', el: optA },
            { label: 'B', text: '乙', el: optB },
        ],
        inputs: [],
        el: makeOptionEl('DIV'),
    };

    const mkAny = (tag) => ({
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [],
        className: '',
        classList: {
            add() { }, remove() { }, contains() { return false; }, toggle() { },
        },
        get innerHTML() { return ''; },
        set innerHTML(v) { },
        textContent: '', value: '', disabled: false,
        querySelector() { return null; },
        querySelectorAll() { return []; },
        matches() { return false; },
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
    });

    const doc = {
        readyState: 'complete', hidden: false,
        head: mkAny('head'), body: mkAny('body'),
        createElement: mkAny,
        querySelector(sel) {
            return null;
        },
        querySelectorAll(sel) {
            if (typeof sel === 'string'
                && /aui_outer|layui-layer|dialog|modal|popup|popDiv|confirm|role="dialog"/
                    .test(sel)) {
                return [];
            }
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
    CX.CFG.human.optionClickMs = [1, 2];
    CX.CFG.human.perQuestionMs = [1, 2];
    CX.CFG.human.actionGapMs = [1, 2];
    // 【稳定性】关掉"故意答错 8%"的随机性：
    // 它会随机把答案改成 B，让本套件偶发失败（本地单跑 3/3 通过、全量跑偶发红）
    CX.CFG.human.wrongRate = 0;

    CX.QuizParser.parseAll = () => [question];
    CX.DeepSeek.chatJSON = async () => ({
        answers: [{
            index: 1,
            answer: opts.aiAnswer !== undefined ? opts.aiAnswer : 'A',
            confidence: 'high', reason: 'r',
        }],
    });

    return { CX, clickLog, question, optA, optB, gmStore };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「勾选 2 次反而没选上」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 单次填答只点一次 ---------- */
    console.log('\n1. ★ 填一个选项只点一次');

    {
        const { CX, clickLog } = load({});
        const q = CX.QuizParser.parseAll()[0];
        await CX.AnswerFiller.fill(q, { answer: 'A' });
        check('★ 只点了 1 次', clickLog.length === 1, `点了 ${clickLog.length} 次`);
        check('点的是 A', clickLog[0] === 'A', String(clickLog[0]));
    }

    /* ---------- 2. 同一轮重复填答不再点 ---------- */
    console.log('\n2. ★ 同一轮里再填一次不会重复点击');

    {
        const { CX, clickLog } = load({});
        const q = CX.QuizParser.parseAll()[0];
        CX.AnswerFiller._resetClicked();
        await CX.AnswerFiller.fill(q, { answer: 'A' });
        const afterFirst = clickLog.length;
        await CX.AnswerFiller.fill(q, { answer: 'A' });   // 再来一次
        check('★ 第二次点击数为 0', clickLog.length === afterFirst,
            `${afterFirst} → ${clickLog.length}`);
    }

    /* ---------- 3. verify 在"点过但读不出"时返回 null ---------- */
    console.log('\n3. ★ 点过但状态读不出来 → verify 返回 null（禁止重试）');

    {
        const { CX } = load({});
        const q = CX.QuizParser.parseAll()[0];
        CX.AnswerFiller._resetClicked();

        // 先确认这种样式"读不出来"
        check('前提：_isOptionSelected 读不出选中',
            CX.AnswerFiller._isOptionSelected(q.options[0].el) === false);
        check('前提：_canDetectSelection 认为"能检测"（有原生 radio）',
            CX.AnswerFiller._canDetectSelection(q) === true);

        await CX.AnswerFiller.fill(q, { answer: 'A' });
        const v = CX.AnswerFiller.verify(q, { answer: 'A' });

        check('★ verify 返回 null（不是 false）', v === null, String(v));
    }

    /* ---------- 4. 端到端：整轮 run() 只点 1 次 ---------- */
    console.log('\n4. ★ 端到端：整轮 run() 对同一选项只点 1 次（复现原 bug）');

    {
        const { CX, clickLog, gmStore } = load({});
        await CX.QuizModule.run();
        await sleep(200);

        const aClicks = clickLog.filter(x => x === 'A').length;
        check('★ A 只被点了 1 次（旧版会点 2 次导致取消）',
            aClicks === 1, `点了 ${aClicks} 次：${clickLog.join(',')}`);
        check('总共只有 1 次点击', clickLog.length === 1,
            `总 ${clickLog.length} 次`);
    }

    /* ---------- 5. 判断题：已选中就不点 ---------- */
    console.log('\n5. ★ 判断题：已经是目标答案时不再点');

    {
        const { CX, clickLog } = load({ type: 'judge' });
        const q = CX.QuizParser.parseAll()[0];
        q.type = 'judge';
        CX.AnswerFiller._resetClicked();

        // 伪造"已选中"
        CX.AnswerFiller._isOptionSelected = (el) => el === q.options[0].el;
        const ok = await CX.AnswerFiller._fillJudge(q, { answer: '对' });

        check('返回 true', ok === true, String(ok));
        check('★ 没有点击（避免切换成取消）', clickLog.length === 0,
            `点了 ${clickLog.length} 次`);
    }

    /* ---------- 6. 判断题：同一轮不点第二次 ---------- */
    console.log('\n6. ★ 判断题同一轮不点第二次');

    {
        const { CX, clickLog } = load({ type: 'judge' });
        const q = CX.QuizParser.parseAll()[0];
        q.type = 'judge';
        CX.AnswerFiller._resetClicked();
        CX.AnswerFiller._isOptionSelected = () => false;   // 读不出来

        await CX.AnswerFiller._fillJudge(q, { answer: '对' });
        await CX.AnswerFiller._fillJudge(q, { answer: '对' });

        check('★ 只点了 1 次', clickLog.length === 1,
            `点了 ${clickLog.length} 次`);
    }

    /* ---------- 7. 新一轮可以重新点 ---------- */
    console.log('\n7. ★ 新一轮（force/重开）会重置记录');

    {
        const { CX, clickLog, gmStore } = load({});
        await CX.QuizModule.run();
        await sleep(150);
        const first = clickLog.length;

        await CX.QuizModule.run(true);     // force 强制重做
        await sleep(150);

        check('★ force 后可以再点一次', clickLog.length > first,
            `${first} → ${clickLog.length}`);
    }

    /* ---------- 8. 多选：只点没选过的那几个 ---------- */
    console.log('\n8. 多选：已选中的跳过，只点缺的');

    {
        const { CX, clickLog } = load({ type: 'multiple', aiAnswer: ['A', 'B'] });
        const q = CX.QuizParser.parseAll()[0];
        q.type = 'multiple';
        CX.AnswerFiller._resetClicked();
        // A 已选中，B 没选中
        CX.AnswerFiller._isOptionSelected = (el) => el === q.options[0].el;

        await CX.AnswerFiller._fillChoice(q, { answer: ['A', 'B'] }, true);

        check('★ 只点了 B', clickLog.length === 1 && clickLog[0] === 'B',
            clickLog.join(','));
    }

    /* ---------- 9. 源码层面 ---------- */
    console.log('\n9. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有点击记录 _clicked', codeOnly.includes('_clicked: null'));
        check('★ 点击前有 _wasClicked 守卫',
            codeOnly.includes('if (this._wasClicked(opt.el))'));
        check('★ 点击后有 _markClicked',
            codeOnly.includes('this._markClicked(opt.el)'));
        check('★ verify 里"点过就返回 null"',
            /targets\.every\(o => this\._wasClicked\(o\.el\)\)[\s\S]{0,120}return null;/
                .test(codeOnly));
        check('★ 判断题也做了幂等判断',
            /_fillJudge[\s\S]{0,1400}this\._wasClicked\(opt\.el\)/.test(codeOnly));
        check('★ run() 开头重置记录',
            codeOnly.includes('AnswerFiller._resetClicked()'));
        check('Humanizer.click 只触发一次点击（不同时 dispatch + click）',
            !/el\.dispatchEvent\(new MouseEvent\('click'[\s\S]{0,200}el\.click\(\)/.test(codeOnly));
    }

    /* ---------- 10. 填答失败不能算成功 ---------- */
    console.log('\n10. ★ 填答失败必须算 failed（旧版算成了 filled）');

    {
        const { CX, gmStore } = load({});
        CX.AnswerFiller.fill = async () => false;   // 强制填答失败
        CX.QuizModule.stats.filled = 0;
        CX.QuizModule.stats.failed = 0;
        CX.QuizModule.stats.total = 0;

        const r = await CX.QuizModule.run();
        await sleep(150);

        check('★ filled 保持 0', CX.QuizModule.stats.filled === 0,
            `filled=${CX.QuizModule.stats.filled}`);
        check('★ failed 增加', CX.QuizModule.stats.failed > 0,
            `failed=${CX.QuizModule.stats.failed}`);
        check('★ run() 返回 false（没填成功）', r === false, String(r));
        check('★ 一个都没填 → 不记为已作答',
            !gmStore['cx_set_answeredSig'],
            String(gmStore['cx_set_answeredSig']));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「勾选 2 次反而没选上」回归验证全部通过 ✓');
    process.exit(0);
})();
