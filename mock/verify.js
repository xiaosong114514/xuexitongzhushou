/* ============================================================================
 * 离线验证脚本
 * ----------------------------------------------------------------------------
 * 目的：不依赖浏览器，直接用 Node 验证：
 *   1. 配置文件语法与结构正确
 *   2. 选择器能真实命中学习通结构的 DOM
 *   3. 题目解析（题型判断、选项提取、题干清洗）正确
 *   4. 答案映射（AI 答案 -> 页面选项）正确
 *   5. 正确率上限策略（故意答错）真的会答错
 *
 * 用法：node mock/verify.js
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/* ---------------------------------------------------------------------------
 * 一个极简 DOM 实现，只实现脚本用到的那部分 API。
 * ------------------------------------------------------------------------- */
class El {
    constructor(tag, attrs = {}, children = []) {
        this.tagName = tag.toUpperCase();
        this.attrs = attrs;
        this.children = children;
        this.parent = null;
        this.classList = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
        this._text = attrs._text || '';
        this.value = attrs.value !== undefined ? attrs.value : '';
        this.disabled = false;
        children.forEach(c => { c.parent = this; });
    }
    get textContent() {
        let s = this._text;
        for (const c of this.children) s += c.textContent;
        return s;
    }
    set textContent(v) { this._text = v; this.children = []; }
    get classList_() { return this.classList; }
    getClientRects() { return [{}]; }        // 视为可见
    querySelectorAll() { return []; }         // 由子类覆盖
    addEventListener() {}
    dispatchEvent() { return true; }
    scrollIntoView() {}
    closest() { return this; }
}

/** 匹配单个「简单选择器」单元（不含空格），如 h3.mark_name / .fl / [type="radio"] */
function matchesSimple(el, sel) {
    sel = sel.trim();
    if (!sel) return false;
    const parts = sel.match(/([a-zA-Z][\w-]*)|\.([\w-]+)|#([\w-]+)|\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]/g);
    if (!parts) return false;
    for (const p of parts) {
        if (p.startsWith('.')) {
            if (!el.classList.has(p.slice(1))) return false;
        } else if (p.startsWith('#')) {
            if (el.attrs.id !== p.slice(1)) return false;
        } else if (p.startsWith('[')) {
            const m = p.match(/\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]/);
            if (!m) return false;
            const [, name, val] = m;
            if (val !== undefined) { if (el.attrs[name] !== val) return false; }
            else if (!el.attrs[name]) return false;
        } else {
            if (el.tagName !== p.toUpperCase()) return false;
        }
    }
    return true;
}

/**
 * 完整选择器匹配，支持后代选择器（空格分隔）。
 * 例：".Zy_TItle .clearfix" 表示 .clearfix 位于 .Zy_TItle 内部。
 * 也支持逗号分隔的选择器组。
 */
function matches(el, sel) {
    sel = sel.trim();
    // :checked / :contains 等在验证环境不支持，交给调用方跳过
    if (/:(checked|contains|first-child|last-child|nth-child)/.test(sel)) return false;
    sel = sel.replace(/:(?!not)[\w-]+(\([^)]*\))?/g, '');

    // 逗号分组：任一组命中即可
    if (sel.includes(',')) {
        return sel.split(',').some(s => matches(el, s.trim()));
    }

    // 后代选择器：拆成多段，最后一段匹配自身，其余段必须能在祖先链上找到
    const segments = sel.split(/\s+/).filter(Boolean);
    if (!segments.length) return false;

    if (!matchesSimple(el, segments[segments.length - 1])) return false;

    // 从右往左，在祖先链里依次找前面的段
    let idx = segments.length - 2;
    let cursor = el.parent;
    while (idx >= 0 && cursor) {
        if (matchesSimple(cursor, segments[idx])) idx--;
        cursor = cursor.parent;
    }
    return idx < 0;
}

function walk(el, fn) {
    fn(el);
    for (const c of el.children) walk(c, fn);
}

