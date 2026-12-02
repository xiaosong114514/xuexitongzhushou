/* ============================================================================
 * 版本归档：把当前构建复制到 versions/ 下，按版本号命名
 * ----------------------------------------------------------------------------
 * 为什么需要：构建产物是【直接覆盖】的，旧版本在磁盘上留不住。
 * 之前没法回退就是因为这个。
 *
 * 用法：
 *   node save-version.js          # 归档当前构建
 *   node save-version.js --list   # 列出已有版本
 *
 * 构建后会自动调用（见 build.js 末尾的提示），也可以手动跑。
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const VER_DIR = path.join(ROOT, 'versions');

function currentVersion() {
    const p = path.join(ROOT, 'chaoxing-auto.install.user.js');
    const head = fs.readFileSync(p, 'utf8').slice(0, 800);
    const m = head.match(/@version\s+([\w.]+)/);
    return m ? m[1] : null;
}

function list() {
    if (!fs.existsSync(VER_DIR)) {
        console.log('（还没有归档任何版本）');
        return;
    }
    const files = fs.readdirSync(VER_DIR)
        .filter(f => f.endsWith('.install.user.js'))
        .sort();
    if (!files.length) { console.log('（还没有归档任何版本）'); return; }
    console.log('已归档版本：');
    for (const f of files) {
        const st = fs.statSync(path.join(VER_DIR, f));
        console.log(`  ${f}  ${(st.size / 1024).toFixed(0)} KB  ${st.mtime.toISOString().slice(0, 16)}`);
    }
}

function save() {
    const ver = currentVersion();
    if (!ver) {
        console.error('✗ 读不到当前版本号');
        process.exit(1);
    }
    fs.mkdirSync(VER_DIR, { recursive: true });

    // 去掉末尾的 .install，避免文件名变成 xxx.install.install.user.js
    const tag = ver.replace(/\.install$/, '').replace(/[^\w.]/g, '_');
    const items = [
        ['chaoxing-auto.install.user.js', `chaoxing-auto-${tag}.install.user.js`],
        ['chaoxing-auto.user.js', `chaoxing-auto-${tag}.user.js`],
        ['chaoxing-auto.config.js', `chaoxing-auto-${tag}.config.js`],
    ];

    let saved = 0;
    for (const [src, dst] of items) {
        const s = path.join(ROOT, src);
        if (!fs.existsSync(s)) continue;
        fs.copyFileSync(s, path.join(VER_DIR, dst));
        saved++;
    }
    console.log(`✓ 已归档 ${ver}（${saved} 个文件）→ versions\\`);
    console.log(`  回退：用 versions\\chaoxing-auto-${tag}.install.user.js 覆盖安装即可`);
}

const arg = process.argv[2];
if (arg === '--list' || arg === '-l') list();
else save();
