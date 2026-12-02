/* ============================================================================
 * 从「已构建的单文件」里反向拆出源码与配置
 * ----------------------------------------------------------------------------
 * 构建产物 = UserScript头 + 内联配置块 + 主脚本源码
 * 这里把它们分开，便于：
 *   1. 采纳别人构建好的新版（取源码，换回我们自己的配置）
 *   2. 对比配置差异（新版可能依赖新选择器）
 *
 * 用法：
 *   node extract-build.js <构建产物> [输出前缀]
 * 输出：
 *   <前缀>.source.user.js   主脚本源码（可直接给 build.js 用）
 *   <前缀>.config.js        内联配置
 * ========================================================================== */

const fs = require('fs');

const file = process.argv[2];
const prefix = process.argv[3] || 'extracted';
if (!file) {
    console.error('用法: node extract-build.js <构建产物> [输出前缀]');
    process.exit(1);
}

const built = fs.readFileSync(file, 'utf8');

/* ---------- 1. 头部 ---------- */
const hm = built.match(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
if (!hm) {
    console.error('✗ 找不到 ==UserScript== 头');
    process.exit(1);
}
let header = hm[0];

/* ---------- 2. 配置块 ---------- */
// 配置块以 "内联配置（由 build.js" 这句注释开头
const cfgMarker = '内联配置（由 build.js';
const cfgIdx = built.indexOf(cfgMarker);
if (cfgIdx < 0) {
    console.error('✗ 找不到内联配置块');
    process.exit(1);
}
// 往回找这个注释的 /* 开头
const cfgCommentStart = built.lastIndexOf('/*', cfgIdx);
// 配置块 = 从 /* 到 })(;) 结束
const cfgEndMarker = built.indexOf('})();', cfgIdx);
if (cfgEndMarker < 0) {
    console.error('✗ 配置块没有正常结束');
    process.exit(1);
}
const configBlock = built.slice(cfgCommentStart, cfgEndMarker + 5);

// 取出 window.CX_CONFIG = { ... } 里的对象字面量
const objStart = configBlock.indexOf('window.CX_CONFIG');
const braceStart = configBlock.indexOf('{', objStart);
// 从 braceStart 开始做括号配平（要跳过字符串）
function matchBrace(s, start) {
    let depth = 0;
    let inStr = null;
    for (let i = start; i < s.length; i++) {
        const c = s[i];
        if (inStr) {
            if (c === '\\') { i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
        if (c === '{') depth++;
        else if (c === '}') {
            depth--;
            if (depth === 0) return i;
        }
    }
    return -1;
}
const braceEnd = matchBrace(configBlock, braceStart);
if (braceEnd < 0) {
    console.error('✗ 配置对象括号不匹配');
    process.exit(1);
}
const configObj = configBlock.slice(braceStart, braceEnd + 1);

/* ---------- 3. 主脚本正文 ---------- */
// 正文从主脚本自己的横幅注释开始
const bodyMarker = ' * 学习通自动化助手';
const bodyIdx = built.indexOf(bodyMarker, cfgEndMarker);
if (bodyIdx < 0) {
    console.error('✗ 找不到主脚本正文（横幅注释）');
    process.exit(1);
}
const bodyStart = built.lastIndexOf('/*', bodyIdx);
const body = built.slice(bodyStart);

/* ---------- 4. 版本号去掉 .install ---------- */
header = header.replace(/(\/\/\s*@version\s+)(\S+)/, (m, p, v) => {
    return p + v.replace(/\.install$/, '');
});

/* ---------- 5. 写出 ---------- */
const srcOut = `${prefix}.source.user.js`;
const cfgOut = `${prefix}.config.js`;

fs.writeFileSync(srcOut, header + '\n' + body, 'utf8');
fs.writeFileSync(cfgOut, 'window.CX_CONFIG = ' + configObj + ';\n', 'utf8');

const ver = (header.match(/@version\s+(\S+)/) || [])[1] || '?';
console.log('✓ 拆分完成');
console.log(`  版本(去后缀): ${ver}`);
console.log(`  源码: ${srcOut}  ${fs.statSync(srcOut).size} 字节`);
console.log(`  配置: ${cfgOut}  ${fs.statSync(cfgOut).size} 字节`);

// 语法自检
try {
    new Function(fs.readFileSync(srcOut, 'utf8'));
    console.log('  源码语法: 通过 ✓');
} catch (e) {
    console.error('  源码语法: 失败 ✗', e.message);
    process.exit(1);
}
try {
    new Function(fs.readFileSync(cfgOut, 'utf8'));
    console.log('  配置语法: 通过 ✓');
} catch (e) {
    console.error('  配置语法: 失败 ✗', e.message);
    process.exit(1);
}
