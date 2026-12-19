/* ============================================================================
 * 本轮四项改动验证
 * ----------------------------------------------------------------------------
 *   1. 「全自动」按钮改成切换式（开 → 再点 = 关）
 *   2. 加快答题速度：新增「极速」节奏档
 *   3. 新增「取消假思考」开关（perQuestionMs → 1~2ms）
 *   4. 「任务点未完成」弹窗 → 取消跳转 + 本章视频从头看
 *   5. 章节内同时有视频和测验（1 视频 / 2 章节测验 标签页）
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
 * DOM 桩
 * ------------------------------------------------------------------------- */
function makeEl(tag, opts) {
    opts = opts || {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: opts.id || '',
        textContent: opts.text || '',
        value: '', disabled: false,
        style: {}, dataset: {}, children: [],
        parentElement: null,
        _classes: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
        _clicked: false,
    };
    Object.defineProperty(el, 'className', {
        get() { return Array.from(el._classes).join(' '); },
        set(v) {
            el._classes = new Set(String(v).split(/\s+/).filter(Boolean));
        },
        configurable: true,
    });
    Object.defineProperty(el, 'classList', {
        get() {
            return {
                contains: (c) => el._classes.has(c),
                add: (c) => el._classes.add(c),
                remove: (c) => el._classes.delete(c),
                toggle: (c) => (el._classes.has(c) ? el._classes.delete(c) : el._classes.add(c)),
            };
        },
        configurable: true,
    });
    el.querySelector = () => null;
    el.querySelectorAll = () => [];
    el.appendChild = (c) => { el.children.push(c); return c; };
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
    el.click = opts.onClick || function () { el._clicked = true; };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; },
        set() { },
        configurable: true,
    });
    return el;
}

