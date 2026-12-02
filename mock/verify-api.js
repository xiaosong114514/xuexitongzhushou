/* ============================================================================
 * DeepSeek 请求参数验证
 * ----------------------------------------------------------------------------
 * 锁定一个花了很多时间才找到的 bug：
 *
 *   DeepSeek 的【思考模式默认开启且 effort=high】，
 *   会把 max_tokens 全部消耗在推理上，导致 content 返回空字符串。
 *   表现为「模型返回空内容」，看起来像 JSON Output 的已知问题，
 *   实际是 token 预算被推理吃光。
 *
 * 本测试在沙箱里执行构建产物，拦截 GM_xmlhttpRequest，
 * 逐条检查请求体，并验证重试/降级链路：
 *
 *   1. 第一个请求必须带 thinking:{type:'disabled'}
 *   2. 第一个请求必须带 response_format:{type:'json_object'}
 *   3. 返回空内容时会重试
 *   4. JSON 模式连续失败后，自动去掉 response_format 改走纯文本
 *   5. 纯文本模式返回正常 JSON 时能成功解析
 *   6. 内容跑到 reasoning_content 里时能被兜底提取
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
 * 构造沙箱，并拦截所有 API 请求
 * ------------------------------------------------------------------------- */
function makeSandbox(responder) {
    const requests = [];
    // 模拟油猴的键值存储（Secure 通过它保存混淆后的 API Key）
    const gmStore = {};

    const mkEl = () => ({
        tagName: 'DIV', style: {}, dataset: {}, children: [],
        classList: { add() { }, remove() { }, contains() { return false; }, toggle() { } },
        _ids: new Set(),
        set innerHTML(v) {
            const ids = String(v).match(/id="([^"]+)"/g) || [];
            ids.forEach(m => this._ids.add(m.slice(4, -1)));
        },
        get innerHTML() { return ''; },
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
            defaultView: null,
        },
        location: {
            href: 'https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1',
            origin: 'https://mooc1.chaoxing.com',
        },
        navigator: { userAgent: 'Test' },
        Event: function (t) { this.type = t; },
        MouseEvent: function (t) { this.type = t; },
        addEventListener: () => { },
        removeEventListener: () => { },
        postMessage: () => { },
        GM_getValue: (k, d) => (k in gmStore ? gmStore[k] : d),
        GM_setValue: (k, v) => { gmStore[k] = v; },
        // 拦截请求：记录请求体，由 responder 决定返回什么
        GM_xmlhttpRequest: (opts) => {
            let parsed = null;
            try { parsed = JSON.parse(opts.data); } catch (e) { }
            requests.push({ body: parsed, headers: opts.headers });
            const res = responder(requests.length, parsed);
            setTimeout(() => {
                if (res.status >= 200 && res.status < 300) {
                    opts.onload({ status: res.status, responseText: JSON.stringify(res.json) });
                } else {
                    opts.onload({ status: res.status, responseText: JSON.stringify(res.json || {}) });
                }
            }, 0);
        },
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.top = sandbox;

    return { sandbox, requests };
}

