/* ============================================================================
 * 启发式探测验证
 * ----------------------------------------------------------------------------
 * 构造一个「类名全部换掉」的测验页，验证：
 *   - 配置里的选择器全部失效时
 *   - 启发式探测能否仍然找到题目和选项
 *
 * 这模拟的是「学习通彻底改版」的最坏情况。
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;
function check(name, cond, extra) {
    if (cond) { passed++; console.log(`  ✓ ${name}`); }
    else { failed++; console.log(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
}

/* ---------- 极简 DOM ---------- */
class El {
    constructor(tag, attrs = {}, children = []) {
        this.tagName = tag.toUpperCase();
        this.attrs = attrs;
        this.id = attrs.id || '';
        this.className = attrs.class || '';
        this.children = children;
        this.parent = null;
        this._text = attrs._text || '';
        this.value = attrs.value !== undefined ? attrs.value : '';
        children.forEach(c => { c.parent = this; });
    }
    get textContent() {
        let s = this._text;
        for (const c of this.children) s += c.textContent;
        return s;
    }
    contains(other) {
        let p = other;
        while (p) { if (p === this) return true; p = p.parent; }
        return false;
    }
    compareDocumentPosition(other) {
        // 简化的文档序：用全局登记顺序
        const ai = ALL.indexOf(this), bi = ALL.indexOf(other);
        if (ai === -1 || bi === -1) return 0;
        return ai < bi ? 4 : 2;   // FOLLOWING : PRECEDING
    }
    getClientRects() { return [{}]; }
}

const ALL = [];
function reg(el) { ALL.push(el); el.children.forEach(reg); return el; }

/* ---------- 构造「全部改版」的测验页 ---------- */
// 刻意使用配置里完全没出现过的类名
function buildRedesignedDom() {
    const opt = (letter, text) => new El('div', { class: 'zz-opt-x' }, [
        new El('i', { class: 'zz-badge', _text: letter }),
        new El('em', { class: 'zz-txt', _text: text }),
    ]);

    const q = (n, typeWord, stem, opts) => new El('section', { class: 'zz-q-block' }, [
        new El('p', { class: 'zz-stem', _text: `${n}. 【${typeWord}】${stem}` }),
        new El('div', { class: 'zz-opts' }, opts),
    ]);

    const root = new El('div', { class: 'zz-page' }, [
        new El('nav', { class: 'zz-nav' }, [new El('a', { _text: '首页' })]),
        new El('div', { class: 'zz-wrap' }, [
            q(1, '单选题', '在化学实验室可以穿的鞋是（ ）', [
                opt('A', '球鞋'), opt('B', '凉鞋'),
                opt('C', '拖鞋'), opt('D', '高跟鞋'),
            ]),
            q(2, '单选题', '下列不属于一般安全防护用品的是（ ）', [
                opt('A', '安全帽'), opt('B', '护目镜'),
                opt('C', '防护服'), opt('D', '电笔'),
            ]),
            q(3, '判断题', '实验室可以穿拖鞋进入。', [
                opt('A', '对'), opt('B', '错'),
            ]),
        ]),
        new El('footer', { class: 'zz-foot' }, [new El('span', { _text: '版权所有' })]),
    ]);
    return reg(root);
}

const dom = buildRedesignedDom();

/* ---------- 复刻主脚本的启发式逻辑 ---------- */
function isExcluded(el) {
    const t = (el.tagName || '').toLowerCase();
    if (['nav', 'header', 'footer', 'script', 'style'].includes(t)) return true;
    const cls = el.className || '';
    const id = el.id || '';
    return /catalog|menu|nav|footer|header|sidebar|panel|cx-auto/.test(cls + ' ' + id);
}

function hasQuestionSignal(text) {
    if (!text || text.length < 4) return false;
    const numSignal = /(^|\s)\d{1,2}\s*[\.、）\)]/.test(text) || /第\s*\d+\s*题/.test(text);
    const typeSignal = /单选题|多选题|判断题|填空题|简答题|【.*题.*】|\[.*题.*\]/.test(text);
    return numSignal || typeSignal;
}

function heuristicFindItems(root) {
    const results = [];
    const seen = new Set();
    const collect = (el) => {
        if (!isExcluded(el) && !seen.has(el)) {
            const kids = Array.from(el.children);
            if (kids.length >= 2 && kids.length <= 12) {
                // 题目容器不要求子元素同标签，
                // 只要求内部存在一组同标签兄弟（选项组）
                const hasOptionGroup = kids.some(k => {
                    const gk = Array.from(k.children);
                    if (gk.length < 2 || gk.length > 8) return false;
                    const tc = {};
                    gk.forEach(x => { tc[x.tagName] = (tc[x.tagName] || 0) + 1; });
                    return Math.max(...Object.values(tc)) >= 2;
                });
                const ownText = (el.textContent || '').trim();
                const hasInput = el.children.some(c =>
                    ['TEXTAREA', 'INPUT'].includes(c.tagName));

                if (hasQuestionSignal(ownText)
                    && ownText.length <= 3000
                    && (hasOptionGroup || hasInput)
                    && !results.some(r => r.contains(el) || el.contains(r))) {
                    seen.add(el);
                    results.push(el);
                }
            }
        }
        el.children.forEach(collect);
    };
    root.children.forEach(collect);

    results.sort((a, b) => {
        const pos = a.compareDocumentPosition(b);
        if (pos & 4) return -1;
        if (pos & 2) return 1;
        return 0;
    });
    return results;
}