/** 给普通元素补上查询能力 */
function makeQueryable(root) {
    walk(root, (el) => {
        el.querySelectorAll = function (sel) {
            const out = [];
            for (const c of this.children) {
                walk(c, (n) => { if (matches(n, sel)) out.push(n); });
            }
            return out;
        };
        el.querySelector = function (sel) {
            const r = this.querySelectorAll(sel);
            return r.length ? r[0] : null;
        };
    });
    root.querySelectorAll = function (sel) {
        const out = [];
        for (const c of this.children) walk(c, (n) => { if (matches(n, sel)) out.push(n); });
        return out;
    };
    root.querySelector = function (sel) {
        const r = this.querySelectorAll(sel);
        return r.length ? r[0] : null;
    };
}

/* ---------------------------------------------------------------------------
 * 构造一个与学习通真实结构一致的测验页 DOM
 * ------------------------------------------------------------------------- */
function buildQuizDOM() {
    const li = (letter, text) => new El('li', {}, [
        new El('span', { class: 'mark_letter', _text: letter }),
        new El('span', { class: 'after', _text: text }),
    ]);

    const q = (id, typeLabel, stem, options, input) => {
        const kids = [
            new El('div', { class: 'Zy_TItle' }, [
                new El('span', { class: 'fl', _text: typeLabel }),
                new El('div', { class: 'clearfix', _text: stem }),
            ]),
        ];
        if (options) {
            kids.push(new El('ul', { class: 'Zy_ulTop' }, options));
        }
        if (input === 'text') {
            kids.push(new El('input', { type: 'text', class: 'fillInput', value: '' }));
        } else if (input === 'area') {
            kids.push(new El('textarea', { class: 'fillInput', _text: '' }));
        }
        return new El('div', { class: 'TiMu', id }, kids);
    };

    const root = new El('body', {}, [
        q('question1', '[单选题]', '1. 在二叉树的先序遍历中，访问结点的顺序是（ ）', [
            li('A', '左子树、根结点、右子树'),
            li('B', '根结点、左子树、右子树'),
            li('C', '左子树、右子树、根结点'),
            li('D', '右子树、根结点、左子树'),
        ]),
        q('question2', '[多选题]', '2. 下列哪些属于二叉树的遍历方式？（ ）', [
            li('A', '先序遍历'),
            li('B', '中序遍历'),
            li('C', '后序遍历'),
            li('D', '随机遍历'),
        ]),
        q('question3', '[判断题]', '3. 二叉树的中序遍历结果一定是升序序列。', [
            li('A', '对'),
            li('B', '错'),
        ]),
        q('question4', '[填空题]', '4. 一棵深度为 k 的满二叉树共有 ______ 个结点。', null, 'text'),
        q('question5', '[简答题]', '5. 简述二叉搜索树查找操作的时间复杂度及其原因。', null, 'area'),
        new El('button', { class: 'btn', id: 'submitBtn', _text: '提交' }),
    ]);

    makeQueryable(root);
    return root;
}

/* ---------------------------------------------------------------------------
 * 迷你测试框架
 * ------------------------------------------------------------------------- */
let passed = 0, failed = 0;
const failures = [];

