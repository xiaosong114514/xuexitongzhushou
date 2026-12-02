/* ============================================================================
 * 点击行为验证
 * ----------------------------------------------------------------------------
 * 锁定一个非常隐蔽的 bug：
 *
 *   学习通的选项是【点击切换】语义 —— 再点一次会取消选中。
 *   早期版本的 Humanizer.click() 既 dispatch 合成 click，
 *   又调用原生 el.click()，等于点了两次，恰好把刚选中的又取消了。
 *   表现为：答案识别正确、API 调用成功，但页面上一个都没选中
 *   （日志显示「填入后校验未通过 / 成功 0/N」）。
 *
 * 本测试用一个「点击即切换」的假元素，验证：
 *   1. Humanizer.click() 只触发【一次】实际点击
 *   2. 切换语义下最终状态是「选中」，而不是被取消
 *   3. 合成鼠标事件（mousemove/mousedown/mouseup）不会额外触发点击
 *   4. 没有 MouseEvent 的 view 参数错误（隔离环境兼容性）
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
 * 构造沙箱
 * ------------------------------------------------------------------------- */
function buildSandbox() {
    const gmStore = {};
    const events = [];      // 记录所有派发的事件类型
    let clickCount = 0;     // 记录真实点击次数

    // 一个「点击切换」的假选项元素（模拟学习通行为）
    const option = {
        tagName: 'LI',
        id: 'optA',
        className: 'answerBg',
        style: {}, dataset: {}, children: [],
        selected: false,
        _ids: new Set(),
        classList: {
            _s: new Set(),
            add(c) { this._s.add(c); },
            remove(c) { this._s.delete(c); },
            contains(c) { return this._s.has(c); },
            toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); },
        },
        get innerHTML() { return ''; },
        set innerHTML(v) { },
        textContent: 'A 球鞋',
        value: '',
        // 原生点击：切换选中状态，并计数
        click() {
            clickCount++;
            this.selected = !this.selected;
            events.push('native-click');
        },
        dispatchEvent(ev) {
            events.push(ev && ev.type ? ev.type : 'unknown');
            return true;
        },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        appendChild(c) { return c; },
        removeChild(c) { return c; },
        addEventListener() { },
        removeEventListener() { },
        getClientRects() { return [{}]; },
        getBoundingClientRect() {
            return { left: 10, top: 20, width: 200, height: 30, right: 210, bottom: 50 };
        },
        scrollIntoView() { },
        closest() { return null; },
        setAttribute() { },
        getAttribute() { return null; },
        focus() { }, blur() { },
    };

    const mkEl = () => ({
        tagName: 'DIV', style: {}, dataset: {}, children: [],
        _ids: new Set(),
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        get innerHTML() { return ''; },
        set innerHTML(v) {
            const ids = String(v).match(/id="([^"]+)"/g) || [];
            ids.forEach(m => this._ids.add(m.slice(4, -1)));
        },
        textContent: '', value: '',
        querySelector(sel) {
            if (typeof sel === 'string' && sel.startsWith('#')) {
                return this._ids && this._ids.has(sel.slice(1)) ? mkEl() : null;
            }
            return null;
        },
        querySelectorAll() { return []; },
        appendChild(c) { return c; },
        removeChild(c) { return c; },
        addEventListener() { }, removeEventListener() { },
        dispatchEvent() { return true; },
        getClientRects() { return []; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 };
        },
        scrollIntoView() { }, closest() { return null; },
        setAttribute() { }, getAttribute() { return null; },
        focus() { }, blur() { }, click() { },
    });

    const head = mkEl(), body = mkEl();

    // 记录 MouseEvent 是否带 view
    const mouseEventViews = [];
    function FakeMouseEvent(type, init) {
        this.type = type;
        this.init = init || {};
        mouseEventViews.push({
            type,
            hasView: init && ('view' in init),
            viewIsNull: init && init.view === null,
        });
        return this;
    }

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
            head, body,
            createElement: mkEl,
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener: () => { },
            dispatchEvent: () => true,
            // 真实的 Window 对象（模拟浏览器里的原生 view）
            defaultView: { __isNativeWindow: true },
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: FakeMouseEvent,
        addEventListener: () => { },
        removeEventListener: () => { },
        postMessage: () => { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        GM_xmlhttpRequest: () => { },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;

    return { sandbox, option, events, getClickCount: () => clickCount, mouseEventViews };
}

