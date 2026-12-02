/* ============================================================================
 * 模型与思考模式验证
 * ----------------------------------------------------------------------------
 * 用户反馈：模型"智商太低"、错误率高，想换 V4 Pro。
 *
 * 官方参数（https://api-docs.deepseek.com/guides/thinking_mode）：
 *   thinking 开关   {"thinking": {"type": "enabled" | "disabled"}}
 *   推理强度        {"reasoning_effort": "low" | "high" | "max"}
 *   默认           开启，且 effort = high
 *   thinking 模式下 temperature 被忽略
 *
 * 模型（https://api-docs.deepseek.com/quick_start/pricing）：
 *   deepseek-flash    → DeepSeek-V4.1-Flash
 *   deepseek-v4-pro   → DeepSeek-V4-Pro-0813（更准，约 4 倍价）
 *
 * 验证：
 *   1. 模型可切换并持久化
 *   2. 思考档位可切换并持久化
 *   3. 请求体里 thinking / reasoning_effort 正确
 *   4. 【关键】开思考时 token 预算自动提高（否则推理吃光预算 → 空回复）
 *   5. 关思考时带 thinking:disabled 且不提高预算
 *   6. 未知模型 / 未知档位被拒绝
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
 * 沙箱
 * ------------------------------------------------------------------------- */
function buildSandbox(store, captured) {
    const gmStore = store || {};
    const body = { appendChild() { } };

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
            head: { appendChild() { } }, body,
            documentElement: { appendChild() { } },
            createElement: () => ({
                style: {}, dataset: {}, classList: { add() { }, remove() { } },
                setAttribute() { }, appendChild() { }, addEventListener() { },
                removeChild() { },
            }),
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() { }, removeEventListener() { },
            dispatchEvent() { return true; },
            defaultView: { __native: true },
        },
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
        // 脚本通过 GM_xmlhttpRequest 发请求（不是 XMLHttpRequest）
        GM_xmlhttpRequest: function (opts) {
            if (captured) {
                captured.push({
                    url: opts.url,
                    headers: opts.headers,
                    body: JSON.parse(opts.data),
                });
            }
            if (opts.onload) {
                opts.onload({
                    status: 200,
                    responseText: JSON.stringify({
                        choices: [{
                            message: { content: '{"answers":[]}' },
                            finish_reason: 'stop',
                        }],
                        usage: { completion_tokens: 10 },
                    }),
                });
            }
        },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;
    return sandbox;
}

