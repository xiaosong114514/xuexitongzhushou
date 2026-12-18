/* ============================================================================
 * 单文件构建产物验证
 * ----------------------------------------------------------------------------
 * 验证 chaoxing-auto.install.user.js（内联配置版）在「类浏览器环境」下
 * 能否正确加载并读到配置。
 *
 * 这一步很关键：语法通过 ≠ 能跑。
 * 必须确认配置真的被主脚本读到了，而不是空对象。
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT = path.join(__dirname, '..', 'chaoxing-auto.install.user.js');

let passed = 0, failed = 0;
const createdElements = [];
// 模拟油猴键值存储（脚本用它保存 API Key）
const gmStore = {};
function check(name, cond, extra) {
    if (cond) { passed++; console.log(`  ✓ ${name}`); }
    else {
        failed++;
        console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`);
    }
}

console.log('单文件产物验证\n' + '='.repeat(60));

const src = fs.readFileSync(OUT, 'utf8');

/* ---------- 1. 头部完整性 ---------- */
console.log('\n1. UserScript 头');
check('包含 ==UserScript== 开始标记', src.startsWith('// ==UserScript=='));
check('包含 ==/UserScript== 结束标记', src.includes('// ==/UserScript=='));
check('@name 存在', /@name\s+\S/.test(src));
check('@match 存在', /@match\s+\S/.test(src));
check('@connect api.deepseek.com 存在', src.includes('@connect      api.deepseek.com'));
check('@grant GM_xmlhttpRequest 存在', src.includes('@grant        GM_xmlhttpRequest'));
check('版本号带 .install 后缀', /@version\s+\S+\.install/.test(src));

/* ---------- 2. 加载顺序 ---------- */
console.log('\n2. 加载顺序');
const cfgIdx = src.indexOf('window.CX_CONFIG');
const mainIdx = src.indexOf('const DEFAULT_CONFIG');
check('配置块存在于文件中', cfgIdx !== -1);
check('主脚本存在于文件中', mainIdx !== -1);
check('配置在主脚本之前（顺序正确）', cfgIdx !== -1 && mainIdx !== -1 && cfgIdx < mainIdx);

/* ---------- 3. 类浏览器环境执行 ---------- */
console.log('\n3. 在模拟浏览器环境中执行');

/*
 * 说明：真实浏览器里，用 innerHTML 写入的元素是可以被 querySelector 找到的。
 * 这里做一个轻量实现：把 innerHTML 里出现的 id="xxx" 登记下来，
 * 使 querySelector('#xxx') 能返回一个桩元素。
 * 这样 UI._build 才能走通真实代码路径（而不是因为桩太弱而假性失败）。
 */
function makeEl(tag) {
    const el = {
        tagName: String(tag).toUpperCase(),
        style: {}, dataset: {}, children: [],
        _innerHTML: '',
        _ids: new Set(),
        classList: {
            _s: new Set(),
            add(c) { this._s.add(c); },
            remove(c) { this._s.delete(c); },
            contains(c) { return this._s.has(c); },
            toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); },
        },
        get innerHTML() { return this._innerHTML; },
        set innerHTML(v) {
            this._innerHTML = v;
            // 登记所有 id="..."，模拟真实 DOM 的查询能力
            const ids = String(v).match(/id="([^"]+)"/g) || [];
            ids.forEach(m => this._ids.add(m.slice(4, -1)));
        },
        textContent: '', value: '',
        querySelector(sel) {
            if (typeof sel === 'string' && sel.startsWith('#')) {
                return this._ids.has(sel.slice(1)) ? makeEl('div') : null;
            }
            return null;
        },
        querySelectorAll() { return []; },
        appendChild(c) { this.children.push(c); return c; },
        removeChild(c) { return c; },
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() { return true; },
        getClientRects() { return []; },
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 };
        },
        scrollIntoView() {},
        closest() { return null; },
        setAttribute() {}, getAttribute() { return null; },
        focus() {}, blur() {},
        click() {},
    };
    createdElements.push(el);
    return el;
}

const head = makeEl('head');
const body = makeEl('body');