function buildSandbox(opts) {
    opts = opts || {};
    const gmStore = opts.store || {};
    const body = makeEl('body');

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
            title: '',
            head: makeEl('head'), body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel === 'string' && sel.startsWith('#')
                    && opts.byId && opts.byId[sel.slice(1)]) {
                    return opts.byId[sel.slice(1)];
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];
                if (/^a, div, li, span, button$/.test(sel)) {
                    return opts.tabCandidates || [];
                }
                if (sel === 'iframe') return opts.frames || [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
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

function load(opts) {
    const sandbox = buildSandbox(opts);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    return CX;
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('本轮四项改动验证\n' + '='.repeat(58));

    /* ---------- 1. 极速节奏档 ---------- */
    console.log('\n1. 新增「极速」节奏档');

    {
        const CX = load();
        const levels = Object.keys(CX.Speed.PACING);
        check('★ 节奏档位包含 turbo（极速）',
            levels.includes('turbo'), JSON.stringify(levels));
        check('★ 极速的缩放系数远小于「快」',
            CX.Speed.PACING.turbo.scale < CX.Speed.PACING.fast.scale,
            `turbo=${CX.Speed.PACING.turbo.scale} fast=${CX.Speed.PACING.fast.scale}`);

        CX.Speed.setPacing('turbo');
        const gap = CX.CFG.human.actionGapMs;
        check('★ 极速档下动作间隔极短',
            gap[1] <= 200, JSON.stringify(gap));
        check('★ 极速档下不走神',
            CX.CFG.human.idleChance === 0, String(CX.CFG.human.idleChance));

        // 切回中档应恢复走神概率
        CX.Speed.setPacing('normal');
        check('切回中档后走神概率恢复',
            CX.CFG.human.idleChance > 0, String(CX.CFG.human.idleChance));
    }

    /* ---------- 2. 取消假思考 ---------- */
    console.log('\n2. 新增「取消假思考」开关');

    {
        const CX = load();
        CX.Speed.setPacing('normal');

        const before = CX.CFG.human.perQuestionMs.slice();
        check('默认不取消假思考', CX.Speed.skipThinking === false);
        check('默认每题思考时间较长', before[0] >= 1000,
            JSON.stringify(before));

        CX.Speed.setSkipThinking(true);
        check('★ 取消后 skipThinking 为 true',
            CX.Speed.skipThinking === true);
        check('★ 取消后每题思考时间降到 1~2ms',
            CX.CFG.human.perQuestionMs[0] <= 2,
            JSON.stringify(CX.CFG.human.perQuestionMs));

        CX.Speed.setSkipThinking(false);
        check('★ 恢复后思考时间回到原值',
            CX.CFG.human.perQuestionMs[0] === before[0],
            `${CX.CFG.human.perQuestionMs[0]} vs ${before[0]}`);
    }

    {
        // 取消假思考 + 极速 组合应最快
        const CX = load();
        CX.Speed.setSkipThinking(true);
        CX.Speed.setPacing('turbo');
        const gap = CX.CFG.human.actionGapMs[1];
        const think = CX.CFG.human.perQuestionMs[1];
        check('★ 极速 + 取消假思考：每步延迟都 <= 200ms',
            gap <= 200 && think <= 5, `gap=${gap} think=${think}`);
    }

    {
        // 持久化
        const shared = {};
        {
            const CX = load({ store: shared });
            CX.Speed.setSkipThinking(true);
        }
        check('写入了存储', shared['cx_set_skipThinking'] === 'true',
            String(shared['cx_set_skipThinking']));
        {
            const CX = load({ store: shared });
            CX.Speed.init();
            check('★ 重新载入后仍是"取消假思考"',
                CX.Speed.skipThinking === true);
            check('★ 恢复后思考时间也是短的',
                CX.CFG.human.perQuestionMs[0] <= 2);
        }
    }

    /* ---------- 3. 全自动切换式 ---------- */
    console.log('\n3. 「全自动」改成切换式');

    {
        const CX = load();
        check('★ 面板里有全自动的切换按钮',
            src.includes('id="cx-auto-toggle"'));
        check('★ 初始状态是关',
            CX.UI._autoOn === false, String(CX.UI._autoOn));
        check('存在 _setAutoToggle 方法',
            typeof CX.UI._setAutoToggle === 'function');

        CX.UI._setAutoToggle(true);
        check('★ 切换为开后 _autoOn 为 true', CX.UI._autoOn === true);
        CX.UI._setAutoToggle(false);
        check('★ 再切回关', CX.UI._autoOn === false);
    }

    {
        // 再点一次「全自动」应等于停止
        const CX = load();
        CX.CFG.human.maxRunMinutes = 0.0001;

        let stopCalled = 0;
        CX.VideoModule.stop = () => { stopCalled++; };

        CX.UI._autoOn = true;        // 模拟已经是开启状态
        await CX.UI._handle('auto');
        await sleep(50);

        check('★ 已开启时再点 = 停止（调用了 VideoModule.stop）',
            stopCalled >= 1, `实际 ${stopCalled}`);
        check('★ 停止后开关弹回关', CX.UI._autoOn === false);
        check('Abort 已置位', CX.Abort.isOn === true);
    }

    /* ---------- 4. 未完成弹窗 → 从头看 ---------- */
    console.log('\n4. 任务点未完成 → 取消跳转并从头看');

    {
        const CX = load();
        check('★ 存在 restartFromStart 方法',
            typeof CX.VideoModule.restartFromStart === 'function');

        // 造一个播放到一半的视频
        const video = {
            paused: true, ended: false,
            currentTime: 300, duration: 600, muted: true,
            playbackRate: 1,
            playCalls: 0,
            play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
            addEventListener() { }, removeEventListener() { },
            getClientRects() { return [{}]; },
            getBoundingClientRect() {
                return { left: 0, top: 0, width: 640, height: 360 };
            },
            scrollIntoView() { },
        };
        CX.VideoModule.video = video;
        CX.VideoModule.findVideo = () => video;

        const ok = await CX.VideoModule.restartFromStart();
        await sleep(50);

        check('★ 返回值表示成功', ok === true, String(ok));
        // 【v2.40 契约变更】中途不再把进度拽回 0（那会和平台抢进度），
        // 只有真的播到结尾才从头重播。这里 currentTime=300/600，属于中途。
        check('★ 中途保留进度，不拽回 0（v2.40）',
            video.currentTime === 300, String(video.currentTime));
        check('★ 重新调用了 play()', video.playCalls >= 1,
            `实际 ${video.playCalls}`);
    }

    {
        // 没有视频时不应报错
        const CX = load();
        CX.VideoModule.video = null;
        CX.VideoModule.findVideo = () => null;
        let err = null;
        let r = null;
        try { r = await CX.VideoModule.restartFromStart(); }
        catch (e) { err = e; }
        check('没有视频时返回 false 且不抛异常',
            err === null && r === false, err ? err.message : String(r));
    }

    {
        // 源码里弹窗处理要接上从头看
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 「去学习」分支后面会调 _restartVideoFromStart',
            /去学习[\s\S]{0,800}restartFromStart/.test(codeOnly)
            || codeOnly.includes('await VideoModule.restartFromStart()'));
    }

    /* ---------- 5. 章节内多任务点 ---------- */
    console.log('\n5. 章节内同时有视频和测验（标签页）');

    {
        /** 造一组「1 视频 / 2 章节测验」标签 */
        function makeTabs(activeNum) {
            const t1 = makeEl('div', {
                text: '1 视频',
                class: activeNum === 1 ? 'tab cur' : 'tab',
            });
            const t2 = makeEl('div', {
                text: '2 章节测验',
                class: activeNum === 2 ? 'tab cur' : 'tab',
            });
            [t1, t2].forEach((t) => {
                t.getClientRects = () => [{ width: 80, height: 30 }];
                t.closest = () => null;
            });
            return { t1, t2, all: [t1, t2] };
        }

        {
            const tabs = makeTabs(1);
            const CX = load({ tabCandidates: tabs.all });

            const found = CX.Orchestrator._findTaskTabs();
            check('★ 能从页面识别出两个任务点标签',
                found.length === 2, `实际 ${found.length}`);
            check('识别出「视频」和「章节测验」',
                found.some(f => f.kind === '视频')
                && found.some(f => f.kind === '章节测验'),
                JSON.stringify(found.map(f => f.text)));
            check('标签按序号排序',
                found[0].num === 1 && found[1].num === 2,
                JSON.stringify(found.map(f => f.num)));
        }

        {
            const tabs = makeTabs(1);
            const CX = load({ tabCandidates: tabs.all });
            // 【v2.53】在视频任务点上要「视频已播完」才允许切走
            CX.VideoModule._collectAllVideos = () => [{ duration: 100, currentTime: 100 }];

            const switched = await CX.Orchestrator._gotoNextTaskTab();
            await sleep(60);

            check('★ 当前是「1 视频」时会切到「2 章节测验」',
                switched === true, String(switched));
            check('★ 真的点到了第 2 个标签',
                tabs.t2._clicked === true);
            check('没有误点第 1 个标签',
                tabs.t1._clicked === false);
        }

        {
            // 已经在最后一个任务点 → 不该再切
            const tabs = makeTabs(2);
            const CX = load({ tabCandidates: tabs.all });

            const switched = await CX.Orchestrator._gotoNextTaskTab();
            check('★ 已在最后一个任务点时返回 false',
                switched === false, String(switched));
            check('没有点任何标签',
                tabs.t1._clicked === false && tabs.t2._clicked === false);
        }

        {
            // 只有一个任务点（纯视频章节）→ 不该切
            const t1 = makeEl('div', { text: '1 视频', class: 'tab cur' });
            t1.getClientRects = () => [{ width: 80, height: 30 }];
            const CX = load({ tabCandidates: [t1] });

            const switched = await CX.Orchestrator._gotoNextTaskTab();
            check('★ 只有一个任务点时返回 false（直接翻下一节）',
                switched === false, String(switched));
            check('没有点它', t1._clicked === false);
        }

        {
            // 源码确认：翻页前先试切任务点。
            // 【v2.18.0】判断已从 runAuto 移进 Navigator.next()，
            // 这样所有翻页来源（视频播完、runAuto、顶层请求）都能受益。
            const codeOnly = src.split('\n')
                .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
                .join('\n');
            check('★ 翻页前会先调 _gotoNextTaskTab（在 Navigator 里）',
                codeOnly.includes('await Orchestrator._gotoNextTaskTab()'));
        }
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n本轮四项改动验证全部通过 ✓');
    process.exit(0);
})();