function heuristicFindOptions(item) {
    if (!item) return [];
    let best = [], bestDepth = -1;
    const scan = (el, depth) => {
        if (!el || !el.children) return;
        const kids = Array.from(el.children);
        if (kids.length >= 2 && kids.length <= 8) {
            const byTag = {};
            kids.forEach(k => { byTag[k.tagName] = (byTag[k.tagName] || 0) + 1; });
            const sameTag = Math.max(...Object.values(byTag));
            if (sameTag >= 2) {
                const withText = kids.filter(k => (k.textContent || '').trim().length >= 1);
                if (withText.length >= 2) {
                    const ok = withText.every(k => (k.textContent || '').trim().length <= 200);
                    if (ok && depth > bestDepth) { best = withText; bestDepth = depth; }
                }
            }
        }
        if (depth < 6) Array.from(el.children).forEach(k => scan(k, depth + 1));
    };
    scan(item, 0);
    return best;
}

/* ---------- 测试 ---------- */
console.log('启发式探测验证（模拟学习通彻底改版）\n' + '='.repeat(58));

console.log('\n1. 确认配置选择器确实全部失效');
const cfgSrc = fs.readFileSync(path.join(__dirname, '..', 'chaoxing-auto.config.js'), 'utf8');
// 从配置里提取 questionItem 的选择器
const m = cfgSrc.match(/questionItem:\s*\[([\s\S]*?)\]/);
const selectors = m ? m[1].match(/'([^']+)'/g).map(s => s.slice(1, -1)) : [];
console.log(`   配置中有 ${selectors.length} 个 questionItem 选择器`);

// 在改版 DOM 里，这些选择器应该全部命中 0（因为类名都换成 zz-* 了）
const allClassSel = selectors.filter(s => s.startsWith('.'));
const wouldMatch = allClassSel.filter(s => {
    const cls = s.slice(1);
    let hit = false;
    const walk = (el) => {
        if ((el.className || '').includes(cls)) hit = true;
        el.children.forEach(walk);
    };
    walk(dom);
    return hit;
});
check('所有配置选择器在改版页面上均失效', wouldMatch.length === 0,
    wouldMatch.length ? '意外命中: ' + wouldMatch.join(', ') : '');

console.log('\n2. 启发式探测题目容器');
const items = heuristicFindItems(dom);
check('找到 3 个题目容器', items.length === 3, `实际 ${items.length}`);
check('未把 nav 当题目', !items.some(i => i.tagName === 'NAV'));
check('未把 footer 当题目', !items.some(i => i.tagName === 'FOOTER'));

console.log('\n3. 启发式探测选项');
const q1opts = heuristicFindOptions(items[0]);
check('第1题找到 4 个选项', q1opts.length === 4, `实际 ${q1opts.length}`);
if (q1opts.length === 4) {
    check('选项 A 文字正确', q1opts[0].textContent.includes('球鞋'),
        q1opts[0].textContent);
    check('选项 D 文字正确', q1opts[3].textContent.includes('高跟鞋'),
        q1opts[3].textContent);
}

const q3opts = heuristicFindOptions(items[2]);
check('判断题找到 2 个选项', q3opts.length === 2, `实际 ${q3opts.length}`);

console.log('\n4. 题干与题型识别');
const stem1 = items[0].textContent.trim();
check('题干包含题号与题型', /\d+\s*[\.、]/.test(stem1) && /单选题/.test(stem1));
check('题干包含问题内容', stem1.includes('化学实验室'));

// 题型判断（复刻主脚本逻辑）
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
check('第1题识别为单选', detectType(stem1, 4, false) === 'single');
check('第3题识别为判断',
    detectType(items[2].textContent.trim(), 2, false) === 'judge');

console.log('\n5. 选项字母标签生成');
const labels = q1opts.map((_, i) => String.fromCharCode(65 + i));
check('字母标签为 ABCD', labels.join('') === 'ABCD', labels.join(''));

console.log('\n' + '='.repeat(58));
console.log(`通过: ${passed}`);
console.log(`失败: ${failed}`);
if (failed) { console.log('\n有失败项'); process.exitCode = 1; }
else console.log('\n启发式探测可用 ✓');
