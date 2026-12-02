/* ============================================================================
 * 停止与视频弹题验证
 * ----------------------------------------------------------------------------
 * 覆盖两件事：
 *
 *   A. 停止键要真的生效
 *      面板在【顶层帧】，但真正干活的模块在【iframe】里。
 *      早期版本只停了顶层自己的实例，iframe 里的视频照播不误。
 *
 *   B. 视频弹题【不再作答】（设计决定）
 *      学习通视频里弹出的题目，不答也能继续播放。
 *      弹题结构很不稳定（题干和选项常常同为 div，容易造成选项标签错位），
 *      自动答反而容易出错，所以脚本完全不管它。
 *      —— 章节测验 / 作业的答题不受影响，那部分在别的套件里验证。
 *
 * 验证：
 *   1. 顶层点停止会广播 'stop' 到所有后代帧
 *   2. 子帧收到 'stop' 后停止视频模块
 *   3. 中止后答题循环立刻退出
 *   4. 代码里已不存在视频弹题的作答逻辑
 *   5. 视频帧里出现弹题时不会触发答题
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
        textContent: opts.text || '', value: '', disabled: false,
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
        appendChild(c) { return c; }, removeChild(c) { return c; },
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
    return el;
}

/** 构造一个「可见的题目容器」（用来验证弹题不会被脚本作答） */
function makeQuestionItem() {
    const el = makeEl('div', { class: 'TiMu', text: '1【单选题】测试题 A 甲 B 乙' });
    el._visible = true;
    el.getClientRects = () => [{ width: 100, height: 30 }];
    el.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 100, height: 30, right: 100, bottom: 30 });
    return el;
}

