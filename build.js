/* ============================================================================
 * 构建脚本：把配置内联进油猴脚本
 * ----------------------------------------------------------------------------
 * 为什么需要这个步骤：
 *   ScriptCat / Tampermonkey 只能安装 ==UserScript== 格式的文件。
 *   配置文件 chaoxing-auto.config.js 是普通 JS，装不进去。
 *
 *   方案：把配置源码直接嵌进主脚本的顶部，
 *   生成一个「单文件」版本，安装和升级都只涉及一个文件。
 *
 * 用法：node build.js
 * 输出：chaoxing-auto.install.user.js
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

const MAIN = path.join(ROOT, 'chaoxing-auto.user.js');
const CONFIG = path.join(ROOT, 'chaoxing-auto.config.js');
const OUT = path.join(ROOT, 'chaoxing-auto.install.user.js');

/**
 * 剥离块注释 /* ... *\/，但保留行注释 // 和字符串内容。
 *
 * 为什么要剥离：配置源码带有大段 /* ... *\/ 头部注释，
 * 内联进另一个文件时会造成注释边界混乱。
 * 直接去掉块注释最安全 —— 行注释（// ...）保留，不影响可读性。
 */
function stripBlockComments(src) {
    let out = '';
    let i = 0;
    let inString = null;   // 当前所处字符串引号类型
    let inLineComment = false;
    let inBlockComment = false;

    while (i < src.length) {
        const c = src[i];
        const next = src[i + 1];

        if (inLineComment) {
            if (c === '\n') { inLineComment = false; out += c; }
            i++;
            continue;
        }

        if (inBlockComment) {
            if (c === '*' && next === '/') { inBlockComment = false; i += 2; }
            else i++;
            continue;
        }

        if (inString) {
            out += c;
            if (c === '\\') {            // 转义字符：连同下一个字符一起消费
                if (next !== undefined) { out += next; i += 2; continue; }
            }
            if (c === inString) inString = null;
            i++;
            continue;
        }

        // 进入字符串
        if (c === '"' || c === "'" || c === '`') {
            inString = c;
            out += c;
            i++;
            continue;
        }

        // 行注释：要把 // 两个字符都消费掉，
        // 否则第二个 / 会在下一轮被当作普通字符输出，留下一个裸 '/'
        if (c === '/' && next === '/') {
            inLineComment = true;
            i += 2;
            continue;
        }

        // 块注释
        if (c === '/' && next === '*') {
            inBlockComment = true;
            i += 2;
            continue;
        }

        out += c;
        i++;
    }

    // 清理因剥离注释产生的连续空行
    return out.replace(/\n{3,}/g, '\n\n').trim();
}

function main() {
    if (!fs.existsSync(MAIN)) {
        console.error('找不到主脚本:', MAIN);
        process.exit(1);
    }
    if (!fs.existsSync(CONFIG)) {
        console.error('找不到配置文件:', CONFIG);
        process.exit(1);
    }

    const mainSrc = fs.readFileSync(MAIN, 'utf8');
    const configSrc = fs.readFileSync(CONFIG, 'utf8');

    // 提取 UserScript 头
    const headerMatch = mainSrc.match(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
    if (!headerMatch) {
        console.error('主脚本里找不到 ==UserScript== 头');
        process.exit(1);
    }
    // 注意：header 下面会被 .replace() 改写（插入 .install），长度随之变化。
    // 因此必须先用「原始匹配长度」把 body 切出来，否则偏移量会错位，
    // 把主脚本开头注释的 /* 切掉，导致整个文件语法错误。
    const body = mainSrc.slice(headerMatch.index + headerMatch[0].length);

    // 版本号加 -install 后缀，便于区分
    let header = headerMatch[0];
    header = header.replace(
        /(\/\/\s*@version\s+)(\S+)/,
        (m, p, v) => p + v + '.install'
    );

    // 把配置包进 IIFE，挂到 window.CX_CONFIG
    // 注意：必须在主脚本之前执行
    //
    // 【坑】配置源码自身带有 /* ... */ 头部注释。
    // 如果直接拼接，主脚本开头的 /* 注释块会紧跟在配置的 */ 之后，
    // 一旦缩进处理不当就会破坏注释边界，导致语法错误。
    // 解决：把配置源码里的块注释剥离掉，只保留代码，避免注释嵌套问题。
    const configCode = stripBlockComments(configSrc);

    const configBlock = `
/* ============================================================================
 * 内联配置（由 build.js 从 chaoxing-auto.config.js 自动生成）
 * ----------------------------------------------------------------------------
 * 要修改配置，请改 chaoxing-auto.config.js 然后重新运行 node build.js。
 * ========================================================================== */
(function () {
    'use strict';
${configCode.split('\n').map(l => (l.trim() ? '    ' + l : '')).join('\n')}
})();
`;

    // 主脚本正文与配置块之间保留一个空行，确保注释边界清晰
    const combined = header + '\n' + configBlock + '\n\n' + body;

    fs.writeFileSync(OUT, combined, 'utf8');

    const size = fs.statSync(OUT).size;
    console.log('构建完成');
    console.log('  输出:', OUT);
    console.log('  大小:', size.toLocaleString(), '字节');

    // 自检：确保生成的文件语法正确
    try {
        new Function(combined);
        console.log('  语法: 通过 ✓');
    } catch (e) {
        console.error('  语法: 失败 ✗', e.message);
        process.exit(1);
    }

    // 自检：@version 必须是合法版本号（不能有反斜杠之类的怪字符）
    // 【教训 v2.55.1】PowerShell 的 -replace 替换串里 `\.` 是字面反斜杠 →
    // header 变成 `2.54\.0` → ScriptCat 解析不了，更新直接失败。
    const verM = combined.match(/\/\/\s*@version\s+(\S+)/);
    if (!verM || !/^\d+(?:\.\d+){1,3}(?:\.install)?$/.test(verM[1])) {
        console.error('  错误: @version 不合法:', verM ? verM[1] : '(找不到)');
        process.exit(1);
    }
    console.log('  版本号:', verM[1], '✓');

    // 自检：确认配置块在主脚本之前
    const cfgIdx = combined.indexOf('window.CX_CONFIG');
    const mainIdx = combined.indexOf('const DEFAULT_CONFIG');
    if (cfgIdx === -1) {
        console.error('  错误: 配置块未找到');
        process.exit(1);
    }
    if (mainIdx !== -1 && cfgIdx > mainIdx) {
        console.error('  错误: 配置块在主脚本之后，加载顺序不对');
        process.exit(1);
    }
    console.log('  顺序: 配置在主脚本之前 ✓');
}

main();