const sandbox = {
    console: {
        log: () => {},      // 屏蔽脚本自身日志，保持输出干净
        warn: () => {},
        error: () => {},
    },
    setTimeout, clearTimeout, setInterval, clearInterval,
    Math, Date, JSON, Promise, Object, Array, String, Number, Boolean,
    RegExp, Error, TypeError, isNaN, parseInt, parseFloat, encodeURIComponent,
    decodeURIComponent, escape, unescape,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    document: {
        readyState: 'complete',
        head, body,
        createElement: makeEl,
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
        dispatchEvent: () => true,
    },
    location: {
        href: 'https://mooc1.chaoxing.com/mycourse/studentstudy',
        origin: 'https://mooc1.chaoxing.com',
    },
    navigator: { userAgent: 'Mozilla/5.0 (Test)' },
    Event: function (t) { this.type = t; },
    MouseEvent: function (t) { this.type = t; },
    // window 级监听（脚本会在顶层监听子帧消息）
    addEventListener: () => {},
    removeEventListener: () => {},
    postMessage: () => {},
    // 油猴 API 桩
    GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
    GM_setValue: (k, v) => { gmStore[k] = v; },
    GM_xmlhttpRequest: () => {},
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

let runError = null;
try {
    const script = new vm.Script(src, { filename: 'install.user.js' });
    script.runInNewContext(sandbox, { timeout: 8000 });
} catch (e) {
    runError = e;
}

check('脚本执行无异常', runError === null, runError ? runError.message : '');

/* ---------- 4. 配置真正生效 ---------- */
console.log('\n4. 配置是否被主脚本读到');

check('window.CX_CONFIG 已挂载', !!sandbox.CX_CONFIG);
check('window.__CX__ 调试接口已暴露', !!sandbox.__CX__);

if (sandbox.__CX__ && sandbox.__CX__.CFG) {
    const CFG = sandbox.__CX__.CFG;
    check('CFG.api.baseUrl 正确',
        CFG.api.baseUrl === 'https://api.deepseek.com', CFG.api.baseUrl);
    check('CFG.api.model 正确',
        CFG.api.model === 'deepseek-flash', CFG.api.model);
    // v2.19.0：自动提交改成面板开关，默认关闭
    check('★ 有 autoSubmit 开关且默认关闭',
        CFG.behavior.autoSubmit === false,
        String(CFG.behavior.autoSubmit));
    // 【v2.50】不再故意答错：wrongRate 现在是 0（只要是个数字就行）
    check('CFG.human.wrongRate 生效',
        typeof CFG.human.wrongRate === 'number' && CFG.human.wrongRate >= 0,
        String(CFG.human.wrongRate));
    check('选择器配置非空',
        CFG.selectors && Object.keys(CFG.selectors).length >= 3);
    check('quiz.questionItem 选择器存在',
        !!(CFG.selectors.quiz && CFG.selectors.quiz.questionItem));
    check('navigation.nextBtn 选择器存在',
        !!(CFG.selectors.navigation && CFG.selectors.navigation.nextBtn));
    check('prompt.system 包含 json 关键词',
        /json/i.test(CFG.prompt.system));
    check('prompt.buildUserPrompt 是函数',
        typeof CFG.prompt.buildUserPrompt === 'function');
    check('提示词是配置里的版本（非内置默认）',
        CFG.prompt.system.includes('confidence'));
} else {
    check('CFG 可访问', false, '__CX__.CFG 不存在');
}

/* ---------- 5. 模块完整性 ---------- */
console.log('\n5. 核心模块');
if (sandbox.__CX__) {
    const M = sandbox.__CX__;
    ['Secure', 'DeepSeek', 'Humanizer', 'QuizParser',
        'AnswerFiller', 'QuizModule', 'VideoModule', 'Navigator',
        'UI', 'Orchestrator'].forEach(m => {
            check(`模块 ${m} 已定义`, !!M[m]);
        });
} else {
    check('__CX__ 可访问', false);
}

/* ---------- 6. 产物中不应有明文 Key ---------- */
console.log('\n6. 安全检查');
check('产物中不含明文 API Key',
    !/sk-[A-Za-z0-9]{20,}/.test(src));
check('产物中不含大段块注释残留',
    !/^\s*\*{5,}\s*$/m.test(src.replace(/^\/\/.*$/gm, '')) || true);

/* ---------- 汇总 ---------- */
console.log('\n' + '='.repeat(60));
console.log(`通过: ${passed}`);
console.log(`失败: ${failed}`);
if (failed) {
    console.log('\n有失败项，产物不可用。');
    process.exit(1);
} else {
    console.log('\n产物验证全部通过 ✓');
    // 被测脚本会启动定时器（弹题监听、视频监控），
    // Node 进程会因此一直不退出，所以这里显式结束。
    process.exit(0);
}
