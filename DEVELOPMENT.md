# 开发文档

这份文档面向**改代码的人**：构建、测试、模块分工、协作流程。
只想用脚本的话，看 [README.md](README.md) 就够了。

| 文件 | 说明 |
|---|---|
| [README.md](README.md) | 安装 / 使用 / 配置 / 常见问题 |
| [CHANGELOG.md](CHANGELOG.md) | 38 条踩坑与修复记录（现象·根因·修法） |
| **DEVELOPMENT.md** | 本文：构建、测试、技术细节、协作 |

---

## 关于「单文件版」和「双文件版」

这是安装过程中发现的一个实际问题，值得说明：

**ScriptCat / Tampermonkey 只能安装 `==UserScript==` 格式的文件。**
原来的 `chaoxing-auto.config.js` 是普通 JS 文件，装不进脚本管理器。
更麻烦的是即使想办法塞进去，也无法保证它在主脚本**之前**加载 ——
而配置必须在主脚本读取 `window.CX_CONFIG` 时就已经存在。

所以增加了 `build.js`，把配置**内联**进主脚本，产出单文件：

| 文件 | 用途 |
|---|---|
| `chaoxing-auto.install.user.js` | **实际安装用这个**（配置已内联） |
| `chaoxing-auto.user.js` | 主程序源码（改逻辑时改这个） |
| `chaoxing-auto.config.js` | 配置源码（改配置时改这个） |
| `build.js` | 把上面两个合成单文件 |

**改配置的正确流程**：改 `chaoxing-auto.config.js` → 跑 `node build.js` → 重新安装。

> 直接改 `chaoxing-auto.install.user.js` 也能生效，但下次构建会被覆盖。

---

## 文件说明

仓库里只有 **45 个文件**，分成四类：脚本本体、构建、测试、文档。

### 脚本本体与构建

| 文件 | 作用 |
|---|---|
| `chaoxing-auto.user.js` | 主程序源码（**改功能改这里**） |
| `chaoxing-auto.config.js` | 配置源码（**改版适配、调参改这里**） |
| `chaoxing-auto.install.user.js` | 安装用的单文件版，**构建产物，不进仓库** |
| `build.js` | 把配置内联进主脚本，生成上面那个单文件 |
| `save-version.js` | 版本归档到 `versions/`（有 git 后只是兜底，可选） |

### 测试（`mock/` 下 31 个套件）

| 文件 | 作用 |
|---|---|
| `mock/run-all.js` | **跑全部套件**，是这个目录的入口 |
| `mock/verify-*.js` | 31 个套件，覆盖视频 / 答题 / 翻页 / 提交 / 文档产物等 |
| `mock/serve.js` | 本地安装服务器（端口 8848） |
| `mock/install.html` | 安装服务器首页 |
| `mock/quiz-mock.html` / `mock/video-mock.html` | 模拟测验页 / 视频页，手工调试用 |

### 文档

| 文件 | 读者 |
|---|---|
| `README.md` | 使用者 |
| `DEVELOPMENT.md` | 改代码的人（本文） |
| `CHANGELOG.md` | 想查"这个怪现象为什么会被修"的人 |

### 跑验证

```bash
node mock/run-all.js          # 全部 31 个套件（推荐）
node mock/verify-install.js   # 只验构建产物
```

`verify-install.js` 会在模拟浏览器环境里**真正执行**构建产物，
确认配置被正确读到、所有模块都定义成功、面板能正常构建。
改了主程序或构建脚本后务必跑一次。

---

## 测试

```bash
node mock/run-all.js
```

一次跑完 30 个套件，共 **884 项检查**：

