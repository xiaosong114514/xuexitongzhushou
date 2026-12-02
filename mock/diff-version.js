/* ============================================================================
 * 比对两个版本的差异（不是逐行 diff，而是"看新增了什么"）
 * ----------------------------------------------------------------------------
 * 用法：
 *   node diff-version.js <旧文件> <新文件>
 *
 * 输出：
 *   1. 版本号
 *   2. 新增 / 删除的日志文案（最能反映行为变化）
 *   3. 新增 / 删除的方法名
 *   4. 新增 / 删除的配置项
 * ========================================================================== */

const fs = require('fs');

const aPath = process.argv[2];
const bPath = process.argv[3];
if (!aPath || !bPath) {
    console.error('用法: node diff-version.js <旧> <新>');
    process.exit(1);
}

const A = fs.readFileSync(aPath, 'utf8');
const B = fs.readFileSync(bPath, 'utf8');

function version(s) {
    const m = s.match(/@version\s+([\w.]+)/);
    return m ? m[1] : '?';
}

/* ---------- 提取日志文案 ---------- */
function logStrings(s) {
    const out = new Set();
    // log.info/warn/error/debug('...') 以及多行拼接的第一段
    const re = /log\.(info|warn|error|debug|success)\(\s*(['"`])((?:\\.|(?!\2)[\s\S])*?)\2/g;
    let m;
    while ((m = re.exec(s))) {
        let t = m[3]
            .replace(/\\n/g, ' ')
            .replace(/\$\{[^}]*\}/g, '…')
            .replace(/\\'/g, "'")
            .trim();
        if (t.length >= 4) out.add(t);
    }
    return out;
}

/* ---------- 提取方法名 ---------- */
function methods(s) {
    const out = new Set();
    // 形如   async foo(bar) {   /   foo(bar) {
    const re = /^\s{8}(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/gm;
    let m;
    while ((m = re.exec(s))) out.add(m[1]);
    return out;
}

/* ---------- 提取配置键 ---------- */
function configKeys(s) {
    const out = new Set();
    const re = /^\s{8,12}([A-Za-z_$][\w$]*)\s*:\s*[^,\n]+,/gm;
    let m;
    while ((m = re.exec(s))) out.add(m[1]);
    return out;
}

function diffSets(a, b) {
    const added = [...b].filter(x => !a.has(x));
    const removed = [...a].filter(x => !b.has(x));
    return { added, removed };
}

console.log('='.repeat(70));
console.log(`旧: ${aPath}`);
console.log(`    版本 ${version(A)}   ${A.length} 字符`);
console.log(`新: ${bPath}`);
console.log(`    版本 ${version(B)}   ${B.length} 字符`);
console.log('='.repeat(70));

const logs = diffSets(logStrings(A), logStrings(B));
console.log(`\n=== 新增日志文案（${logs.added.length} 条）===`);
logs.added.forEach(x => console.log('  + ' + x));
console.log(`\n=== 删除的日志文案（${logs.removed.length} 条）===`);
logs.removed.forEach(x => console.log('  - ' + x));

const ms = diffSets(methods(A), methods(B));
console.log(`\n=== 新增方法（${ms.added.length} 个）===`);
ms.added.forEach(x => console.log('  + ' + x));
console.log(`\n=== 删除的方法（${ms.removed.length} 个）===`);
ms.removed.forEach(x => console.log('  - ' + x));

const cfg = diffSets(configKeys(A), configKeys(B));
console.log(`\n=== 新增配置键（${cfg.added.length} 个）===`);
cfg.added.forEach(x => console.log('  + ' + x));
console.log(`\n=== 删除的配置键（${cfg.removed.length} 个）===`);
cfg.removed.forEach(x => console.log('  - ' + x));
