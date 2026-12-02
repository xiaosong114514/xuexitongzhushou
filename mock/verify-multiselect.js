/* ============================================================================
 * 「多选题选上后再取消」回归验证
 * ----------------------------------------------------------------------------
 * 【现象】多选题的选项被选中后，紧接着又被取消了。
 *
 * 【根因】两个问题叠加：
 *
 *   1. verify() 只判断「有没有任意选项被选中」：
 *          el.querySelectorAll('...:checked, .check_answer, .cur').length > 0
 *      当选项样式不在这个列表里时它【恒为 false】。
 *
 *   2. 校验失败会触发"重试一次"，而重试无条件再点一遍。
 *      学习通是【点击切换】语义 → 刚选上的被点成了取消。
 *
 * 【修法】
 *   · 新增 _isOptionSelected()：能读出选项当前状态
 *   · _fillChoice 变成【幂等】：已选中的跳过，未选中的才点
 *   · verify() 改为三态：true / false / null
 *       null = "这种样式看不懂"，此时【绝不重试】
 *   · 重试只在确定为 false（检测可用且确实没选上）时进行
 *
 * 验证：
 *   1. 幂等性：重复 fill 不会把已选中的点掉
 *   2. 能识别 input:checked / .check_answer / .cur 等选中标记
 *   3. verify 三态语义正确
 *   4. 样式不认识时不会重试（不会取消已选答案）
 *   5. 样式认识且确实失败时会重试，且重试是安全的
 *   6. 单选题也享受同样保护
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
 * DOM 桩：模拟学习通「点击切换」语义的选项
 * ------------------------------------------------------------------------- */

/**
 * 造一个选项元素。
 * @param {string} label   A/B/C/D
 * @param {string} mode    'checkbox' 原生复选框 | 'class-mark' 类名标记
 * @param {Set}    clicked 记录点击次数
 */
function makeOption(label, mode, clicked) {
    const el = {
        tagName: 'DIV', id: '', className: '', style: {}, dataset: {},
        children: [], textContent: `选项${label}`, value: '',
        parentElement: null, parent: null,
        _classes: new Set(),
        _checked: false,
    };

    el.classList = {
        contains: (c) => el._classes.has(c),
        add: (c) => el._classes.add(c),
        remove: (c) => el._classes.delete(c),
        toggle: (c) => (el._classes.has(c) ? el._classes.delete(c) : el._classes.add(c)),
    };

    // 原生 input（checkbox 模式）
    const input = {
        tagName: 'INPUT', type: mode === 'checkbox' ? 'checkbox' : 'radio',
        checked: false, style: {}, dataset: {}, children: [],
        className: '', id: '', textContent: '', value: '',
        classList: { contains: () => false, add() { }, remove() { } },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 60, height: 30, right: 60, bottom: 30 };
        },
        scrollIntoView() { },
        click() { /* 由外层统一处理 */ },
        matches(sel) { return /:checked/.test(sel) && input.checked; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
    };

    // 「未知样式」：没有原生 input，选中只体现在内联样式上（脚本看不出来）
    const hasNativeInput = mode !== 'unknown';

    // 「点击切换」：点一次选中，再点一次取消
    const toggle = () => {
        clicked.push(label);
        if (mode === 'checkbox') {
            input.checked = !input.checked;
        } else if (mode === 'unknown') {
            // 只改内联样式 —— 脚本无法据此判断状态
            el.style.background = el.style.background
                ? '' : 'url(selected.png)';
        } else {
            const mark = el._markClass;
            if (el._classes.has(mark)) el._classes.delete(mark);
            else el._classes.add(mark);
        }
    };

    el.click = toggle;
    // 原生控件被点击时同样是"切换"语义
    input.click = toggle;

    const MARK_CLASSES = ['check_answer', 'cur', 'selected', 'is-checked'];

    // 判断某个选择器片段是否命中（只处理生产代码用到的几种）
    const partMatches = (part, node) => {
        if (/input\[type="(radio|checkbox)"\]/.test(part)) {
            if (!hasNativeInput) return false;
            return node === input && /:checked/.test(part) ? input.checked : node === input;
        }
        if (/aria-checked="true"/.test(part)) return false;
        const m = part.match(/^\.([\w-]+)$/);
        if (m) return el._classes.has(m[1]);
        return false;
    };

    el.matches = (sel) => {
        if (typeof sel !== 'string') return false;
        return sel.split(',').some((p) => partMatches(p.trim(), el));
    };

    el.querySelector = (sel) => {
        if (typeof sel !== 'string') return null;
        for (const p of sel.split(',').map(s => s.trim())) {
            if (/input\[type="(radio|checkbox)"\]/.test(p)) {
                if (!hasNativeInput) continue;
                if (/:checked/.test(p)) { if (input.checked) return input; }
                else return input;
            } else if (/^\.([\w-]+)$/.test(p)) {
                const c = p.slice(1);
                if (el._classes.has(c)) return el;
            }
        }
        return null;
    };

    el.querySelectorAll = (sel) => {
        const one = el.querySelector(sel);
        if (!one) return [];
        return one === input ? [input] : [el];
    };

    el._input = input;
    el._markClass = 'check_answer';
    return el;
}

