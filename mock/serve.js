/* ============================================================================
 * 本地安装服务器
 * ----------------------------------------------------------------------------
 * 作用：把 .user.js 文件通过 HTTP 暴露出来，让 ScriptCat 的安装页
 *       （通过 ?url= 参数）能抓取并安装。
 *
 * ScriptCat 的 install.html 会 fetch(url)，所以必须经由 HTTP，
 * 不能用 file:// 或本地路径直接安装。
 *
 * 用法：node mock/serve.js
 * ========================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = 8848;

// 只暴露这几个文件，避免把整个目录（可能含 Key 配置）暴露出去
const ALLOW = {
    '/chaoxing-auto.install.user.js': 'chaoxing-auto.install.user.js',
    '/chaoxing-auto.user.js': 'chaoxing-auto.user.js',
    '/install': 'mock/install.html',
    '/quiz-mock.html': 'mock/quiz-mock.html',
    '/video-mock.html': 'mock/video-mock.html',
};

const MIME = {
    '.js': 'application/javascript; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
};

/** 统一把文件发给客户端 */
function serveFile(res, relPath) {
    const full = path.join(ROOT, relPath);
    fs.readFile(full, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('读取失败: ' + err.message);
            return;
        }
        res.writeHead(200, {
            'Content-Type': MIME[path.extname(full)] || 'text/plain; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Access-Control-Allow-Origin': '*',
        });
        res.end(data);
    });
}

const server = http.createServer((req, res) => {
    // 去掉 query，只按路径匹配
    const urlPath = req.url.split('?')[0];

    // 首页：直接跳到安装页，避免每次都要找按钮
    if (urlPath === '/' || urlPath === '/index.html') {
        res.writeHead(302, { 'Location': '/install' });
        res.end();
        return;
    }

    const rel = ALLOW[urlPath];
    if (rel) {
        // 命中的白名单
    } else {
        // --------------------------------------------------------------
        // 版本回退：允许 /versions/xxx.install.user.js
        // 只放行 versions/ 下的 .js，且不允许路径穿越。
        // 这样想退回到旧版本时，直接访问对应 URL 装一次即可。
        // --------------------------------------------------------------
        const m = urlPath.match(/^\/versions\/([\w.\-]+)\.js$/);
        if (m && !urlPath.includes('..')) {
            serveFile(res, path.join('versions', m[1] + '.js'));
            return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
    }

    serveFile(res, rel);
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`[安装服务器] 已启动: http://127.0.0.1:${PORT}/`);
    console.log(`[安装服务器] 脚本直链: http://127.0.0.1:${PORT}/chaoxing-auto.user.js`);
    console.log('[安装服务器] 按 Ctrl+C 停止');
});

server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error(`[安装服务器] 端口 ${PORT} 已被占用，请先关闭占用程序`);
    } else {
        console.error('[安装服务器] 启动失败:', e.message);
    }
    process.exit(1);
});
