/* ============================================================================
 * 翻页与编排验证
 * ----------------------------------------------------------------------------
 * 锁定两个用户实际反馈的问题：
 *
 *   「点下一节的时候点多了」
 *   「（视频）无法自动切换到下一节」
 *
 * 根因：
 *   1. handleCurrentPage() 对视频页也返回 true，而 VideoModule.run()
 *      是「启动播放就返回」→ runAuto 立刻翻页 →
 *      每个视频刚一开始播就被跳过，并弹出
 *      「当前章节还有任务点未完成，是否去完成？」
 *
 *   2. Navigator.next() 没有守卫，多个触发来源（ended 事件、子帧
 *      request-next、runAuto 循环、手动点按钮）会叠加，一次翻页被点成多次。
 *
 * 本测试验证：
 *   1. 视频页返回 'video'（不是 true）
 *   2. 测验页返回 'quiz'
 *   3. 无内容返回 false
 *   4. runAuto 遇到视频页【不会】立刻翻页
 *   5. Navigator.next() 冷却期内忽略重复请求
 *   6. Navigator.next() 正在翻页时忽略并发请求
 *   7. 「任务点未完成」弹窗：点「去学习」而不是「下一节」
 *   8. 找不到「去学习」时也不会去点「下一节」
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
        id: opts.id || '',
        className: opts.class || '',
        style: {}, dataset: {}, children: opts.children || [],
        textContent: opts.text || '',
        disabled: false,
        _ids: new Set(),
        classList: {
            _s: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
            contains(c) { return this._s.has(c); },
            add(c) { this._s.add(c); },
            remove(c) { this._s.delete(c); },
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
        appendChild(c) { return c; },
        removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { },
        click() { (opts.onClick || function () { })(); },
    };
    return el;
}

/**
 * 构造沙箱。
 * opts.nextBtn      —— 「下一节」按钮（模拟点击后跳转）
 * opts.dialog       —— 是否插入「任务点未完成」弹窗
 * opts.dialogGoBtn  —— 弹窗里是否有「去学习」按钮
 */
function buildSandbox(opts) {
    opts = opts || {};
    const gmStore = {};
    const clicks = [];          // 记录所有被点击元素的文字
    const postMessages = [];

    // ---- 页面元素 ----
    const nextBtn = opts.nextBtn !== undefined ? opts.nextBtn : makeEl('div', {
        id: 'prevNextFocusNext', class: 'prev_next next', text: '下一节',
        onClick: () => { clicks.push('下一节(页面)'); navClicks++; },
    });
    let navClicks = 0;

    const goBtn = makeEl('a', {
        class: 'bluebtn', text: '去学习',
        onClick: () => { clicks.push('去学习'); },
    });
    const dialogNextBtn = makeEl('a', {
        class: 'jb_btn', text: '下一节',
        onClick: () => { clicks.push('下一节(弹窗)'); navClicks++; },
    });
    const dialogText = makeEl('div', {
        class: 'popWord',
        text: '当前章节还有任务点未完成，是否去完成？',
    });
    const dialog = makeEl('div', { class: 'popDiv' });
    dialog.children = opts.dialogGoBtn === false
        ? [dialogText, dialogNextBtn]
        : [dialogText, goBtn, dialogNextBtn];
    dialogText.parentElement = dialog;
    dialog.querySelectorAll = function () {
        return dialog.children;
    };

    const allEls = [];
    if (opts.dialog) {
        allEls.push(dialogText, dialog);
        dialog.children.forEach(c => allEls.push(c));
    }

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
            readyState: 'complete',
            hidden: false,
            head, body,
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel !== 'string') return null;
                // 翻页按钮
                if (/prevNextFocusNext|prev_next/.test(sel)) {
                    return opts.hasNextBtn === false ? null : nextBtn;
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];
                // 弹窗文字所在的候选集合
                if (/div, p, span|popWord|AlertCon02/.test(sel)) {
                    return opts.dialog ? allEls : [];
                }
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mycourse/studentstudy?chapterId=1',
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

    return { sandbox, clicks, postMessages, nextBtn, goBtn, dialogNextBtn,
        getNavClicks: () => navClicks };
}