/* ---------------------------------------------------------------------------
 * 测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('点击行为验证\n' + '='.repeat(58));

    /* ---------- 1. 只点一次 ---------- */
    console.log('\n1. 单击语义（关键：不能点两次）');

    {
        const env = buildSandbox();
        new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

        const H = env.sandbox.__CX__ && env.sandbox.__CX__.Humanizer;
        check('__CX__.Humanizer 可访问', !!H);

        // 关掉鼠标轨迹，聚焦点击行为本身
        env.sandbox.__CX__.CFG.human.mouseMove = false;

        env.option.selected = false;
        await H.click(env.option);

        check('★ 实际点击次数为 1（不是 2）', env.getClickCount() === 1,
            `实际 ${env.getClickCount()} 次`);
        check('★ 切换语义下最终为「选中」', env.option.selected === true,
            `selected=${env.option.selected}`);
    }

    /* ---------- 2. 开启轨迹时也不能多点 ---------- */
    console.log('\n2. 开启鼠标轨迹时仍然只点一次');

    {
        const env = buildSandbox();
        new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

        const H = env.sandbox.__CX__.Humanizer;
        env.sandbox.__CX__.CFG.human.mouseMove = true;

        env.option.selected = false;
        await H.click(env.option);

        check('★ 开启轨迹后点击次数仍为 1', env.getClickCount() === 1,
            `实际 ${env.getClickCount()} 次`);
        check('最终为「选中」', env.option.selected === true);

        // 轨迹事件应该被派发（mousemove），但不含 click
        const syntheticClicks = env.events.filter(e => e === 'click').length;
        check('未派发合成 click 事件（避免双击）', syntheticClicks === 0,
            `合成 click ${syntheticClicks} 次`);

        const moves = env.events.filter(e => e === 'mousemove').length;
        check('确实产生了鼠标移动轨迹', moves > 0, `mousemove ${moves} 次`);
    }

    /* ---------- 3. view 参数兼容性 ---------- */
    console.log('\n3. MouseEvent 的 view 参数（隔离环境兼容）');

    {
        const env = buildSandbox();
        new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

        const H = env.sandbox.__CX__.Humanizer;
        env.sandbox.__CX__.CFG.human.mouseMove = true;
        await H.click(env.option);

        const withView = env.mouseEventViews.filter(v => v.hasView);
        check('MouseEvent 都带了 view（用 document.defaultView）',
            withView.length > 0 && withView.length === env.mouseEventViews.length,
            `带 view: ${withView.length}/${env.mouseEventViews.length}`);

        const nullViews = env.mouseEventViews.filter(v => v.viewIsNull);
        check('没有任何 MouseEvent 的 view 为 null', nullViews.length === 0);
    }

    /* ---------- 4. 没有 defaultView 时也不能崩 ---------- */
    console.log('\n4. 缺少 document.defaultView 时的降级');

    {
        const env = buildSandbox();
        env.sandbox.document.defaultView = null;   // 模拟取不到原生 window
        new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

        const H = env.sandbox.__CX__.Humanizer;
        env.sandbox.__CX__.CFG.human.mouseMove = true;

        env.option.selected = false;
        let err = null;
        try { await H.click(env.option); } catch (e) { err = e; }

        check('不抛异常', err === null, err ? err.message : '');
        check('仍然只点一次', env.getClickCount() === 1, `实际 ${env.getClickCount()} 次`);
        check('最终为「选中」', env.option.selected === true);
    }

    /* ---------- 5. 元素没有 click() 时用合成 click ---------- */
    console.log('\n5. 元素不支持原生 click() 时的兜底');

    {
        const env = buildSandbox();
        new vm.Script(src, { filename: 'install.js' }).runInNewContext(env.sandbox, { timeout: 8000 });

        const H = env.sandbox.__CX__.Humanizer;
        env.sandbox.__CX__.CFG.human.mouseMove = false;

        // 造一个没有 click 方法的元素
        const fake = Object.assign({}, env.option);
        fake.click = undefined;
        fake.dispatchEvent = function (ev) {
            env.events.push(ev && ev.type ? ev.type : 'unknown');
            return true;
        };

        let err = null;
        try { await H.click(fake); } catch (e) { err = e; }

        check('不抛异常', err === null, err ? err.message : '');
        check('退回到合成 click 事件',
            env.events.filter(e => e === 'click').length === 1,
            `合成 click ${env.events.filter(e => e === 'click').length} 次`);
    }

    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) { console.log('\n有失败项'); process.exit(1); }
    else {
        console.log('\n点击行为验证全部通过 ✓');
        // 被测脚本会启动定时器（等待题目、视频监控等），
        // 会让 Node 进程一直不退出，所以这里显式结束。
        process.exit(0);
    }
})();