function load(store, captured) {
    const sandbox = buildSandbox(store, captured);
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
    console.log('模型与思考模式验证\n' + '='.repeat(58));

    /* ---------- 1. 模块与默认值 ---------- */
    console.log('\n1. ApiSettings 已挂载，默认值正确');

    {
        const CX = load();
        check('__CX__.ApiSettings 可访问', !!CX.ApiSettings);
        check('默认模型是 deepseek-flash',
            CX.ApiSettings.model === 'deepseek-flash', CX.ApiSettings.model);
        check('默认关闭思考（避免推理吃光 token）',
            CX.ApiSettings.thinking === 'off', CX.ApiSettings.thinking);
        check('thinkingOn 与档位一致', CX.ApiSettings.thinkingOn === false);

        const ids = CX.ApiSettings.models.map(m => m.id);
        check('★ 模型列表里包含 deepseek-v4-pro',
            ids.includes('deepseek-v4-pro'), JSON.stringify(ids));
        check('模型列表里包含 deepseek-flash', ids.includes('deepseek-flash'));

        const levels = CX.ApiSettings.THINKING.map(t => t.id);
        check('★ 思考档位为 off/low/high/max（与官方一致）',
            JSON.stringify(levels) === '["off","low","high","max"]',
            JSON.stringify(levels));
    }

    /* ---------- 2. 切换模型 ---------- */
    console.log('\n2. 切换模型');

    {
        const CX = load();
        check('★ setModel(deepseek-v4-pro) 成功',
            CX.ApiSettings.setModel('deepseek-v4-pro') === true);
        check('★ CFG.api.model 已更新',
            CX.CFG.api.model === 'deepseek-v4-pro', CX.CFG.api.model);
        check('modelLabel 是 V4 Pro',
            CX.ApiSettings.modelLabel === 'V4 Pro', CX.ApiSettings.modelLabel);
        check('未知模型被拒绝',
            CX.ApiSettings.setModel('gpt-5') === false);
        check('拒绝后模型没被改动',
            CX.CFG.api.model === 'deepseek-v4-pro');
    }

    /* ---------- 3. 切换思考档位 ---------- */
    console.log('\n3. 切换思考档位');

    {
        const CX = load();
        ['low', 'high', 'max'].forEach((lv) => {
            check(`★ setThinking(${lv}) 成功`,
                CX.ApiSettings.setThinking(lv) === true);
            check(`  CFG.api.thinking = ${lv}`,
                CX.CFG.api.thinking === lv, CX.CFG.api.thinking);
        });
        check('未知档位被拒绝',
            CX.ApiSettings.setThinking('ultra') === false);
        check('setThinking(off) 可以关回去',
            CX.ApiSettings.setThinking('off') === true
            && CX.ApiSettings.thinkingOn === false);
    }

    /* ---------- 4. token 上限 ---------- */
    console.log('\n4. token 上限（官方允许 1 ~ 393216）');

    {
        const CX = load();
        check('★ 硬上限常量为 393216（384K）',
            CX.ApiSettings.HARD_MAX === 393216,
            String(CX.ApiSettings.HARD_MAX));

        // 默认就是官方上限
        check("默认 maxTokens = 'max'",
            CX.CFG.api.maxTokens === 'max', String(CX.CFG.api.maxTokens));
        check('★ 默认取官方上限 393216',
            CX.ApiSettings.effectiveMaxTokens() === 393216,
            String(CX.ApiSettings.effectiveMaxTokens()));

        // null / 'auto' → 不传
        CX.CFG.api.maxTokens = null;
        check("maxTokens=null → 返回 null（不传该参数）",
            CX.ApiSettings.effectiveMaxTokens() === null,
            String(CX.ApiSettings.effectiveMaxTokens()));
        CX.CFG.api.maxTokens = 'auto';
        check("maxTokens='auto' → 同样返回 null",
            CX.ApiSettings.effectiveMaxTokens() === null);

        // 数字
        CX.CFG.api.maxTokens = 8000;
        CX.ApiSettings.setThinking('off');
        check('显式数字原样返回', CX.ApiSettings.effectiveMaxTokens() === 8000,
            String(CX.ApiSettings.effectiveMaxTokens()));

        // 超过上限会被截断
        CX.CFG.api.maxTokens = 9999999;
        check('★ 超过 393216 会被截到上限',
            CX.ApiSettings.effectiveMaxTokens() === 393216,
            String(CX.ApiSettings.effectiveMaxTokens()));

        // 开思考 + 显式小数值 → 抬到安全下限
        CX.CFG.api.maxTokens = 2000;
        CX.ApiSettings.setThinking('high');
        check('★ 小数值 + 开思考 → 抬到 thinkingMaxTokens',
            CX.ApiSettings.effectiveMaxTokens() === CX.CFG.api.thinkingMaxTokens,
            String(CX.ApiSettings.effectiveMaxTokens()));
        check('★ 抬升后仍不超过硬上限',
            CX.ApiSettings.effectiveMaxTokens() <= 393216);
    }

    /* ---------- 5. 请求体参数正确 ---------- */
    console.log('\n5. 请求体里的 thinking / reasoning_effort 正确');

    {
        const captured = [];
        const CX = load({}, captured);
        CX.Secure.set('sk-test-key-1234567890');

        CX.ApiSettings.setModel('deepseek-v4-pro');
        CX.ApiSettings.setThinking('off');

        await CX.DeepSeek.chatJSON('sys', 'user');
        await sleep(50);

        check('发出了请求', captured.length >= 1, `实际 ${captured.length}`);
        const b = captured[0] && captured[0].body;
        check('★ 用了 v4-pro 模型', b && b.model === 'deepseek-v4-pro',
            b ? b.model : '(无)');
        check('★ 关思考时带 thinking:disabled',
            b && b.thinking && b.thinking.type === 'disabled',
            JSON.stringify(b && b.thinking));
        check('关思考时不带 reasoning_effort',
            b && b.reasoning_effort === undefined,
            String(b && b.reasoning_effort));
    }

    {
        const captured = [];
        const CX = load({}, captured);
        CX.Secure.set('sk-test-key-1234567890');

        CX.ApiSettings.setModel('deepseek-v4-pro');
        CX.ApiSettings.setThinking('max');

        await CX.DeepSeek.chatJSON('sys', 'user');
        await sleep(50);

        const b = captured[0] && captured[0].body;
        check('★ 开思考时带 thinking:enabled',
            b && b.thinking && b.thinking.type === 'enabled',
            JSON.stringify(b && b.thinking));
        check('★ reasoning_effort 跟着档位走',
            b && b.reasoning_effort === 'max',
            String(b && b.reasoning_effort));
        check('★ 请求里的 max_tokens 是官方上限',
            b && b.max_tokens === 393216, String(b && b.max_tokens));
    }

    {
        // maxTokens=null 时，请求体里【不应该】出现 max_tokens
        const captured = [];
        const CX = load({}, captured);
        CX.Secure.set('sk-test-key-1234567890');
        CX.CFG.api.maxTokens = null;

        await CX.DeepSeek.chatJSON('sys', 'user');
        await sleep(50);

        const b = captured[0] && captured[0].body;
        check('★ maxTokens=null 时请求里不带 max_tokens',
            b && !('max_tokens' in b),
            JSON.stringify(b && b.max_tokens));
    }

    {
        const captured = [];
        const CX = load({}, captured);
        CX.Secure.set('sk-test-key-1234567890');
        CX.ApiSettings.setThinking('low');

        await CX.DeepSeek.chatJSON('sys', 'user');
        await sleep(50);

        const b = captured[0] && captured[0].body;
        check('low 档传 low', b && b.reasoning_effort === 'low',
            String(b && b.reasoning_effort));
    }

    /* ---------- 6. 持久化 ---------- */
    console.log('\n6. 模型与思考设置会持久化');

    {
        const shared = {};
        {
            const CX = load(shared);
            CX.ApiSettings.setModel('deepseek-v4-pro');
            CX.ApiSettings.setThinking('high');
        }
        check('写入了存储',
            shared['cx_set_model'] === '"deepseek-v4-pro"'
            && shared['cx_set_thinking'] === '"high"',
            `${shared['cx_set_model']} / ${shared['cx_set_thinking']}`);

        {
            const CX = load(shared);
            CX.ApiSettings.init();
            check('★ 重新载入后模型仍是 v4-pro',
                CX.ApiSettings.model === 'deepseek-v4-pro',
                CX.ApiSettings.model);
            check('★ 重新载入后思考仍是 high',
                CX.ApiSettings.thinking === 'high', CX.ApiSettings.thinking);
            check('token 上限仍是官方最大值',
                CX.ApiSettings.effectiveMaxTokens() === 393216,
                String(CX.ApiSettings.effectiveMaxTokens()));
        }
    }

    /* ---------- 7. 配置可自定义模型列表 ---------- */
    console.log('\n7. 配置可自定义模型列表');

    {
        const CX = load();
        CX.CFG.api.models = [
            { id: 'deepseek-flash', label: 'F', desc: '' },
            { id: 'deepseek-v4-pro', label: 'P', desc: '' },
            { id: 'my-custom-model', label: '自定义', desc: '' },
        ];
        check('★ 自定义模型出现在列表里',
            CX.ApiSettings.models.length === 3,
            String(CX.ApiSettings.models.length));
        check('★ 可以切到自定义模型',
            CX.ApiSettings.setModel('my-custom-model') === true
            && CX.ApiSettings.model === 'my-custom-model');
    }

    /* ---------- 8. 旧配置兼容 ---------- */
    console.log('\n8. 旧配置兼容（disableThinking 已移除）');

    {
        const codeOnly = src.split('\n')
            .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
            .join('\n');
        check('★ 代码里已无 disableThinking',
            !codeOnly.includes('disableThinking'));
        check('★ 面板上有模型按钮',
            src.includes('data-model='));
        check('★ 面板上有思考档位按钮',
            src.includes('data-thinking='));
        check('默认配置带 models 列表',
            src.includes("id: 'deepseek-v4-pro'"));
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n模型与思考模式验证全部通过 ✓');
    process.exit(0);
})();
