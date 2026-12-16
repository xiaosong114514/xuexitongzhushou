/* ============================================================================
 * 测试运行器
 * ----------------------------------------------------------------------------
 * 一次跑完所有验证套件并汇总。
 * 每个套件在独立子进程里运行，避免被测脚本的定时器影响其他套件。
 *
 * 用法：node mock/run-all.js
 * ========================================================================== */

const { spawnSync } = require('child_process');
const path = require('path');

const SUITES = [
    ['verify.js', '核心逻辑（选择器 / 解析 / 答案映射）'],
    ['verify-install.js', '构建产物（加载顺序 / 模块 / 面板）'],
    ['verify-heuristic.js', '启发式探测（类名全部改版的情况）'],
    ['verify-api.js', 'DeepSeek 请求参数（思考模式 / 重试 / 降级）'],
    ['verify-click.js', '点击行为（单击语义 / 不可双击）'],
    ['verify-video.js', '视频处理（暂停恢复速度 / 倍速 / 翻页）'],
    ['verify-nav.js', '翻页与编排（不误翻页 / 守卫 / 弹窗处理）'],
    ['verify-stop.js', '停止与弹题（跨帧停止 / 弹题不被作答）'],
    ['verify-speed.js', '速度控制（播放倍速 / 动作节奏 / 持久化）'],
    ['verify-fixes.js', '行为调整（无自动提交 / 不自动翻页 / 子帧委托）'],
    ['verify-multiselect.js', '多选题幂等填答（选上又取消的回归）'],
    ['verify-model.js', '模型与思考模式（V4 Pro / reasoning_effort / 预算）'],
    ['verify-exam.js', '考试页分页（逐屏作答 / 下一题 / 不交卷）'],
    ['verify-round2.js', '本轮改动（全自动切换 / 极速 / 取消假思考 / 多任务点）'],
    ['verify-submit.js', '提交测验（确认弹窗 / 不误点取消 / 防重复）'],
    ['verify-multitask.js', '多任务点先切 + 点后才弹的未完成弹窗'],
    ['verify-auto.js', '跨帧确认弹窗 / 自动提交开关 / 持续轮询'],
    ['verify-panel.js', '面板隐藏持久化 / 热键唤回 / 逃生口'],
    ['verify-prompt.js', '无状态调用 / 防幻觉提示词 / 答案自检'],
    ['verify-fill.js', '填空题（一框多空/数量不匹配） + 延迟缩短'],
    ['verify-videojump.js', '视频进度回退（恢复限流 / 不再无限拉锯）'],
    ['verify-wrongvideo.js', '抓错播放器元素（本帧遮蔽 / 跨帧收集 / 打分）'],
    ['verify-focusloop.js', 'focus 循环刷屏 / _forceResync 节流'],
    ['verify-resubmit.js', '提交后弹层守卫 / 跨刷新不重复作答'],
    ['verify-doubleclick.js', '勾选两次反而没选上（重复点击 / verify 禁重试）'],
    ['verify-multivideo.js', '一页多视频（先切下一个，全部播完才翻页）'],
    ['verify-resultpage.js', '交卷后卡住（结果页识别 + 视频监控自停）'],
    ['verify-clickplay.js', '需要手动点才播放（替用户点播放控件）'],
    ['verify-bgplay.js', '后台不硬顶 / 点停自动救回 / 换元素重新接管'],
    ['verify-videoqueue.js', '多视频顺序播放（黏住当前 / 只前进 / 防横跳）'],
    ['verify-multiquiz.js', '一页多题切分 / 二次复核（协作者版能力）'],
    ['verify-framesplit.js', '多视频横跳 / 抢进度（一播放器一管理者）'],
    ['verify-queue.js', '视频队列（跨帧排队 / 进度 / 同时只播一个）'],
    ['verify-tpcheck.js', '任务点完成状态辅助校验'],
    ['verify-noplayer.js', '非播放器帧安静退出（字幕桥接等）'],
    ['verify-popup.js', '视频弹题处理（跨帧查找 + 隐藏弹层继续播）'],
    ['verify-autosubmit.js', '自动提交开关（默认关 / 面板按钮 / 提交流程）'],
    ['verify-nexttab.js', '自动下一节（高亮识别 / 可见视频推断 / 防抖）'],
];

let totalPass = 0;
let totalFail = 0;
const results = [];

console.log('学习通助手 · 全部验证\n' + '='.repeat(62));

for (const [file, desc] of SUITES) {
    const full = path.join(__dirname, file);
    const r = spawnSync(process.execPath, [full], {
        encoding: 'utf8',
        timeout: 120000,
    });

    const out = (r.stdout || '') + (r.stderr || '');
    const pm = out.match(/通过:\s*(\d+)/);
    const fm = out.match(/失败:\s*(\d+)/);
    const p = pm ? parseInt(pm[1], 10) : 0;
    const f = fm ? parseInt(fm[1], 10) : (r.status === 0 ? 0 : 1);

    totalPass += p;
    totalFail += f;

    const ok = (f === 0 && r.status === 0);
    results.push({ file, desc, p, f, ok });

    console.log(`\n${ok ? '✓' : '✗'} ${file}`);
    console.log(`   ${desc}`);
    console.log(`   通过 ${p} / 失败 ${f}`);

    if (!ok) {
        // 失败时把关键行打出来，便于定位
        const lines = out.split('\n')
            .filter(l => /✗|Error|TypeError|失败/.test(l))
            .slice(0, 12);
        lines.forEach(l => console.log('     ' + l.trim()));
    }
}

console.log('\n' + '='.repeat(62));
console.log('汇总：');
results.forEach(r => {
    console.log(`  ${r.ok ? '✓' : '✗'} ${r.file.padEnd(22)} 通过 ${String(r.p).padStart(3)} / 失败 ${r.f}`);
});
console.log(`\n  合计：通过 ${totalPass} / 失败 ${totalFail}`);

if (totalFail > 0) {
    console.log('\n有失败项 ✗');
    process.exit(1);
} else {
    console.log('\n全部通过 ✓');
    process.exit(0);
}
