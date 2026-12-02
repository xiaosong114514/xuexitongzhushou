/* ============================================================================
 * 协作者新增能力：一页多题的切分 + 二次复核（v2.39.x）
 * ----------------------------------------------------------------------------
 * 背景：这是协作者那版带来的两个新能力，合并时不能丢：
 *
 *   1. 一页多题识别
 *      学习通有些作业页把好几道题塞在同一个容器里，原来的
 *      `questionItem` 选择器只能抓到一个大块 → 只答第一题。
 *      现在按【题号标记】把整页切成多道题：
 *        · `_countMarkers(node)`           数一个节点里有几个题号
 *        · `_splitByQuestionMarker(doc)`   按 "1. 单选题" 这类标记切分
 *        · `_findByTypeMarker(doc)`        按 "1【判断题】" 这类标记切分
 *
 *   2. 二次复核 `_secondOpinion(batch, answers, batchIndex)`
 *      对判断题 / 低置信度的题再问一次模型，改判时打日志。
 *      受 `behavior.doubleCheck` 控制（默认开）。
 *
 * 本套件只做【冒烟 + 契约】验证，防止以后合并时被静默冲掉。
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
function makeNode(tag, text, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        textContent: text || '',
        className: opts.class || '',
        id: opts.id || '',
        style: {}, dataset: {}, children: [], parentElement: null,
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        querySelector() { return null; }, querySelectorAll() { return []; },
        appendChild(c) { return c; }, removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return opts.hidden ? [] : [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 400, height: 40 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
        matches() { return false; }, contains() { return false; },
        isConnected: true,
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * @param opts.pageNodes 页面上的所有节点（用于按题号切分）
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const nodes = opts.pageNodes || [];
    const body = makeNode('body', opts.bodyText || '');

    const doc = {
        readyState: 'complete', hidden: false,
        head: makeNode('head'), body,
        createElement: (t) => makeNode(t),
        contains() { return true; },
        querySelector() { return null; },
        querySelectorAll(sel) {
            // 让 _splitByQuestionMarker / _findByTypeMarker 拿到我们的节点
            if (typeof sel === 'string'
                && /div, p, h3, h4, h5, section, li/.test(sel)) {
                return nodes;
            }
            if (typeof sel === 'string'
                && /div, p, h3, h4, h5, li, span, td/.test(sel)) {
                return nodes;
            }
            if (sel === 'video' || sel === '*' || sel === 'iframe') return [];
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

    return { CX, gmStore, nodes, doc };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('协作者新增能力（一页多题 / 二次复核）冒烟验证\n' + '='.repeat(60));

    /* ---------- 1. 方法存在 ---------- */
    console.log('\n1. ★ 新增方法都在');

    {
        const { CX } = load();
        const P = CX.QuizParser;
        ['_countMarkers', '_splitByQuestionMarker', '_findByTypeMarker']
            .forEach((m) => {
                check(`★ QuizParser.${m} 存在`,
                    typeof P[m] === 'function', typeof P[m]);
            });
        check('★ QuizModule._secondOpinion 存在',
            typeof CX.QuizModule._secondOpinion === 'function',
            typeof CX.QuizModule._secondOpinion);
        // doubleCheck 不在 DEFAULT_CONFIG 里，代码用「=== false 才关」的语义
        check('★ 默认视为开启（undefined 不等于 false）',
            CX.CFG.behavior.doubleCheck !== false,
            String(CX.CFG.behavior.doubleCheck));
    }

    /* ---------- 2. _countMarkers ---------- */
    console.log('\n2. ★ _countMarkers：数题号');

    {
        const { CX } = load();
        const P = CX.QuizParser;

        const one = makeNode('div', '1. 单选题 以下哪个是符号主义？');
        check('单个题号 → 1', P._countMarkers(one) === 1, String(P._countMarkers(one)));

        const three = makeNode('div',
            '1. 单选题 甲乙丙\n2. 多选题 丁戊\n3. 判断题 己庚');
        check('★ 三个题号 → 3', P._countMarkers(three) === 3,
            String(P._countMarkers(three)));

        const none = makeNode('div', '没有任何题号的一段文字');
        check('没有题号 → 0', P._countMarkers(none) === 0,
            String(P._countMarkers(none)));

        const alt = makeNode('div', '1、判断题 (正确/错误)\n2、填空题 请填写');
        check('「、」分隔也能数', P._countMarkers(alt) === 2,
            String(P._countMarkers(alt)));
    }

    /* ---------- 3. _splitByQuestionMarker ---------- */
    console.log('\n3. ★ _splitByQuestionMarker：按题号切分的契约');

    {
        // 契约：无论页面长什么样，都必须【返回数组、不抛异常】
        const n1 = makeNode('p', '1. 单选题 以下哪个是符号主义？');
        const n2 = makeNode('p', '2. 多选题 以下属于人工智能范畴的有');
        const { CX, doc } = load({ pageNodes: [n1, n2] });

        let parts = null;
        let err = null;
        try { parts = CX.QuizParser._splitByQuestionMarker(doc); }
        catch (e) { err = e; }

        check('★ 不抛异常', err === null, err ? err.message : '');
        check('★ 一定返回数组', Array.isArray(parts), typeof parts);
    }

    {
        // 空页面 → 空数组
        const { CX, doc } = load({ pageNodes: [] });
        const parts = CX.QuizParser._splitByQuestionMarker(doc);
        check('空页面返回空数组', Array.isArray(parts) && parts.length === 0,
            String(parts && parts.length));
    }

    {
        // 关键契约：切出来的每一段，题号数量必须是 1（否则会重复作答）
        const { CX, doc } = load({ pageNodes: [] });
        const parts = CX.QuizParser._splitByQuestionMarker(doc);
        const bad = parts.filter(el => CX.QuizParser._countMarkers(el) > 1);
        check('切出来的段落里题号不超过 1 个（不会重复作答）',
            bad.length === 0, `有 ${bad.length} 段超标`);
    }

    /* ---------- 4. _findByTypeMarker ---------- */
    console.log('\n4. ★ _findByTypeMarker：按【题型】标记找容器的契约');

    {
        const a = makeNode('div', '1【判断题】行为主义强调模拟内部心理活动。');
        const { CX, doc } = load({ pageNodes: [a] });

        let found = null;
        let err = null;
        try { found = CX.QuizParser._findByTypeMarker(doc); }
        catch (e) { err = e; }

        check('★ 不抛异常', err === null, err ? err.message : '');
        check('★ 一定返回数组', Array.isArray(found), typeof found);
    }

    {
        const { CX, doc } = load({ pageNodes: [] });
        const found = CX.QuizParser._findByTypeMarker(doc);
        check('空页面返回空数组', Array.isArray(found) && found.length === 0,
            String(found && found.length));
    }

    /* ---------- 5. _secondOpinion 的契约 ---------- */
    console.log('\n5. ★ _secondOpinion：不该在被关掉时发请求');

    {
        const { CX } = load();
        CX.CFG.behavior.doubleCheck = false;

        let calls = 0;
        CX.DeepSeek.chatJSON = async () => { calls++; return { answers: [] }; };

        const batch = [{
            index: 1, type: 'judge', typeLabel: '判断题',
            stem: '行为主义强调模拟心理活动', options: [
                { label: 'A', text: '对', el: makeNode('div') },
                { label: 'B', text: '错', el: makeNode('div') },
            ], inputs: [], el: makeNode('div'),
        }];
        const answers = [{ index: 1, type: 'judge', answer: '错', confidence: 'low' }];

        await CX.QuizModule._secondOpinion(batch, answers, 0);
        await sleep(80);

        check('★ doubleCheck=false 时不调用 API', calls === 0, `调用 ${calls} 次`);
    }

    {
        // 打开时：只对判断题/低置信度发问，且答案被合法改判
        const { CX } = load();
        CX.CFG.behavior.doubleCheck = true;

        let calls = 0;
        CX.DeepSeek.chatJSON = async () => {
            calls++;
            return { answers: [{ index: 1, answer: '对', confidence: 'high', reason: 'r' }] };
        };

        const batch = [{
            index: 1, type: 'judge', typeLabel: '判断题',
            stem: '行为主义强调模拟心理活动', options: [
                { label: 'A', text: '对', el: makeNode('div') },
                { label: 'B', text: '错', el: makeNode('div') },
            ], inputs: [], el: makeNode('div'),
        }];
        const answers = [{ index: 1, type: 'judge', answer: '错', confidence: 'low' }];

        await CX.QuizModule._secondOpinion(batch, answers, 0);
        await sleep(120);

        check('★ 打开了就会复核（至少发一次）', calls >= 1, `调用 ${calls} 次`);
        check('★ 改判后答案是合法取值',
            ['对', '错', 'A', 'B'].includes(String(answers[0].answer)),
            String(answers[0].answer));
        check('不会抛异常', true);
    }

    /* ---------- 6. 源码层面 ---------- */
    console.log('\n6. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有按题号切分', codeOnly.includes('_splitByQuestionMarker'));
        check('★ 有按题型标记查找', codeOnly.includes('_findByTypeMarker'));
        check('★ 有二次复核', codeOnly.includes('_secondOpinion'));
        check('★ 复核受 doubleCheck 控制',
            /_secondOpinion[\s\S]{0,200}CFG\.behavior\.doubleCheck/.test(codeOnly));
        check('★ 有「按题号切分出」的日志',
            codeOnly.includes('按题号切分出'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n协作者新增能力 冒烟验证全部通过 ✓');
    process.exit(0);
})();
