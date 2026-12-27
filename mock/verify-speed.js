/* ============================================================================
 * 速度控制验证
 * ----------------------------------------------------------------------------
 * 覆盖面板上的「速度控制」模块：
 *
 *   A. 播放倍速
 *      - 设置后立即作用于播放器
 *      - 同时写入 defaultPlaybackRate（影响后续加载的媒体）
 *      - 数值会持久化（下次打开仍是这个值）
 *      - 超出上限会被拒绝
 *
 *   B. 动作节奏（快/中/慢）
 *      - 切换后按比例缩放「节奏类」参数
 *      - 【关键】技术类参数不受影响
 *        （轮询间隔、恢复延迟、超时时间 —— 缩放它们会破坏功能）
 *      - 反复切换不会累积缩放（始终以配置基准值重算）
 *      - 档位会持久化
 *
 *   C. 边界
 *      - 载入时能从存储恢复上次的设置
 *      - 配置可覆盖节奏系数与倍速预设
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

/* ---------------------------------------------------------------------------
 * 沙箱
 * ------------------------------------------------------------------------- */
function makeEl(tag) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: '', className: '', style: {}, dataset: {}, children: [],
        textContent: '', value: '', disabled: false,
        _ids: new Set(),
        classList: {
            _s: new Set(),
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

/** 构造沙箱。store 可以复用，用来验证「持久化 + 恢复」 */
function buildSandbox(store, cfgOverride) {
    const gmStore = store || {};
    const body = makeEl('body'), head = makeEl('head');

    // 一个可控的假播放器
    const video = {
        tagName: 'VIDEO', id: 'video_html5_api',
        duration: 600, currentTime: 0, paused: true, ended: false,
        playbackRate: 1, defaultPlaybackRate: 1, muted: false,
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        play() { this.paused = false; return Promise.resolve(); },
        load() { },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 640, height: 360, right: 640, bottom: 360 };
        },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {},
    };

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
            head, body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                if (typeof sel === 'string' && /video/i.test(sel)
                    && !/question|topic|popup|modal|mask|close|TiMu/i.test(sel)) {
                    return video;
                }
                return null;
            },
            querySelectorAll() { return []; },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mooc-ans/knowledge/cards?x=1',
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

    // 把配置覆盖注入到内联配置里（通过 window.CX_CONFIG 不行，已完成合并；
    // 所以这里直接改合并后的 CFG）
    return { sandbox, video, gmStore };
}

