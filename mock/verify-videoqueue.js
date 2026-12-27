/* ============================================================================
 * 「多个视频之间来回横跳」回归验证（v2.37）
 * ----------------------------------------------------------------------------
 * 【用户报的现象】
 *   一页有多个视频时，脚本在它们之间来回跳，来回多次会被平台判【操作异常】。
 *
 * 【根因】
 *   旧策略是"谁在播就盯谁"（`_pickActiveVideo` 优先返回正在播放的）。
 *   平台一自动切到 B，脚本就跟到 B；A 一恢复，又跳回 A → 无限横跳。
 *
 * 【修法：顺序队列 + 只前进】
 *   1. `_videoQueue()` 按【文档顺序】排列本页视频（= 从上到下的任务点顺序）
 *   2. `_pickActiveVideo()` **黏住当前视频**：它还在这页、还没播完，就死盯它，
 *      绝不因为"别人在播"而换
 *   3. `_maybeSwitchVideo()` **只向后推进**：当前播完 / 被移除 / 卡住才换，
 *      而且从不回头
 *   4. 播完的记进 `_doneVids`，永不重复
 *   5. 两次切换至少间隔 `minSwitchGapMs`，本页最多切 `maxVideoSwitches` 次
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
function makeVideo(o) {
    o = o || {};
    return {
        tagName: 'VIDEO', id: o.id || '',
        duration: o.duration !== undefined ? o.duration : 1200,
        currentTime: o.currentTime || 0,
        paused: o.paused !== undefined ? o.paused : true,
        ended: !!o.ended,
        readyState: o.readyState !== undefined ? o.readyState : 4,
        isConnected: o.isConnected !== undefined ? o.isConnected : true,
        playbackRate: 1,
        playCalls: 0,
        play() { this.playCalls++; this.paused = false; this.ended = false; return Promise.resolve(); },
        pause() { this.paused = true; },
        load() { },
        click() { },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 900, height: 500 };
        },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
    };
}

function makeEl(tag) {
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [], parentElement: null,
        textContent: '', innerText: '', value: '', disabled: false,
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        querySelector() { return null; }, querySelectorAll() { return []; },
        appendChild(c) { return c; }, removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 20 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
        matches() { return false; }, contains() { return false; },
    };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const videos = opts.videos || [];
    const body = makeEl('body');

    const doc = {
        readyState: 'complete', hidden: !!opts.hidden,
        head: makeEl('head'), body,
        createElement: (t) => makeEl(t),
        contains(el) { return videos.indexOf(el) >= 0; },
        querySelector(sel) {
            if (typeof sel === 'string' && sel.includes('video')) return videos[0] || null;
            return null;
        },
        querySelectorAll(sel) {
            if (sel === 'video') return videos;
            if (sel === '*' || sel === 'iframe') return [];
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
            href: 'https://mooc1.chaoxing.com/mycourse/studentstudy?x=1',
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
    CX.CFG.human.idleChance = 0;
    CX.CFG.human.minSwitchGapMs = 0;      // 测试里关掉节流，除非专门测它

    return { CX, videos, gmStore };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('「多个视频来回横跳」回归验证\n' + '='.repeat(60));

    /* ---------- 1. 队列顺序 ---------- */
    console.log('\n1. ★ 视频按文档顺序排队（= 从上到下）');

    {
        const a = makeVideo({ id: 'A' });
        const b = makeVideo({ id: 'B' });
        const c = makeVideo({ id: 'C' });
        const { CX } = load({ videos: [a, b, c] });
        const q = CX.VideoModule._videoQueue();

        check('★ 队列长度 3', q.length === 3, String(q.length));
        check('★ 顺序保持 A→B→C',
            q[0] === a && q[1] === b && q[2] === c,
            q.map(v => v.id).join('→'));
    }

    {
        // 已脱离文档 / 时长未知 的不进队列
        const ok = makeVideo({ id: 'ok' });
        const gone = makeVideo({ id: 'gone', isConnected: false });
        const noDur = makeVideo({ id: 'noDur', duration: NaN });
        const { CX } = load({ videos: [gone, ok, noDur] });
        const q = CX.VideoModule._videoQueue();
        check('★ 剔除已脱离文档的', q.indexOf(gone) < 0);
        check('★ 剔除时长未知的', q.indexOf(noDur) < 0);
        check('只留下正常的', q.length === 1 && q[0] === ok, String(q.length));
    }

    /* ---------- 2. 黏住当前视频，不因"别人在播"跳走 ---------- */
    console.log('\n2. ★ 当前视频还能播 → 死盯不放（核心修复）');

    {
        const a = makeVideo({ id: 'A', paused: true, currentTime: 100 });
        const b = makeVideo({ id: 'B', paused: false, currentTime: 50 });  // B 正在播
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;

        VM.video = a;   // 我们认准的是 A
        const picked = VM._pickActiveVideo();

        check('★ 仍然返回 A（没有被"正在播的 B"吸走）',
            picked === a, picked ? picked.id : 'null');
    }

    {
        const a = makeVideo({ id: 'A', paused: true, currentTime: 100 });
        const b = makeVideo({ id: 'B', paused: false, currentTime: 50 });
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;
        VM.video = a;

        const switched = VM._maybeSwitchVideo();
        check('★ _maybeSwitchVideo 不会切到 B', switched === false, String(switched));
        check('★ video 仍然是 A', VM.video === a, VM.video.id);
    }

    /* ---------- 3. 播完才前进 ---------- */
    console.log('\n3. ★ 只有播完才推进到下一个（且只往前）');

    {
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 600, ended: true });
        const b = makeVideo({ id: 'B', duration: 900, currentTime: 0 });
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;
        VM.video = a;
        VM._lastSwitchAt = 0;

        const switched = VM._maybeSwitchVideo();
        check('★ 切到了 B', switched === true && VM.video === b,
            VM.video ? VM.video.id : 'null');
        check('★ A 被标记为已完成', VM._isDoneV(a) === true, String(VM._isDoneV(a)));
    }

    {
        // 已经在 B，A 已完成 → 绝不退回 A
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 600, ended: true });
        const b = makeVideo({ id: 'B', duration: 900, currentTime: 100 });
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;
        VM._markDoneV(a);
        VM.video = b;
        VM._lastSwitchAt = 0;

        VM._maybeSwitchVideo();
        check('★ 不会退回已完成的 A', VM.video === b, VM.video.id);
        check('★ 也不会跳去 A 之外的地方', VM._pickActiveVideo() === b);
    }

    /* ---------- 4. 不会来回横跳 ---------- */
    console.log('\n4. ★ 模拟"平台轮流播放 A/B" —— 不再横跳');

    {
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 200 });
        const b = makeVideo({ id: 'B', duration: 900, currentTime: 0 });
        const { CX } = load({ videos: [a, b] });
        const VM = CX.VideoModule;
        VM.video = a;
        VM._lastSwitchAt = 0;

        // 平台把 B 打起来
        b.paused = false; a.paused = true;
        await VM._tick();
        await sleep(30);
        const afterB = VM.video.id;

        // 平台又把 A 打起来
        a.paused = false; b.paused = true;
        await VM._tick();
        await sleep(30);
        const afterA = VM.video.id;

        check('★ 第一次 tick 后仍是 A（或至少不换）', afterB === 'A', afterB);
        check('★ 第二次 tick 后仍是 A（没有横跳）', afterA === 'A', afterA);
    }

    /* ---------- 5. 切换上限与节流 ---------- */
    console.log('\n5. ★ 切换次数上限 + 节流（防"操作异常"）');

    {
        const vs = [];
        for (let i = 0; i < 12; i++) {
            vs.push(makeVideo({ id: 'V' + i, duration: 600, currentTime: 0 }));
        }
        const { CX } = load({ videos: vs });
        const VM = CX.VideoModule;
        CX.CFG.human.maxVideoSwitches = 3;
        VM.video = vs[0];              // 必须有当前视频，否则直接 return false
        VM._lastSwitchAt = 0;
        VM._switchCount = 0;

        // 每次都把当前标成已完成，逼它往后推进
        let count = 0;
        for (let i = 0; i < 10; i++) {
            VM._markDoneV(VM.video);
            VM._lastSwitchAt = 0;        // 绕过节流，专测上限
            if (VM._maybeSwitchVideo()) count++;
            await sleep(5);
        }

        check('★ 切换次数不超过上限 3', count <= 3, `实际 ${count} 次`);
        check('★ 触发过"切换过多"提示', VM._switchCapLogged === true);
    }

    {
        // 节流：短时间内第二次切换被拦
        const a = makeVideo({ id: 'A', duration: 600, currentTime: 600, ended: true });
        const b = makeVideo({ id: 'B', duration: 600, currentTime: 0 });
        const c = makeVideo({ id: 'C', duration: 600, currentTime: 0 });
        const { CX } = load({ videos: [a, b, c] });
        CX.CFG.human.minSwitchGapMs = 4000;   // 恢复节流
        const VM = CX.VideoModule;
        VM.video = a;
        VM._lastSwitchAt = 0;
        VM._switchCount = 0;

        const s1 = VM._maybeSwitchVideo();     // 应该切到 B
        VM._markDoneV(b);
        const s2 = VM._maybeSwitchVideo();     // 立刻再切 → 被节流拦

        check('第一次切换成功', s1 === true, String(s1));
        check('★ 4 秒内的第二次切换被拦', s2 === false, String(s2));
        check('★ 仍停在 B', VM.video === b, VM.video.id);
    }

    /* ---------- 6. 源码层面 ---------- */
    console.log('\n6. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 有 _videoQueue', codeOnly.includes('_videoQueue()'));
        check('★ 有 _doneVids 标记', codeOnly.includes('_doneVids'));
        check('★ _pickActiveVideo 黏住当前视频',
            /curIdx >= 0 && !this\._isDoneV\(cur\)/.test(codeOnly));
        // 【v2.62】换元素后按 _curQueueIdx 继续往后（不回到第一个）
        check('★ 换元素后按 _curQueueIdx 继续往后',
            codeOnly.includes('_curQueueIdx'));
        check('★ _maybeSwitchVideo 当前能播就不换',
            /curInQueue && !curDone && !allowStuck\) return false/.test(codeOnly));
        check('★ 只向后找（i = idx + 1）',
            /for \(let i = idx \+ 1; i < queue\.length; i\+\+\)/.test(codeOnly));
        check('★ 切换次数上限', codeOnly.includes('maxVideoSwitches'));
        check('★ 切换节流', codeOnly.includes('minSwitchGapMs'));
        check('★ 播完时标记完成',
            /_finishAndNext[\s\S]{0,400}_markDoneV\(finished\)/.test(codeOnly));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n「多个视频来回横跳」回归验证全部通过 ✓');
    process.exit(0);
})();
