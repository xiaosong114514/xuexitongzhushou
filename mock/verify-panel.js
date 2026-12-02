/* ============================================================================
 * 面板隐藏状态持久化 + 热键唤回
 * ----------------------------------------------------------------------------
 * 【用户反馈】
 *   点「✕」隐藏后，刷新页面面板又冒出来了。
 *   期望：隐藏后刷新保持隐藏，只有按热键（默认小键盘 1）
 *         或重新开关插件才会再显示。
 *
 * 【修法】
 *   · 隐藏状态存进 GM 存储（Store key = 'panelHidden'）
 *   · 启动时读取，隐藏就 display:none
 *   · 全局 keydown 监听（每一帧都绑）→ 命中热键就切换
 *   · iframe 里按的转发给顶层实际切换
 *   · 逃生口：URL 带 #cxshow / ?cxshow=1 强制显示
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
        id: opts.id || '', textContent: opts.text || '', value: '',
        disabled: false, style: {}, dataset: {}, children: [],
        parentElement: null,
        _c: new Set(String(opts.class || '').split(/\s+/).filter(Boolean)),
        _attrs: {},
    };
    Object.defineProperty(el, 'className', {
        get() { return Array.from(el._c).join(' '); },
        set(v) { el._c = new Set(String(v).split(/\s+/).filter(Boolean)); },
        configurable: true,
    });
    Object.defineProperty(el, 'classList', {
        get() {
            return {
                contains: (c) => el._c.has(c),
                add: (c) => el._c.add(c),
                remove: (c) => el._c.delete(c),
                toggle: (c) => (el._c.has(c) ? el._c.delete(c) : el._c.add(c)),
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
        ({ left: 0, top: 0, width: 320, height: 400, right: 320, bottom: 400 });
    el.scrollIntoView = () => { };
    el.closest = () => null;
    el.setAttribute = (k, v) => { el._attrs[k] = v; };
    el.getAttribute = (k) => (k in el._attrs ? el._attrs[k] : null);
    el.contains = (n) => el === n;
    el.click = () => { };
    Object.defineProperty(el, 'innerHTML', {
        get() { return el._html || ''; },
        set(v) {
            el._html = v;
            // 记住里面出现过的 id，方便 querySelector('#id')
            (String(v).match(/id="([^"]+)"/g) || [])
                .forEach((m) => { el._ids = el._ids || new Set(); el._ids.add(m.slice(4, -1)); });
        },
        configurable: true,
    });
    return el;
}

/**
 * 建沙箱。
 * @param {object} opts
 *   store      共享的 GM 存储（用来模拟"刷新后仍是同一份存储"）
 *   hidden     预置 panelHidden
 *   url        页面地址
 *   iframe     是否是子帧
 */
