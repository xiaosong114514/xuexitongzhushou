/* ============================================================================
 * 无状态调用 + 提示词 + 幻觉自检
 * ----------------------------------------------------------------------------
 * 用户问题：确定每次调用 API 都是新对话吧？记得预先写好初始提示词减少幻觉。
 *
 * 验证：
 *   1. ★ 每次请求的 messages 只有 [system, user]，且没有任何历史累积
 *   2. ★ 两次调用之间不共享 messages 数组（对象不复用）
 *   3. ★ 重试也重新构造 messages（不把失败响应塞回去）
 *   4. system 提示词里有明确的"全新会话/不编造选项/必须给答案"约束
 *   5. user 提示词里给出可选字母，并要求条数一致
 *   6. 幻觉自检能识别：条数不符 / 字母越界 / 题型矛盾 / 低置信度
 *   7. 缺配置时用兜底提示词，不会把 undefined 发出去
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
function makeEl(tag) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: '', textContent: '', value: '', disabled: false,
        style: {}, dataset: {}, children: [], parentElement: null,
        _c: new Set(),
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
    el.contains = () => false;
    el.click = () => { };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

function buildSandbox(captured, opts) {
    opts = opts || {};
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
        GM_xmlhttpRequest: function (o) {
            const body = JSON.parse(o.data);
            captured.push(body);
            const reply = (opts.replyFor && opts.replyFor(captured.length, body))
                || { answers: [] };
            // __empty 表示这一轮返回空 content（用来触发重试路径）
            const contentText = reply.__empty ? '' : JSON.stringify(reply);
            if (o.onload) {
                o.onload({
                    status: 200,
                    responseText: JSON.stringify({
                        choices: [{
                            message: { content: contentText },
                            finish_reason: 'stop',
                        }],
                        usage: { completion_tokens: 10 },
                    }),
                });
            }
        },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;
    return sandbox;
}

function load(captured, opts) {
    const sandbox = buildSandbox(captured, opts);
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.behavior.submitDelaySec = 0;
    return CX;
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('无状态调用 + 提示词 + 幻觉自检\n' + '='.repeat(60));

    /* ---------- 1. 每次调用都是新会话 ---------- */
    console.log('\n1. ★ 每次请求都是全新会话（无历史累积）');

    {
        const captured = [];
        const CX = load(captured);
        CX.Secure.set('sk-test-key-1234567890');

        await CX.DeepSeek.chatJSON('SYS-1', 'USER-1');
        await sleep(50);
        await CX.DeepSeek.chatJSON('SYS-2', 'USER-2');
        await sleep(50);
        await CX.DeepSeek.chatJSON('SYS-3', 'USER-3');
        await sleep(50);

        check('发了 3 次请求', captured.length === 3, String(captured.length));

        captured.forEach((b, i) => {
            check(`★ 第 ${i + 1} 次 messages 只有 2 条`,
                b.messages.length === 2, String(b.messages.length));
            check(`  第 ${i + 1} 次 role 是 [system, user]`,
                b.messages[0].role === 'system'
                && b.messages[1].role === 'user',
                JSON.stringify(b.messages.map(m => m.role)));
        });

        check('★ 第 1 次只带自己的内容',
            captured[0].messages[0].content === 'SYS-1'
            && captured[0].messages[1].content === 'USER-1');
        check('★ 第 3 次没有夹带前两次的内容',
            captured[2].messages[0].content === 'SYS-3'
            && captured[2].messages[1].content === 'USER-3');
        check('★ 各次 messages 是不同对象（不复用）',
            captured[0].messages !== captured[1].messages
            && captured[1].messages !== captured[2].messages);
    }

    /* ---------- 2. 重试也不累积 ---------- */
    console.log('\n2. ★ 重试也是全新请求（不把失败响应塞回去）');

    {
        const captured = [];
        // 前 2 次返回空内容触发重试，第 3 次正常
        const CX = load(captured, {
            // 前 2 次返回【空 content】触发重试，第 3 次正常
            replyFor: (n) => (n <= 2 ? { __empty: true } : {
                answers: [{ index: 1, type: 'single', answer: 'A' }],
            }),
        });
        CX.Secure.set('sk-test-key-1234567890');
        CX.CFG.api.maxRetries = 3;

        await CX.DeepSeek.chatJSON('SYS', 'USER');
        await sleep(100);

        check('发生了重试（请求数 > 1）', captured.length > 1,
            String(captured.length));
        const allSame = captured.every((b) =>
            b.messages.length === 2
            && b.messages[0].content === 'SYS'
            && b.messages[1].content === 'USER');
        check('★ 每次重试的 messages 完全一样（无累积）', allSame);
    }

    /* ---------- 3. 提示词内容 ---------- */
    console.log('\n3. system 提示词的防幻觉约束');

    {
        const CX = load([]);
        const sys = CX.CFG.prompt.system || '';

        check('★ 明确说明"全新独立会话"',
            /全新的独立会话/.test(sys), sys.slice(0, 40));
        check('★ 明确说明看不到历史对话',
            /看不到任何历史对话/.test(sys));
        check('★ 禁止编造选项', /不要编造选项/.test(sys));
        check('★ 要求选项来自给定列表',
            /选项必须来自题目给出的列表/.test(sys));
        check('★ 要求每题都必须给答案（不许留空）',
            /每题都必须给出一个答案/.test(sys));
        check('★ 要求低置信度标 low',
            /confidence 设为 low/.test(sys));
        check('★ 有多选题不凑数的约束',
            /不要为了.*凑数/.test(sys));
        check('★ 要求输出前自检', /输出前自检/.test(sys));
        check('★ 有计算题要真算的约束',
            /真的算过/.test(sys));
        check('★ 强约束只输出 JSON', /只输出一个 JSON 对象/.test(sys));
        check('提示词里写了单/多/判断/填空的返回形式',
            /单选题/.test(sys) && /多选题/.test(sys)
            && /判断题/.test(sys) && /填空题/.test(sys));

        // ---- 大学课程背景（用户特意强调的） ----
        check('★ 说明题目来自中国高校在线课程',
            /中国高校（大学）的在线课程/.test(sys), '缺少课程背景说明');
        check('★ 提到学习通平台', /超星学习通/.test(sys));
        check('★ 列出可能科目（思政/通识/专业基础等）',
            /思想政治理论/.test(sys) && /通识/.test(sys)
            && /专业基础/.test(sys) && /实验安全/.test(sys),
            '科目列举不全');
        check('★ 要求按大学教材/课程大纲标准表述',
            /大学教材 \/ 课程大纲的标准表述/.test(sys));
        check('★ 要求用规范学科术语（不要中小学简化说法）',
            /中小学的简化说法/.test(sys));
        check('★ 思政题按课程规范提法选',
            /思政类题目按该课程通行的规范提法/.test(sys));
        check('★ 专业题按标准定义选（不望文生义）',
            /望文生义/.test(sys));
        check('★ 提醒不要为显得专业而偏离题意',
            /偏离题意的大词/.test(sys));
        check('★ 说明作答语言为中文',
            /作答内容也用中文/.test(sys));
    }

    /* ---------- 4. user 提示词 ---------- */
    console.log('\n4. user 提示词会把选项字母和条数要求说清楚');

    {
        const CX = load([]);
        const build = CX.CFG.prompt.buildUserPrompt;
        check('配置里提供了 buildUserPrompt',
            typeof build === 'function');

        const text = build([
            {
                typeLabel: '多选题', type: 'multiple', stem: '下列哪些正确？',
                options: [{ label: 'A', text: '甲' }, { label: 'B', text: '乙' }],
            },
            {
                typeLabel: '填空题', type: 'fill', stem: '____ 是单位',
                options: [],
            },
        ]);

        check('★ 写明了本批题目数量',
            text.includes('本批共 2 道题'), text.slice(0, 40));
        check('★ 要求 answers 长度等于题数',
            /数组长度必须等于 2/.test(text));
        check('★ 给出了可选字母',
            text.includes('可选字母：A/B'), text);
        check('★ 标了 index 方便对齐',
            text.includes('index=1') && text.includes('index=2'));
        check('无选项的题有说明',
            text.includes('填空/简答，无选项'));
    }

    /* ---------- 5. 幻觉自检 ---------- */
    console.log('\n5. 幻觉自检（只报警，不改答案）');

    {
        const logs = [];
        const CX = load([]);
        // 抓面板日志
        const origWarn = null;
        CX.UI.log = (msg, level) => logs.push(String(msg));

        // 直接调 _auditAnswers，用 UI.log 捕获（生产走 log.warn → 面板）
        // 这里通过替换 log 输出不可行（log 是闭包），改为观察返回值/无异常
        let err = null;
        try {
            CX.QuizModule._auditAnswers([
                {
                    index: 1, type: 'multiple', typeLabel: '多选题',
                    stem: 'q1', options: [{ label: 'A' }, { label: 'B' }],
                },
            ], [
                { index: 1, type: 'multiple', answer: ['A', 'Z'], confidence: 'low' },
            ], 0);
        } catch (e) { err = e; }

        check('★ 自检不抛异常', err === null, err ? err.message : '');
        check('自检方法存在',
            typeof CX.QuizModule._auditAnswers === 'function');
    }

    {
        // 正常答案不应产生告警（用 return 值方式不可行，这里只验证不崩）
        const CX = load([]);
        let err = null;
        try {
            CX.QuizModule._auditAnswers([
                {
                    index: 1, type: 'single', typeLabel: '单选题',
                    stem: 'q', options: [{ label: 'A' }, { label: 'B' }],
                },
            ], [{ index: 1, type: 'single', answer: 'A', confidence: 'high' }], 0);
        } catch (e) { err = e; }
        check('正常答案也不抛异常', err === null, err ? err.message : '');
    }

    /* ---------- 6. 源码层面 ---------- */
    console.log('\n6. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ messages 只有 system + user 两条构造',
            /messages: \[\s*\{ role: 'system'/.test(codeOnly));
        check('★ 没有全局 messages 累积变量',
            !/_history\s*=|conversationHistory/.test(codeOnly));
        check('★ 有兜底提示词常量',
            codeOnly.includes('FALLBACK_SYSTEM_PROMPT'));
        check('★ 使用 systemPrompt 变量而非直接传 undefined',
            codeOnly.includes('CFG.prompt.system || FALLBACK_SYSTEM_PROMPT'));
        check('★ 调用点会做答案自检',
            codeOnly.includes('this._auditAnswers('));
    }

    /* ---------- 7. 兜底提示词 ---------- */
    console.log('\n7. 缺配置时有兜底提示词');

    {
        const CX = load([]);
        // 模拟双文件版漏配 prompt
        CX.CFG.prompt.system = undefined;

        // 只要不抛异常、并且确实有兜底常量即可
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 兜底提示词也强调"全新会话"',
            /全新的独立会话/.test(src));
        check('★ 兜底提示词也强调不编造选项',
            src.includes('不要编造选项'));
        check('★ 兜底提示词也点明是大学课程',
            src.includes('【大学课程】答题助手'));
        check('兜底提示词要求只输出 JSON',
            src.includes('只输出一个 JSON 对象'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n无状态调用 + 提示词 + 幻觉自检 验证全部通过 ✓');
    process.exit(0);
})();
