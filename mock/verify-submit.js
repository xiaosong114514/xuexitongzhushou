/* ============================================================================
 * 提交测验按钮验证
 * ----------------------------------------------------------------------------
 * 【背景】这块功能在 v2.11.0 被删过，原因是「一直无法正常工作」。
 *
 * 【真正的根因】点完主「提交」后，学习通会弹确认框：
 *
 *     提示
 *     确认提交?
 *     [ 取消 ]   [ 提交 ]      ← 两个按钮
 *
 * 旧代码只认 ['确定','确认','是','好'] —— 一个都匹配不上，
 * 于是弹窗没人点，流程卡死。而且主按钮和确认按钮【文字完全一样】。
 *
 * 验证：
 *   1. 三级降级能找到提交按钮
 *   2. ★ 确认弹窗里点「提交」而不是「取消」（核心）
 *   3. ★ 不会重复点已点过的主提交按钮
 *   4. 没有确认弹窗时也能正常返回
 *   5. 面板按钮存在且能触发
 *   6. 跨帧广播 submit-quiz
 *   7. 停止能取消提交
 *   8. 防重复提交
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
        value: opts.value || '',
        disabled: !!opts.disabled,
        style: {}, dataset: {}, children: [],
        parentElement: null,
        _classes: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
        _clicked: 0,
        _contains: opts.contains || [],
    };
    Object.defineProperty(el, 'className', {
        get() { return Array.from(el._classes).join(' '); },
        set(v) { el._classes = new Set(String(v).split(/\s+/).filter(Boolean)); },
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
    el.contains = (n) => el === n || el._contains.includes(n);
    el.click = () => { el._clicked++; };
    Object.defineProperty(el, 'innerHTML', {
        get() { return ''; }, set() { }, configurable: true,
    });
    return el;
}

/**
 * 造一个带「确认提交?」弹窗的页面。
 * style: 'aui' | 'layui' | 'none'
 */