function check(name, cond, extra) {
    if (cond) {
        passed++;
        console.log(`  ✓ ${name}`);
    } else {
        failed++;
        failures.push(name + (extra ? ` — ${extra}` : ''));
        console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`);
    }
}

function section(title) {
    console.log(`\n${'='.repeat(60)}\n${title}\n${'='.repeat(60)}`);
}

/* ---------------------------------------------------------------------------
 * 主流程
 * ------------------------------------------------------------------------- */
(async function main() {
    console.log('学习通自动化助手 · 离线验证\n');

    /* ---------- 1. 配置加载 ---------- */
    section('1. 配置文件');

    const cfgPath = path.join(ROOT, 'chaoxing-auto.config.js');
    check('配置文件存在', fs.existsSync(cfgPath));

    // 模拟 window 环境加载配置
    const sandbox = { window: {} };
    const cfgSrc = fs.readFileSync(cfgPath, 'utf8');
    const fn = new Function('window', cfgSrc + '\n;return window.CX_CONFIG;');
    const CFG = fn(sandbox.window);

    check('配置成功导出 window.CX_CONFIG', !!CFG);
    check('api.baseUrl 正确', CFG.api.baseUrl === 'https://api.deepseek.com',
        CFG.api.baseUrl);
    check('model 使用当前有效的模型名', /^deepseek-(flash|v4-pro)$/.test(CFG.api.model),
        CFG.api.model);
    check('选择器配置非空', Object.keys(CFG.selectors).length >= 3);
    check('behavior 开关齐全',
        ['enabled', 'autoVideo', 'autoQuiz', 'autoNext']
            .every(k => k in CFG.behavior));
    // 自动提交已移除：脚本只填答案，提交与翻页由人工完成
    check('★ behavior 里已无 autoSubmit（改为人工提交）',
        CFG.behavior.autoSubmit === undefined,
        String(CFG.behavior.autoSubmit));
    check('human 拟人化参数齐全',
        ['mouseMove', 'perQuestionMs', 'wrongRate', 'playbackRate']
            .every(k => k in CFG.human));
    check('wrongRate 在合理范围 (0~0.3)',
        CFG.human.wrongRate >= 0 && CFG.human.wrongRate <= 0.3,
        String(CFG.human.wrongRate));

    /* ---------- 2. 主脚本可加载 ---------- */
    section('2. 主脚本解析');

    const userPath = path.join(ROOT, 'chaoxing-auto.user.js');
    check('主脚本存在', fs.existsSync(userPath));
    const userSrc = fs.readFileSync(userPath, 'utf8');
    check('主脚本可被 Node 解析（语法正确）', (() => {
        try { new Function(userSrc); return true; } catch (e) {
            console.log('    语法错误: ' + e.message); return false;
        }
    })());
    check('包含 @connect api.deepseek.com',
        userSrc.includes('@connect      api.deepseek.com'));
    check('声明了 GM_xmlhttpRequest 权限', userSrc.includes('@grant        GM_xmlhttpRequest'));

    /* ---------- 3. 选择器命中真实结构 ---------- */
    section('3. 选择器命中测试（学习通 DOM 结构）');

    const dom = buildQuizDOM();

    // 复刻主脚本的 pick / pickAll
    function pick(spec, root = dom) {
        const list = Array.isArray(spec) ? spec : [spec];
        for (const sel of list) {
            if (/:contains\(/.test(sel)) continue;   // 验证环境不支持
            try {
                const el = root.querySelector(sel);
                if (el) return el;
            } catch (e) { /* 跳过无效选择器 */ }
        }
        return null;
    }
    function pickAll(spec, root = dom) {
        const list = Array.isArray(spec) ? spec : [spec];
        for (const sel of list) {
            try {
                const els = root.querySelectorAll(sel);
                if (els.length) return els;
            } catch (e) { /* 跳过 */ }
        }
        return [];
    }

    const items = pickAll(CFG.selectors.quiz.questionItem);
    check('questionItem 命中 5 个题目容器', items.length === 5, `实际 ${items.length}`);

    const first = items[0];
    const stemEl = pick(CFG.selectors.quiz.questionStem, first);
    check('questionStem 命中题干', !!stemEl);

    const typeEl = pick(CFG.selectors.quiz.questionType, first);
    check('questionType 命中题型标识', !!typeEl);
    check('题型标识内容为 [单选题]',
        typeEl && typeEl.textContent.includes('单选题'),
        typeEl ? typeEl.textContent : 'null');

    const optEls = pickAll(CFG.selectors.quiz.optionList, first);
    check('optionList 命中 4 个选项', optEls.length === 4, `实际 ${optEls.length}`);

    const optTextEl = optEls[0] ? pick(CFG.selectors.quiz.optionText, optEls[0]) : null;
    check('optionText 命中选项文字', !!optTextEl);

    const submitBtn = pick(CFG.selectors.quiz.submitBtn);
    check('submitBtn 命中提交按钮', !!submitBtn);

    const textInput = pick(CFG.selectors.quiz.textInput, items[3]);
    check('textInput 命中填空题输入框', !!textInput);

    const areaInput = pick(CFG.selectors.quiz.textInput, items[4]);
    check('textInput 命中简答题 textarea', !!areaInput);

    /* ---------- 4. 题目解析逻辑 ---------- */
    section('4. 题目解析');

    // 复刻 QuizParser 的核心逻辑
    const typeLabelMap = {
        single: '单选题', multiple: '多选题', judge: '判断题',
        fill: '填空题', short: '简答题',
    };
    function detectType(text, optionCount, hasInput) {
        const t = (text || '').replace(/\s/g, '');
        if (/多选/.test(t)) return 'multiple';
        if (/判断/.test(t)) return 'judge';
        if (/填空/.test(t)) return 'fill';
        if (/简答|论述|名词解释/.test(t)) return 'short';
        if (/单选|选择/.test(t)) return 'single';
        if (hasInput && optionCount >= 2) return 'single';
        if (hasInput) return 'fill';
        return 'short';
    }
    function parseOne(item, index) {
        const stemEl = pick(CFG.selectors.quiz.questionStem, item) || item;
        let stem = (stemEl.textContent || '').trim();
        const typeEl = pick(CFG.selectors.quiz.questionType, item);
        const typeHint = typeEl ? typeEl.textContent : '';

        const optionEls = pickAll(CFG.selectors.quiz.optionList, item);
        const options = [];
        optionEls.forEach((optEl, i) => {
            const textEl = pick(CFG.selectors.quiz.optionText, optEl);
            let text = ((textEl || optEl).textContent || '').trim();
            const label = String.fromCharCode(65 + i);
            text = text.replace(/^[A-Za-z][\.\、\:：\s]+/, '').trim();
            if (text) options.push({ label, text });
        });
        const inputs = pickAll(CFG.selectors.quiz.textInput, item);

        if (options.length) {
            const cut = stem.indexOf(options[0].text.slice(0, 12));
            if (cut > 10) stem = stem.slice(0, cut).trim();
        }
        stem = stem.replace(/^\s*[（(]?\s*(单选题|多选题|判断题|填空题|简答题|论述题)\s*[)）]?\s*/i, '').trim();
        stem = stem.replace(/^\d+[\.\、]\s*/, '').trim();

        const type = detectType(typeHint + stem, options.length, inputs.length > 0);
        return { index, type, typeLabel: typeLabelMap[type], stem, options, inputs };
    }

    const parsed = items.map((it, i) => parseOne(it, i + 1));

    check('解析出 5 道题', parsed.length === 5);
    check('第1题识别为单选题', parsed[0].type === 'single', parsed[0].type);
    check('第2题识别为多选题', parsed[1].type === 'multiple', parsed[1].type);
    check('第3题识别为判断题', parsed[2].type === 'judge', parsed[2].type);
    check('第4题识别为填空题', parsed[3].type === 'fill', parsed[3].type);
    check('第5题识别为简答题', parsed[4].type === 'short', parsed[4].type);

    check('第1题提取到 4 个选项', parsed[0].options.length === 4,
        String(parsed[0].options.length));
    check('第1题选项 A 文字正确',
        parsed[0].options[0].text === '左子树、根结点、右子树',
        parsed[0].options[0].text);
    check('第1题选项标签为 A/B/C/D',
        parsed[0].options.map(o => o.label).join('') === 'ABCD');

    check('题干已去掉 [单选题] 前缀',
        !parsed[0].stem.includes('单选题'), parsed[0].stem);
    check('题干已去掉题号',
        !/^\d+[\.\、]/.test(parsed[0].stem), parsed[0].stem);
    check('题干已去掉混入的选项文字',
        !parsed[0].stem.includes('左子树、根结点、右子树'), parsed[0].stem);
    check('题干内容正确',
        parsed[0].stem === '在二叉树的先序遍历中，访问结点的顺序是（ ）',
        JSON.stringify(parsed[0].stem));

    check('填空题捕获到输入框', parsed[3].inputs.length === 1);
    check('简答题捕获到 textarea', parsed[4].inputs.length === 1);

    /* ---------- 5. 答案映射 ---------- */
    section('5. AI 答案 → 页面选项映射');
    function toLetters(raw, options) {
        let arr = [];
        if (Array.isArray(raw)) arr = raw.slice();
        else if (raw === null || raw === undefined) arr = [];
        else {
            const s = String(raw);
            // 连续字母串 "ABC" 必须拆成单个字母
            if (/^\s*[A-Za-z]{2,}\s*$/.test(s)) {
                arr = s.trim().toUpperCase().split('');
            } else {
                arr = s.split(/[,，、\s;；\/|]+/);
            }
        }

        const letters = [];
        arr.forEach(a => {
            const s = String(a).trim().toUpperCase();
            if (!s) return;
            const m = s.match(/[A-Z]/);
            if (m) {
                const idx = m[0].charCodeAt(0) - 65;
                if (idx >= 0 && idx < options.length) letters.push(m[0]);
            } else {
                const rawText = String(a).trim();
                let found = options.find(o => o.text === rawText);
                if (!found) found = options.find(o => o.text.includes(rawText));
                if (!found) found = options.find(o => rawText.includes(o.text));
                if (found) letters.push(found.label);
            }
        });
        return Array.from(new Set(letters));
    }

    const o1 = parsed[0].options;
    const o2 = parsed[1].options;

    check('"B" → ["B"]', JSON.stringify(toLetters('B', o1)) === '["B"]');
    check('"b" 小写可识别', JSON.stringify(toLetters('b', o1)) === '["B"]');
    check('"B." 带标点可识别', JSON.stringify(toLetters('B.', o1)) === '["B"]');
    check('["A","C"] 多选数组', JSON.stringify(toLetters(['A', 'C'], o2)) === '["A","C"]');
    check('"ABC" 连续字母（多选）',
        JSON.stringify(toLetters('ABC', o2)) === '["A","B","C"]');
    check('"A、C" 中文顿号分隔',
        JSON.stringify(toLetters('A、C', o2)) === '["A","C"]');
    check('直接返回选项文字可反查字母',
        JSON.stringify(toLetters('先序遍历', o2)) === '["A"]');
    check('超出范围的字母被过滤',
        JSON.stringify(toLetters('Z', o1)) === '[]');
    check('重复字母去重',
        JSON.stringify(toLetters(['A', 'A', 'B'], o2)) === '["A","B"]');

    /* ---------- 5b. 选项查找的三级降级 ---------- */
    section('5b. 选项查找三级降级（弹题多选题场景）');

    // 复刻 _parseOne 里的三级降级逻辑（含题干剔除与打分）
    function looksLikeOption(el) {
        if (!el) return false;
        const inputs = el.querySelectorAll('input[type="radio"], input[type="checkbox"]');
        if (inputs && inputs.length) return true;
        const t = (el.textContent || '').trim();
        if (!t || t.length > 200) return false;
        return /^[（(\[]?\s*[A-Ha-h](\s|[）)\].、:：]|\S)/.test(t);
    }

    function scoreOptionGroup(els) {
        let score = 0, letterHits = 0;
        const seen = new Set();
        els.forEach((el) => {
            const inputs = el.querySelectorAll('input[type="radio"], input[type="checkbox"]');
            if (inputs && inputs.length) score += 3;
            const t = (el.textContent || '').trim();
            const m = t.match(/^[（(\[]?\s*([A-Ha-h])\s*[）)\].、:：]/);
            if (m) {
                score += 2; letterHits++; seen.add(m[1].toUpperCase());
            } else if (/^[A-Ha-h]\s*\S/.test(t)) {
                score += 1; seen.add(t[0].toUpperCase());
            }
            if (t.length > 120) score -= 1;
        });
        if (letterHits >= 2 && seen.size === letterHits) score += 2;
        return score;
    }

    function findOptions(item, configSelectors) {
        // 1. 配置选择器
        for (const sel of configSelectors) {
            const els = item.querySelectorAll(sel);
            if (els.length) return { els, source: '配置选择器' };
        }

        // 2. 结构启发式（带题干剔除 + 打分）
        const candidates = [];
        const scan = (el, depth) => {
            if (!el || !el.children) return;
            const kids = Array.from(el.children);
            if (kids.length >= 2 && kids.length <= 8) {
                const byTag = {};
                kids.forEach(k => { byTag[k.tagName] = (byTag[k.tagName] || 0) + 1; });
                const sameTag = Math.max(...Object.values(byTag));
                if (sameTag >= 2) {
                    const withText = kids.filter(k => (k.textContent || '').trim().length >= 1);
                    const okLen = withText.length >= 2
                        && withText.every(k => (k.textContent || '').trim().length <= 200);
                    if (okLen) {
                        const filtered = withText.filter(looksLikeOption);
                        const group = filtered.length >= 2 ? filtered : withText;
                        candidates.push({
                            els: group, depth,
                            score: scoreOptionGroup(group),
                        });
                    }
                }
            }
            if (depth < 6) Array.from(el.children).forEach(k => scan(k, depth + 1));
        };
        scan(item, 0);
        if (candidates.length) {
            candidates.sort((a, b) => (b.score - a.score) || (b.depth - a.depth));
            return { els: candidates[0].els, source: '结构启发式' };
        }

        // 3. 从输入控件反推
        const inputs = item.querySelectorAll('input[type="radio"], input[type="checkbox"]');
        if (inputs.length >= 2) {
            const derived = inputs.map((inp) => {
                let target = null;
                if (inp.id) target = item.querySelector('label[for="' + inp.id + '"]');
                if (!target && inp.closest) target = inp.closest('label');
                if (!target && inp.parent) target = inp.parent;
                if (target && !(target.textContent || '').trim() && target.parent) {
                    target = target.parent;
                }
                return target || inp;
            }).filter(Boolean);
            if (derived.length >= 2) return { els: derived, source: '输入控件反推' };
        }

        return { els: [], source: '未命中' };
    }

    // ---- 场景 A：有原生 checkbox + label[for]（弹题常见结构）----
    {
        const q = new El('div', { class: 'popDiv' });
        q.children.push(new El('div', {
            class: 'no-such-class', _text: '多选题 动物实验废弃物的收集符合？',
        }));

        for (let i = 0; i < 4; i++) {
            const inp = new El('input', { type: 'checkbox', id: 'opt' + i });
            const lab = new El('label', {
                for: 'opt' + i,
                _text: String.fromCharCode(65 + i) + '、选项内容' + i,
            });
            q.children.push(new El('div', { class: 'row' }, [inp, lab]));
        }
        makeQueryable(q);

        const r = findOptions(q, ['.Zy_ulTop li', '.answerBg']);
        check('★ 有原生 checkbox 的弹题能解析出 4 个选项',
            r.els.length === 4, `实际 ${r.els.length}（来源 ${r.source}）`);

        // 每个选项都要能取到有意义的文字（否则点击时无法定位）
        const texts = r.els.map(el => (el.textContent || '').trim());
        check('每个选项都带文字', texts.every(t => t.length > 0),
            JSON.stringify(texts));
        check('选项文字包含选项标记（A、/B、）',
            texts.some(t => /^A、/.test(t)), JSON.stringify(texts.slice(0, 2)));
    }

    // ---- 场景 B：没有 input，靠结构启发式 ----
    {
        const q = new El('div', { class: 'popDiv' }, [
            new El('div', { _text: '多选题 动物实验废弃物的收集符合？' }),
            new El('div', { class: 'opts' }, [
                new El('div', { class: 'o', _text: 'A、根据类别分置' }),
                new El('div', { class: 'o', _text: 'B、盛装前认真检查' }),
                new El('div', { class: 'o', _text: 'C、不能混合收集' }),
                new El('div', { class: 'o', _text: 'D、收集在带盖容器内' }),
            ]),
        ]);
        makeQueryable(q);
        const r = findOptions(q, ['.Zy_ulTop li', '.answerBg']);
        check('★ 无 input 时靠结构启发式找到 4 个选项', r.els.length === 4,
            `实际 ${r.els.length}（来源 ${r.source}）`);
    }

    // ---- 场景 C：完全陌生结构（既无 input 也无同标签组）----
    {
        const q = new El('div', { class: 'weird' }, [
            new El('p', { _text: '多选题 测试' }),
            new El('span', { _text: 'A 甲' }),
        ]);
        makeQueryable(q);
        const r = findOptions(q, ['.Zy_ulTop li', '.answerBg']);
        check('陌生结构不误报选项（返回 0）', r.els.length === 0,
            `实际 ${r.els.length}（来源 ${r.source}）`);
    }

    /* ---------- 6. 正确率上限策略 ---------- */
    section('6. 正确率上限策略（故意答错）');
    function makeWrong(q, correct) {
        const clone = JSON.parse(JSON.stringify(correct));
        const letters = toLetters(correct.answer, q.options);
        const wrongOnes = q.options.map(o => o.label).filter(l => !letters.includes(l));
        if (!wrongOnes.length) return correct;
        const pickWrong = wrongOnes[Math.floor(Math.random() * wrongOnes.length)];
        if (q.type === 'multiple') {
            const kept = letters.slice(0, Math.max(1, letters.length - 1));
            clone.answer = Array.from(new Set(kept.concat([pickWrong])));
        } else if (q.type === 'judge') {
            clone.answer = letters.includes('A') ? '错' : '对';
        } else {
            clone.answer = pickWrong;
        }
        return clone;
    }

    // 单选题：正确答案 B，故意答错后不能还是 B
    let allWrongForSingle = true;
    for (let i = 0; i < 50; i++) {
        const w = makeWrong(parsed[0], { answer: 'B' });
        if (w.answer === 'B') allWrongForSingle = false;
    }
    check('单选题故意答错后 ≠ 正确答案 (50 次测试)', allWrongForSingle);

    // 判断题：正确答案「对」，故意答错后应变为「错」
    let allWrongForJudge = true;
    for (let i = 0; i < 50; i++) {
        const w = makeWrong(parsed[2], { answer: '对' });
        if (w.answer !== '错') allWrongForJudge = false;
    }
    check('判断题「对」故意答错后变为「错」', allWrongForJudge);

    // 多选题：结果必须与正确答案不同
    let allWrongForMulti = true;
    for (let i = 0; i < 50; i++) {
        const w = makeWrong(parsed[1], { answer: ['A', 'B', 'C'] });
        const got = Array.isArray(w.answer) ? w.answer.join('') : String(w.answer);
        if (got === 'ABC') allWrongForMulti = false;
    }
    check('多选题故意答错后 ≠ ABC', allWrongForMulti);

    // 只有两个选项且全对的情况下，应保持原答案而不是崩溃
    const tinyQ = { type: 'single', options: [{ label: 'A' }] };
    const kept = makeWrong(tinyQ, { answer: 'A' });
    check('无其他选项可选时安全回退', kept.answer === 'A');

    /* ---------- 7. 测验页识别（异步渲染） ---------- */
    section('7. 测验页识别规则');

    // 复刻主脚本的 isQuizPage 逻辑
    function isQuizPage(url, domItemCount, heuristicCount) {
        if (/ananas\/modules\/work|work\/doHomeWorkNew|work\/doHomeWork|exam\/test|mooc2-ans\/work/i
            .test(url)) return true;
        if (domItemCount >= 2) return true;
        if (heuristicCount >= 2) return true;
        return false;
    }

    check('ananas/modules/work 页面被识别为测验页（即使 0 道题）',
        isQuizPage('https://mooc1.chaoxing.com/ananas/modules/work/index.html?v=1', 0, 0));
    check('work/doHomeWorkNew 被识别',
        isQuizPage('https://mooc1.chaoxing.com/mooc-ans/work/doHomeWorkNew?x=1', 0, 0));
    check('exam/test 被识别',
        isQuizPage('https://mooc1.chaoxing.com/exam/test?id=1', 0, 0));
    check('普通课程页（0 题）不被误判',
        !isQuizPage('https://mooc1.chaoxing.com/mycourse/studentstudy?x=1', 0, 0));
    check('普通页但有 2 个题目容器 → 识别',
        isQuizPage('https://mooc1.chaoxing.com/somepage', 2, 0));

    check('配置里 quizLoadTimeoutSec 存在且足够大',
        typeof CFG.behavior.quizLoadTimeoutSec === 'number'
        && CFG.behavior.quizLoadTimeoutSec >= 30,
        String(CFG.behavior.quizLoadTimeoutSec));

    /* ---------- 8. 提示词检查 ---------- */
    section('8. 提示词');
    check('system prompt 包含 "json" 关键词（API 要求）',
        /json/i.test(CFG.prompt.system));
    check('system prompt 给出输出格式示例', CFG.prompt.system.includes('"answers"'));
    check('system prompt 要求标注置信度', /confidence/.test(CFG.prompt.system));
    check('buildUserPrompt 是函数', typeof CFG.prompt.buildUserPrompt === 'function');

    const samplePrompt = CFG.prompt.buildUserPrompt(parsed.slice(0, 2));
    check('buildUserPrompt 生成的文本包含题干',
        samplePrompt.includes('先序遍历'));
    check('buildUserPrompt 生成的文本包含选项',
        samplePrompt.includes('A. 左子树、根结点、右子树'));

    /* ---------- 汇总 ---------- */
    section('验证结果');
    console.log(`通过: ${passed}`);
    console.log(`失败: ${failed}`);
    if (failures.length) {
        console.log('\n失败项:');
        failures.forEach(f => console.log('  - ' + f));
        process.exitCode = 1;
    } else {
        console.log('\n全部通过 ✓');
    }
})();