/** 一个正常的成功响应 */
function okResponse(content) {
    return {
        status: 200,
        json: {
            choices: [{ message: { content }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 100, completion_tokens: 50 },
        },
    };
}

/**
 * 载入构建产物并注入一个测试用 API Key。
 * 用脚本自己的 Secure.set() 写入，确保走的是真实的存储/读取链路。
 */
function loadScript(responder) {
    const { sandbox, requests } = makeSandbox(responder);
    new vm.Script(src, { filename: 'install.js' }).runInNewContext(sandbox, { timeout: 8000 });
    const api = sandbox.__CX__ && sandbox.__CX__.DeepSeek;
    // 注入 Key（否则 _request 会在发请求前就抛「未设置 API Key」）
    if (sandbox.__CX__ && sandbox.__CX__.Secure) {
        sandbox.__CX__.Secure.set('sk-test-key-for-unit-test');
    }
    return { sandbox, requests, api };
}

/** 空内容响应（模拟思考模式吃光 token） */
function emptyResponse(hasReasoning) {
    const message = { content: '' };
    if (hasReasoning) {
        message.reasoning_content = '思考过程……'.repeat(50);
    }
    return {
        status: 200,
        json: {
            choices: [{ message, finish_reason: 'length' }],
            usage: { prompt_tokens: 100, completion_tokens: 2000 },
        },
    };
}

const VALID_JSON = JSON.stringify({
    answers: [{ index: 1, type: 'single', answer: 'B', confidence: 'high', reason: '测试' }],
});

/* ---------------------------------------------------------------------------
 * 运行测试
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('DeepSeek 请求参数验证\n' + '='.repeat(58));

    /* ---------- 1. 正常路径：检查请求体参数 ---------- */
    console.log('\n1. 正常请求的参数');

    {
        const { sandbox, requests, api } = loadScript(() => okResponse(VALID_JSON));
        check('__CX__.DeepSeek 可访问', !!api);

        if (api) {
            let result = null, err = null;
            try {
                result = await api.chatJSON('system json', 'user json');
            } catch (e) { err = e; }

            check('调用成功', !!result, err ? err.message : '');
            check('返回了 answers 数组', !!(result && result.answers));

            const body = requests[0] && requests[0].body;
            check('发出了请求', !!body);

            if (body) {
                check('★ 请求带 thinking:{type:"disabled"}（关键修复）',
                    body.thinking && body.thinking.type === 'disabled',
                    JSON.stringify(body.thinking));
                check('请求带 response_format:{type:"json_object"}',
                    body.response_format && body.response_format.type === 'json_object');
                check('请求带 max_tokens 且 >= 4000',
                    typeof body.max_tokens === 'number' && body.max_tokens >= 4000,
                    String(body.max_tokens));
                check('请求带 model', typeof body.model === 'string' && body.model.length > 0);
                check('messages 有 system 和 user 两条',
                    Array.isArray(body.messages) && body.messages.length === 2);
                check('未请求流式输出', body.stream === false);
            }
        }
    }

    /* ---------- 2. 空内容 → 重试 ---------- */
    console.log('\n2. 空内容时的重试行为');

    {
        let count = 0;
        const { sandbox, requests, api } = loadScript(() => {
            count++;
            // 前 2 次返回空，第 3 次正常
            return count <= 2 ? emptyResponse(false) : okResponse(VALID_JSON);
        });
        let result = null;
        try { result = await api.chatJSON('system json', 'user json'); } catch (e) { }

        check('前两次空、第三次成功 → 最终拿到结果', !!result);
        check('确实重试了（发出 >= 3 个请求）', requests.length >= 3,
            `实际 ${requests.length}`);
        check('前两次仍使用 JSON 模式',
            requests.length >= 2
            && !!requests[0].body.response_format
            && !!requests[1].body.response_format);
    }

    /* ---------- 3. JSON 模式持续失败 → 降级为纯文本模式 ---------- */
    console.log('\n3. JSON 模式失败后降级为纯文本模式');

    {
        let count = 0;
        const maxRetries = 3;   // 与配置默认值一致
        const { sandbox, requests, api } = loadScript(() => {
            count++;
            // JSON 模式的请求全部返回空；之后（纯文本模式）返回正常
            return count <= maxRetries ? emptyResponse(false) : okResponse(VALID_JSON);
        });
        let result = null;
        try { result = await api.chatJSON('system json', 'user json'); } catch (e) { }

        check('最终仍取得结果（靠纯文本兜底）', !!result);

        const jsonReqs = requests.filter(r => r.body && r.body.response_format);
        const textReqs = requests.filter(r => r.body && !r.body.response_format);
        check(`前 ${maxRetries} 次走 JSON 模式`,
            jsonReqs.length >= maxRetries, `实际 ${jsonReqs.length}`);
        check('之后自动去掉 response_format 走纯文本',
            textReqs.length >= 1, `实际 ${textReqs.length}`);
        if (textReqs.length) {
            check('纯文本模式仍带 thinking:disabled',
                textReqs[0].body.thinking
                && textReqs[0].body.thinking.type === 'disabled');
        }
    }

    /* ---------- 4. 内容跑到 reasoning_content 的兜底 ---------- */
    console.log('\n4. reasoning_content 兜底提取');

    {
        const { sandbox, api } = loadScript(() => emptyResponse(true));
        let result = null;
        try { result = await api.chatJSON('system json', 'user json'); } catch (e) { }

        // reasoning_content 里是「思考过程……」重复文本，不是合法 JSON，
        // 所以这里预期是失败（说明兜底逻辑没有误判）
        check('reasoning_content 非 JSON 时不会误判成功', !result);
    }

    /* ---------- 5. 全部失败时给出可读错误 ---------- */
    console.log('\n5. 全部失败时的错误信息');

    {
        const { sandbox, requests, api } = loadScript(() => emptyResponse(false));
        let err = null;
        try { await api.chatJSON('system json', 'user json'); } catch (e) { err = e; }

        check('抛出异常而不是静默返回 null', !!err);
        check('错误信息提到「空内容」',
            err && /空内容/.test(err.message), err ? err.message : '');
        check('总共尝试了 5 次（3 次 JSON + 2 次纯文本）',
            requests.length === 5, `实际 ${requests.length}`);
    }

    /* ---------- 6. HTTP 错误处理 ---------- */
    console.log('\n6. HTTP 错误处理');

    {
        const { sandbox, api } = loadScript(() => ({
            status: 401,
            json: { error: { message: 'Authentication Fails' } },
        }));
        let err = null;
        try { await api.chatJSON('system json', 'user json'); } catch (e) { err = e; }

        check('401 会抛出异常', !!err);
        check('错误信息包含状态码', err && /401/.test(err.message),
            err ? err.message : '');
    }

    /* ---------- 汇总 ---------- */
    console.log('\n' + '='.repeat(58));
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failed) {
        console.log('\n有失败项');
        process.exit(1);
    }
    console.log('\n请求参数验证全部通过 ✓');
    // 被测脚本会启动定时器（弹题监听、视频监控），
    // Node 进程会因此一直不退出，所以这里显式结束。
    process.exit(0);
})();