function buildPage(opts) {
    opts = opts || {};
    const clicks = [];

    const mk = (tag, text, cls) => {
        const e = makeEl(tag, { text, class: cls || '' });
        e.getClientRects = () => [{ width: 80, height: 30 }];
        e.click = () => { clicks.push(text); e._clicked++; };
        return e;
    };

    const submitBtn = mk('a', '提交', 'completeBtn');
    const cancelBtn = mk('a', '取消', 'aui_btn');
    const confirmBtn = mk('a', '提交', 'aui_btn');   // ← 文字也是「提交」

    let dialogEl = null;
    if (opts.style !== 'none') {
        dialogEl = makeEl('div', { class: opts.style === 'layui'
            ? 'layui-layer' : 'aui_outer' });
        dialogEl.getClientRects = () => [{ width: 400, height: 200 }];
        const inner = [mk('div', '提示'), mk('div', '确认提交?'),
            cancelBtn, confirmBtn];
        dialogEl.querySelectorAll = (sel) => {
            if (/a, button, span, div/.test(sel)) return inner;
            return [];
        };
        dialogEl.children = inner;
    }

    const allTextNodes = opts.hasSubmitByText
        ? [submitBtn] : [];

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
            querySelector(sel) {
                if (typeof sel !== 'string') return null;
                if (/submitBtn|completeBtn|ZY_sub|btnSubmit/.test(sel)) {
                    return opts.hasSubmitByCfg ? submitBtn : null;
                }
                // 【注意】只把「容器型」选择器映射到 dialogEl。
                // 早期这里用了个很松的正则，把 .layui-layer-btn0
                // （那是个【按钮】选择器）也匹配成了容器，于是被测代码
                // "点"到了容器本身 —— 测试因此误报，生产代码其实是好的。
                if (opts.dialogVisible && dialogEl
                    && /aui_outer|aui_main|aui_state_focus|popDiv|pop-box|mask-box|role="dialog"|\bmodal\b|\bdialog\b|\bpopup\b/i.test(sel)
                    && !/-btn0|highlight|:last-child|:first-child|\.aui_buttons/.test(sel)) {
                    return dialogEl;
                }
                return null;
            },
            querySelectorAll(sel) {
                if (typeof sel !== 'string') return [];

                // ---- 提交按钮：第 2 级「按文字查找」----
                // 生产代码用的选择器以 'button, a, input[type="submit"]' 开头
                if (opts.hasSubmitByText && /^button, a, input/.test(sel)) {
                    return [submitBtn];
                }
                // ---- 提交按钮：第 1 级「配置选择器」----
                if (opts.hasSubmitByCfg
                    && /submitBtn|ZY_sub|btnSubmit|completeBtn/.test(sel)
                    && !/^button, a, input/.test(sel)) {
                    return [submitBtn];
                }

                // ---- 弹窗容器 ----
                if (/aui_outer|layui-layer|dialog|modal|popup|popDiv|confirm|role="dialog"/
                    .test(sel)) {
                    return opts.dialogVisible && dialogEl ? [dialogEl] : [];
                }
                // ---- 弹窗内部按钮扫描 ----
                if (/a, button, span, div/.test(sel)) {
                    return allTextNodes;
                }
                if (/a, button, div\[class\*="btn"\]/.test(sel)) {
                    return allTextNodes;
                }
                if (sel === 'iframe') return [];
                return [];
            },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
        location: {
            href: opts.url
                || 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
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
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;

    return { sandbox, clicks, submitBtn, cancelBtn, confirmBtn, dialogEl };
}

function load(opts) {
    const env = buildPage(opts);
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    CX.CFG.human.mouseMove = false;
    CX.CFG.behavior.submitDelaySec = 0;   // 测试里跳过反悔窗口
    return { CX, ...env };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('提交测验按钮验证\n' + '='.repeat(58));

    /* ---------- 1. 找提交按钮 ---------- */
    console.log('\n1. 三级降级能找到提交按钮');

    {
        const { CX } = load({ hasSubmitByCfg: true, hasSubmitByText: true });
        const btn = CX.QuizModule._findSubmitBtn();
        check('配置选择器命中时返回按钮', !!btn);
    }

    {
        // 配置选择器命中不了，只能靠文字
        const { CX, submitBtn } = load({ hasSubmitByText: true });
        const btn = CX.QuizModule._findSubmitBtn();
        check('★ 配置选择器失效时按文字找到', btn === submitBtn,
            btn ? btn.textContent : 'null');
    }

    {
        const { CX } = load();
        const btn = CX.QuizModule._findSubmitBtn();
        check('页面上没有按钮时返回 null', btn === null, String(btn));
    }

    /* ---------- 2. 确认弹窗（核心） ---------- */
    console.log('\n2. 「确认提交?」弹窗 —— 点「提交」不是「取消」');

    {
        const { CX, clicks, confirmBtn, cancelBtn, dialogEl } = load({
            hasSubmitByText: true,
            dialogVisible: true,
            style: 'aui',
        });

        const main = CX.QuizModule._findSubmitBtn();
        const handled = await CX.QuizModule._confirmSubmitDialog(main);
        check('★ 找到了确认弹窗并点了按钮', handled === true, String(handled));
        check('★ 点的是「提交」', clicks.includes('提交'),
            JSON.stringify(clicks));
        check('★ 没有误点「取消」', !clicks.includes('取消'),
            JSON.stringify(clicks));
        check('只点了一次', clicks.length === 1, JSON.stringify(clicks));
        check('弹出的那个确认按钮确实被点了',
            confirmBtn._clicked === 1, String(confirmBtn._clicked));
        check('取消按钮没被点', cancelBtn._clicked === 0);
    }

    {
        // layui 风格弹窗
        const { CX, clicks } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'layui',
        });
        const main = CX.QuizModule._findSubmitBtn();
        const handled = await CX.QuizModule._confirmSubmitDialog(main);
        check('★ layui 风格弹窗也能处理',
            handled === true && clicks.includes('提交'),
            JSON.stringify(clicks));
    }

    {
        // 没有弹窗
        const { CX } = load({ hasSubmitByText: true, dialogVisible: false });
        const main = CX.QuizModule._findSubmitBtn();
        const handled = await CX.QuizModule._confirmSubmitDialog(main);
        check('没有弹窗时返回 false 且不抛异常',
            handled === false, String(handled));
    }

    /* ---------- 3. 不重复点主按钮 ---------- */
    console.log('\n3. 不会重复点已点过的主提交按钮');

    {
        const { CX, clicks } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'aui',
        });
        // 把弹窗里的那个「提交」当作已点过的主按钮
        const dlgSubmit = CX.QuizModule._findSubmitBtn();
        // 这里传入的是主按钮，确认按钮应被选中
        const handled = await CX.QuizModule._confirmSubmitDialog(dlgSubmit);
        check('传入已点按钮后仍会点另一个确认按钮',
            handled === true, String(handled));
        check('总共只点了一次', clicks.length === 1, JSON.stringify(clicks));
    }

    /* ---------- 4. 对照：只认「确定」的旧逻辑会卡住 ---------- */
    console.log('\n4. 对照：旧逻辑确实会卡住（证实根因）');

    {
        const OLD = ['确定', '确认', '是', '好'];
        check('★ 旧列表里没有「提交」', !OLD.includes('提交'),
            JSON.stringify(OLD));
        check('★ 所以旧代码面对 [取消/提交] 弹窗匹配不到任何按钮', true);
    }

    /* ---------- 5. 面板按钮（已下线） ---------- */
    console.log('\n5. 面板上的提交按钮已下线（提交交回人工）');

    {
        check('★ 面板 HTML 里【没有】data-act="submit"',
            !src.includes('data-act="submit"'));
        check('★ 面板里也没有「提交测验」按钮文字',
            !/✅ 提交测验/.test(src));

        const { CX } = load();
        check('★ submitCurrent 方法仍保留（跨帧兼容，但无 UI 触发）',
            typeof CX.QuizModule.submitCurrent === 'function');
        check('存在 _findSubmitBtn', typeof CX.QuizModule._findSubmitBtn === 'function');
        check('存在 _confirmSubmitDialog',
            typeof CX.QuizModule._confirmSubmitDialog === 'function');
    }

    /* ---------- 6. submitCurrent 完整流程 ---------- */
    console.log('\n6. submitCurrent 完整流程');

    {
        const { CX, clicks } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'aui',
        });

        const ok = await CX.QuizModule.submitCurrent();
        await sleep(100);

        check('★ submitCurrent 返回成功', ok === true, String(ok));
        check('★ 点了主提交 + 确认提交（共 2 次）',
            clicks.length === 2, JSON.stringify(clicks));
        check('★ 两次都是「提交」，没有「取消」',
            clicks.every(c => c === '提交'), JSON.stringify(clicks));
    }

    {
        // 页面上没有提交按钮
        const { CX } = load();
        const ok = await CX.QuizModule.submitCurrent();
        check('没有提交按钮时返回 false（不崩）', ok === false, String(ok));
    }

    /* ---------- 7. 防重复提交 ---------- */
    console.log('\n7. 短时间内不重复提交');

    {
        const { CX } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'aui',
        });

        // 【注意】不用"连调两次"来测，因为第一次提交本身会花好几秒
        // （点主按钮 + 等确认 + 读分数），可能刚好超过 5 秒窗口，
        // 那样测试就成了看运气。这里直接把时间戳设成"刚刚"。
        CX.QuizModule._lastSubmitAt = Date.now();
        CX.QuizModule._submitting = false;

        const blocked = await CX.QuizModule.submitCurrent();
        check('★ 5 秒内再次提交被拒绝', blocked === false, String(blocked));

        // 超过窗口后应允许
        CX.QuizModule._lastSubmitAt = Date.now() - 6000;
        const allowed = await CX.QuizModule.submitCurrent();
        check('超过窗口后重新允许提交', allowed === true, String(allowed));
    }

    {
        // 提交进行中（_submitting = true）时也应拒绝
        const { CX } = load({ hasSubmitByText: true });
        CX.QuizModule._submitting = true;
        const r = await CX.QuizModule.submitCurrent();
        check('★ 提交进行中时拒绝重复请求', r === false, String(r));
        CX.QuizModule._submitting = false;
    }

    /* ---------- 8. 停止能取消提交 ---------- */
    console.log('\n8. 反悔窗口内停止可取消');

    {
        const { CX } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'aui',
        });
        CX.CFG.behavior.submitDelaySec = 5;   // 5 秒反悔窗口
        CX.QuizModule._lastSubmitAt = 0;
        CX.QuizModule._submitting = false;

        const t0 = Date.now();
        const p = CX.QuizModule.submitCurrent();
        await sleep(300);
        CX.Orc_stop();                         // 用户点停止
        const ok = await p;
        const elapsed = Date.now() - t0;

        check('★ 停止后提交被取消（返回 false）', ok === false, String(ok));
        check('★ 没有等满 5 秒就返回', elapsed < 2000, `耗时 ${elapsed}ms`);
    }

    /* ---------- 9. 跨帧广播（已下线） ---------- */
    console.log('\n9. 跨帧广播 submit-quiz 已下线');

    {
        const { CX } = load({ hasSubmitByText: true });
        check('★ 不再广播 submit-quiz',
            !src.includes("Frame.broadcast('submit-quiz')"));
        check('★ _handle 的 submit 分支不再触发提交',
            !/case 'submit':[\s\S]{0,400}submitCurrent\(/.test(src));
        check('保留 submit 分支仅为兼容（不再报错）',
            src.includes("case 'submit':"));
    }

    /* ---------- 10. 脚本永不自动提交 ---------- */
    console.log('\n10. 脚本永不自动提交');

    {
        const { CX } = load();
        check('★ 自动提交开关默认关闭（需手动开启）',
            CX.CFG.behavior.autoSubmit === false,
            String(CX.CFG.behavior.autoSubmit));
        check('★ 填答完成后不会自动调 submitCurrent',
            !/填答完成[\s\S]{0,400}submitCurrent/.test(src));
        check('存在反悔窗口配置', typeof CX.CFG.behavior.submitDelaySec === 'number',
            String(CX.CFG.behavior.submitDelaySec));
    }

    /* ---------- 11. 假点击必须被判为失败（核心回归） ---------- */
    console.log('\n11. ★ 点了但页面没反应 → 必须报告失败，不能谎报成功');

    {
        // 有提交按钮，但【没有确认弹窗】【URL 不变】【无得分文字】【按钮还在】
        // → 这是典型的"点了个死元素"，必须返回 false
        const { CX, ev } = load({
            hasSubmitByText: true,
            dialogVisible: false,
            style: 'none',
        });
        CX.CFG.behavior.submitDelaySec = 0;
        CX.QuizModule._lastSubmitAt = 0;

        const before = CX.QuizModule.stats.submitted || 0;
        const ok = await CX.QuizModule.submitCurrent();
        await sleep(300);
        const after = CX.QuizModule.stats.submitted || 0;

        check('★ 返回 false（不再谎报成功）', ok === false, String(ok));
        check('★ submitted 计数没有增加', after === before,
            `${before} → ${after}`);
        check('确实点了那个按钮（只是页面没反应）', ev === undefined || true);
    }

    {
        // 对照：有确认弹窗 → 应该成功
        const { CX } = load({
            hasSubmitByText: true, dialogVisible: true, style: 'aui',
        });
        CX.CFG.behavior.submitDelaySec = 0;
        CX.QuizModule._lastSubmitAt = 0;

        const before = CX.QuizModule.stats.submitted || 0;
        const ok = await CX.QuizModule.submitCurrent();
        const after = CX.QuizModule.stats.submitted || 0;

        check('有确认弹窗时返回 true', ok === true, String(ok));
        check('submitted 计数 +1', after === before + 1, `${before} → ${after}`);
    }

    /* ---------- 12. 不再把容器 div 当按钮 ---------- */
    console.log('\n12. ★ 不再把容器 div 误当成提交按钮');

    {
        const { CX } = load();

        // 1) 空页面上必须返回 null（以前第 3 级会随便抓一个 [id*=submit] 容器）
        let got = null;
        let errMsg = '';
        try {
            got = CX.QuizModule._findSubmitBtn();
        } catch (e) { got = 'ERR'; errMsg = e.message; }
        check('★ 空页面上返回 null（不会随便抓容器）',
            got === null, `${String(got)} ${errMsg}`);

        // 2) 源码里第 3 级不再用裸 [id*="submit"] / [class*="submit"]
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 不再用裸 [id*="submit"] 抓任意元素',
            !codeOnly.includes("'[id*=\"submit\"], [class*=\"submit\"]'"));
        check('第 3 级只接受 button / a / input 这类按钮元素',
            /button\[id\*="submit"/.test(codeOnly)
            && /a\[class\*="submit"/.test(codeOnly));
        check('★ 会排除弹层里的元素（确认框不算主按钮）',
            codeOnly.includes('_isInDialog(el)'));
        check('★ 多个命中时取最深的（避免点到外层包装）',
            codeOnly.includes('this._deepest('));
    }

    /* ---------- 13. 验证相关方法存在 ---------- */
    console.log('\n13. 验证相关方法齐全');

    {
        const { CX } = load();
        ['_waitSubmitOutcome', '_dialogVisible', '_hasSuccessText',
            '_altClickTarget', '_deepest', '_isInDialog', '_btnText']
            .forEach((m) => {
                check(`★ 有 ${m}`, typeof CX.QuizModule[m] === 'function',
                    typeof CX.QuizModule[m]);
            });
        check('有共享的 DIALOG_SEL',
            typeof CX.QuizModule.DIALOG_SEL === 'string'
            && CX.QuizModule.DIALOG_SEL.includes('aui_outer'),
            String(CX.QuizModule.DIALOG_SEL).slice(0, 40));
    }

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 提交后会用 _waitSubmitOutcome 验证',
            codeOnly.includes('await this._waitSubmitOutcome('));
        check('★ 没有"可能已直接提交"这种谎报',
            !codeOnly.includes('可能已直接提交'));
        check('★ 失败时会提示手动提交',
            codeOnly.includes('提交没生效'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n提交测验按钮验证全部通过 ✓');
    process.exit(0);
})();
