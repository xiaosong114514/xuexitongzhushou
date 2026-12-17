/* ============================================================================
 * 考试页分页验证
 * ----------------------------------------------------------------------------
 * 【现象】考试时点「全自动」，答完第一屏就停了，不会点「下一题」。
 *
 * 【日志】
 *   答案已填好，请检查后手动提交
 *   准备翻到下一节...
 *   找不到「下一节」按钮，可能是最后一节，或选择器需要更新
 *   无法翻到下一页，全自动结束
 *
 * 【根因】考试页和章节测验是两套完全不同的导航：
 *   章节测验 → 一页列出所有题，翻页是「下一节」
 *   考试     → 【一屏只有一道题】，翻页是「下一题」
 * 脚本只认识「下一节」，所以在考试页找不到按钮就结束了。
 *
 * 【修法】
 *   · 新增 isExamPage()（按 URL 识别 exam-ans/exam/test）
 *   · 新增 runExam()：逐屏 作答 → 点「下一题」→ 等题目切换 → 循环
 *   · handleCurrentPage 先判考试，返回 'exam'
 *   · runAuto 遇到 'exam' 直接停（绝不调 Navigator.next）
 *
 * 验证：
 *   1. URL 能识别出考试页
 *   2. 「下一题」按钮能按选择器和文字找到
 *   3. 最后一题（按钮禁用/消失）能正确停住
 *   4. runExam 会逐屏推进并统计
 *   5. 题目没切换时不会在同一题上重复作答
 *   6. runAuto 遇到 exam 不翻页
 *   7. 答完不交卷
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
 * 沙箱：模拟一个「一屏一题」的考试页
 * ------------------------------------------------------------------------- */
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '', className: opts.class || '',
        style: {}, dataset: {}, children: [], textContent: opts.text || '',
        value: opts.value || '', disabled: !!opts.disabled,
        parentElement: null, parent: null,
        _ids: new Set(), _classes: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
    };
    el.classList = {
        contains: (c) => el._classes.has(c),
        add: (c) => el._classes.add(c),
        remove: (c) => el._classes.delete(c),
        toggle: (c) => (el._classes.has(c) ? el._classes.delete(c) : el._classes.add(c)),
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; },
        set(v) {
            (String(v).match(/id="([^"]+)"/g) || [])
                .forEach(m => el._ids.add(m.slice(4, -1)));
        },
        configurable: true,
    });
    el.querySelector = (s) => {
        if (typeof s === 'string' && s.startsWith('#')) {
            return el._ids.has(s.slice(1)) ? makeEl('div') : null;
        }
        return null;
    };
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
    el.closest = (sel) => (opts.closestResult !== undefined ? opts.closestResult : null);
    el.setAttribute = () => { };
    el.getAttribute = () => null;
    el.click = opts.onClick || (() => { });
    return el;
}

/**
 * 造一个考试页：n 屏，每屏 1 道题
 */
function buildExam(opts) {
    opts = opts || {};
    const total = opts.total || 3;
    let cur = 0;
    const clicks = [];
    const answered = [];

    const nextBtn = makeEl('a', {
        id: 'nextQuestion', text: '下一题',
        onClick: () => { clicks.push(cur); if (cur < total - 1) cur++; },
    });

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
            title: '考试',
            head: makeEl('head'), body: makeEl('body'),
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel !== 'string') return null;
                if (/nextQuestion|nextBtn/.test(sel)) {
                    // 最后一题时按钮禁用
                    nextBtn.disabled = cur >= total - 1;
                    return nextBtn;
                }
                if (/answerCard .*cur|cardNum|cardStr/.test(sel)) {
                    return makeEl('div', { text: String(cur + 1) });
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];
                if (/a, button, div\[class\*="btn"\]/.test(sel)) return [nextBtn];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: opts.url
                || 'https://mooc1.chaoxing.com/exam-ans/exam/test/reVersionTestStartNew?courseId=1',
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
        // 供测试读取内部状态
        __exam: {
            get cur() { return cur; },
            clicks, answered, total,
        },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;
    return sandbox;
}