function buildSandbox(opts) {
    opts = opts || {};
    const gmStore = {};
    const listeners = {};
    const childPostMessages = [];
    const docListeners = {};

    const popupItems = opts.popupItems || [];
    const childFrames = opts.childFrames || [];

    const body = makeEl('body'), head = makeEl('head');

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        // 注意：这里【故意不提供】MutationObserver，
        // 用来确认脚本在没有它的环境下也不会崩
        document: {
            readyState: 'complete',
            hidden: false,
            head, body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel === 'string' && popupItems.length
                    && /TiMu|questionLi|singleQuesId/.test(sel)) {
                    return popupItems[0];
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];
                if (/TiMu|questionLi|singleQuesId/.test(sel) && popupItems.length) {
                    return popupItems;
                }
                if (sel === 'iframe') return childFrames;
                return [];
            },
            addEventListener(type, fn) {
                (docListeners[type] = docListeners[type] || []).push(fn);
            },
            removeEventListener(type, fn) {
                if (docListeners[type]) {
                    docListeners[type] = docListeners[type].filter(f => f !== fn);
                }
            },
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
        removeEventListener(type, fn) {
            if (listeners[type]) {
                listeners[type] = listeners[type].filter(f => f !== fn);
            }
        },
        postMessage() { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = opts.iframe ? { postMessage() { } } : sandbox;

    childFrames.forEach((f) => {
        if (!f.contentWindow) {
            f.contentWindow = { postMessage: (m) => childPostMessages.push(m) };
        }
    });

    return {
        sandbox, listeners, childPostMessages, popupItems,
        fireMessage(data) {
            (listeners.message || []).forEach(fn => fn({ data }));
        },
    };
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
    console.log('停止与视频弹题验证\n' + '='.repeat(58));

    /* ---------- 1. 停止广播到子帧 ---------- */
    console.log('\n1. 顶层点「停止」要广播到所有子帧');

    {
        const frames = [
            { id: 'iframe', contentWindow: null },
            { id: 'frame_content', contentWindow: null },
        ];
        const { CX, childPostMessages } = load({ childFrames: frames });

        await CX.UI._handle('stop');
        await sleep(50);

        const stopMsgs = childPostMessages.filter(
            m => m && m.ns === 'cx-auto-' && m.type === 'stop');

        check('★ 向子帧广播了 stop 指令', stopMsgs.length >= 2,
            `实际 ${stopMsgs.length} 条`);
    }

    /* ---------- 2. 子帧收到 stop 后真的停下来 ---------- */
    console.log('\n2. 子帧收到 stop 后停止视频');

    {
        const { CX, fireMessage } = load({ iframe: true });

        let videoStopped = false;
        const realStop = CX.VideoModule.stop.bind(CX.VideoModule);
        CX.VideoModule.stop = function () { videoStopped = true; return realStop(); };
        CX.VideoModule.running = true;
        CX.VideoModule._stopped = false;

        fireMessage({ ns: 'cx-auto-', type: 'stop' });
        await sleep(50);

        check('★ 子帧停止了视频模块', videoStopped === true);
    }

    /* ---------- 3. 中止后答题循环立刻退出 ---------- */
    console.log('\n3. 中止后答题循环立刻退出（章节测验仍受停止控制）');

    {
        const { CX } = load();

        CX.QuizParser.parseAll = () => ([1, 2, 3, 4, 5].map(i => ({
            index: i, type: 'single', typeLabel: '单选题',
            stem: '题' + i, options: [], inputs: [], el: makeEl('div'),
        })));

        CX.DeepSeek.chatJSON = async () => {
            CX.stop();      // 第一次调用后就"用户点了停止"
            return {
                answers: [{ index: 1, type: 'single', answer: 'A', confidence: 'high' }],
            };
        };

        const t0 = Date.now();
        const ok = await CX.QuizModule.run();
        const elapsed = Date.now() - t0;

        check('★ 中止后 run() 提前返回 false', ok === false, String(ok));
        check('★ 没有把 5 道题全部处理完', elapsed < 20000, `耗时 ${elapsed}ms`);
    }

    /* ---------- 4. 停止要真的停下（v2.14.0 加强） ---------- */
    console.log('\n4. 停止要真的停下来（不只是设标志）');

    {
        const { CX } = load();
        check('★ Abort 模块已挂载', !!CX.Abort);
        check('初始未中止', CX.Abort.isOn === false);
        check('Orc_isAborted 与 Abort 一致',
            CX.Orc_isAborted() === CX.Abort.isOn);
    }

    {
        // 【关键】停止后视频必须真的被暂停
        const { CX } = load();
        const video = {
            paused: false, ended: false, duration: 600, currentTime: 10,
            pauseCalls: 0,
            pause() { this.pauseCalls++; this.paused = true; },
            play() { this.paused = false; return Promise.resolve(); },
            addEventListener() { }, removeEventListener() { },
            getClientRects() { return [{}]; },
            getBoundingClientRect() {
                return { left: 0, top: 0, width: 640, height: 360 };
            },
            scrollIntoView() { },
        };
        CX.VideoModule.video = video;
        CX.VideoModule.running = true;

        CX.VideoModule.stop();

        check('★ 停止时真的调用了 video.pause()',
            video.pauseCalls === 1, `实际 ${video.pauseCalls} 次`);
        check('★ 视频确实变为暂停状态', video.paused === true);
        check('VideoModule.running 已置 false',
            CX.VideoModule.running === false);
    }

    {
        // 已经暂停的视频不再重复 pause
        const { CX } = load();
        const video = {
            paused: true, ended: false, pauseCalls: 0,
            pause() { this.pauseCalls++; },
            play() { return Promise.resolve(); },
            addEventListener() { }, removeEventListener() { },
            getClientRects() { return [{}]; },
            getBoundingClientRect() {
                return { left: 0, top: 0, width: 640, height: 360 };
            },
            scrollIntoView() { },
        };
        CX.VideoModule.video = video;
        CX.VideoModule.stop();
        check('已暂停时不重复 pause', video.pauseCalls === 0,
            `实际 ${video.pauseCalls} 次`);
    }

    /* ---------- 5. 停止后不能翻页 ---------- */
    console.log('\n5. 停止后绝不再翻页');

    {
        const { CX } = load();
        CX.CFG.behavior.autoNext = true;
        CX.Orc_stop();

        const moved = await CX.Navigator.next();
        check('★ 停止后 Navigator.next() 直接返回 false',
            moved === false, String(moved));
    }

    /* ---------- 6. 长等待要能被立刻打断 ---------- */
    console.log('\n6. 长等待（走神/停顿）能被立刻打断');

    {
        const { CX } = load();
        CX.CFG.human.mouseMove = false;

        // 原本要睡 5 秒，但 200ms 后就中止
        const t0 = Date.now();
        setTimeout(() => CX.Orc_stop(), 200);
        await CX.Humanizer.pause([5000, 5000]);
        const elapsed = Date.now() - t0;

        check('★ pause(5000ms) 被中止后 1 秒内返回',
            elapsed < 1000, `实际 ${elapsed}ms`);
    }

    {
        const { CX } = load();
        CX.CFG.human.idleChance = 1;      // 必定走神
        CX.CFG.human.idleMs = [8000, 8000];

        const t0 = Date.now();
        setTimeout(() => CX.Orc_stop(), 200);
        await CX.Humanizer.maybeIdle();
        const elapsed = Date.now() - t0;

        check('★ 走神（8 秒）被中止后 1 秒内返回',
            elapsed < 1000, `实际 ${elapsed}ms`);
    }

    {
        const { CX } = load();
        CX.CFG.human.idleChance = 1;
        CX.CFG.human.idleMs = [5000, 5000];
        CX.Orc_stop();
        const t0 = Date.now();
        await CX.Humanizer.maybeIdle();
        check('已中止时不进入走神', Date.now() - t0 < 200,
            `${Date.now() - t0}ms`);
    }

    /* ---------- 7. 代码里已不存在视频弹题作答逻辑 ---------- */
    console.log('\n7. 已移除视频弹题的作答逻辑');

    {
        const { CX } = load();
        check('★ 不再暴露 PopupWatcher', typeof CX.PopupWatcher === 'undefined',
            String(typeof CX.PopupWatcher));
        check('★ VideoModule 不再有 setPopupBusy',
            typeof CX.VideoModule.setPopupBusy === 'undefined');
        check('★ VideoModule 不再有 _pausedForPopup 状态',
            CX.VideoModule._pausedForPopup === undefined);
        check('章节测验模块仍然存在（未受影响）',
            typeof CX.QuizModule.run === 'function'
            && typeof CX.QuizModule.isQuizPage === 'function');
    }

    /* ---------- 8. 视频帧里出现弹题也不会触发答题 ---------- */
    console.log('\n8. 视频帧里出现弹题时不触发答题');

    {
        const items = [makeQuestionItem(), makeQuestionItem()];
        const { CX } = load({
            popupItems: items,
            url: 'https://mooc1.chaoxing.com/mooc-ans/knowledge/cards?x=1',
        });

        let quizRan = 0;
        CX.QuizModule.run = async function () { quizRan++; return true; };

        CX.VideoModule.video = {
            paused: false, ended: false, duration: 600, currentTime: 10,
            playbackRate: 1,
            play() { return Promise.resolve(); },
            getBoundingClientRect: () =>
                ({ left: 0, top: 0, width: 640, height: 360 }),
        };
        CX.VideoModule._stopped = false;
        await CX.VideoModule._tick();
        await CX.VideoModule._tick();
        await sleep(100);

        check('★ 弹题存在时也没有触发答题', quizRan === 0,
            `实际调用 ${quizRan} 次`);
    }

    /* ---------- 9. 缺少 MutationObserver 的环境不会崩 ---------- */
    console.log('\n9. 缺少 MutationObserver 的环境不会崩');

    {
        let err = null;
        try {
            const { CX } = load({ popupItems: [makeQuestionItem()] });
            await CX.VideoModule._tick();
        } catch (e) { err = e; }
        check('不抛异常', err === null, err ? err.message : '');
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n停止与视频弹题验证全部通过 ✓');
    process.exit(0);
})();
