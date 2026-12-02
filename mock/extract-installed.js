/* ============================================================================
 * 从 ScriptCat 的 IndexedDB(LevelDB) 里提取「当前已安装的脚本全文」
 * ----------------------------------------------------------------------------
 * 用途：版本回退。构建产物是直接覆盖的，旧版本在磁盘上留不住，
 * 但 ScriptCat 自己存着【已安装的那一份】，可以按版本号提取出来。
 *
 * 已知：LevelDB 里字符串按 UTF-16LE 存，所以 ASCII 字符会变成 "X\0" 交替出现。
 * 这也是之前"版本号看起来像 2·.·2·5"的原因。
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

const DB = path.join(process.env.LOCALAPPDATA,
    'Microsoft', 'Edge', 'User Data', 'Default', 'IndexedDB',
    'chrome-extension_liilgpjgabokdklappibcjfablkpcekh_0.indexeddb.leveldb');

function readAll() {
    const parts = [];
    for (const f of fs.readdirSync(DB)) {
        if (!/\.(log|ldb)$/i.test(f)) continue;
        try {
            const buf = fs.readFileSync(path.join(DB, f));
            parts.push({ name: f, buf });
        } catch (e) { /* 被占用就跳过 */ }
    }
    return parts;
}

/** 把某段字节解成「可能是脚本」的文本 */
function decode(buf) {
    const out = [];
    // UTF-16LE：记录可能从奇数字节开始，两种对齐都要试
    out.push({ enc: 'utf16le+0', text: buf.toString('utf16le') });
    out.push({ enc: 'utf16le+1', text: buf.subarray(1).toString('utf16le') });
    // UTF-8 也试一下
    out.push({ enc: 'utf8', text: buf.toString('utf8') });
    return out;
}

const want = process.argv[2] || '';
const parts = readAll();
console.log(`读取了 ${parts.length} 个 LevelDB 文件`);

let best = null;

for (const p of parts) {
    for (const { enc, text } of decode(p.buf)) {
        const marker = '// ==UserScript==';
        if (!text.includes(marker)) continue;

        // 找出所有脚本起点
        let from = 0;
        while (true) {
            const start = text.indexOf(marker, from);
            if (start < 0) break;
            from = start + 1;

            // 版本号在头几行
            const head = text.slice(start, start + 600);
            const vm = head.match(/@version\s+([\w.]+)/);
            if (!vm) continue;
            const version = vm[1];
            if (want && !version.startsWith(want)) continue;

            // 找结尾：脚本末尾是 "})();"，之后会出现记录边界（大量 \u0000）
            let end = text.indexOf('})();', start);
            let lastEnd = -1;
            let scan = start;
            while (true) {
                const e = text.indexOf('})();', scan);
                if (e < 0) break;
                // 如果这之间出现了连续 NUL（记录边界），就停
                const seg = text.slice(scan, e);
                if (/[\u0000]{3,}/.test(seg)) break;
                lastEnd = e + 5;
                scan = e + 5;
                if (scan - start > 2_000_000) break;
            }
            if (lastEnd < 0) continue;

            const body = text.slice(start, lastEnd);
            // 基本合理性：必须含 @name 和 GM 相关
            if (!/@name/.test(body) || body.length < 5000) continue;

            if (!best || body.length > best.body.length) {
                best = { version, body, enc, file: p.name };
            }
        }
    }
}

if (!best) {
    console.log('✗ 没有提取到脚本全文');
    process.exit(2);
}

console.log(`✓ 提取成功`);
console.log(`   版本: ${best.version}`);
console.log(`   编码: ${best.enc}`);
console.log(`   来源: ${best.file}`);
console.log(`   长度: ${best.body.length} 字符`);

const outDir = path.join(__dirname, '..', 'versions');
fs.mkdirSync(outDir, { recursive: true });
const outName = `chaoxing-auto-${best.version.replace(/[^\w.]/g, '_')}.install.user.js`;
const outPath = path.join(outDir, outName);
fs.writeFileSync(outPath, best.body, 'utf8');
console.log(`   已保存: versions\\${outName}`);

// 简单校验：能被解析成 JS
try {
    new Function(best.body);
    console.log('   语法校验: 通过 ✓');
} catch (e) {
    console.log('   语法校验: ✗ ' + e.message + '（可能是截断，仅供对照）');
}
