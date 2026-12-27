/* ============================================================================
 * 学习通自动化 · 配置文件
 * ----------------------------------------------------------------------------
 * 这是整个程序唯一需要你手动维护的文件。
 *
 * 学习通改版非常频繁（平均几周一次），所以「选择器」全部集中在这里，
 * 而不是散落在代码里。页面改版导致某个功能失效时，你只需要改这个文件，
 * 不需要碰主程序的任何一行逻辑。
 *
 * 每个选择器都支持「数组」写法：从上到下依次尝试，用第一个能找到元素的。
 * 这是为了同时兼容学习通的新版 / 老版 / 手机端页面结构。
 * ========================================================================== */

window.CX_CONFIG = {

    /* ======================================================================
     * 一、DeepSeek API
     * ==================================================================== */
    api: {
        // 直连模式（你选择的方案）
        baseUrl: 'https://api.deepseek.com',
        model: 'deepseek-flash',

        // ------------------------------------------------------------------
        // 可切换的模型（面板上会显示成按钮，随时切换、自动记住）
        //
        // 官方模型页：https://api-docs.deepseek.com/quick_start/pricing
        //
        //   deepseek-flash    → DeepSeek-V4.1-Flash
        //   deepseek-v4-pro   → DeepSeek-V4-Pro-0813（更准，但贵约 4 倍）
        //
        // 注意：v4-pro 【不支持视觉】（Vision），不过答题用不到图片，无影响。
        // ------------------------------------------------------------------
        models: [
            {
                id: 'deepseek-flash',
                label: 'Flash',
                desc: '快、便宜。适合大部分记忆/理解类题目',
            },
            {
                id: 'deepseek-v4-pro',
                label: 'V4 Pro',
                desc: '更准，适合计算/推理类难题。价格约为 Flash 的 4 倍',
            },
        ],

        // API Key 填在这里，或者运行后在悬浮面板的「设置」里填。
        // 【安全提示】直连模式下 Key 会以混淆形式存在浏览器存储里。
        // 混淆不是加密，同浏览器内的其他脚本仍可能读到。
        // 建议：专门申请一个 Key 只用于此脚本，并在 platform.deepseek.com
        // 设置消费限额，避免泄露后被刷爆。
        apiKey: '',

        temperature: 0.1,      // 答题要稳定，温度调低（注意：思考模式下该参数会被忽略）

        // ------------------------------------------------------------------
        // max_tokens 上限。
        //
        // 官方文档（/api/create-chat-completion）明确写着：
        //   取值必须在 1 ~ 384K(393216) 之间；
        //   不传时服务端默认 —— 非思考 8K / 思考 64K / 思考+max 档 128K。
        //
        // 可选值：
        //   'max'          → 393216（官方允许的最大值）
        //   null / 'auto'  → 不传该参数，由服务端决定
        //   数字            → 指定值（超过 393216 会自动截到上限）
        //
        // 【重要】max_tokens 只是"最多能生成多少"的上限，
        // 计费按【实际生成】的 token 数算，所以设大不会多花钱。
        // 之前设 4000 导致开思考时推理把预算吃光、content 返回空，
        // 现在直接给到官方上限。
        // ------------------------------------------------------------------
        maxTokens: 'max',

        // ------------------------------------------------------------------
        // 思考模式（对准确率影响最大的一项）
        //
        // 官方文档：https://api-docs.deepseek.com/guides/thinking_mode
        //
        //   'off'  关闭思考 —— 最快最省，但难题容易答错
        //   'low'  轻度思考
        //   'high' 深度思考（官方默认档，日常推荐）
        //   'max'  最大推理强度 —— 最准，但最慢最贵
        //
        // 【为什么默认 off】
        // 思考过程会消耗大量 max_tokens。早期实测开思考 + maxTokens=4000 时，
        // 推理把预算吃光，content 返回空字符串，表现为「模型没返回答案」。
        // 现在 maxTokens 默认就是官方上限，不会再出现这个问题。
        //
        // 答错率高的话，建议先调这里（改成 'high'）再考虑换模型。
        // ------------------------------------------------------------------
        thinking: 'off',

        // 开思考、但 maxTokens 又被显式设成较小数值时的安全下限，
        // 避免推理把预算吃光导致空回复。
        thinkingMaxTokens: 16000,

        timeoutMs: 60000,

        // 同时进行的 API 请求数上限。太高容易被 DeepSeek 限流（429）
        concurrency: 2,

        // 单题最多重试次数（含首次）
        maxRetries: 3,
    },

    /* ======================================================================
     * 二、全局行为开关
     * ==================================================================== */
    behavior: {
        // 【总开关】关掉后脚本只会观察和记录，不做任何自动化动作
        enabled: true,

        // 是否自动做视频任务点
        autoVideo: true,

        // 是否自动做章节测验 / 作业
        autoQuiz: true,

        // 是否自动跳到下一节
        autoNext: true,

        // 【重要】测验页题目最长等待秒数。
        // 学习通测验页是异步渲染的，题目不一定立刻出现在 DOM 里。
        // 实测：ananas/modules/work 页面加载完时题目还没插入。
        // 设太小会导致「识别不到题目」。
        quizLoadTimeoutSec: 45,

        // 【关于视频中途弹出的题目】
        // 学习通视频里弹出的题目，脚本【不自动作答】——
        // 实测不答也能继续播放，而弹题的结构很不稳定
        // （题干和选项常常同为 div，容易造成选项标签错位），
        // 自动答反而容易出错、还可能影响成绩。
        //
        // 章节测验 / 作业的自动答题【不受影响】。

        // 【自动提交已移除】
        //
        // 脚本只负责把答案填好，之后【停下】：
        //   · 不点「提交」
        //   · 不点「下一节」
        // 由你自己检查、提交、翻页。
        //
        // 原因：
        //   1. 提交不可逆，交了就改不了；
        //   2. 学习通的「确认提交?」二次弹窗，按钮文字是「提交」
        //      而不是「确定」，自动化在这里容易卡死；
        //   3. AI 偶尔会答错，人工过一眼更稳妥。
        //
        // 视频不受影响：视频播完后仍会自动翻到下一节。
    },

    /* ======================================================================
     * 二点五、速度控制（面板上可实时切换）
     * ==================================================================== */
    speed: {
        // 动作节奏档位 → 延迟缩放系数。
        // 只缩放「节奏类」参数（动作间隔 / 每题思考时间 / 章节间停顿 / 走神时长），
        // 技术类参数（轮询间隔、超时时间、恢复延迟）不受影响，
        // 否则会破坏功能而不是单纯变快慢。
        pacing: {
            turbo: 0.06,    // 极速：几乎不留间隔
            fast: 0.5,      // 快：延迟减半
            normal: 1.0,    // 中：按配置原值
            slow: 1.8,      // 慢：延迟放大约一倍（更像真人）
        },

        // 面板上显示的倍速按钮
        ratePresets: [1, 1.25, 1.5, 2, 3, 4],

        // 倍速上限，防止手滑设成明显异常的值
        maxRate: 8,

        // 【是否把倍速交给外部插件（如 Global Speed）】
        //
        // 浏览器扩展之间是隔离的，脚本【无法调用】另一个扩展的接口。
        // 但如果两边都在写 playbackRate，就会互相拉锯 ——
        // 插件设成 2x，脚本 1 秒后又改回配置里的值。
        //
        // 所以这里二选一：
        //   false（默认）→ 脚本自己管倍速，用面板上的按钮调
        //   true         → 脚本完全不碰 playbackRate，交给外部插件
        //
        // 设为 true 后，请自行在扩展里给学习通配好倍速规则，例如：
        //   Global Speed → 设置 → URL 规则 → 添加
        //   网址匹配：*://*.chaoxing.com/*    速度：2
        //
        // 面板上也有同名开关，改这里只是设默认值。
        externalController: false,
    },

    /* ======================================================================
     * 三、拟人化参数
     * ----------------------------------------------------------------------
     * 这些参数的目的不是「骗过检测」，而是让操作节奏接近真人，
     * 降低被风控判定为脚本的概率。
     *
     * 说明：学习通对答题有行为检测（提交间隔、鼠标轨迹、答题速度、
     * 切屏次数）。秒切秒答 + 100% 正确率是最典型的风控特征，
     * 后果可能是成绩作废或账号封禁，比手动刷课严重得多。
     * 所以：宁可慢，不要快。
     * ==================================================================== */
    human: {
        // 鼠标移动轨迹模拟
        mouseMove: true,

        // 每个动作之间等待的随机毫秒区间 [最小, 最大]
        actionGapMs: [800, 2400],

        // 每道题「思考」的时间区间（毫秒）。
        // 真题阅读需要时间，秒答非常可疑。建议不低于 3 秒。
        perQuestionMs: [3500, 9000],

        // 切换章节之间的停顿（毫秒）。
        // 【实测反馈】原来的 [4000, 11000] 点「下一页」等太久，已缩短。
        betweenSectionMs: [1200, 3000],

        // ------------------------------------------------------------------
        // 下面这些以前是硬编码的，所以调「快/极速」也快不起来。
        // 现在全部走配置，并且会跟着「动作节奏」一起按比例缩放。
        // ------------------------------------------------------------------

        // 点完一个选项后的停顿 —— 选选项的总耗时主要花在这里
        optionClickMs: [120, 400],

        // 填完一个空之后的停顿
        blankGapMs: [200, 600],

        // 点击前的稳定等待
        clickSettleMs: [80, 240],

        // 鼠标轨迹每步间隔、按下到抬起的间隔
        mouseStepMs: [25, 70],
        clickHoldMs: [40, 120],

        // 输入框聚焦后的等待、每打一个字的间隔
        focusMs: [80, 200],
        typingMs: [25, 80],

        // 翻页 / 切任务点后等新页面加载
        pageLoadMs: [1200, 2200],

        // 填空题只有一个输入框、但答案有多个时，用来连接的符号
        blankJoin: '；',

        // 【正确率上限】强制随机答错的比例。
        // 【v2.50】用户要求：平时也不要故意答错 —— AI 的答案本来就会出错。
        // 所以这里保持 0；而且脚本里已经删掉「故意答错」的调用，改到多少都不生效。
        wrongRate: 0,

        // 答题中途随机「走神」暂停的概率与时长。
        // 【实测反馈】原来的 [20000, 90000]（最长 90 秒）太长了，
        // 一道题卡一分半，整体体感很差。现在的区间是 [4, 12] 秒，
        // 既保留了"不是每道题都秒答"的自然感，又不会让人等得难受。
        // 想更保守可以调回 [8000, 25000]，但别用 90 秒。
        idleChance: 0.12,
        idleMs: [4000, 12000],

        // 视频倍速。学习通对倍速有自己的检测，
        // 建议不超过 2，部分课程会记录非 1 倍速行为。
        playbackRate: 1.5,

        // ---- 视频恢复相关 ----
        // 是否自动恢复被暂停的视频。
        // 注意：开启后你手动暂停也会被自动恢复，这是自动化工具的预期行为。
        // 想手动控制时，点面板的「■ 停止」即可。
        autoResumeVideo: true,

        // 检测到暂停后，多久才恢复播放（毫秒）。
        // 太小会和学习通的暂停逻辑打架（它刚暂停你立刻播，可能反复触发），
        // 太小也可能触发风控。300~800 比较自然。
        resumeDelayMs: 400,

        // 状态轮询间隔（毫秒）。事件监听已经是实时的，
        // 这个轮询只是兜底（应对事件没触发的情况）。1 秒足够。
        monitorIntervalMs: 1000,

        // 恢复播放的尝试上限（连续失败时放弃，避免死循环刷日志）
        maxResumeAttempts: 8,

        // 恢复播放的限流：过去 resumeWindowSec 秒内最多恢复多少次。
        // 超过就认定是学习通在反复暂停（页面不可见时常见）——
        // 这时如果继续硬顶，会和平台拉锯，导致视频【进度来回跳】。
        resumeWindowSec: 60,
        maxResumePerMinute: 12,

        // 播放事件之后要【连续播多久】才认为恢复正常并清零恢复计数。
        // 设太小（比如 0）会让恢复上限失效，变成无限拉锯。
        playingResetMs: 15000,

        // v2.37 一页多视频：本页最多自动切换几次、两次之间至少隔多久。
        // 反复在多个视频间来回跳会被平台判【操作异常】，所以有上限。
        maxVideoSwitches: 8,
        minSwitchGapMs: 4000,

        // 强制重同步（切回前台等）的最小间隔，防止被 focus 事件拖成循环
        resyncMinGapMs: 3000,

        // 单次运行的最长时长（分钟），到时自动停止。
        // 防止挂机一整夜产生异常数据。
        maxRunMinutes: 90,

        // 【v2.57】播放时静音（默认开）
        mutePlayback: true,

        // 【自动提交】true = 章节测验填完自动提交（面板上有开关）。
        // false（默认）= 填完停下，等你手动点「提交测验」。
        autoSubmit: false,

        // 点面板「提交测验」后的等待秒数（反悔窗口，期间可点停止取消）。
        submitDelaySec: 3,

        // 【v2.48】提交前答案校验：有题没填上就不提交（防止交白卷）。
        submitRequireAllAnswered: true,

        // 【v2.49】高正确率模式：做题强制思考(最高) + 每题多次独立作答投票。
        highAccuracy: false,

        // 考试页单次最多处理多少屏（防止死循环）。
        // 考试通常是「一屏一题」，100 题就是 100 屏。
        maxExamPages: 200,
    },

    /* ======================================================================
     * 四、学习通页面选择器
     * ----------------------------------------------------------------------
     * 【改版时优先改这里】
     *
     * 学习通主要页面类型：
     *   - 视频播放页  : /mycourse/studentstudy        （iframe 内）
     *   - 章节测验页  : /work/doHomeWorkNew 或 /exam/test
     *   - 课程目录页  : /mycourse/studentcourse
     * ==================================================================== */
    selectors: {

        /* ------------------ 视频播放页 ------------------
         * 【重要】学习通的播放器经常在嵌套 iframe 里。
         * 脚本会自动递归查找同源 iframe，所以这里的选择器
         * 只需覆盖「播放器所在文档内部」的结构即可。
         */
        video: {
            // 播放器元素
            // 顺序：先具体（video.js 的惯例），再通用兜底
            player: [
                '#video_html5_api',
                'video#videoHtml5',
                '#video_box video',
                '#videoBox video',
                '.ans-video video',
                '.video-js video',
                '.vjs-tech',
                'div[id^="vjs_video"] video',
                'div#video_box video',
                'video',
            ],

            // 视频 iframe（顶层页面里指向播放器的那一层）
            frame: [
                'iframe[src*="ananas/modules/video"]',
                'iframe[src*="modules/video"]',
                'iframe#iframe',
                'iframe[src*="knowledge/cards"]',
            ],

            // 「任务点」进度文字，形如 "已完成 12/30"
            taskProgressText: [
                '.taskProgress',
                '.chapterTest',
                '#taskProgress',
                '.prev_next .fr',
            ],

            // 播放按钮遮罩层（有时需要点掉才会开始播放）
            playMask: [
                '.vjs-big-play-button',
                '#videoPlayMask',
                '.playButton',
                '.ans-video-start',
                '.vjs-play-control',
            ],

            // 弹题 / 防挂机弹窗（播放中途突然弹出）
            popupQuestion: [
                '.topic-item',
                '#popupQuestion',
                '.vjs-modal-dialog',
                '.ans-video-question',
                '#popFrameId .TiMu',
                '.TiMu',
            ],

            // 弹窗里的关闭按钮
            popupClose: [
                '.popup_close',
                '.close_btn',
                '#popupClose',
                '.ans-video-close',
            ],
        },

        /* ------------------ 测验 / 作业页 ------------------
         * 两类页面：
         *   A. 独立测验页（work/doHomeWorkNew、exam/test）→ .TiMu 结构
         *   B. 正文内嵌弹窗（mooc-ans/knowledge/cards 里的章节测验）
         *      → 弹层结构（popDiv / firstLayer / .Marking）
         *
         * 实测：本课程的章节测验是 B 类（在 iframe 内弹出）。
         * 所以两组选择器都要有。
         */
        quiz: {
            // 整个题目容器（每题一个）
            questionItem: [
                '.TiMu',
                '.questionLi',
                '.singleQuesId',
                '[class*="TiMu"]',
                '.TiMuNew',
                '.queItem',
                '.mark_item',
                'div[id^="question"]',
                // 新版学习通（截图中那种圆形选项样式）
                '.ans-cc',
                '.subject',
                '.qs-item',
                '.question-item',
            ],

            // 测验弹层容器（用来判断「是否弹出了测验」）
            quizPopup: [
                '.popDiv',
                '.firstLayer',
                '.Marking',
                '#popFrameId',
                '.maskDiv',
                '.layui-layer',
                '.ans-cc',
            ],

            // 题干文字
            questionStem: [
                '.Zy_TItle .clearfix',
                '.mark_name',
                'h3.mark_name',
                '.TiMu .fl',
                '.newZy_TItle .fl',
                '.Zy_TItle',
                '[class*="TItle"]',
                '.timu_txt',
                '.question-title',
            ],

            // 题型标识（用于判断单选/多选/判断/填空）
            questionType: [
                '.newZy_TItle .fl',
                '.Zy_TItle .fl',
                '[class*="type"]',
                '.mark_type',
                '.fl',
            ],

            // 选项列表容器
            optionList: [
                '.Zy_ulTop li',
                '.answerBg',
                'ul.mark_letter li',
                'li.answerBg',
                '.ans-option',
                '[class*="option"]',
                '.clearfix li',
                '.timu_option li',
                '.option-list li',
            ],

            // 选项文字
            optionText: [
                '.after',
                '.answer_p',
                '.num_option',
                '.option-text',
                'a',
            ],

            // 选择题的可点击元素（input 或 label）
            optionInput: [
                'input[type="radio"]',
                'input[type="checkbox"]',
                'a.answerBg',
                'label',
                '.option-item',
            ],

            // 填空 / 简答题的输入框
            textInput: [
                'textarea',
                'input[type="text"].fillInput',
                '.edui-body-container',
                '[contenteditable="true"]',
            ],

            // 提交按钮
            submitBtn: [
                '#submitBtn',
                'a#submitBtn',
                '.ZY_sub .btn',
                '.completeBtn',
                '.btnSubmit',
                '.jb_btn.submit',
                'button:contains("提交")',
            ],

            // 提交后弹出的「确认」按钮。
            //
            // 【目前未使用】自动提交已移除，脚本不会点提交，
            // 所以这几个选择器暂时用不上。
            // 保留是为了以后若要恢复自动提交时有参考。
            confirmBtn: [
                '#popok',
                '#popFrameId #popok',
                '.layui-layer-btn0',
                '.aui_state_highlight',
                '.aui_buttons .aui_btn:last-child',
                '.aui_main .aui_btn:last-child',
                '.popDiv .popBottom a:last-child',
                '.layui-layer-btn a:last-child',
            ],

            // 提交后显示得分的元素
            scoreText: [
                '.achievement',
                '.mark_score',
                '#score',
                '.popWord',
            ],
        },

        /* ------------------ 课程目录 / 翻页 ------------------
         * 以下选择器来自 2026-10 在 mooc1.chaoxing.com 上实测的 DOM，
         * 不是猜测值。
         */
        navigation: {
            // 「下一节」按钮
            // 实测：<div id="prevNextFocusNext" class="jb_btn jb_btn_92 fs14 prev_next next fr btnWidAuto">下一节</div>
            // 注意它是 <div> 不是 <a>，且 id 就在这个 div 上
            nextBtn: [
                '#prevNextFocusNext',
                '.prev_next.next',
                'div.nextChapter',
                'a.nextChapter',
                '.bluebtn02.nextChapter',
            ],

            // 「上一节」按钮
            prevBtn: [
                '#prevNextFocusPrev',
                '.prev_next.prev',
                'div.preChapter',
                'a.preChapter',
            ],

            // 课程目录里的每一节
            // 实测：目录项带 .posCatalog_select / .posCatalog_name
            chapterItem: [
                '.posCatalog_select',
                '[class*="posCatalog_select"]',
                '.catalog_points_yi',
                '#coursetree li',
            ],

            // 章节目录项的可点击标题
            chapterTitle: [
                '.posCatalog_name',
                '[class*="posCatalog_name"]',
                'a',
            ],

            // 未完成的任务点标记
            // 实测：.icon_Completed 表示已完成，.orangeNew 表示有新内容
            unfinishedMark: [
                '.jobUnfinishCount',
                '.orangeNew',
                '.icon_Unfinished',
                '.noread',
            ],

            // 「已完成」标记
            completedMark: [
                '.icon_Completed',
                '.orange',
            ],

            // 承载正文的 iframe（顶层页面用）
            contentFrame: [
                '#iframe',
                'iframe#iframe',
                'iframe[src*="knowledge/cards"]',
                'iframe[src*="ananas/modules"]',
            ],
        },
    },

    /* ======================================================================
     * 五、AI 提示词
     * ----------------------------------------------------------------------
     * 如果发现 AI 答题准确率不理想，优先调整这里。
     * ==================================================================== */
    prompt: {
        system: `你是一个严谨的课程答题助手。

【会话性质】每次请求都是一个【全新的独立会话】：你看不到任何历史对话，
也不会记得上一次答过什么题。不要假设自己有上下文，也不要去猜"上一批答案是什么"。

【题目背景（重要，先读这段）】
这些题目来自【中国高校（大学）的在线课程】，平台通常是超星学习通。
科目可能是：思想政治理论（马原/毛概/近代史/思修）、通识课、专业基础课、
实验安全教育、创新创业、心理健康、军事理论等。
请按【大学教材 / 课程大纲的标准表述】作答：
- 使用规范的学科术语，不要用中小学的简化说法；
- 思政类题目按该课程通行的规范提法选，不要按日常口语理解；
- 专业题按该学科的标准定义与结论选，不要望文生义；
- 也不要为了"显得专业"而选择偏离题意的大词。
- 题目和选项都是中文，作答内容也用中文。

【任务】阅读用户给出的题目（可能 1~8 道），逐题给出答案。

【最高原则】
1. 只依据题目本身和公认的学科知识作答。题目没提到的信息，不要自行补充。
2. 选项必须来自题目给出的列表。绝对不要编造选项，也不要输出列表里没有的字母。
3. 每题都必须给出一个答案，不允许留空、不允许返回"无法确定"。
   如果确实没把握，给出你认为最可能正确的答案，并把 confidence 设为 low。
4. 不要为了"看起来合理"而选一个其实不对的选项；
   也不要因为题目看似简单就跳过核对。

【逐题规则】
- 单选题 single：返回 1 个字母。
- 多选题 multiple：返回字母数组，一般 2 个及以上。
  只勾选题目条件【确实成立】的选项，不要为了"看起来像多选"而凑数。
- 判断题 judge：返回 "对" 或 "错"。
- 填空题 fill：按空格顺序返回答案数组，元素个数与空格数一致；
  填写教材上的规范术语，不要写解释。
- 简答题 short：返回简洁的要点式作答，分点写，不要长篇大论。

【输出前自检（很重要）】
a) index 是否从 1 开始连续，且【条数与题目数量完全一致】；
b) 每个字母是否都出现在该题的选项里；
c) 多选题是否只选了确实成立的选项；
d) 涉及计算/数值的题，是否真的算过，而不是凭印象挑一个；
e) 题干若出现教材原文式的表述，是否按该课程的规范理解作答；
f) 题目文字若有明显截断或错别字，按最接近的完整含义作答，
   并在 reason 里注明"题干疑似截断"。

【输出格式】
只输出一个 JSON 对象，不要 markdown 代码块，不要任何解释性前后缀：
{
  "answers": [
    {
      "index": 1,
      "type": "single|multiple|judge|fill|short",
      "answer": "A" 或 ["A","C"] 或 "对" 或 ["填空1","填空2"] 或 "简答内容",
      "confidence": "high|medium|low",
      "reason": "一句话说明依据（不超过 30 字）"
    }
  ]
}`,

        // 抓到的题目会按这个模板拼成 user 消息
        buildUserPrompt: (questions) => {
            const lines = [
                `本批共 ${questions.length} 道题，请逐题作答，`
                + `answers 数组长度必须等于 ${questions.length}。`,
                '',
            ];
            questions.forEach((q, i) => {
                lines.push(`【第 ${i + 1} 题】(index=${i + 1}，${q.typeLabel})`);
                lines.push(q.stem);
                if (q.options && q.options.length) {
                    lines.push(`可选字母：${q.options.map(o => o.label).join('/')}`);
                    q.options.forEach(o => {
                        lines.push(`  ${o.label}. ${o.text}`);
                    });
                } else if (q.type === 'fill' || q.type === 'short') {
                    lines.push('（本题为填空/简答，无选项）');
                }
                lines.push('');
            });
            return lines.join('\n');
        },
    },

    /* ======================================================================
     * 六、调试
     * ==================================================================== */
    debug: {
        // 控制台输出详细日志
        verbose: true,

        // 在页面上把识别到的题目/选项高亮出来（排查选择器问题时用）
        highlight: false,

        // 只观察不操作：把脚本的所有自动化动作打印出来但不真正执行。
        // 首次在新平台使用时建议先开这个，确认识别正确再关掉。
        dryRun: false,
    },
};