/** 造一道多选题 */
function makeMultiQuestion(mode, opts) {
    opts = opts || {};
    const clicked = [];
    const options = ['A', 'B', 'C', 'D'].map((label) => {
        const el = makeOption(label, opts.unknownStyle ? 'unknown' : mode, clicked);
        return { label: label, text: '选项' + label, el: el };
    });
    return {
        clicked,
        question: {
            index: 1, type: 'multiple', typeLabel: '多选题',
            stem: '多选题测试', options: options, inputs: [],
            el: {},
        },
    };
}

/* ---------------------------------------------------------------------------
 * 沙箱
 * ------------------------------------------------------------------------- */
function makeSandbox() {
    const gmStore = {};
    const body = { appendChild() { }, querySelector() { return null; } };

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
            head: { appendChild() { } }, body,
            documentElement: { appendChild() { } },
            createElement: () => ({
                style: {}, dataset: {}, classList: { add() { }, remove() { } },
                setAttribute() { }, appendChild() { }, addEventListener() { },
                removeChild() { },
            }),
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: { href: 'https://mooc1.chaoxing.com/x', origin: 'https://mooc1.chaoxing.com' },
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
    return sandbox;
}

function load() {
    const sandbox = makeSandbox();
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.human.actionGapMs = [1, 2];     // 加速测试
    return CX;
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「多选题选上后再取消」回归验证\n' + '='.repeat(60));

    const ANSWER = { answer: 'ABC' };

    /* ---------- 1. 状态检测能力 ---------- */
    console.log('\n1. 能读出选项的选中状态');

    {
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');

        check('未选中时 _isOptionSelected 返回 false',
            CX.AnswerFiller._isOptionSelected(question.options[0].el) === false);

        // 用真实点击来改变状态
        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        check('★ 原生 checkbox 选中后能被识别',
            CX.AnswerFiller._isOptionSelected(question.options[0].el) === true);
    }

    {
        const CX = load();
        const { question } = makeMultiQuestion('class-mark');
        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        check('★ 类名标记(.check_answer)选中后能被识别',
            CX.AnswerFiller._isOptionSelected(question.options[0].el) === true);
    }

    /* ---------- 2. 幂等性：这是本次修复的核心 ---------- */
    console.log('\n2. 幂等性：重复 fill 不会把已选中的点掉');

    for (const mode of ['checkbox', 'class-mark']) {
        const CX = load();
        const { question } = makeMultiQuestion(mode);

        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const afterFirst = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);

        check(`[${mode}] 第一次填充选中了 ABC`,
            afterFirst.join('') === 'ABC', afterFirst.join(''));

        // 【关键】再填一次（模拟旧代码的"重试"）
        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const afterSecond = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);

        check(`★ [${mode}] 第二次填充后仍然是 ABC（没有被取消）`,
            afterSecond.join('') === 'ABC',
            `实际 ${afterSecond.join('') || '(全空)'}`);

        // 第三次也一样
        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const afterThird = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);
        check(`★ [${mode}] 第三次填充后仍是 ABC`,
            afterThird.join('') === 'ABC', afterThird.join(''));
    }

    /* ---------- 3. 幂等性：点击次数不增加 ---------- */
    console.log('\n3. 重复填充不会产生多余点击');

    {
        const CX = load();
        const { question, clicked } = makeMultiQuestion('checkbox');

        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const n1 = clicked.length;

        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const n2 = clicked.length;

        check('★ 第一次填 3 个选项 → 3 次点击', n1 === 3, `实际 ${n1}`);
        check('★ 第二次填充【没有】产生新点击', n2 === n1,
            `实际从 ${n1} 变成 ${n2}`);
    }

    /* ---------- 4. verify 三态语义 ---------- */
    console.log('\n4. verify 的三态语义');

    {
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');

        check('填之前：目标没选中，检测可用 → false',
            CX.AnswerFiller.verify(question, ANSWER) === false);

        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        check('★ 填之后：目标都选中 → true',
            CX.AnswerFiller.verify(question, ANSWER) === true);
    }

    {
        // 不认识的样式：一个都检测不到
        const CX = load();
        const { question } = makeMultiQuestion('unknown');

        const v = CX.AnswerFiller.verify(question, ANSWER);
        check('★ 样式不认识时返回 null（而不是 false）',
            v === null, String(v));
        check('★ null 不会被当成"失败"',
            v !== false, String(v));
    }

    {
        // 部分选中：只选了 A，答案是 ABC
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');
        await CX.AnswerFiller._fillChoice(question, { answer: 'A' }, true);
        const v = CX.AnswerFiller.verify(question, ANSWER);
        check('★ 只选了一部分 → false（检测可用且确实没选全）',
            v === false, String(v));
    }

    /* ---------- 5. 旧逻辑确实会取消（对照） ---------- */
    console.log('\n5. 对照：旧的无条件重试确实会把答案点没');

    {
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');

        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        const good = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el)).length;

        // 复刻旧行为：只看目标选项，无视状态直接再点一遍
        // （旧代码点的是 targets = 答案里匹配到的选项，即 A/B/C）
        question.options
            .filter(o => ANSWER.answer.includes(o.label))
            .forEach((o) => { o.el.click(); });
        const bad = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el)).length;

        check('填入后 3 个选中', good === 3, String(good));
        check('★ 无条件再点一遍 → 变成 0 个选中（复现用户现象）',
            bad === 0, String(bad));
    }

    /* ---------- 6. 多选题只选部分时不会取消已选的 ---------- */
    console.log('\n6. 修正答案后再填：只调整差异部分');

    {
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');

        await CX.AnswerFiller._fillChoice(question, { answer: 'AB' }, true);
        let sel = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);
        check('先选 AB', sel.join('') === 'AB', sel.join(''));

        // 答案改成 ABC：应该只补选 C，A/B 保持不动
        await CX.AnswerFiller._fillChoice(question, ANSWER, true);
        sel = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);
        check('★ 补选 C 后是 ABC，A/B 没有被取消',
            sel.join('') === 'ABC', sel.join(''));
    }

    /* ---------- 7. 单选题同样受保护 ---------- */
    console.log('\n7. 单选题也享受同样保护');

    {
        const CX = load();
        const { question } = makeMultiQuestion('checkbox');
        question.type = 'single';

        await CX.AnswerFiller._fillChoice(question, { answer: 'B' }, false);
        let sel = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);
        check('单选题选中 B', sel.join('') === 'B', sel.join(''));

        await CX.AnswerFiller._fillChoice(question, { answer: 'B' }, false);
        sel = question.options
            .filter(o => CX.AnswerFiller._isOptionSelected(o.el))
            .map(o => o.label);
        check('★ 重复填充后 B 仍然是选中的（没被取消）',
            sel.join('') === 'B', sel.join('') || '(全空)');
    }

    /* ---------- 8. 源码层面确认旧逻辑已删除 ---------- */
    console.log('\n8. 源码层面确认旧的重试逻辑已删除');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 不再有「无条件重试」的写法',
            !codeOnly.includes('if (ok && AnswerFiller.verify'),
            '仍存在旧写法');
        check('★ fill 前会先判断是否已选中',
            codeOnly.includes('_isOptionSelected(opt.el)'));
        check('★ verify 会逐项核对目标选项',
            codeOnly.includes('targets.every(o => this._isOptionSelected(o.el))'));
        check('★ 存在"看不懂就不重试"的分支',
            codeOnly.includes('verdict === null'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「多选题选上后再取消」回归验证全部通过 ✓');
    process.exit(0);
})();
