/* ============================================================================
 * 「自动下一节」修好之后的回归（v2.45.1）
 * ----------------------------------------------------------------------------
 * 【用户报的现象】自动下一节用不了，开全自动也一样。
 *
 * 【排查到的两个坑】
 *   1) `_gotoNextTaskTab()` 在看不出高亮时，用 `findVideo()`（深度扫描）
 *      猜"当前是不是视频任务点"。隐藏的任务点标签里 iframe 仍有 <video>，
 *      于是明明在测验页，也被猜成视频页 → 又切回视频任务点 →
 *      「本章还有任务点，本次不翻下一节」→ 永远走不出去。
 *      修法：改用 `_collectAllVideos()`（只看可见的）。
 *   2) 切任务点没有防抖，切过去又被判成在另一个任务点 → 来回切。
 *      修法：8 秒内不重复切到同一个任务点。
 *   3) `_isTabActive` 只认 tab 自身/父级的 class；学习通有时把高亮类
 *      挂在子元素（<p class="cur">）或者用 aria-selected。
 *      修法：也查子元素和 aria-selected。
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

function makeTab(num, text, kind) {
    return {
        num, text, kind: kind || '视频学习',
        el: {
            className: '',
            parentElement: null,
            querySelector() { return null; },
            getAttribute() { return null; },
            textContent: text,
            getClientRects() { return [{}]; },
            getBoundingClientRect() { return { left: 0, top: 0, width: 80, height: 20 }; },
            closest() { return null; },
        },
    };
}

function load() {
    const gmStore = {};
    const doc = {
        readyState: 'complete', hidden: false,
        head: { appendChild() { }, querySelector() { return null; } },
        body: { appendChild() { }, style: {}, querySelector() { return null; }, querySelectorAll() { return []; } },
        createElement: () => ({ style: {}, classList: { add() { }, remove() { } }, appendChild() { }, setAttribute() { }, addEventListener() { }, querySelector() { return null; }, querySelectorAll() { return []; }, getClientRects() { return [{}]; } }),
        contains() { return false; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        defaultView: {},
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
    CX.CFG.human.pageLoadMs = [1, 2];
    return { CX };
}

(async function main() {
    console.log('「自动下一节」回归（v2.45.1）\n' + '='.repeat(60));

    /* ---------- 1. 高亮识别 ---------- */
    console.log('\n1. ★ _isTabActive 能认出各种高亮写法');

    {
        const { CX } = load();
        const O = CX.Orchestrator;

        const a = makeTab(1, '1 视频学习');
        check('普通无高亮 → false', O._isTabActive(a) === false);

        const b = makeTab(2, '2 章节测验');
        b.el.className = 'cur';
        check('★ 自身 class=cur → true', O._isTabActive(b) === true);

        const c = makeTab(3, '3 章节测验');
        c.el.parentElement = { className: 'tab active', getAttribute() { return null; } };
        check('★ 父级 class=active → true', O._isTabActive(c) === true);

        const d = makeTab(4, '4 章节测验');
        d.el.querySelector = (s) => (s.includes('.cur') ? {} : null);
        check('★ 子元素 .cur → true（v2.45.1）', O._isTabActive(d) === true);

        const e = makeTab(5, '5 章节测验');
        e.el.getAttribute = (k) => (k === 'aria-selected' ? 'true' : null);
        check('★ aria-selected=true → true（v2.45.1）', O._isTabActive(e) === true);
    }

    /* ---------- 2. 看不出高亮时的内容推断 ---------- */
    console.log('\n2. ★ 看不出高亮时，按【可见的】视频来推断');

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [
            makeTab(1, '1 视频学习', '视频学习'),
            makeTab(2, '2 章节测验', '章节测验'),
        ];
        O._findTaskTabs = () => tabs;

        // 页面上没有可见视频（都在隐藏标签里）→ 应该推断是「章节测验」
        CX.VideoModule._collectAllVideos = () => [];
        O._isTabActive = () => false;

        let clicked = 0;
        CX.Humanizer.click = async () => { clicked++; };

        const r = await O._gotoNextTaskTab();
        check('★ 没有可见视频 → 判定在测验页 → 没有"下一个"（返回 false）',
            r === false, String(r));
        check('没有乱点', clicked === 0, `点了 ${clicked} 次`);
    }

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [
            makeTab(1, '1 视频学习', '视频学习'),
            makeTab(2, '2 章节测验', '章节测验'),
        ];
        O._findTaskTabs = () => tabs;
        O._isTabActive = () => false;
        CX.VideoModule._collectAllVideos = () => [{ duration: 100, currentTime: 100 }];   // 可见且已播完

        let clicked = 0;
        CX.Humanizer.click = async () => { clicked++; };

        const r = await O._gotoNextTaskTab();
        check('★ 有可见视频 → 判定在视频页 → 切到测验（true）', r === true, String(r));
        check('点了测验标签', clicked === 1, `点了 ${clicked} 次`);
    }

    /* ---------- 3. 防抖 ---------- */
    console.log('\n3. ★ 切任务点有 8 秒防抖（防止来回跳）');

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [
            makeTab(1, '1 视频学习', '视频学习'),
            makeTab(2, '2 章节测验', '章节测验'),
            makeTab(3, '3 章节测验', '章节测验'),
        ];
        O._findTaskTabs = () => tabs;
        O._isTabActive = () => false;
        CX.VideoModule._collectAllVideos = () => [{ duration: 100, currentTime: 100 }];

        let clicked = 0;
        CX.Humanizer.click = async () => { clicked++; };

        const r1 = await O._gotoNextTaskTab();
        const r2 = await O._gotoNextTaskTab();      // 立刻再调 → 应被防抖拦下

        check('第一次切换成功', r1 === true, String(r1));
        check('★ 立刻再切会被防抖拦下（false）', r2 === false, String(r2));
        check('★ 只点了一次', clicked === 1, `点了 ${clicked} 次`);
    }

    /* ---------- 3.5 ★ 任务点编号不连续（1 / 2 / 8）也要能走到下一个 ---------- */
    console.log('\n3.5 ★ 任务点编号不是 1,2,3…（1 视频 / 2 章节测验 / 8 阅读）');

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [
            makeTab(1, '1 视频学习', '视频学习'),
            makeTab(2, '2 章节测验', '章节测验'),
            makeTab(8, '8 阅读', '阅读'),
        ];
        O._findTaskTabs = () => tabs;
        O._isTabActive = (t) => t.num === 2;   // 当前在「2 章节测验」

        let clicked = 0;
        CX.Humanizer.click = async () => { clicked++; };

        const r = await O._gotoNextTaskTab();
        check('★ 2 之后能找到「8 阅读」（不再当成最后一个）',
            r === true, String(r));
        check('★ 点了 1 次（阅读标签）', clicked === 1, `点了 ${clicked} 次`);
    }

    /* ---------- 4. 源码层面 ---------- */
    console.log('\n4. 源码层面确认');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');

        check('★ _gotoNextTaskTab 用可见视频判断',
            /hasVideo = VideoModule\._collectAllVideos\(\)\.length > 0/.test(codeOnly));
        check('★ 不再用 findVideo() 来猜',
            !/_gotoNextTaskTab[\s\S]{0,1500}hasVideo = !!VideoModule\.findVideo/.test(codeOnly));
        check('★ 有 8 秒防抖', codeOnly.includes('_lastTabSwitch'));
        check('★ _isTabActive 会查子元素高亮',
            /querySelector\('\.cur, \.active, \.on, \.selected, \.current'\)/.test(codeOnly));
        check('★ _isTabActive 会查 aria-selected',
            codeOnly.includes("aria-selected"));
        check('★ 有 _gotoVideoTaskTab（任务点未完成时切回视频标签）',
            codeOnly.includes('_gotoVideoTaskTab('));
        // 【v2.63】已经在视频标签上时不要再切回「第一个视频标签」（两个视频标签会来回切）
        check('★ _gotoVideoTaskTab 在视频标签上时直接返回 false',
            /_gotoVideoTaskTab[\s\S]{0,700}active && \/视频\|音频\/\.test\(active\.kind\)\) return false/.test(codeOnly));
        check('★ 闸门里会切回视频任务点',
            /_gotoVideoTaskTab\(\)[\s\S]{0,200}return 'switched'/.test(codeOnly));
        check('★ _isVisibleVideo 认 visibility:hidden',
            codeOnly.includes('visibility === \'hidden\''));
        check('★ 不可见的视频不算"在播"',
            /_unfinishedVideosDeep\(\)[\s\S]{0,200}_isVisibleVideo/.test(codeOnly));
        // 【v2.45.4】「任务点未完成」弹窗：按钮文字用 includes 匹配 + 兜底查找；
        // 处理完要标 _lastBlockedByTaskPoint，否则 runAuto 会直接"结束"
        check('★ 弹窗按钮用 includes 匹配',
            /GO\.some\(k => t\.includes\(k\)\)/.test(codeOnly));
        check('★ 弹窗按钮有整页兜底查找',
            /goBtn = findGo\(document\)/.test(codeOnly));
        check('★ 弹窗拦住后标记"被任务点拦下"',
            /被弹窗拦住[\s\S]{0,300}_lastBlockedByTaskPoint = true/.test(codeOnly));
        check('★ 预先存在的弹窗也标记',
            /已处理「任务点未完成」弹窗[\s\S]{0,300}_lastBlockedByTaskPoint = true/.test(codeOnly));
        // 【v2.46】全自动「常开」：不再因为失败而结束循环
        check('★ 不再有「全自动结束」的 break',
            !codeOnly.includes('无法翻到下一页，全自动结束')
            && !codeOnly.includes('已达到单次运行上限'));
        check('★ 运行时长到点只提醒、不结束',
            codeOnly.includes('全自动保持开启（点「停止」才会关闭）'));
        check('★ 循环结束不再自动关开关',
            !/runAuto\(\)[\s\S]{0,200}_setAutoToggle\(false\)/.test(codeOnly));
        // 【v2.47】任务点记账延迟 → 自动刷一次页面
        check('★ 有「刷新同步任务点」的兜底', codeOnly.includes('_maybeReloadForPendingTP('));
        check('★ 视频播完等 20 秒后会自动刷新',
            /_maybeReloadForPendingTP\('视频播完等任务点'\)/.test(codeOnly));
        check('★ 同一页 3 分钟内只刷一次',
            codeOnly.includes('last.url === location.href && now - last.at < 180000'));
        // 【v2.51】视口外不算可见 + 视频卡住 90 秒放弃等待
        check('★ 视口外的视频算不可见', codeOnly.includes('r.right <= 0 || r.bottom <= 0'));
        check('★ 视频 90 秒不动就放弃等待', codeOnly.includes('90 秒没动'));
        // 【v2.52】任务点标签只认成组的 + 视频任务点没加载完时不跳去答题
        check('★ 任务点标签按"成组"过滤（目录里的 8 阅读不算）',
            codeOnly.includes('groupByDepth'));
        check('★ 视频任务点没加载完不跳去答题',
            codeOnly.includes('但播放器还没加载出来'));
        // 【v2.55】isVideoPage 不能只看 URL（studentstudy / ananas/modules 全命中）
        check('★ isVideoPage 只认可见播放器或视频模块帧',
            codeOnly.includes('this._collectAllVideos().length > 0) return true')
            && codeOnly.includes('ananas\\/modules\\/video'));
        check('★ 停在片尾 98.5% 也算播完', codeOnly.includes('0.985'));
        // 【v2.58】videojs 播放器缓存要绑定当前 <video>，换视频要清缓存
        check('★ _videojsPlayer 会校验 player 属于当前 video',
            codeOnly.includes('belongs(this._player)'));
        check('★ _switchTo 会清掉 _player',
            /_switchTo\([\s\S]{0,2000}this\._player = null/.test(codeOnly));
        // 【v2.60】顶层等子帧没动静时广播 eval-page，让子帧重新评估当前页
        check('★ 子帧处理 eval-page 消息',
            codeOnly.includes("d.type === 'eval-page'"));
        check('★ _waitForDelegated 会广播 eval-page',
            codeOnly.includes("Frame.broadcast('eval-page')"));
    }

    /* ---------- 5. 隐藏标签页里的视频判为不可见（v2.45.3） ---------- */
    console.log('\n5. ★ visibility:hidden 的视频判为不可见');

    {
        const { CX } = load();
        const VM = CX.VideoModule;

        const hiddenWin = {
            getComputedStyle: () => ({ display: 'block', visibility: 'hidden' }),
        };
        const vHidden = {
            getBoundingClientRect: () => ({ width: 800, height: 400 }),
            ownerDocument: { defaultView: hiddenWin },
            offsetParent: {},
            parentElement: {},
        };
        check('★ visibility:hidden → 不可见',
            VM._isVisibleVideo(vHidden) === false);

        const shownWin = {
            getComputedStyle: () => ({ display: 'block', visibility: 'visible', position: 'static' }),
            frameElement: null,
        };
        const vShown = {
            getBoundingClientRect: () => ({ width: 800, height: 400 }),
            ownerDocument: { defaultView: shownWin },
            offsetParent: {},
            parentElement: {},
        };
        check('★ visibility:visible → 可见',
            VM._isVisibleVideo(vShown) === true);
    }

    /* ---------- 6. 切回视频任务点 ---------- */
    console.log('\n6. ★ _gotoVideoTaskTab：当前在测验标签 → 切回视频标签');

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [
            makeTab(1, '1 视频学习', '视频学习'),
            makeTab(2, '2 章节测验', '章节测验'),
        ];
        O._findTaskTabs = () => tabs;
        O._isTabActive = (t) => t.num === 2;   // 当前在测验标签

        let clicked = 0;
        CX.Humanizer.click = async () => { clicked++; };

        const r = await O._gotoVideoTaskTab();
        check('★ 切回视频标签成功', r === true, String(r));
        check('★ 点了 1 次', clicked === 1, `点了 ${clicked} 次`);
    }

    {
        const { CX } = load();
        const O = CX.Orchestrator;
        const tabs = [makeTab(1, '1 视频学习', '视频学习')];
        O._findTaskTabs = () => tabs;
        O._isTabActive = () => true;
        check('只有一个标签时返回 false', await O._gotoVideoTaskTab() === false);
    }

    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) { console.log('\n有失败项'); process.exit(1); }
    console.log('\n「自动下一节」回归验证通过 ✓');
    process.exit(0);
})();