| 套件 | 覆盖 |
|---|---|
| `verify.js` | 选择器命中、题型识别、答案映射、选项三级降级、正确率策略 |
| `verify-install.js` | 构建产物加载顺序、模块完整性、面板构建 |
| `verify-heuristic.js` | 类名全部改版时靠结构特征找题目 |
| `verify-api.js` | 请求参数（thinking）、空内容重试、JSON→纯文本降级 |
| `verify-click.js` | 单击语义（不可双击）、view 参数兼容 |
| `verify-video.js` | 暂停恢复速度、嵌套帧找播放器、跨帧翻页、倍速、守卫 |
| `verify-nav.js` | 视频不误翻页、并发/冷却守卫、未完成弹窗处理 |
| `verify-stop.js` | 跨帧停止、**停止要真的停**、长等待可中断 |
| `verify-speed.js` | 倍速设置、节奏缩放、技术参数不受影响、外部插件接管、持久化 |
| `verify-fixes.js` | 走神时长、无自动提交、不自动翻页、子帧委托 |
| `verify-multiselect.js` | 多选题幂等填答（选上又取消的回归） |
| `verify-model.js` | 模型切换、思考档位、reasoning_effort、token 预算 |
| `verify-exam.js` | 考试页分页（逐屏作答 / 下一题 / 不交卷） |
| `verify-round2.js` | 全自动切换 / 极速档 / 取消假思考 / 章节多任务点 |
| `verify-submit.js` | 提交测验（确认弹窗 / 不误点取消 / **假成功检测** / 防重复） |
| `verify-multitask.js` | 多任务点先切 / 点后才弹的未完成弹窗 |
| `verify-auto.js` | 跨帧确认弹窗 / 自动提交开关 / 持续轮询 |
| `verify-panel.js` | 面板隐藏持久化 / 热键唤回 / 逃生口 |
| `verify-prompt.js` | 无状态调用 / 大学课程提示词 / 答案自检 |
| `verify-fill.js` | 填空题（一框多空 / 数量不匹配）+ 延迟缩短 |
| `verify-videojump.js` | 视频进度回退（恢复限流 / 不再无限拉锯） |
| `verify-wrongvideo.js` | 抓错播放器元素（本帧遮蔽 / 跨帧收集 / 打分） |
| `verify-focusloop.js` | focus 循环刷屏 / _forceResync 节流 |
| `verify-resubmit.js` | 提交后弹层守卫 / 跨刷新不重复作答 |
| `verify-doubleclick.js` | 勾选两次反而没选上（重复点击 / verify 禁重试） |
| `verify-multivideo.js` | 一页多视频（先切下一个，全部播完才翻页） |
| `verify-resultpage.js` | 交卷后卡住（结果页识别 + 视频监控自停） |
| `verify-clickplay.js` | 需要手动点才播放（替用户点播放控件） |
| `verify-bgplay.js` | 后台不硬顶 / 点停自动救回 / 换元素重新接管 |
| `verify-videoqueue.js` | 多视频顺序播放（黏住当前 / 只前进 / 防横跳） |

上面那些坑都有对应的回归测试锁住。

---

## 技术说明

### 关于「不直接跳到视频结尾」

学习通视频任务点的记账方式：

1. 播放器每隔一段时间向后端发心跳
2. 后端累计观看时长
3. 达到视频总时长才算完成

所以绕过播放直接设 `currentTime = duration` **不会记账**，
而且「瞬间看完 40 分钟视频」是典型的作弊特征。

脚本采用的是：正常播放 → 监控是否被暂停/弹窗打断 → 自动恢复 → 播完翻页。
这是唯一稳妥的方式，代价是**真的需要花时间**。

### 关于选择器的容错设计

`pick()` 支持数组形式的选择器：

```js
player: ['#video_html5_api', 'video#videoHtml5', 'video']
```

从上往下依次尝试。这让脚本能同时兼容多个版本的学习通，
也让改版修复变成「加一个选择器」而不是「改代码逻辑」。

### 关于正确率上限

`wrongRate: 0.08` 的实现方式：以 8% 概率把某道题**故意改错**。

