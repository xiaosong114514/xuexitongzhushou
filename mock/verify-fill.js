/* ============================================================================
 * 填空题处理 + 各处延迟缩短
 * ----------------------------------------------------------------------------
 * 用户反馈：
 *   1. 要考虑填空题的情况（一框多空 / 多空多答案 / 数量不匹配）
 *   2. 选选项的时长再短点（假思考跳过时 和 正常模式都要短）
 *   3. 点下一页的时长太长
 *
 * 之前的问题：
 *   · `_fillChoice` 里 `pause([400,1200])` 是【硬编码】，不走节奏缩放，
 *     所以调「极速」也快不起来
 *   · `_fillText` 里 `pause([500,1400])` 同样硬编码
 *   · 鼠标轨迹每步 30~110ms、按下抬起 60~180ms 也硬编码
 *   · 翻页后 `sleep(randInt(3000,5000))` 共 9 处硬编码
 *   · 填空题答案不够时用 answers[0] 填满所有空（必然错）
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
        id: opts.id || '', textContent: opts.text || '',
        value: opts.value !== undefined ? opts.value : '',
        disabled: false, style: {}, dataset: {}, children: [],
        parentElement: null, _c: new Set(String(opts.class || '')
            .split(/\s+/).filter(Boolean)),
        _typed: [],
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
    el.getClientRects = () => [{}];
    el.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 });
    el.scrollIntoView = () => { };
    el.closest = () => null;
    el.setAttribute = () => { };
    el.getAttribute = () => null;
    el.contains = () => false;
    el.click = () => { };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

function buildSandbox() {
    const gmStore = {};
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
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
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
    return sandbox;
}

function load() {
    const sandbox = buildSandbox();
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    return CX;
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('填空题 + 延迟缩短 验证\n' + '='.repeat(60));

    /* ---------- 1. 新配置项齐全 ---------- */
    console.log('\n1. 新增的延迟配置项');

    {
        const CX = load();
        const H = CX.CFG.human;

        const need = ['optionClickMs', 'blankGapMs', 'clickSettleMs',
            'mouseStepMs', 'clickHoldMs', 'focusMs', 'typingMs', 'pageLoadMs'];
        need.forEach((k) => {
            check(`★ 配置里有 ${k}`,
                Array.isArray(H[k]) && H[k].length === 2,
                JSON.stringify(H[k]));
        });
        check('★ 有 blankJoin（一框多空的连接符）',
            typeof H.blankJoin === 'string' && H.blankJoin.length > 0,
            String(H.blankJoin));

        // 比旧值短
        check('★ 选选项延迟比原来的 [400,1200] 短',
            H.optionClickMs[1] < 1200 && H.optionClickMs[0] < 400,
            JSON.stringify(H.optionClickMs));
        check('★ 翻页停顿比原来的 [4000,11000] 短得多',
            H.betweenSectionMs[0] < 4000 && H.betweenSectionMs[1] < 11000,
            JSON.stringify(H.betweenSectionMs));
        check('★ 翻页后加载等待比原来的 3000~5000 短',
            H.pageLoadMs[1] < 5000, JSON.stringify(H.pageLoadMs));
    }

    /* ---------- 2. 这些延迟会跟着节奏缩放 ---------- */
    console.log('\n2. ★ 新延迟也走「动作节奏」缩放（以前是硬编码）');

    {
        const CX = load();
        const H = CX.CFG.human;
        CX.Speed.setPacing('normal');
        const base = {
            option: H.optionClickMs.slice(),
            blank: H.blankGapMs.slice(),
            page: H.pageLoadMs.slice(),
            step: H.mouseStepMs.slice(),
            type: H.typingMs.slice(),
        };

        CX.Speed.setPacing('fast');
        check('★ 快档：选选项延迟减半',
            Math.abs(H.optionClickMs[0] - base.option[0] * 0.5) <= 1,
            `${H.optionClickMs[0]} vs ${Math.round(base.option[0] * 0.5)}`);
        check('★ 快档：翻页等待减半',
            Math.abs(H.pageLoadMs[0] - base.page[0] * 0.5) <= 1,
            `${H.pageLoadMs[0]} vs ${Math.round(base.page[0] * 0.5)}`);
        check('快档：打字间隔减半',
            Math.abs(H.typingMs[0] - base.type[0] * 0.5) <= 1,
            `${H.typingMs[0]}`);

        CX.Speed.setPacing('turbo');
        check('★ 极速：选选项延迟 <= 30ms',
            H.optionClickMs[1] <= 30, JSON.stringify(H.optionClickMs));
        check('★ 极速：翻页等待 <= 200ms',
            H.pageLoadMs[1] <= 200, JSON.stringify(H.pageLoadMs));
        check('★ 极速：鼠标轨迹几乎不停',
            H.mouseStepMs[1] <= 10, JSON.stringify(H.mouseStepMs));

        CX.Speed.setPacing('normal');
        check('★ 切回中档：完全恢复基准值（无累积）',
            H.optionClickMs[0] === base.option[0]
            && H.pageLoadMs[0] === base.page[0]
            && H.mouseStepMs[0] === base.step[0],
            `option=${H.optionClickMs[0]}/${base.option[0]} `
            + `page=${H.pageLoadMs[0]}/${base.page[0]}`);
    }

    /* ---------- 3. 填空题：多空多答案 ---------- */
    console.log('\n3. ★ 填空题：多个空 / 多个答案一一对应');

    {
        const CX = load();
        const typed = [];
        CX.Humanizer.type = async (el, text) => { typed.push(text); return true; };
        CX.Humanizer.pause = async () => { };

        const inputs = [makeEl('input'), makeEl('input'), makeEl('input')];
        const q = {
            index: 1, type: 'fill', typeLabel: '填空题',
            stem: '____ 是 A，____ 是 B，____ 是 C',
            options: [], inputs, el: makeEl('div'),
        };

        const ok = await CX.AnswerFiller._fillText(
            q, { answer: ['甲', '乙', '丙'] }, true);

        check('返回成功', ok === true);
        check('★ 三个空分别填了三个不同答案',
            typed.join('|') === '甲|乙|丙', typed.join('|'));
    }

    /* ---------- 4. 填空题：一框多空 ---------- */
    console.log('\n4. ★ 填空题：只有一个输入框但有多个答案 → 合并');

    {
        const CX = load();
        const typed = [];
        CX.Humanizer.type = async (el, text) => { typed.push(text); return true; };
        CX.Humanizer.pause = async () => { };

        const q = {
            index: 2, type: 'fill', typeLabel: '填空题',
            stem: '甲___ 乙___',
            options: [], inputs: [makeEl('input')], el: makeEl('div'),
        };

        const ok = await CX.AnswerFiller._fillText(
            q, { answer: ['甲答案', '乙答案'] }, true);

        check('返回成功', ok === true);
        check('★ 只调用了一次输入', typed.length === 1, String(typed.length));
        check('★ 两个答案被合并进同一个框',
            typed[0].includes('甲答案') && typed[0].includes('乙答案'),
            typed[0]);
        check('★ 用了配置里的连接符',
            typed[0].includes(CX.CFG.human.blankJoin), typed[0]);
    }

    /* ---------- 5. 填空：答案比空少（旧 bug） ---------- */
    console.log('\n5. ★ 答案比空少时不再重复填第一个答案（修 bug）');

    {
        const CX = load();
        const typed = [];
        CX.Humanizer.type = async (el, text) => { typed.push(text); return true; };
        CX.Humanizer.pause = async () => { };

        const q = {
            index: 3, type: 'fill', typeLabel: '填空题',
            stem: '三个空', options: [],
            inputs: [makeEl('input'), makeEl('input'), makeEl('input')],
            el: makeEl('div'),
        };

        await CX.AnswerFiller._fillText(q, { answer: ['唯一答案'] }, true);

        check('★ 只填了 1 个空（不是把同答案贴 3 次）',
            typed.length === 1, `实际填了 ${typed.length} 次`);
        check('★ 填的就是那个答案',
            typed[0] === '唯一答案', typed[0]);
    }

    /* ---------- 6. 填空：答案比空多 ---------- */
    console.log('\n6. 答案比空多时只填前 N 个，多余忽略');

    {
        const CX = load();
        const typed = [];
        CX.Humanizer.type = async (el, text) => { typed.push(text); return true; };
        CX.Humanizer.pause = async () => { };

        const q = {
            index: 4, type: 'fill', typeLabel: '填空题',
            stem: '两个空', options: [],
            inputs: [makeEl('input'), makeEl('input')],
            el: makeEl('div'),
        };

        await CX.AnswerFiller._fillText(q, { answer: ['甲', '乙', '丙'] }, true);

        check('★ 只填了 2 次（空的数量）', typed.length === 2,
            String(typed.length));
        check('★ 填的是前两个', typed.join('|') === '甲|乙', typed.join('|'));
    }

    /* ---------- 7. 填空：没有输入框 ---------- */
    console.log('\n7. 填空题找不到输入框时不崩');

    {
        const CX = load();
        CX.Humanizer.type = async () => true;
        const q = {
            index: 5, type: 'fill', typeLabel: '填空题',
            stem: 'x', options: [], inputs: [], el: makeEl('div'),
        };
        let err = null, r = null;
        try { r = await CX.AnswerFiller._fillText(q, { answer: '甲' }, true); }
        catch (e) { err = e; }
        check('不抛异常且返回 false', err === null && r === false,
            err ? err.message : String(r));
    }

    /* ---------- 8. 填空：空答案 ---------- */
    console.log('\n8. 填空题答案为空时不乱填');

    {
        const CX = load();
        const typed = [];
        CX.Humanizer.type = async (el, text) => { typed.push(text); return true; };
        CX.Humanizer.pause = async () => { };

        const q = {
            index: 6, type: 'fill', typeLabel: '填空题',
            stem: 'x', options: [], inputs: [makeEl('input')], el: makeEl('div'),
        };
        const r = await CX.AnswerFiller._fillText(q, { answer: ['', '  '] }, true);
        check('★ 全是空答案时不做任何输入', typed.length === 0,
            JSON.stringify(typed));
        check('返回 false', r === false, String(r));
    }

    /* ---------- 9. 单选/多选仍正常 ---------- */
    console.log('\n9. 选择题路径未受影响');

    {
        const CX = load();
        CX.CFG.human.optionClickMs = [1, 2];
        let clicks = 0;
        CX.Humanizer.click = async () => { clicks++; return true; };
        CX.Humanizer.pause = async () => { };

        const opts = ['A', 'B', 'C'].map(l => ({
            label: l, text: '选项' + l, el: makeEl('div'),
        }));
        CX.AnswerFiller._isOptionSelected = () => false;

        await CX.AnswerFiller._fillChoice({
            index: 1, type: 'multiple', typeLabel: '多选题',
            stem: 'x', options: opts, inputs: [], el: makeEl('div'),
        }, { answer: ['A', 'C'] }, true);

        check('★ 多选点了 2 个选项', clicks === 2, String(clicks));
    }

    /* ---------- 10. 源码里没有残留的硬编码 ---------- */
    console.log('\n10. 源码里旧的硬编码延迟已清除');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 不再有 pause([400, 1200]) 这种硬编码',
            !codeOnly.includes('pause([400, 1200])'));
        check('★ 不再有 pause([500, 1400])',
            !codeOnly.includes('pause([500, 1400])'));
        check('★ 不再有 sleep(randInt(3000, 5000)) 的翻页等待',
            !codeOnly.includes('sleep(randInt(3000, 5000))'));
        check('★ 不再有 sleep(randInt(30, 110)) 的轨迹等待',
            !codeOnly.includes('sleep(randInt(30, 110))'));
        check('★ 用 optionClickMs',
            codeOnly.includes('CFG.human.optionClickMs'));
        check('★ 用 blankGapMs', codeOnly.includes('CFG.human.blankGapMs'));
        check('★ 用 pageLoadMs', codeOnly.includes('CFG.human.pageLoadMs'));
        check('★ 用 mouseStepMs', codeOnly.includes('CFG.human.mouseStepMs'));
        check('★ 新键都在 PACING_KEYS 里',
            /PACING_KEYS[\s\S]{0,700}optionClickMs/.test(codeOnly)
            && /PACING_KEYS[\s\S]{0,900}pageLoadMs/.test(codeOnly));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n填空题 + 延迟缩短 验证全部通过 ✓');
    process.exit(0);
})();