function load(opts) {
    const env = buildSandbox(opts);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    // 阻止 boot() 的自动检测干扰测试
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.human.betweenSectionMs = [10, 20];   // 加快测试
    return { ...env, CX };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('翻页与编排验证\n' + '='.repeat(58));

    /* ---------- 1. handleCurrentPage 的返回值 ---------- */
    console.log('\n1. handleCurrentPage() 的返回状态');

    {
        const { CX } = load();
        const O = CX.Orchestrator;

        // 视频页
        CX.VideoModule.isVideoPage = () => true;
        CX.VideoModule.run = async () => true;
        const rv = await O.handleCurrentPage();
        check("★ 视频页返回 'video'（不是 true）", rv === 'video', String(rv));

        // 测验页
        CX.VideoModule.isVideoPage = () => false;
        CX.QuizModule.isQuizPage = () => true;
        CX.QuizModule.run = async () => true;
        const rq = await O.handleCurrentPage();
        check("★ 测验页返回 'quiz'", rq === 'quiz', String(rq));

        // 什么都没识别到
        CX.QuizModule.isQuizPage = () => false;
        const rf = await O.handleCurrentPage();
        check('无内容返回 false', rf === false, String(rf));
    }

    /* ---------- 2. runAuto 遇到视频不会立刻翻页 ---------- */
    console.log('\n2. runAuto 遇到视频页不会立刻翻页（用户反馈的核心）');

    {
        const { CX, getNavClicks } = load();
        const O = CX.Orchestrator;

        // 视频页 + 视频"启动成功"
        CX.VideoModule.isVideoPage = () => true;
        CX.VideoModule.run = async () => true;

        let waitedForVideo = false;
        let navDuringWait = 0;
        const realNext = CX.Navigator.next.bind(CX.Navigator);

        // 监听是否进入「等待视频」分支
        O._waitForVideoDone = async function () {
            waitedForVideo = true;
            navDuringWait = getNavClicks();
            await sleep(80);
            return 'navigated';       // 假装视频播完并翻页了
        };

        // 让 runAuto 很快因超时退出，避免死循环
        CX.CFG.human.maxRunMinutes = 0.0005;   // 约 30ms

        // 记录 Navigator.next 是否被调用
        let nextCalled = 0;
        CX.Navigator.next = async function (...a) {
            nextCalled++;
            return realNext(...a);
        };

        const t0 = Date.now();
        // 【v2.46】runAuto 现在「常开」不会自己结束 —— 测试里跑一会儿就 Orc_stop
        const pAuto = O.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto;
        const elapsed = Date.now() - t0;

        check('★ 进入了「等待视频播放完成」分支', waitedForVideo === true);
        check('★ 启动视频后没有立刻调用 Navigator.next()', nextCalled === 0,
            `实际调用 ${nextCalled} 次`);
        check('等待期间没有发生页面翻页点击', navDuringWait === 0);
        check('runAuto 能正常结束（未死循环）', elapsed < 15000,
            `耗时 ${elapsed}ms`);
    }

    /* ---------- 3. runAuto 遇到测验会翻页 ---------- */
    console.log('\n3. runAuto 遇到测验页答完会翻页');

    {
        const { CX, getNavClicks } = load();
        const O = CX.Orchestrator;

        CX.VideoModule.isVideoPage = () => false;
        CX.QuizModule.isQuizPage = () => true;
        CX.QuizModule.run = async () => true;

        let nextCalled = 0;
        CX.Navigator.next = async function () {
            nextCalled++;
            return false;      // 第一次就返回 false → runAuto 结束
        };

        const pAuto2 = O.runAuto();
        setTimeout(() => CX.Orc_stop(), 800);
        await pAuto2;

        check('★ 测验页答完后调用了 Navigator.next()', nextCalled === 1,
            `实际 ${nextCalled} 次`);
    }

    /* ---------- 4. 翻页冷却守卫 ---------- */
    console.log('\n4. 翻页守卫（防止「点多了」）');

    {
        const { CX, getNavClicks } = load();
        const N = CX.Navigator;

        const r1 = await N.next();
        check('第一次翻页执行', r1 === true);
        const after1 = getNavClicks();

        // 冷却期内立刻再请求
        const r2 = await N.next();
        check('★ 冷却期内的重复请求被忽略', r2 === false, String(r2));
        check('★ 没有产生第二次点击', getNavClicks() === after1,
            `点击次数 ${getNavClicks()}`);
    }

    /* ---------- 5. 并发守卫 ---------- */
    console.log('\n5. 并发翻页守卫');

    {
        const { CX, getNavClicks } = load();
        const N = CX.Navigator;

        // 同时发起两次翻页
        const [a, b] = await Promise.all([N.next(), N.next()]);

        const okCount = [a, b].filter(x => x === true).length;
        check('★ 并发请求只有一次真正执行', okCount === 1,
            `成功 ${okCount} 次`);
        check('★ 只点击了一次下一节', getNavClicks() === 1,
            `点击 ${getNavClicks()} 次`);
    }

    /* ---------- 6. 「任务点未完成」弹窗 ---------- */
    console.log('\n6. 「任务点未完成」弹窗处理');

    {
        const { CX, clicks } = load({ dialog: true, dialogGoBtn: true });
        const N = CX.Navigator;

        await N.next();

        check('★ 点了「去学习」', clicks.includes('去学习'),
            `实际点击: ${JSON.stringify(clicks)}`);
        check('★ 没有点弹窗上的「下一节」', !clicks.includes('下一节(弹窗)'),
            `实际点击: ${JSON.stringify(clicks)}`);
        check('没有点页面的「下一节」', !clicks.includes('下一节(页面)'),
            `实际点击: ${JSON.stringify(clicks)}`);
    }

    /* ---------- 7. 找不到「去学习」时也不硬闯 ---------- */
    console.log('\n7. 弹窗里没有「去学习」时的兜底');

    {
        const { CX, clicks } = load({ dialog: true, dialogGoBtn: false });
        const N = CX.Navigator;

        const r = await N.next();

        check('★ 没有点「下一节(弹窗)」', !clicks.includes('下一节(弹窗)'),
            `实际点击: ${JSON.stringify(clicks)}`);
        check('没有点页面的「下一节」', !clicks.includes('下一节(页面)'),
            `实际点击: ${JSON.stringify(clicks)}`);
        check('本次不翻页（返回值非 true）', r !== true, String(r));
    }

    /* ---------- 8. 无弹窗时正常翻页 ---------- */
    console.log('\n8. 没有弹窗时正常翻页');

    {
        const { CX, clicks } = load({ dialog: false });
        const N = CX.Navigator;

        const r = await N.next();

        check('★ 正常点击了页面的「下一节」', clicks.includes('下一节(页面)'),
            `实际点击: ${JSON.stringify(clicks)}`);
        check('返回 true', r === true);
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n翻页与编排验证全部通过 ✓');
    process.exit(0);
})();