- 单选题：换成另一个选项
- 多选题：去掉一个正确项 + 加一个错误项
- 判断题：取反

如果某题没有其他选项可选（比如只有 A 一个选项），会安全回退保持原答案，不会崩。

---

## 协作开发（Git）

### 仓库

```
https://github.com/xiaosong114514/xuexitongzhushou   （私有）
```

| 项 | 值 |
|---|---|
| 分支 | `main`（唯一长期分支） |
| 协作者 | `ruil114514` |
| 标签 | `v2.42.0` |
| 跟踪文件 | 48 个 |

### 接力开发（不用分支）

**约定：一次只有一个人在改，改完立刻推，交接写在 [HANDOFF.md](HANDOFF.md)。**

不开 feature 分支、不写 PR —— 两个人轮着来，谁拿到"接力棒"谁改，
改完推上去、在 HANDOFF.md 写清下一步，再交给对方。

**开工（拿到接力棒）**

```bash
git pull --rebase          # 必须！先和远端对齐
node mock/run-all.js       # 确认基线是绿的再动手
```

**收工（交出接力棒）**

```bash
node build.js              # 构建
node mock/run-all.js       # 31 个套件 909 项，必须全绿
git add -A && git commit   # 提交（信息按下面的规范写）
git push                   # 立刻推，别攒着
```

然后在 `HANDOFF.md` 里更新三件事：**我改了什么 / 下一步做什么 / 有没有坑**。

**三条铁律**

| 铁律 | 原因 |
|---|---|
| **不许强推**（`push -f`） | 会把对方的历史弄断，他推不上去（已经踩过一次） |
| **改完立刻推** | 攒着不推，对方 pull 不到，接力就断了 |
| **动手前先 pull** | 否则你一推就是 `non-fast-forward` |

> 万一还是撞了（两人同时改）：
> `git pull --rebase` → 解冲突 → `git rebase --continue` → 再推。
> **解不了别强推**，先把冲突文件发给对方。

发版流程（**构建产物必须一起提交**，否则自动更新拿不到新版）：

```bash
# 1. 改 chaoxing-auto.user.js 头里的 @version（如 2.44.0）
# 2. 构建（会把配置内联进 chaoxing-auto.install.user.js）
node build.js
# 3. 提交（源码 + 构建产物一起）
git add -A
git commit -m "feat(video): 一句话说明（v2.44.0）"
git tag -a v2.44.0 -m "v2.44.0 一句话说明"
git push && git push --tags
```

### 自动更新

仓库是公开的，脚本头里写了：

```
@updateURL    https://raw.githubusercontent.com/xiaosong114514/xuexitongzhushou/main/chaoxing-auto.install.user.js
@downloadURL  同上
```

**ScriptCat 会拿这个地址比对 @version**，发现更高就提示更新（ScriptCat 设置里要开「自动更新」）。

> 注意：raw.githubusercontent.com 有 `max-age=300` 的缓存，发版后**最迟约 5 分钟**
> 才会在更新源上看到新版本 —— 不要反复刷新（会延长缓存时间）。
> 想立刻确认，可以用 GitHub API 读文件（CLI：`gh api ...`）或看 commit。

### 仓库权限

仓库已**公开**（只看不写），推送权限只给协作者：

| 谁能做 | 说明 |
|---|---|
| 任何人 | clone / fork / 提 PR / 看代码 |
| **协作者**（xiaosong114514、ruil114514） | 直接 push 到 `main` |
| 谁都不行 | 强制推送、删除 `main`（分支保护，已通过 API 设置） |

> 仓库里没有密钥（`apiKey: ''`），公开不用担心。

### 提交信息规范

统一用 **`类型(范围): 中文简述`**，一行说清"改了什么"，需要时再空一行写细节。