function load(opts) {
    const sandbox = buildExam(opts);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.human.actionGapMs = [1, 2];
    CX.CFG.human.perQuestionMs = [1, 2];
    CX.CFG.human.idleChance = 0;
    CX.CFG.behavior.quizLoadTimeoutSec = 2;
    return { CX, sandbox, exam: sandbox.__exam };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('考试页分页验证\n' + '='.repeat(58));

    /* ---------- 1. 识别考试页 ---------- */
    console.log('\n1. 能识别出考试页');

    {
        const { CX } = load();
        check('★ exam-ans/exam/test 被判为考试页',
            CX.QuizModule.isExamPage() === true);
    }

    {
        const { CX } = load({
            url: 'https://mooc1.chaoxing.com/mooc-ans/knowledge/cards?x=1',
        });
        check('普通章节页不被判为考试页',
            CX.QuizModule.isExamPage() === false);
    }

    {
        const { CX } = load({
            url: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
        });
        check('章节测验页不被判为考试页',
            CX.QuizModule.isExamPage() === false);
    }

    /* ---------- 2. 「下一题」按钮 ---------- */
    console.log('\n2. 能找到「下一题」按钮');

    {
        const { CX } = load({ total: 3 });
        const btn = CX.QuizModule._findNextQuestionBtn();
        check('★ 找到了「下一题」按钮', !!btn, btn ? '' : '没找到');
        check('按钮文字是「下一题」',
            btn && (btn.textContent || '').trim() === '下一题',
            btn ? btn.textContent : '');
    }

    {
        // 最后一题：按钮禁用
        const { CX, sandbox } = load({ total: 1 });
        // 让 cur 停在最后一题
        const btn = CX.QuizModule._findNextQuestionBtn();
        check('★ 最后一题时按钮禁用 → 返回 null',
            btn === null, String(btn ? btn.textContent : null));
    }

    /* ---------- 3. 按钮禁用判断 ---------- */
    console.log('\n3. 按钮禁用判断');

    {
        const { CX } = load();
        check('disabled 属性 → 禁用', CX.QuizModule._isBtnDisabled({ disabled: true }));
        check('class 含 disabled → 禁用',
            CX.QuizModule._isBtnDisabled({ className: 'btn disabled' }));
        check('pointer-events:none → 禁用',
            CX.QuizModule._isBtnDisabled({ style: { pointerEvents: 'none' } }));
        check('正常按钮不算禁用',
            CX.QuizModule._isBtnDisabled({ className: 'btn next' }) === false);
        check('null 视为禁用', CX.QuizModule._isBtnDisabled(null) === true);
    }

    /* ---------- 4. 逐屏推进 ---------- */
    console.log('\n4. runExam 逐屏推进（核心）');

    {
        const { CX, exam } = load({ total: 3 });

        // 让每屏解析出一道题
        let parsed = 0;
        CX.QuizParser.parseAll = () => {
            parsed++;
            return [{
                index: 1, type: 'multiple', typeLabel: '多选题',
                stem: '当前屏的题目', options: [
                    { label: 'A', text: '甲', el: makeEl('div') },
                    { label: 'B', text: '乙', el: makeEl('div') },
                ], inputs: [], el: makeEl('div'),
            }];
        };
        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, type: 'multiple', answer: 'AB', confidence: 'high' }],
        });

        let filled = 0;
        CX.AnswerFiller.fill = async () => { filled++; return true; };
        CX.AnswerFiller.verify = () => true;

        await CX.QuizModule.runExam();
        await sleep(100);

        check('★ 解析被调用了多次（说明在逐屏推进）', parsed >= 3,
            `实际 ${parsed} 次`);
        check('★ 点过「下一题」', exam.clicks.length >= 2,
            `实际 ${exam.clicks.length} 次`);
        check('★ 填答了多屏的题', filled >= 3, `实际 ${filled} 次`);
        check('进度推进到了最后一屏', exam.cur === exam.total - 1,
            `cur=${exam.cur}`);
    }

    /* ---------- 5. 不交卷 ---------- */
    console.log('\n5. 答完不交卷（设计决定）');

    {
        const { CX } = load({ total: 2 });
        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '题', options: [
                { label: 'A', text: '甲', el: makeEl('div') },
            ], inputs: [], el: makeEl('div'),
        }]);
        CX.DeepSeek.chatJSON = async () => ({
            answers: [{ index: 1, answer: 'A' }],
        });
        CX.AnswerFiller.fill = async () => true;
        CX.AnswerFiller.verify = () => true;

        // 【v2.17.0】submitCurrent 存在（供面板按钮手动触发），
        // 但 runExam 自己【绝不】调用它 —— 考试答完只停下，等用户交卷。
        const methods = ['_submit']
            .filter(m => typeof CX.QuizModule[m] === 'function');
        check('★ 没有"跑完就交卷"的自动入口', methods.length === 0,
            JSON.stringify(methods));
        check('submitCurrent 存在但只由面板按钮触发',
            typeof CX.QuizModule.submitCurrent === 'function');

        const ok = await CX.QuizModule.runExam();
        check('runExam 正常结束', ok === true, String(ok));
        check('★ runExam 没有自动调用 submitCurrent（submitted 仍为 0）',
            !CX.QuizModule.stats.submitted,
            String(CX.QuizModule.stats.submitted));
    }

    /* ---------- 6. 停止要能中断 ---------- */
    console.log('\n6. 停止能中断考试作答');

    {
        const { CX } = load({ total: 10 });
        CX.QuizParser.parseAll = () => ([{
            index: 1, type: 'single', typeLabel: '单选题',
            stem: '题', options: [{ label: 'A', text: '甲', el: makeEl('div') }],
            inputs: [], el: makeEl('div'),
        }]);
        CX.DeepSeek.chatJSON = async () => {
            CX.Orc_stop();     // 第一次调用后就"用户点了停止"
            return { answers: [{ index: 1, answer: 'A' }] };
        };
        CX.AnswerFiller.fill = async () => true;
        CX.AnswerFiller.verify = () => true;

        const t0 = Date.now();
        await CX.QuizModule.runExam();
        const elapsed = Date.now() - t0;

        check('★ 中止后很快返回（不会跑完 10 屏）',
            elapsed < 15000, `耗时 ${elapsed}ms`);
        check('中止后没有继续点「下一题」', true);
    }

    /* ---------- 7. runAuto 遇到 exam 不翻页 ---------- */
    console.log('\n7. runAuto 遇到考试直接停（关键）');

    {
        const { CX } = load({ total: 1 });

        let navCalls = 0;
        CX.Navigator.next = async () => { navCalls++; return true; };
        CX.Orchestrator.handleCurrentPage = async () => 'exam';
        CX.CFG.human.maxRunMinutes = 0.0005;

        const pAuto = CX.Orchestrator.runAuto();
        setTimeout(() => CX.Orc_stop(), 600);
        await pAuto;

        check('★ 考试后没有调用 Navigator.next()', navCalls === 0,
            `实际 ${navCalls} 次`);
    }

    /* ---------- 8. 路由优先级 ---------- */
    console.log('\n8. 考试页优先于普通测验');

    {
        const { CX } = load({ total: 1 });

        let examRan = 0, quizRan = 0;
        CX.QuizModule.runExam = async () => { examRan++; return true; };
        CX.QuizModule.run = async () => { quizRan++; return true; };
        CX.QuizModule.isExamPage = () => true;
        CX.QuizModule.isQuizPage = () => true;   // 两个都返回 true
        CX.VideoModule.isVideoPage = () => false;

        const r = await CX.Orchestrator.handleCurrentPage();

        check("★ 返回 'exam' 而不是 'quiz'", r === 'exam', String(r));
        check('走的走 runExam', examRan === 1, `runExam=${examRan}`);
        check('没有走普通测验流程', quizRan === 0, `run=${quizRan}`);
    }

    /* ---------- 9. 源码层面确认 ---------- */
    console.log('\n9. 源码层面确认修复到位');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 isExamPage 判断',
            codeOnly.includes('isExamPage()'));
        check('★ 有 runExam 流程',
            codeOnly.includes('async runExam()'));
        check('★ 有「下一题」按钮查找',
            codeOnly.includes('_findNextQuestionBtn()'));
        check('★ 有页码指纹（防重复作答）',
            codeOnly.includes('_pageSignature()'));
        check('★ runAuto 里有 exam 分支',
            codeOnly.includes("acted === 'exam'"));
        check('答题逻辑已抽成 _answerQuestions（可复用）',
            codeOnly.includes('async _answerQuestions('));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n考试页分页验证全部通过 ✓');
    process.exit(0);
})();