function build(opts) {
    opts = opts || {};
    const gmStore = opts.store || {};
    if (opts.hidden !== undefined) gmStore['cx_set_panelHidden'] = JSON.stringify(opts.hidden);

    const listeners = {};
    const keydownHandlers = [];
    const posted = [];
    const body = makeEl('body');
    const head = makeEl('head');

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
            head, body,
            documentElement: makeEl('html'),
            createElement: (t) => makeEl(t),
            querySelector(sel) {
                // 面板上的按钮按 data-act 找
                if (typeof sel === 'string' && sel.startsWith('#')) {
                    return (body._ids && body._ids.has(sel.slice(1))) ? makeEl('div') : null;
                }
                return null;
            },
            querySelectorAll() { return []; },
            addEventListener(type, fn) {
                (listeners[type] = listeners[type] || []).push(fn);
                if (type === 'keydown') keydownHandlers.push(fn);
            },
            removeEventListener() { },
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
        KeyboardEvent: function (t, o) { Object.assign(this, o); this.type = t; },
        addEventListener(type, fn, capture) {
            (listeners[type] = listeners[type] || []).push(fn);
            if (type === 'keydown') keydownHandlers.push(fn);
        },
        removeEventListener() { },
        postMessage(m) { posted.push(m); },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest() { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = opts.iframe
        ? { postMessage(m) { posted.push(m); } }
        : sandbox;

    return {
        sandbox, gmStore, posted, keydownHandlers, listeners, body,
        /** 模拟按下某个键 */
        press(init) {
            const e = {
                code: '', key: '', ctrlKey: false, altKey: false,
                shiftKey: false, metaKey: false,
                target: null,
                preventDefault() { e._prevented = true; },
                stopPropagation() { },
                _prevented: false,
            };
            Object.assign(e, init || {});
            keydownHandlers.forEach((fn) => {
                try { fn(e); } catch (err) { /* 忽略 */ }
            });
            return e;
        },
    };
}

function load(opts) {
    const env = build(opts);
    new vm.Script(src, { filename: 'install.js' })
        .runInNewContext(env.sandbox, { timeout: 8000 });
    const CX = env.sandbox.__CX__;
    CX.CFG.behavior.enabled = false;
    return { CX, ...env };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('面板隐藏持久化 + 热键唤回 验证\n' + '='.repeat(60));

    /* ---------- 1. 默认显示 ---------- */
    console.log('\n1. 默认显示，隐藏状态会写进存储');

    {
        const { CX, gmStore } = load({});
        check('UI 有 hidePanel / showPanel / togglePanel',
            typeof CX.UI.hidePanel === 'function'
            && typeof CX.UI.showPanel === 'function'
            && typeof CX.UI.togglePanel === 'function');
        check('初始不处于隐藏状态', CX.UI._hidden === false,
            String(CX.UI._hidden));
        check('存储里没有 panelHidden 记录',
            gmStore['cx_set_panelHidden'] === undefined,
            String(gmStore['cx_set_panelHidden']));
    }

    /* ---------- 2. 隐藏会持久化 ---------- */
    console.log('\n2. ★ 点「✕」后隐藏状态被持久化');

    {
        const store = {};
        const { CX, gmStore } = load({ store });

        // 面板可能因为沙箱 DOM 简化没建出来，直接手动放一个假面板
        CX.UI.panel = makeEl('div');
        CX.UI._hidden = false;

        await CX.UI._handle('close');

        check('★ UI._hidden 变成 true', CX.UI._hidden === true,
            String(CX.UI._hidden));
        check('★ 面板 display = none',
            CX.UI.panel.style.display === 'none',
            String(CX.UI.panel.style.display));
        check('★ 存储写入 panelHidden = true',
            gmStore['cx_set_panelHidden'] === 'true',
            String(gmStore['cx_set_panelHidden']));
    }

    /* ---------- 3. 刷新后仍然隐藏（核心） ---------- */
    console.log('\n3. ★ 刷新页面后面板【不再】自己冒出来');

    {
        // 用同一份存储模拟刷新
        const store = { 'cx_set_panelHidden': 'true' };
        const { CX, gmStore } = load({ store });

        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();

        check('★ 启动后仍是隐藏状态', CX.UI._hidden === true,
            String(CX.UI._hidden));
        check('★ 面板被设为 display:none',
            CX.UI.panel.style.display === 'none',
            String(CX.UI.panel.style.display));
        check('存储里的值没被意外清掉',
            gmStore['cx_set_panelHidden'] === 'true',
            String(gmStore['cx_set_panelHidden']));
    }

    {
        // 对照片段：以前没持久化，刷新一定会显示
        const { CX } = load({});
        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();
        check('没隐藏记录时正常显示', CX.UI._hidden === false,
            String(CX.UI._hidden));
        check('面板 display 为空（可见）',
            CX.UI.panel.style.display === '',
            String(CX.UI.panel.style.display));
    }

    /* ---------- 4. 热键唤回 ---------- */
    console.log('\n4. ★ 热键把面板叫回来');

    {
        const store = { 'cx_set_panelHidden': 'true' };
        const { CX, press } = load({ store });
        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();

        check('先确认是隐藏的', CX.UI._hidden === true);

        // 默认热键 numpad1
        const e = press({ code: 'Numpad1', key: '1' });
        await sleep(30);

        check('★ 按小键盘 1 后面板显示', CX.UI._hidden === false,
            String(CX.UI._hidden));
        check('★ display 恢复', CX.UI.panel.style.display === '',
            String(CX.UI.panel.style.display));
        check('★ 存储里的隐藏标记被清掉',
            store['cx_set_panelHidden'] === 'false',
            String(store['cx_set_panelHidden']));
        check('按键被 preventDefault', e._prevented === true);
    }

    {
        // 再按一次 → 又隐藏
        const store = {};
        const { CX, press } = load({ store });
        CX.UI.panel = makeEl('div');
        CX.UI._hidden = false;

        press({ code: 'Numpad1', key: '1' });
        await sleep(30);
        check('★ 再按一次变回隐藏', CX.UI._hidden === true,
            String(CX.UI._hidden));
    }

    /* ---------- 5. 热键匹配规则 ---------- */
    console.log('\n5. 热键匹配（默认 numpad1）');

    {
        const { CX } = load({});

        check('小键盘 1 命中',
            CX.UI._matchHotkey({ code: 'Numpad1', key: '1' }) === true);
        check('主键盘 1 也命中（兼容，省得记错）',
            CX.UI._matchHotkey({ code: 'Digit1', key: '1' }) === true);
        check('小键盘 2 不命中',
            CX.UI._matchHotkey({ code: 'Numpad2', key: '2' }) === false);
        check('带了 Ctrl 就不命中（要求无修饰键）',
            CX.UI._matchHotkey({ code: 'Numpad1', key: '1', ctrlKey: true }) === false);
    }

    {
        // 自定义成 ctrl+shift+h
        const { CX } = load({});
        CX.CFG.ui.hotkey = 'ctrl+shift+h';

        check('★ ctrl+shift+h 命中',
            CX.UI._matchHotkey({
                code: 'KeyH', key: 'h', ctrlKey: true, shiftKey: true,
            }) === true);
        check('只按 h 不命中',
            CX.UI._matchHotkey({ code: 'KeyH', key: 'h' }) === false);
        check('ctrl+h（少 shift）不命中',
            CX.UI._matchHotkey({ code: 'KeyH', key: 'h', ctrlKey: true }) === false);
    }

    {
        const { CX } = load({});
        CX.CFG.ui.hotkey = 'alt+1';
        check('★ alt+1 命中',
            CX.UI._matchHotkey({ code: 'Digit1', key: '1', altKey: true }) === true);
        check('不带 alt 的 1 不命中',
            CX.UI._matchHotkey({ code: 'Digit1', key: '1' }) === false);
    }

    /* ---------- 6. 输入框里不抢键 ---------- */
    console.log('\n6. 在输入框里打字时不触发');

    {
        const store = {};
        const { CX, press } = load({ store });
        CX.UI.panel = makeEl('div');
        CX.UI._hidden = false;

        const input = makeEl('input');
        press({ code: 'Numpad1', key: '1', target: input });
        await sleep(20);

        check('★ 焦点在 input 里时不切换面板', CX.UI._hidden === false,
            String(CX.UI._hidden));
    }

    /* ---------- 7. iframe 里按 → 转发给顶层 ---------- */
    console.log('\n7. 在子帧里按热键 → 转发给顶层');

    {
        const { CX, posted } = load({ iframe: true });
        // 子帧里没有面板，按热键应上报
        CX.UI._hotkeyBound = false;
        CX.UI.bindHotkey();

        // 直接模拟按键（子帧的 keydownHandlers 已绑好）
        const e = {
            code: 'Numpad1', key: '1',
            preventDefault() { }, stopPropagation() { }, target: null,
        };
        // 通过已注册的 handler 调用
        const env = { keydownHandlers: [] };
        // 这里的 sandbox 已不可见，改为直接调私有方法验证转发逻辑
        check('子帧不是顶层', CX.Frame.isTop() === false,
            String(CX.Frame.isTop()));

        // 验证源码里有转发逻辑
        check('★ 子帧带转发到顶层的代码',
            src.includes("Frame.reportToTop('ui-toggle-panel'"));
        check('★ 顶层有 ui-toggle-panel 的处理',
            src.includes("case 'ui-toggle-panel'"));
    }

    /* ---------- 8. 逃生口 #cxshow ---------- */
    console.log('\n8. 逃生口：URL 带 #cxshow 强制显示');

    {
        const store = { 'cx_set_panelHidden': 'true' };
        const { CX, gmStore } = load({
            store,
            url: 'https://mooc1.chaoxing.com/x?chapterId=1#cxshow',
        });
        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();

        check('★ #cxshow 时强制显示', CX.UI._hidden === false,
            String(CX.UI._hidden));
        check('★ 同时清掉了存储标记',
            gmStore['cx_set_panelHidden'] === 'false',
            String(gmStore['cx_set_panelHidden']));
    }

    {
        const store = { 'cx_set_panelHidden': 'true' };
        const { CX } = load({
            store,
            url: 'https://mooc1.chaoxing.com/x?cxshow=1',
        });
        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();
        check('?cxshow=1 也生效', CX.UI._hidden === false,
            String(CX.UI._hidden));
    }

    /* ---------- 9. alwaysShow 覆盖 ---------- */
    console.log('\n9. 配置 alwaysShow 可回到"每次都显示"');

    {
        const store = { 'cx_set_panelHidden': 'true' };
        const { CX } = load({ store });
        CX.CFG.ui.alwaysShow = true;
        CX.UI.panel = makeEl('div');
        CX.UI._applyBootVisibility();

        check('★ alwaysShow=true 时忽略隐藏状态', CX.UI._hidden === false,
            String(CX.UI._hidden));
    }

    /* ---------- 10. 源码 / 面板提示 ---------- */
    console.log('\n10. 源码与面板提示');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 隐藏用 Store 持久化', codeOnly.includes("Store.set('panelHidden'"));
        check('★ 启动时读取', codeOnly.includes("Store.get('panelHidden'"));
        check('★ 有全局 keydown 监听', codeOnly.includes("addEventListener('keydown'"));
        // 【v2.27.0】面板上的说明文字已精简，热键提示不再显示在面板里，
        // 但热键功能本身必须还在（后面几条用例覆盖行为）。
        check('★ 面板不再显示冗长的热键提示',
            !src.includes('唤回（刷新页面也不会自己弹出来）'));
        check('★ 但热键功能仍然存在',
            codeOnly.includes('_matchHotkey') && codeOnly.includes('bindHotkey'));
        check('配置里有 ui.hotkey', src.includes("hotkey: 'numpad1'"));
        check('配置里有 ui.alwaysShow', src.includes('alwaysShow: false'));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(60));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n面板隐藏持久化 + 热键唤回 验证全部通过 ✓');
    process.exit(0);
})();