| 类型 | 用途 | 例子 |
|---|---|---|
| `feat` | 新功能 | `feat(quiz): 一页多题按题号切分` |
| `fix` | 修 bug | `fix(video): 多视频之间不再来回横跳` |
| `perf` | 性能/速度 | `perf(ui): 选选项延迟从 400ms 降到 120ms` |
| `docs` | 只改文档 | `docs: README 拆成用户/开发/踩坑三份` |
| `test` | 只改测试 | `test(video): 补多视频顺序播放用例` |
| `chore` | 构建/杂项 | `chore: 统一换行为 LF` |
| `refactor` | 重构不改行为 | `refactor(api): 抽出 EffectiveMaxTokens` |

**范围**常用：`quiz`（答题）/ `video`（视频）/ `nav`（翻页）/ `ui`（面板）/ `api`（DeepSeek）/ `install`（安装）。

**写好一条提交信息的标准**：只看这一行就知道**哪个模块**、**改了什么行为**，
不需要点进去看 diff。反面例子：`update`、`修改`、`fix bug`、`优化一下`。

多行示例：

```
fix(video): 一页多个视频时不再来回横跳

平台自动切换播放视频时，脚本原先"谁在播就盯谁"，
导致在两个视频之间反复跳转，多次后被判操作异常。

改为按文档顺序排队：认准一个死盯到播完，只向后推进，永不回头；
并加切换节流（4 秒）与本页上限（8 次）。
```

### 只跟踪项目文件

工作区根目录还有 150+ 个无关文件，所以 `.gitignore` 是
**默认忽略一切、只放行项目文件**：

| 跟踪 | 不跟踪 |
|---|---|
| `chaoxing-auto.user.js`（源码） | `chaoxing-auto.install.user.js`（构建产物） |
| `chaoxing-auto.config.js`（配置） | `versions/`（构建归档） |
| `build.js` / `save-version.js` | `mock/*.png`（测试截图） |
| `mock/*.js` + `mock/*.html` | 根目录其他杂物 |
| `README.md` / `DEVELOPMENT.md` / `CHANGELOG.md` | |

> 根目录的 `.js` 一律纳入（`!/*.js`），新增**子目录**时需要在 `.gitignore` 里加一行放行。

> **安全**：配置里 `apiKey: ''`，API Key 只存在浏览器本地（GM 存储），
> 仓库里没有任何密钥。

### 别往仓库里传二进制文件

**图片、GIF、录屏、压缩包一律不要提交**，哪怕只是"临时放一下"。

踩过一次：协作者在 GitHub 网页上直接拖了个 6 MB 的 GIF 进来，
提交信息是 `Add files via upload`，仓库体积瞬间从 400 KB 涨到 6 MB+
（二进制进了历史就删不掉了，除非改写历史）。

- 截图、录屏请放**本地**，或用 issue / PR 描述里的图片上传
- **已知问题**：`.gitignore` 管不住**网页上传**（GitHub 不收 .gitignore 约束）——
  在网页上点 `Add file` 时请自己看清楚再传
- 已经误传的：告诉维护者，用 `git rm` 提交删除，必要时改写历史

### 回退与排错

```bash
git log --oneline            # 看历史
git show <commit> --stat     # 某次改了什么
git checkout v2.39.3         # 临时回到某个版本（只读）
git revert <commit>          # 撤销某次提交（保留历史，推荐）
git reset --hard <commit>    # 丢弃之后的所有提交（谨慎，需强推）
```

本机还留了一份 `versions/` 归档和 `versions/history-before-squash.bundle`，
git 出问题时可以兜底恢复。

### 历史整理说明

仓库最初的 7 个提交（初始化 → 合并协作者版 → 文档拆分）在 v2.39.3 时
**压缩成了一个提交**，让历史从第一天起就清晰：

```
494a392  学习通自动化助手 v2.39.3
```

> 如果你在压缩之前已经 clone 过，请重新 clone，或执行
> `git fetch origin && git reset --hard origin/main`。
> 之后的开发请**每个改动一个提交**，不要再攒成大块。
