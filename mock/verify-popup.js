/* ============================================================================
 * 视频弹题处理（v2.43.2）验证
 * ----------------------------------------------------------------------------
 * 【用户报的现象】自动播放失效 —— 视频停在视频中途弹出的判断题上不动。
 *
 * 【根因】v2.41 起由【顶层帧】统一管理子帧里的 <video>，
 *   而 _handlePopup() 只在顶层 document 里找弹题；
 *   弹题其实在【播放器所在帧】的文档里 → 永远找不到 → 视频卡在弹题上。
 *
 * 【修法】
 *   1) _handlePopup() 把播放器所在 document 也纳入查找范围（弹题/关闭按钮都在里面找）
 *   2) 找不到「继续播放 / 跳过 / 关闭」按钮时：把弹层隐藏 + 继续播放
 *      （behavior.skipVideoPopup，默认 true；不提交、不改答案）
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

function makeNode(tag, opts) {
    opts = opts || {};
    const node = {
        tagName: String(tag || 'div').toUpperCase(),
        style: {}, dataset: {}, children: [], parentElement: opts.parent || null,
        textContent: opts.text || '', className: opts.className || '',
        getClientRects() { return opts.hidden ? [] : [{}]; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 200 }; },
        closest() { return opts.closest || null; },
        querySelector() { return opts.querySelector || null; },
        querySelectorAll() { return opts.querySelectorAll || []; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        click() { this.clicked = (this.clicked || 0) + 1; },
        scrollIntoView() { },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        isConnected: true,
    };
    Object.defineProperty(node, 'innerHTML', { get: () => '', set() { }, configurable: true });
    return node;
}

function makeVideo(o) {
    o = o || {};
    const v = {
        tagName: 'VIDEO',
        duration: 600, currentTime: 100, paused: true, ended: false,
        readyState: 4, isConnected: true, playbackRate: 1,
        playCalls: 0, pauseCalls: 0,
        play() { this.playCalls++; this.paused = false; return Promise.resolve(); },
        pause() { this.pauseCalls++; this.paused = true; },
        load() { }, click() { this.clicked = (this.clicked || 0) + 1; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return [{}]; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 900, height: 500 }; },
        scrollIntoView() { },
        querySelector() { return null; }, querySelectorAll() { return []; },
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        style: {}, dataset: {}, closest() { return null; },
    };
    return v;
}

/**
 * @param opts.popupIn    'child' | 'top' | null  弹题放在哪
 * @param opts.behavior  覆盖 CFG.behavior
 */
function load(opts) {
    opts = opts || {};
    const gmStore = {};

    const popup = opts.popupIn ? makeNode('div', { className: 'vjs-modal-dialog' }) : null;

    const childDoc = {
        querySelector(sel) { return opts.popupIn === 'child' && sel.includes('vjs') ? popup : null; },
        querySelectorAll() { return []; },
        addEventListener() { }, removeEventListener() { },
        defaultView: { __native: true },
    };
    const topDoc = {
        readyState: 'complete', hidden: false,
        head: makeNode('head'), body: makeNode('body'),
        createElement: (t) => makeNode(t),
        contains() { return false; },
        querySelector(sel) { return opts.popupIn === 'top' && sel.includes('vjs') ? popup : null; },
        querySelectorAll() { return []; },
        addEventListener() { }, removeEventListener() { },
        defaultView: { __native: true },
    };

    const video = makeVideo();
    video.ownerDocument = childDoc;

    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
        RegExp, Error, TypeError, isNaN, parseInt, parseFloat, isFinite,
        encodeURIComponent, decodeURIComponent, escape, unescape,
        btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('binary'),
        document: topDoc,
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
    if (opts.behavior) Object.assign(CX.CFG.behavior, opts.behavior);
    CX.Frame.isTop = () => true;

    const VM = CX.VideoModule;
    VM.video = video;
    VM._clickPlay = () => { };            // 点播放键：这里不测它
    VM._resumePlay = VM._resumePlay.bind(VM);

    return { CX, VM, video, popup };
}

(async function main() {
    console.log('视频弹题处理（v2.43.2）验证\n' + '='.repeat(60));

    /* ---------- 1. 弹题在播放器帧里 —— 顶层也能找到 ---------- */
    console.log('\n1. ★ 弹题在子帧的文档里，顶层也能找到并处理');

    {
        const { VM, video, popup } = load({ popupIn: 'child' });

        const acted = VM._handlePopup();
        check('★ 顶层找到了子帧里的弹题', acted === true, String(acted));
        check('★ 弹层被隐藏（不答题，只让它继续播）',
            popup.style.display === 'none', String(popup.style.display));
        check('★ 调用了 play() 继续播放', video.playCalls >= 1, `play ${video.playCalls} 次`);
    }

    /* ---------- 2. 弹题在顶层文档里也照常能找到 ---------- */
    console.log('\n2. ★ 弹题在顶层文档里也照常处理');

    {
        const { VM, popup } = load({ popupIn: 'top' });
        const acted = VM._handlePopup();
        check('★ 也能找到并处理', acted === true, String(acted));
        check('★ 弹层被隐藏', popup.style.display === 'none', String(popup.style.display));
    }

    /* ---------- 3. 没有弹题 ---------- */
    console.log('\n3. ★ 没有弹题时返回 false');

    {
        const { VM, video } = load({ popupIn: null });
        const acted = VM._handlePopup();
        check('★ 返回 false', acted === false, String(acted));
        check('★ 没有乱调 play()', video.playCalls === 0, `play ${video.playCalls} 次`);
    }

    /* ---------- 4. skipVideoPopup=false 时不隐藏 ---------- */
    console.log('\n4. ★ skipVideoPopup=false 时保留弹层（只尝试继续播放）');

    {
        const { VM, popup, video } = load({ popupIn: 'child', behavior: { skipVideoPopup: false } });
        const acted = VM._handlePopup();
        check('★ 仍然算处理过', acted === true, String(acted));
        check('★ 弹层没有被隐藏', popup.style.display !== 'none', String(popup.style.display));
        check('★ 仍然继续播放', video.playCalls >= 1, `play ${video.playCalls} 次`);
    }

    /* ---------- 5. 源码层面 ---------- */
    console.log('\n5. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ 弹题查找会看播放器所在 document',
            /popupQuestion, d\)/.test(codeOnly));
        check('★ 隐藏弹层的兜底存在', codeOnly.includes('视频弹题浮层已隐藏'));
        check('★ 有 skipVideoPopup 开关', codeOnly.includes('skipVideoPopup'));
        check('★ 关闭按钮也在弹题文档里找',
            /popupClose, popupRoot\)/.test(codeOnly));
        // 【v2.45.5】弹题可能嵌在 #popFrameId 子 iframe 里
        check('★ 会收集同源子 iframe 文档',
            codeOnly.includes('collectDocs(vd, 0)') && codeOnly.includes('collectDocs(document, 0)'));
        // 【v2.45.5】思考模式给更长的超时 + 更小批次
        check('★ 有 effectiveTimeoutMs', codeOnly.includes('effectiveTimeoutMs()'));
        check('★ 请求使用有效的超时',
            /timeoutMs = ApiSettings\.effectiveTimeoutMs\(\)/.test(codeOnly));
        check('★ 思考模式分批更小', codeOnly.includes("if (th === 'max') BATCH = 3"));
    }

    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) { console.log('\n有失败项'); process.exit(1); }
    console.log('\n视频弹题处理 验证通过 ✓');
    process.exit(0);
})();