/** 载入脚本，可选地先注入配置覆盖 */
function load(store, cfgOverride) {
    const { sandbox, video, gmStore } = buildSandbox(store);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(sandbox, { timeout: 8000 });
    const CX = sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;

    if (cfgOverride) {
        Object.keys(cfgOverride).forEach((k) => {
            CX.CFG[k] = Object.assign({}, CX.CFG[k], cfgOverride[k]);
        });
    }
    return { CX, video, gmStore };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('速度控制验证\n' + '='.repeat(58));

    /* ---------- 1. Speed / Store 已暴露 ---------- */
    console.log('\n1. 模块已正确挂载');

    {
        const { CX } = load();
        check('__CX__.Speed 可访问', !!CX.Speed);
        check('__CX__.Store 可访问', !!CX.Store);
        check('默认节奏为 normal', CX.Speed.pacing === 'normal', CX.Speed.pacing);
    }

    /* ---------- 2. 播放倍速 ---------- */
    console.log('\n2. 播放倍速设置');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;

        const ok = CX.Speed.setRate(1.5);
        check('setRate(1.5) 返回成功', ok === true);
        check('★ 立即作用于播放器 playbackRate',
            Math.abs(video.playbackRate - 1.5) < 0.001, String(video.playbackRate));
        check('★ 同时设置了 defaultPlaybackRate',
            Math.abs(video.defaultPlaybackRate - 1.5) < 0.001,
            String(video.defaultPlaybackRate));
        check('同步写入 CFG.human.playbackRate',
            Math.abs(CX.CFG.human.playbackRate - 1.5) < 0.001,
            String(CX.CFG.human.playbackRate));
    }

    /* ---------- 3. 倍速上限 ---------- */
    console.log('\n3. 倍速上限保护');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;

        const before = video.playbackRate;
        const ok = CX.Speed.setRate(16);
        check('★ 超出上限（maxRate=3）被拒绝', ok === false, String(ok));
        check('播放器倍速未被改动', video.playbackRate === before);

        check('负值也被拒绝', CX.Speed.setRate(-2) === false);
        check('0 也被拒绝', CX.Speed.setRate(0) === false);
    }

    /* ---------- 4. 倍速没有播放器时也能记住 ---------- */
    console.log('\n4. 没有播放器时倍速仍然记住');

    {
        const { CX, video, gmStore } = load();
        CX.VideoModule.video = null;
        // 让 findVideo 也找不到
        CX.VideoModule.findVideo = () => null;

        const ok = CX.Speed.setRate(2);
        check('没有播放器时 setRate 仍返回成功', ok === true);
        check('★ 写入了存储（下次打开生效）',
            gmStore['cx_set_rate'] === '2', String(gmStore['cx_set_rate']));
        check('CFG 已更新', CX.CFG.human.playbackRate === 2);
    }

    /* ---------- 5. 动作节奏缩放 ---------- */
    console.log('\n5. 动作节奏（快/中/慢）缩放');

    {
        const { CX } = load();
        const H = CX.CFG.human;

        // 记录基准值（normal）
        CX.Speed.setPacing('normal');
        const base = {
            action: H.actionGapMs.slice(),
            perQ: H.perQuestionMs.slice(),
            between: H.betweenSectionMs.slice(),
            idle: H.idleMs.slice(),
            monitor: H.monitorIntervalMs,
            resume: H.resumeDelayMs,
            quizTimeout: CX.CFG.behavior.quizLoadTimeoutSec,
        };

        // 切到「快」→ 延迟减半
        CX.Speed.setPacing('fast');
        check('★ 快档：动作间隔减半',
            Math.abs(H.actionGapMs[0] - base.action[0] * 0.5) <= 1,
            `${H.actionGapMs[0]} vs 期望 ${Math.round(base.action[0] * 0.5)}`);
        check('★ 快档：每题思考时间减半',
            Math.abs(H.perQuestionMs[0] - base.perQ[0] * 0.5) <= 1,
            `${H.perQuestionMs[0]} vs 期望 ${Math.round(base.perQ[0] * 0.5)}`);

        // 切到「慢」→ 放大
        CX.Speed.setPacing('slow');
        check('★ 慢档：动作间隔放大到 1.8 倍',
            Math.abs(H.actionGapMs[0] - Math.round(base.action[0] * 1.8)) <= 1,
            `${H.actionGapMs[0]} vs 期望 ${Math.round(base.action[0] * 1.8)}`);

        // 回到「中」→ 必须完全回到基准值（不能累积缩放）
        CX.Speed.setPacing('normal');
        check('★ 切回中档后完全等于基准值（无累积缩放）',
            H.actionGapMs[0] === base.action[0]
            && H.perQuestionMs[0] === base.perQ[0]
            && H.betweenSectionMs[0] === base.between[0]
            && H.idleMs[0] === base.idle[0],
            `action=${H.actionGapMs[0]}/${base.action[0]} `
            + `perQ=${H.perQuestionMs[0]}/${base.perQ[0]}`);

        // 反复切换 5 次后仍应精确回到基准
        for (let i = 0; i < 5; i++) {
            CX.Speed.setPacing('fast');
            CX.Speed.setPacing('slow');
            CX.Speed.setPacing('normal');
        }
        check('★ 反复切换 5 轮后仍精确回到基准',
            H.actionGapMs[0] === base.action[0]
            && H.perQuestionMs[1] === base.perQ[1],
            `action=${H.actionGapMs[0]}/${base.action[0]}`);
    }

    /* ---------- 6. 技术类参数不受节奏影响 ---------- */
    console.log('\n6. 技术类参数不受节奏缩放影响（关键）');

    {
        const { CX } = load();
        const H = CX.CFG.human;

        const monitor0 = H.monitorIntervalMs;
        const resume0 = H.resumeDelayMs;
        const quiz0 = CX.CFG.behavior.quizLoadTimeoutSec;
        const maxRun0 = H.maxRunMinutes;
        const wrong0 = H.wrongRate;

        CX.Speed.setPacing('fast');
        check('★ 轮询间隔不变（缩放它会漏事件）',
            H.monitorIntervalMs === monitor0, String(H.monitorIntervalMs));
        check('★ 恢复延迟不变（缩放它会让恢复变慢）',
            H.resumeDelayMs === resume0, String(H.resumeDelayMs));
        check('★ 题目加载超时不变（缩放它会导致抓不到题）',
            CX.CFG.behavior.quizLoadTimeoutSec === quiz0,
            String(CX.CFG.behavior.quizLoadTimeoutSec));
        check('运行时长上限不变', H.maxRunMinutes === maxRun0);
        check('正确率策略不变', H.wrongRate === wrong0);

        CX.Speed.setPacing('slow');
        check('慢档下技术参数同样不变',
            H.monitorIntervalMs === monitor0 && H.resumeDelayMs === resume0);
    }

    /* ---------- 7. 持久化与恢复 ---------- */
    console.log('\n7. 设置的持久化与恢复');

    {
        // 第一次：设置倍速和节奏
        const sharedStore = {};
        {
            const { CX } = load(sharedStore);
            CX.Speed.setRate(1.25);
            CX.Speed.setPacing('fast');
        }

        // 第二次：用同一个存储「重新打开」
        {
            const { CX } = load(sharedStore);
            CX.Speed.init();
            check('★ 重新载入后倍速被恢复为 1.25',
                Math.abs(CX.Speed.rate - 1.25) < 0.001, String(CX.Speed.rate));
            check('★ 重新载入后节奏被恢复为 fast',
                CX.Speed.pacing === 'fast', CX.Speed.pacing);
            check('恢复的倍速也写回了 CFG',
                Math.abs(CX.CFG.human.playbackRate - 1.25) < 0.001);
        }
    }

    /* ---------- 8. 配置可覆盖 ---------- */
    console.log('\n8. 配置可自定义节奏系数与倍速预设');

    {
        const { CX } = load();
        CX.CFG.speed = {
            pacing: { fast: 0.2, normal: 1.0, slow: 3.0 },
            ratePresets: [1, 1.5, 2, 3],
            maxRate: 3,
        };

        check('★ 倍速预设可自定义',
            JSON.stringify(CX.Speed.RATE_PRESETS) === '[1,1.5,2,3]',
            JSON.stringify(CX.Speed.RATE_PRESETS));
        check('倍速上限可自定义', CX.Speed.maxRate === 3, String(CX.Speed.maxRate));

        CX.Speed.setPacing('fast');
        const H = CX.CFG.human;
        check('★ 自定义节奏系数生效（fast=0.2）',
            H.actionGapMs[0] < 500,
            `actionGapMs[0]=${H.actionGapMs[0]}`);

        // 上限 3 时，3 应该被接受
        check('边界值等于上限时被接受', CX.Speed.setRate(3) === true);
        check('超过上限被拒绝', CX.Speed.setRate(3.5) === false);
    }

    /* ---------- 9. 区间始终合法 ---------- */
    console.log('\n9. 缩放后的区间始终合法');

    {
        const { CX } = load();
        CX.CFG.speed = { pacing: { fast: 0.001, normal: 1, slow: 5 }, maxRate: 3 };

        CX.Speed.setPacing('fast');
        const H = CX.CFG.human;
        const keys = ['actionGapMs', 'perQuestionMs', 'betweenSectionMs', 'idleMs'];
        let allOk = true;
        keys.forEach((k) => {
            const r = H[k];
            if (!Array.isArray(r) || r.length !== 2) allOk = false;
            else if (!(r[1] > r[0])) allOk = false;      // max 必须大于 min
            else if (r[0] < 1) allOk = false;            // 最小 1ms
        });
        check('★ 极小系数下区间仍然合法（max>min, >=1ms）', allOk,
            JSON.stringify(keys.reduce((o, k) => { o[k] = H[k]; return o; }, {})));
    }

    /* ---------- 10. 外部插件接管倍速 ---------- */
    console.log('\n10. 外部插件接管倍速（Global Speed 之类）');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;

        check('默认由脚本管理倍速', CX.Speed.managesRate === true);
        check('默认 externalController 为 false',
            CX.Speed.externalController === false);

        // 打开外部接管
        CX.Speed.setExternalController(true);
        check('★ 打开后脚本不再管理倍速', CX.Speed.managesRate === false);

        // 此时 setRate 应该被拒绝（不能和插件抢）
        const before = video.playbackRate;
        const ok = CX.Speed.setRate(2);
        check('★ 外部接管时 setRate 被拒绝', ok === false, String(ok));
        check('★ 播放器倍速未被脚本改动',
            video.playbackRate === before, String(video.playbackRate));
    }

    /* ---------- 11. 外部接管时监控不会把倍速改回去 ---------- */
    console.log('\n11. 外部接管时轮询/事件不会把倍速改回去（关键）');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;
        CX.Speed.setExternalController(true);

        // 模拟 Global Speed 把倍速设成 2x
        video.playbackRate = 2;
        video.paused = false;
        CX.VideoModule._stopped = false;

        // 跑几轮轮询
        await CX.VideoModule._tick();
        await CX.VideoModule._tick();
        await CX.VideoModule._tick();

        check('★ 轮询没有把 2x 改回脚本的配置值',
            Math.abs(video.playbackRate - 2) < 0.001,
            `实际 ${video.playbackRate}`);

        // 触发 ratechange 事件处理器
        if (CX.VideoModule._onRateChange) {
            video.playbackRate = 2;
            CX.VideoModule._onRateChange();
        }
        check('★ ratechange 处理器也没有改回去',
            Math.abs(video.playbackRate - 2) < 0.001,
            `实际 ${video.playbackRate}`);

        // 强制重新同步也不应改倍速
        if (typeof CX.VideoModule._forceResync === 'function') {
            CX.VideoModule._forceResync('测试');
        }
        check('★ _forceResync 也不改倍速',
            Math.abs(video.playbackRate - 2) < 0.001,
            `实际 ${video.playbackRate}`);
    }

    /* ---------- 12. 读回实际倍速（面板显示用） ---------- */
    console.log('\n12. 能读回播放器实际倍速');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;

        video.playbackRate = 1.75;
        check('★ readActualRate 返回播放器真实值',
            Math.abs(CX.Speed.readActualRate() - 1.75) < 0.001,
            String(CX.Speed.readActualRate()));

        // 没有播放器时应返回 null 而不是崩
        CX.VideoModule.video = null;
        CX.VideoModule.findVideo = () => null;
        check('没有播放器时返回 null', CX.Speed.readActualRate() === null);
    }

    /* ---------- 13. 关回脚本管理后恢复正常 ---------- */
    console.log('\n13. 关掉外部接管后脚本恢复管理倍速');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;

        CX.Speed.setExternalController(true);
        video.playbackRate = 2;
        check('接管期间 2x 保持', Math.abs(video.playbackRate - 2) < 0.001);

        CX.Speed.setExternalController(false);
        check('★ 关掉后 setRate 恢复可用', CX.Speed.setRate(1.5) === true);
        check('★ 关掉后立即生效', Math.abs(video.playbackRate - 1.5) < 0.001,
            String(video.playbackRate));
    }

    /* ---------- 14. 外部接管状态会持久化 ---------- */
    console.log('\n14. 外部接管状态会持久化');

    {
        const sharedStore = {};
        {
            const { CX } = load(sharedStore);
            CX.Speed.setExternalController(true);
        }
        {
            const { CX } = load(sharedStore);
            CX.Speed.init();
            check('★ 重新载入后仍是外部接管',
                CX.Speed.externalController === true,
                String(CX.Speed.externalController));
        }
    }

    /* ---------- 15. 【v2.61】内置倍速快捷键（bumpRate） ---------- */
    console.log('\n15. 内置倍速调节 bumpRate（替代 Global Speed 的快捷键）');

    {
        const { CX, video } = load();
        CX.VideoModule.video = video;
        CX.Speed.setRate(1);
        check('★ bumpRate(+1) 升到下一档', CX.Speed.bumpRate(1) === true && CX.Speed.rate > 1,
            String(CX.Speed.rate));
        const r1 = CX.Speed.rate;
        check('★ bumpRate(-1) 降回来', CX.Speed.bumpRate(-1) === true && CX.Speed.rate < r1,
            String(CX.Speed.rate));
        check('★ 8x 仍在上限内', CX.Speed.setRate(8) === true, String(CX.Speed.rate));
        check('★ 9x 被拒绝', CX.Speed.setRate(9) === false);
        check('★ 默认预设含 3x / 4x',
            CX.Speed.RATE_PRESETS.indexOf(3) >= 0 && CX.Speed.RATE_PRESETS.indexOf(4) >= 0);
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n速度控制验证全部通过 ✓');
    process.exit(0);
})();
