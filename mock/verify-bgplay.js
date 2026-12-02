/* ============================================================================
 * v2.36.0 的三处「一卡一卡 / 点一下反而停」回归验证
 * ----------------------------------------------------------------------------
 * 【背景】用户反馈「开着全自动视频一卡一卡」、「点播放反而停了」。
 * v2.36.0 做了三件事：
 *
 *   1. 页面在后台时【不硬顶】play()
 *      —— 学习通在后台本来就暂停，我们按秒去恢复就变成拉锯。
 *
 *   2. `_clickPlay` 点完 400ms 复核：万一那一下把它点停了，立刻补 play()
 *      —— 播放按钮是「切换」语义，点到暂停键上就会停。
 *
 *   3. `_tick` 发现当前 `<video>` 的 `isConnected === false`（元素被换掉）时，
 *      先试着重新抓一个并【只接管、不重启、不倒回】；
 *      真的没有新元素才 stop()，而且是 `stop({ keepPlaying: true })`。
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
function makeVideo(opts) {
    opts = opts || {};
    const v = {
        tagName: 'VIDEO', id: opts.id || 'vjs_video_3',
        duration: opts.duration !== undefined ? opts.duration : 1200,
        currentTime: opts.currentTime !== undefined ? opts.currentTime : 300,
        paused: opts.paused !== undefined ? opts.paused : true,
        ended: false, readyState: 4, playbackRate: 1,
        isConnected: opts.isConnected !== undefined ? opts.isConnected : true,
        playCalls: 0, clickCalls: 0,
        playStarts: opts.playStarts !== undefined ? opts.playStarts : true,
        play() {
            this.playCalls++;
            if (this.playStarts) this.paused = false;
            return Promise.resolve();
        },
        pause() { this.paused = true; },
        load() { },
        click() { this.clickCalls++; if (this.clickPauses) this.paused = true; },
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
    return v;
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
            return { left: 0, top: 0, width: 60, height: 60 };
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

/**
 * @param opts.hidden       document.hidden（页面是否在后台）
 * @param opts.videos       页面上的 video 列表
 * @param opts.playBtn      是否有 .vjs-big-play-button
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};
    const videos = opts.videos || [];
    const body = makeEl('body');
    const playBtn = opts.playBtn ? makeEl('button') : null;
    if (playBtn) {
        // 点播放控件时的副作用（模拟"点到暂停键上反而停了"）
        playBtn.click = () => {
            if (typeof opts.onPlayBtnClick === 'function') opts.onPlayBtnClick();
        };
    }

    const doc = {
        readyState: 'complete',
        hidden: !!opts.hidden,
        head: makeEl('head'), body,
        createElement: (t) => makeEl(t),
        contains(el) { return videos.indexOf(el) >= 0; },
        querySelector(sel) {
            if (sel === '.vjs-big-play-button' || sel === '.vjs-play-control') {
                return playBtn;
            }
            if (typeof sel === 'string' && sel.includes('video')) {
                return videos[0] || null;
            }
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
    CX.CFG.human.resumeDelayMs = 1;

    return { CX, videos, playBtn, doc, gmStore };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('v2.36.0 三处修复回归验证\n' + '='.repeat(60));

    /* ---------- 1. 后台不硬顶 ---------- */
    console.log('\n1. ★ 页面在后台时不硬顶 play()（避免拉锯一卡一卡）');

    {
        const v = makeVideo({ paused: true });
        const { CX } = load({ hidden: true, videos: [v] });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 0;
        VM._resumeWindow = [];

        VM._scheduleResume('测试');
        await sleep(120);

        check('★ 后台时没有调用 play()', v.playCalls === 0,
            `play ${v.playCalls} 次`);
    }

    {
        const v = makeVideo({ paused: true });
        const { CX } = load({ hidden: false, videos: [v] });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._stopped = false;
        VM._resumeAttempts = 0;
        VM._resumeWindow = [];

        VM._scheduleResume('测试');
        await sleep(120);

        check('前台时正常恢复播放', v.playCalls >= 1, `play ${v.playCalls} 次`);
    }

    /* ---------- 2. 点完复核 ---------- */
    console.log('\n2. ★ 点播放控件把那一下点停了 → 自动补 play()');

    {
        const v = makeVideo({ paused: false });
        // 点播放控件 → 反而把它点成暂停（点到暂停键那种情况）
        const { CX, playBtn } = load({
            videos: [v],
            playBtn: true,
            onPlayBtnClick: () => { v.paused = true; },
        });
        const VM = CX.VideoModule;
        VM.video = v;

        VM._clickPlay(v);
        await sleep(700);

        check('★ 点完发现停了，补了一次 play()', v.playCalls >= 1,
            `play ${v.playCalls} 次`);
        check('★ 最终处于播放状态', v.paused === false, String(v.paused));
    }

    {
        // 对照：点完是正常播放 → 不该补 play
        const v = makeVideo({ paused: false });
        const { CX } = load({ videos: [v], playBtn: true });
        const VM = CX.VideoModule;
        VM.video = v;
        VM._clickPlay(v);
        await sleep(600);
        check('点完正常播放时不乱补 play()', v.playCalls === 0,
            `play ${v.playCalls} 次`);
    }

    /* ---------- 3. 播放器元素被换掉 ---------- */
    console.log('\n3. ★ 播放器元素被换掉 → 重新接管（不重启、不倒回）');

    {
        const oldV = makeVideo({ id: 'old', isConnected: false, currentTime: 500 });
        const newV = makeVideo({ id: 'new', isConnected: true, currentTime: 500 });
        const { CX } = load({ videos: [oldV, newV] });
        const VM = CX.VideoModule;
        VM.video = oldV;
        VM._stopped = false;
        VM._lastTime = 500;
        VM._tickCount = 0;

        await VM._tick();

        check('★ 已切换到新元素', VM.video === newV,
            VM.video ? VM.video.id : 'null');
        check('★ 没有停止监控（还要继续播）', VM._stopped === false,
            String(VM._stopped));
        check('★ 没有把进度倒回 0', newV.currentTime === 500,
            String(newV.currentTime));
    }

    {
        // 页面真的没视频了 → 停止，而且不要暂停视频
        const gone = makeVideo({ id: 'gone', isConnected: false });
        const { CX } = load({ videos: [gone] });
        const VM = CX.VideoModule;
        VM.video = gone;
        VM._stopped = false;
        VM._tickCount = 0;

        await VM._tick();

        check('★ 没有新元素时停止监控', VM._stopped === true,
            String(VM._stopped));
    }

    /* ---------- 4. 源码层面 ---------- */
    console.log('\n4. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 后台不硬顶的判断', codeOnly.includes('if (document.hidden)'));
        check('★ 有"页面在后台，先不硬顶播放"日志',
            codeOnly.includes('页面在后台，先不硬顶播放'));
        check('★ 点完复核（400ms 后检查）',
            codeOnly.includes('那一下把视频点停了'));
        check('★ 用 isConnected 判断元素是否还在',
            codeOnly.includes('v.isConnected'));
        check('★ 换元素后只重新接管', codeOnly.includes('播放器元素换了，已重新接管'));
        check('★ stop 支持 keepPlaying', codeOnly.includes('keepPlaying'));
        check('★ TaskPoint 仍已导出', codeOnly.includes('ApiSettings, TaskPoint'));
        check('★ 翻页锁仍在闸门之前（并发安全）',
            /this\._inFlight = true;\s*try \{\s*\/\/ ---- 守卫 3/.test(src));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\nv2.36.0 三处修复 回归验证全部通过 ✓');
    process.exit(0);
})();
