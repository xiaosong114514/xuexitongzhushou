// ==UserScript==
// @name         学习通自动化助手（DeepSeek 驱动 · 视频 + 测验）
// @namespace    local.chaoxing.auto
// @version      2.63.0.install
// @updateURL    https://raw.githubusercontent.com/xiaosong114514/xuexitongzhushou/main/chaoxing-auto.install.user.js
// @downloadURL  https://raw.githubusercontent.com/xiaosong114514/xuexitongzhushou/main/chaoxing-auto.install.user.js
// @description  自动完成学习通视频任务点、AI 答题、自动翻页。支持 iframe 嵌套页面，选择器配置驱动。
// @author       You
// @match        *://*.chaoxing.com/*
// @match        *://*.edu.cn/*
// @match        *://127.0.0.1/*
// @match        *://localhost/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @connect      api.deepseek.com
// ==/UserScript==

/* ============================================================================
 * 内联配置（由 build.js 从 chaoxing-auto.config.js 自动生成）
 * ----------------------------------------------------------------------------
 * 要修改配置，请改 chaoxing-auto.config.js 然后重新运行 node build.js。
 * ========================================================================== */
(function () {
    'use strict';
    window.CX_CONFIG = {


        api: {

            baseUrl: 'https://api.deepseek.com',
            model: 'deepseek-flash',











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






            apiKey: '',

            temperature: 0.1,      


















            maxTokens: 'max',


















            thinking: 'off',



            thinkingMaxTokens: 16000,

            timeoutMs: 60000,


            concurrency: 2,


            maxRetries: 3,
        },


        behavior: {

            enabled: true,


            autoVideo: true,


            autoQuiz: true,


            autoNext: true,





            quizLoadTimeoutSec: 45,























        },


        speed: {




            pacing: {
                turbo: 0.06,    
                fast: 0.5,      
                normal: 1.0,    
                slow: 1.8,      
            },


            ratePresets: [1, 1.25, 1.5, 2, 3, 4],


            maxRate: 8,
















            externalController: false,
        },


        human: {

            mouseMove: true,


            actionGapMs: [800, 2400],



            perQuestionMs: [3500, 9000],



            betweenSectionMs: [1200, 3000],







            optionClickMs: [120, 400],


            blankGapMs: [200, 600],


            clickSettleMs: [80, 240],


            mouseStepMs: [25, 70],
            clickHoldMs: [40, 120],


            focusMs: [80, 200],
            typingMs: [25, 80],


            pageLoadMs: [1200, 2200],


            blankJoin: '；',




            wrongRate: 0,






            idleChance: 0.12,
            idleMs: [4000, 12000],



            playbackRate: 1.5,





            autoResumeVideo: true,




            resumeDelayMs: 400,



            monitorIntervalMs: 1000,


            maxResumeAttempts: 8,




            resumeWindowSec: 60,
            maxResumePerMinute: 12,



            playingResetMs: 15000,



            maxVideoSwitches: 8,
            minSwitchGapMs: 4000,


            resyncMinGapMs: 3000,



            maxRunMinutes: 90,


            mutePlayback: true,



            autoSubmit: false,


            submitDelaySec: 3,


            submitRequireAllAnswered: true,


            highAccuracy: false,



            maxExamPages: 200,
        },


        selectors: {


            video: {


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


                frame: [
                    'iframe[src*="ananas/modules/video"]',
                    'iframe[src*="modules/video"]',
                    'iframe#iframe',
                    'iframe[src*="knowledge/cards"]',
                ],


                taskProgressText: [
                    '.taskProgress',
                    '.chapterTest',
                    '#taskProgress',
                    '.prev_next .fr',
                ],


                playMask: [
                    '.vjs-big-play-button',
                    '#videoPlayMask',
                    '.playButton',
                    '.ans-video-start',
                    '.vjs-play-control',
                ],


                popupQuestion: [
                    '.topic-item',
                    '#popupQuestion',
                    '.vjs-modal-dialog',
                    '.ans-video-question',
                    '#popFrameId .TiMu',
                    '.TiMu',
                ],


                popupClose: [
                    '.popup_close',
                    '.close_btn',
                    '#popupClose',
                    '.ans-video-close',
                ],
            },


            quiz: {

                questionItem: [
                    '.TiMu',
                    '.questionLi',
                    '.singleQuesId',
                    '[class*="TiMu"]',
                    '.TiMuNew',
                    '.queItem',
                    '.mark_item',
                    'div[id^="question"]',

                    '.ans-cc',
                    '.subject',
                    '.qs-item',
                    '.question-item',
                ],


                quizPopup: [
                    '.popDiv',
                    '.firstLayer',
                    '.Marking',
                    '#popFrameId',
                    '.maskDiv',
                    '.layui-layer',
                    '.ans-cc',
                ],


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


                questionType: [
                    '.newZy_TItle .fl',
                    '.Zy_TItle .fl',
                    '[class*="type"]',
                    '.mark_type',
                    '.fl',
                ],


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


                optionText: [
                    '.after',
                    '.answer_p',
                    '.num_option',
                    '.option-text',
                    'a',
                ],


                optionInput: [
                    'input[type="radio"]',
                    'input[type="checkbox"]',
                    'a.answerBg',
                    'label',
                    '.option-item',
                ],


                textInput: [
                    'textarea',
                    'input[type="text"].fillInput',
                    '.edui-body-container',
                    '[contenteditable="true"]',
                ],


                submitBtn: [
                    '#submitBtn',
                    'a#submitBtn',
                    '.ZY_sub .btn',
                    '.completeBtn',
                    '.btnSubmit',
                    '.jb_btn.submit',
                    'button:contains("提交")',
                ],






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


                scoreText: [
                    '.achievement',
                    '.mark_score',
                    '#score',
                    '.popWord',
                ],
            },


            navigation: {



                nextBtn: [
                    '#prevNextFocusNext',
                    '.prev_next.next',
                    'div.nextChapter',
                    'a.nextChapter',
                    '.bluebtn02.nextChapter',
                ],


                prevBtn: [
                    '#prevNextFocusPrev',
                    '.prev_next.prev',
                    'div.preChapter',
                    'a.preChapter',
                ],



                chapterItem: [
                    '.posCatalog_select',
                    '[class*="posCatalog_select"]',
                    '.catalog_points_yi',
                    '#coursetree li',
                ],


                chapterTitle: [
                    '.posCatalog_name',
                    '[class*="posCatalog_name"]',
                    'a',
                ],



                unfinishedMark: [
                    '.jobUnfinishCount',
                    '.orangeNew',
                    '.icon_Unfinished',
                    '.noread',
                ],


                completedMark: [
                    '.icon_Completed',
                    '.orange',
                ],


                contentFrame: [
                    '#iframe',
                    'iframe#iframe',
                    'iframe[src*="knowledge/cards"]',
                    'iframe[src*="ananas/modules"]',
                ],
            },
        },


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


        debug: {

            verbose: true,


            highlight: false,



            dryRun: false,
        },
    };
})();



/* ============================================================================
 * 学习通自动化助手
 * ----------------------------------------------------------------------------
 * 架构：
 *   1. Config     —— 读取内联配置（改版时改 chaoxing-auto.config.js 后重新构建）
 *   2. Secure     —— API Key 的本机混淆存储
 *   3. DeepSeek   —— API 客户端（JSON 输出 / 重试 / 并发限流）
 *   4. Humanizer  —— 拟人化行为（延迟、鼠标轨迹、正确率上限）
 *   5. QuizModule —— 测验：抓题 → AI 作答 → 填答 → 提交
 *   6. VideoModule—— 视频：播放控制 → 心跳 → 进度校验
 *   7. Navigator  —— 翻页
 *   8. UI         —— 悬浮控制面板
 *   9. Frame      —— 跨 iframe 协作
 *
 * 【关键】学习通真实页面结构（已实测确认）：
 *
 *   顶层文档  mooc1.chaoxing.com/mycourse/studentstudy?...
 *     ├── iframe#iframe      → mooc-ans/knowledge/cards?...  ★ 正文/题目在这里
 *     ├── iframe#reportFrame → 学习统计
 *     ├── iframe#popFrameId  → 弹窗载体
 *     ├── iframe#hidePopFrameId
 *     └── iframe#voteIframe  → 投票
 *
 *   所以本脚本【不能】用 @noframes。
 *   它需要在顶层和 iframe 内都运行：
 *     - iframe 内（cards 页）：抓题目、答题、控制视频
 *     - 顶层（studentstudy）：显示面板、点「下一节」翻页
 *
 *   两级通过 postMessage 协作。
 * ========================================================================== */

(function () {
    'use strict';

    /* ======================================================================
     * 0. 配置装载
     * ==================================================================== */

    const DEFAULT_CONFIG = {
        api: {
            baseUrl: 'https://api.deepseek.com',
            model: 'deepseek-flash',
            // 可切换的模型（面板上显示成按钮）
            models: [
                { id: 'deepseek-flash', label: 'Flash', desc: '快、便宜' },
                { id: 'deepseek-v4-pro', label: 'V4 Pro', desc: '更准、贵约 4 倍' },
            ],
            apiKey: '',
            temperature: 0.1,
            // max_tokens 上限。
            //   'max' = 393216（官方允许的最大值 384K）
            //   null / 'auto' = 不传该参数，由服务端决定
            //   数字 = 指定值（超过 393216 会被自动截到上限）
            // 注意这只是上限，计费按实际生成量算，设大不会多花钱。
            maxTokens: 'max',
            timeoutMs: 60000,
            // 思考模式：off / low / high / max
            // 开思考会显著提升准确率，但更慢更贵；
            // 预算会自动提到 thinkingMaxTokens，避免推理吃光 token 导致空回复。
            thinking: 'off',
            thinkingMaxTokens: 16000,
            concurrency: 2,
            maxRetries: 3,
        },
        behavior: {
            // autoNext 只管【视频】：视频播完自动翻下一节。
            // 章节测验答完后【不自动翻页】，由人工点「下一节」。
            enabled: true, autoVideo: true, autoQuiz: true, autoNext: true,

            // 【v2.43.2】视频中途弹题：不作答，直接把弹层藏起来继续播。
            //   true  = 隐藏弹层 + 继续播放（用户要求「遇到弹题直接接着播」）
            //   false = 不隐藏，只尝试点「继续播放 / 跳过 / 关闭」
            skipVideoPopup: true,

            // 【v2.57】播放时静音（学习通会让视频重新出声，这里每轮补回静音）
            mutePlayback: true,

            // 【自动提交】开 = 章节测验填完后自动提交，不用再点按钮。
            // 默认关（手动点「提交测验」更安全）；面板上有开关可随时切。
            autoSubmit: false,

            // 点面板上「提交测验」后的等待秒数 —— 给你一个反悔窗口。
            // 这段时间里面板会倒计时，期间点「停止」可取消提交。
            submitDelaySec: 3,

            // 【v2.48】提交前答案校验：有题没填上就不提交（避免交白卷）。
            submitRequireAllAnswered: true,

            // 【v2.49】高正确率模式：做题时强制开思考(最高) + 每题多次独立作答投票。
            // 费 token、慢一些，但正确率高很多（用户有个科目要 90 分以上）。
            highAccuracy: false,

            // 考试页单次最多处理多少屏（防止死循环）。
            // 考试通常是「一屏一题」，100 题就是 100 屏。
            maxExamPages: 200,

            // ==========================================================
            // 【v2.32】任务点闸门（用户要求：任务点没完成不许切章）
            // ==========================================================
            // 翻页前先问平台「本节任务点完成了没有」：
            //   · 平台说完成 → 正常翻页
            //   · 平台说没完成 → 先切本章其它任务点；切不了就拦下
            //   · 页面上根本没任务点信息 → 判断不了，按老逻辑放行
            taskPointGate: true,

            // 视频播完后，等平台「记账」的最长毫秒数。
            // 心跳攒时长有延迟，播到 100% 后平台常常还要几秒才标完成。
            taskPointConfirmMs: 90000,

            // 视频「已经播完」但平台还没记上任务点时，允不允许从头再看一遍。
            // 【v2.33】只在真的播完（ended）后才重看，而且默认只重看 1 次；
            // 看到一半的视频绝不会被倒回去 —— 这是「一开全自动就重播」的根源。
            maxReplayOnUnfinished: 1,
        },
        human: {
            mouseMove: true,
            actionGapMs: [800, 2400],
            perQuestionMs: [3500, 9000],
            // 翻页前停顿。原来 [4000, 11000] 太长，用户反馈"点下一页等太久"。
            betweenSectionMs: [1200, 3000],
            // 点完一个选项后的停顿（选选项的总耗时主要在这里）
            optionClickMs: [120, 400],
            // 填完一个空之后的停顿
            blankGapMs: [200, 600],
            // 点击前的稳定等待
            clickSettleMs: [80, 240],
            // 鼠标轨迹每步间隔、按下到抬起的间隔
            mouseStepMs: [25, 70],
            clickHoldMs: [40, 120],
            // 输入框聚焦后的等待
            focusMs: [80, 200],
            // 每打一个字的间隔
            typingMs: [25, 80],
            // 翻页/切任务点后等新页面加载
            pageLoadMs: [1200, 2200],
            // 单个输入框但要填多个答案时的连接符
            blankJoin: '；',
            wrongRate: 0,
            // 走神时长：原为 [20000, 90000]（最长 90 秒）太长了，已缩短
            idleChance: 0.12,
            idleMs: [4000, 12000],
            // true = 取消「每题思考几秒」的停顿，答题明显更快
            skipThinking: false,
            playbackRate: 1.5,
            // 视频恢复相关（事件驱动，这些只是兜底参数）
            autoResumeVideo: true,
            resumeDelayMs: 1200,
            monitorIntervalMs: 1000,
            maxResumeAttempts: 8,
            // 恢复播放的限流：过去 resumeWindowSec 秒内最多恢复多少次。
            // 超过就认定是学习通在反复暂停（页面不可见时常见），
            // 停止硬顶，避免拉锯导致进度来回跳。
            resumeWindowSec: 60,
            maxResumePerMinute: 12,
            // 播放事件之后要【连续播多久】才认为「恢复正常」并清零计数。
            // 不能一 play 就清零，否则恢复上限永远触发不了。
            playingResetMs: 15000,
            // v2.37 一页多视频：本页最多自动切换几次、两次之间至少隔多久。
            // 反复在多个视频间来回跳会被平台判【操作异常】，所以有上限。
            maxVideoSwitches: 8,
            minSwitchGapMs: 4000,
            maxRunMinutes: 90,
        },
        // 速度控制（面板上可实时切换）
        speed: {
            pacing: { fast: 0.5, normal: 1.0, slow: 1.8 },
            ratePresets: [1, 1.25, 1.5, 2, 3, 4],
            maxRate: 8,
            // true = 倍速交给外部插件（如 Global Speed），脚本不碰 playbackRate
            externalController: false,
        },
        // 面板显示相关
        ui: {
            // 唤回面板的快捷键。
            //
            // 说明格式：修饰键用 + 连接，最后一段是键名。
            //   'numpad1'          小键盘 1（默认）
            //   'ctrl+shift+h'     Ctrl+Shift+H
            //   'alt+1'            Alt+1
            //
            // 面板被「✕」隐藏后，只有按这个键才会重新出现
            // （刷新页面也不会自己冒出来）。
            hotkey: 'numpad1',

            // 每次打开页面时都强制显示面板（覆盖"记住隐藏状态"）。
            // 一般保持 false；想回到以前的行为就改成 true。
            alwaysShow: false,
        },
        selectors: {},
        prompt: {},
        debug: { verbose: true, highlight: false, dryRun: false },
    };

    // 深合并：用户配置覆盖默认值，未提供的字段用默认值补齐
    function deepMerge(base, override) {
        const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
        if (!override || typeof override !== 'object') return out;
        for (const key of Object.keys(override)) {
            const bv = base ? base[key] : undefined;
            const ov = override[key];
            if (bv && ov && typeof bv === 'object' && typeof ov === 'object'
                && !Array.isArray(bv) && !Array.isArray(ov)) {
                out[key] = deepMerge(bv, ov);
            } else if (ov !== undefined) {
                out[key] = ov;
            }
        }
        return out;
    }

    // 配置文件通过 <script> 注入到 window.CX_CONFIG
    const CFG = deepMerge(DEFAULT_CONFIG, window.CX_CONFIG || {});

    /**
     * 兜底 system 提示词。
     * ------------------------------------------------------------------
     * 正常情况用配置里的 prompt.system（install 单文件版已内联）。
     * 但双文件版如果漏了配置，CFG.prompt.system 会是 undefined ——
     * 那样会把 undefined 当 system 内容发出去，请求直接报错。
     *
     * 这里给一个最小但同样强调"不编造选项"的兜底，保证不至于瘫痪。
     */
    const FALLBACK_SYSTEM_PROMPT =
        '你是严谨的【大学课程】答题助手（题目来自中国高校在线课程，'
        + '如超星学习通；科目含思政、通识、专业基础、实验安全等）。\n'
        + '按大学教材/课程大纲的标准表述作答，使用规范术语。\n'
        + '每次请求都是全新的独立会话，你没有历史上下文。\n'
        + '只依据题目和公认学科知识作答；选项必须来自题目给出的列表，不要编造选项。\n'
        + '每题都必须给出答案，没把握就把 confidence 设为 low。\n'
        + '只输出一个 JSON 对象，不要 markdown 代码块、不要任何前后缀文字：\n'
        + '{"answers":[{"index":1,"type":"single|multiple|judge|fill|short",'
        + '"answer":"A","confidence":"high|medium|low","reason":"一句话依据"}]}\n'
        + '单选题返回 1 个字母；多选题返回字母数组；判断题返回"对"或"错"；'
        + '填空题按顺序返回数组。';
    if (!window.CX_CONFIG) {
        console.warn('[学习通助手] 未检测到 chaoxing-auto.config.js，'
            + '正在使用内置默认配置。建议把配置文件一并安装，'
            + '否则平台改版时无法通过配置修复。');
    }

    /* ======================================================================
     * 1. 基础工具
     * ==================================================================== */

    const LOG_PREFIX = '[学习通助手]';

    /**
     * 日志。
     * ------------------------------------------------------------------
     * 【重要】info/warn/error 必须同时转发到面板（log.toPanel）。
     *
     * 踩过的坑：早期版本只写 console，没转发到面板，
     * 结果 iframe 里所有详细日志（尤其是 DeepSeek 的报错）
     * 在面板上完全看不到，排查时像瞎了一样。
     *
     * 转发链路：
     *   顶层：  log.info → toPanel → UI.log → 面板
     *   iframe：log.info → toPanel → postMessage → 顶层 UI.log → 面板
     */
    const log = {
        _fmt(args) {
            return args.map((a) => {
                if (a === null || a === undefined) return String(a);
                if (typeof a === 'string') return a;
                if (a instanceof Error) return a.message;
                if (typeof a === 'object' && a.message) return String(a.message);
                try { return JSON.stringify(a); } catch (e) { return String(a); }
            }).join(' ');
        },

        _emit(level, args) {
            try {
                if (typeof log.toPanel === 'function') {
                    log.toPanel(this._fmt(args), level);
                }
            } catch (e) { /* 转发失败不影响主流程 */ }
        },

        info(...a) {
            console.log(LOG_PREFIX, ...a);
            this._emit('info', a);
        },
        warn(...a) {
            console.warn(LOG_PREFIX, ...a);
            this._emit('warn', a);
        },
        error(...a) {
            console.error(LOG_PREFIX, ...a);
            this._emit('error', a);
        },
        // debug 只进控制台，避免刷屏面板
        debug(...a) {
            if (CFG.debug.verbose) console.log(LOG_PREFIX, '·', ...a);
        },
        toPanel: null,   // UI 初始化后挂载
    };

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    /* ======================================================================
     * 1.5 全局中止开关
     * ----------------------------------------------------------------------
     * 【实测踩坑】面板的「停止」按钮在【顶层帧】，
     * 但真正干活的模块（视频、答题）在【iframe】里。
     * 只停顶层自己的实例是没用的 —— iframe 里的视频照播不误。
     *
     * 而且光设一个标志还不够：脚本里有大量 await sleep()，
     * 一次可能睡十几秒（走神、每题思考时间），
     * 标志设了也还要等它睡完才生效 —— 用户看到的就是「按了停止还在跑」。
     *
     * 所以：
     *   · 标志提到最前面定义，任何模块都能用
     *   · 提供 sleepAbortable()，把长等待切成小片，一中止就立刻返回
     *   · 所有长循环 + 每次点击前都检查
     * ==================================================================== */

    const Abort = {
        _on: false,

        on() { this._on = true; },
        off() { this._on = false; },
        get isOn() { return this._on; },

        /** 中止时抛出的错误，用于打断 await 链 */
        reason: '已停止',
    };

    /**
     * 可中断的等待。
     * 把长等待切成 100ms 的小片，一旦中止立刻返回，不用等睡完。
     */
    async function sleepAbortable(ms) {
        const SLICE = 100;
        let left = ms;
        while (left > 0) {
            if (Abort.isOn) return false;
            const t = Math.min(SLICE, left);
            await sleep(t);
            left -= t;
        }
        return !Abort.isOn;
    }

    /** 区间随机整数 */
    const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    /** 从 [min,max] 区间取随机毫秒，稍作正态化，避免均匀分布的机械感 */
    function randDelay([min, max]) {
        const u = (Math.random() + Math.random() + Math.random()) / 3;  // 近似正态
        return Math.round(min + u * (max - min));
    }

    /** 概率判断 */
    const chance = (p) => Math.random() < p;

    /** 洗牌 */
    function shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    /**
     * 选择器解析：支持配置里写字符串或字符串数组。
     * 数组时从上往下找，返回第一个真实存在的元素。
     */
    function pick(selectorSpec, root = document) {
        if (!selectorSpec) return null;
        const list = Array.isArray(selectorSpec) ? selectorSpec : [selectorSpec];
        for (const sel of list) {
            try {
                // 兼容配置里写的 :contains() 伪选择器（原生不支持）
                if (/:contains\(/.test(sel)) {
                    const m = sel.match(/^(.*?):contains\("(.+?)"\)\s*$/);
                    if (m) {
                        const base = m[1].trim() || '*';
                        const text = m[2];
                        const candidates = root.querySelectorAll(base);
                        for (const el of candidates) {
                            if ((el.textContent || '').includes(text)) return el;
                        }
                    }
                    continue;
                }
                const el = root.querySelector(sel);
                if (el) {
                    log.debug('选择器命中:', sel);
                    return el;
                }
            } catch (e) {
                log.warn('选择器语法错误，已跳过:', sel, e.message);
            }
        }
        return null;
    }

    /** 取所有匹配（数组形式的第一个能匹配到的选择器） */
    function pickAll(selectorSpec, root = document) {
        if (!selectorSpec) return [];
        const list = Array.isArray(selectorSpec) ? selectorSpec : [selectorSpec];
        for (const sel of list) {
            try {
                const els = root.querySelectorAll(sel);
                if (els && els.length) {
                    log.debug(`选择器命中 ${els.length} 个:`, sel);
                    return Array.from(els);
                }
            } catch (e) { /* 忽略无效选择器 */ }
        }
        return [];
    }

    /** 元素是否可见 */
    const isVisible = (el) => !!(el && el.getClientRects && el.getClientRects().length);

    /** 等待某个条件成立 */
    async function waitFor(fn, { timeout = 15000, interval = 500, desc = '条件' } = {}) {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            try {
                const r = await fn();
                if (r) return r;
            } catch (e) { /* 继续等 */ }
            await sleep(interval);
        }
        log.warn(`等待超时(${timeout}ms): ${desc}`);
        return null;
    }

    /* ======================================================================
     * 2. API Key 的本机存储
     * ----------------------------------------------------------------------
     * 注意：混淆不是加密。它只防止 Key 以明文形式被随手读取
     * （例如其他脚本遍历 GM 存储、或你截图分享配置时泄露）。
     * 真正的安全做法是用本地代理把 Key 留在浏览器之外。
     * ==================================================================== */

    const Secure = {
        SALT: 'cx-auto-2024-local-obfuscation',

        /** 简单可逆混淆（异或 + Base64），非加密 */
        _xor(str) {
            let out = '';
            for (let i = 0; i < str.length; i++) {
                out += String.fromCharCode(
                    str.charCodeAt(i) ^ this.SALT.charCodeAt(i % this.SALT.length)
                );
            }
            return out;
        },

        _encode(plain) {
            try {
                return btoa(unescape(encodeURIComponent(this._xor(plain))));
            } catch (e) { return ''; }
        },

        _decode(cipher) {
            try {
                return this._xor(decodeURIComponent(escape(atob(cipher))));
            } catch (e) { return ''; }
        },

        get() {
            // 优先用配置文件里的明文（用户填在 config 里）
            if (CFG.api.apiKey) return CFG.api.apiKey.trim();
            // 其次读面板里填的混淆值
            let raw = '';
            try { raw = GM_getValue('apiKeyEnc', ''); } catch (e) { raw = ''; }
            return raw ? this._decode(raw) : '';
        },

        set(plain) {
            const enc = this._encode((plain || '').trim());
            try { GM_setValue('apiKeyEnc', enc); } catch (e) {
                log.error('保存 API Key 失败', e);
            }
        },

        has() { return !!this.get(); },

        /** 只显示头尾，用于在面板上确认填对了 */
        masked() {
            const k = this.get();
            if (!k) return '(未设置)';
            if (k.length < 12) return '***';
            return k.slice(0, 6) + '...' + k.slice(-4);
        },
    };

    /* ======================================================================
     * 2.5 设置持久化
     * ----------------------------------------------------------------------
     * 面板上改的东西（倍速、动作节奏）要存起来，
     * 否则刷新一次就回到默认值，用起来很烦。
     * ==================================================================== */

    const Store = {
        PREFIX: 'cx_set_',

        get(key, dflt) {
            try {
                const raw = GM_getValue(this.PREFIX + key, null);
                if (raw === null || raw === undefined || raw === '') return dflt;
                return JSON.parse(raw);
            } catch (e) {
                return dflt;
            }
        },

        set(key, val) {
            try {
                GM_setValue(this.PREFIX + key, JSON.stringify(val));
            } catch (e) {
                log.debug('保存设置失败:', e.message);
            }
        },
    };

    /* ======================================================================
     * 2.6 速度控制
     * ----------------------------------------------------------------------
     * 两个维度的「速度」：
     *
     *   A. 视频播放倍速 —— 直接改播放器的 playbackRate。
     *      注意：学习通在「任务点未完成」时会主动把倍速锁回 1x，
     *      脚本会持续重设（用户选择的行为）。
     *
     *   B. 动作节奏 —— 把拟人化延迟整体按比例缩放。
     *      只影响「节奏类」参数，不影响技术类参数
     *      （轮询间隔、恢复延迟、超时时间等保持原样，
     *        否则会破坏功能而不是只变快慢）。
     * ==================================================================== */

    /** 参与节奏缩放的参数（技术类参数不在此列） */
    const PACING_KEYS = [
        'actionGapMs',       // 每个动作之间的停顿
        'perQuestionMs',     // 每题"思考"时间
        'betweenSectionMs',  // 翻页/切任务点前停顿
        'idleMs',            // 随机走神时长
        // ---- 下面这些以前是硬编码的，所以"极速"也快不起来 ----
        'optionClickMs',     // 点完一个选项后的停顿
        'blankGapMs',        // 填完一个空后的停顿
        'clickSettleMs',     // 点击前的稳定等待
        'mouseStepMs',       // 鼠标轨迹每步间隔
        'clickHoldMs',       // 按下到抬起的间隔
        'focusMs',           // 输入框聚焦后的等待
        'typingMs',          // 每打一个字的间隔
        'pageLoadMs',        // 翻页后等新页面加载
    ];

    /** 记录配置里的基准值（缩放前），切换节奏时以它为基准重算 */
    const PACING_BASE = {};
    PACING_KEYS.forEach((k) => {
        const v = CFG.human[k];
        PACING_BASE[k] = Array.isArray(v) ? v.slice() : v;
    });
    // 走神概率也记一份：极速档要把它归零，切回其它档时要还原
    PACING_BASE.idleChance = typeof CFG.human.idleChance === 'number'
        ? CFG.human.idleChance : 0.12;

    const Speed = {
        /**
         * 节奏档位 → 缩放系数。
         * 可从配置的 speed.pacing 覆盖，方便你自己调快慢幅度。
         */
        get PACING() {
            const c = (CFG.speed && CFG.speed.pacing) || {};
            const num = (v, d) => (typeof v === 'number' && v > 0 ? v : d);
            return {
                // 极速：几乎不留间隔，点完就下一题
                turbo: { label: '极速', scale: num(c.turbo, 0.06) },
                fast: { label: '快', scale: num(c.fast, 0.5) },
                normal: { label: '中', scale: num(c.normal, 1.0) },
                slow: { label: '慢', scale: num(c.slow, 1.8) },
            };
        },

        /** 面板上提供的倍速值（可配置） */
        get RATE_PRESETS() {
            const arr = (CFG.speed && Array.isArray(CFG.speed.ratePresets))
                ? CFG.speed.ratePresets : [1, 1.25, 1.5, 2, 3, 4];
            const ok = arr.filter(r => typeof r === 'number' && r > 0 && r <= 16);
            return ok.length ? ok : [1, 1.25, 1.5, 2, 3, 4];
        },

        /** 倍速上限，防止手滑设成 16x 这种明显异常的值 */
        get maxRate() {
            const m = CFG.speed && CFG.speed.maxRate;
            return (typeof m === 'number' && m > 0 && m <= 16) ? m : 8;
        },

        /**
         * 【v2.61】内置倍速调节（替代 Global Speed 之类的外部插件）：
         * 在 RATE_PRESETS 档位之间走，超出档位就 ±0.25 / 1x 步进。
         * 面板上 `[` 减速 / `]` 加速。
         */
        bumpRate(dir) {
            const presets = this.RATE_PRESETS.slice().sort((a, b) => a - b);
            const cur = this.rate;
            let target;
            if (dir > 0) {
                let i = -1;
                for (let k = 0; k < presets.length; k++) {
                    if (presets[k] > cur + 0.001) { i = k; break; }
                }
                target = (i >= 0) ? presets[i] : Math.min(this.maxRate, cur + 1);
            } else {
                let j = -1;
                for (let k = 0; k < presets.length; k++) {
                    if (presets[k] < cur - 0.001) j = k;
                }
                target = (j >= 0) ? presets[j] : Math.max(0.25, cur - 0.25);
            }
            if (Math.abs(target - cur) < 0.001) return false;
            return this.setRate(target);
        },

        _pacing: 'normal',
        _rate: null,

        /**
         * 是否由【外部插件】接管倍速（例如 Global Speed）。
         * ------------------------------------------------------------------
         * 【为什么需要这个开关】
         * 浏览器扩展之间是隔离的，userscript 【无法调用】另一个扩展的接口，
         * 所以做不到「让 Global Speed 去设置倍速」。
         *
         * 但两者会【互相拉锯】：Global Speed 把 playbackRate 设成 2x，
         * 本脚本的轮询会在 1 秒内把它改回配置里的值。
         *
         * 所以正确做法是二选一：
         *   开这个开关 → 脚本完全不碰 playbackRate，交给外部插件
         *   关这个开关 → 脚本自己管倍速（默认）
         * ------------------------------------------------------------------
         */
        get externalController() {
            return !!(CFG.speed && CFG.speed.externalController);
        },

        /** 脚本是否应该主动设置/纠正倍速 */
        get managesRate() {
            return !this.externalController;
        },

        setExternalController(on) {
            CFG.speed = CFG.speed || {};
            CFG.speed.externalController = !!on;
            Store.set('externalRate', !!on);
            log.info(on
                ? '倍速已交给外部插件管理：脚本不再改动 playbackRate'
                : '倍速改回由脚本管理');
            return true;
        },

        /** 读取播放器当前【实际】的倍速（用于面板显示） */
        readActualRate() {
            try {
                const v = VideoModule.video || VideoModule.findVideo();
                if (v && typeof v.playbackRate === 'number') return v.playbackRate;
            } catch (e) { /* 忽略 */ }
            return null;
        },

        /** 从存储里恢复上次的设置 */
        init() {
            // 节奏
            // 假思考开关
            const st = Store.get('skipThinking', null);
            if (st === true || st === false) CFG.human.skipThinking = st;

            const p = Store.get('pacing', 'normal');
            this._pacing = this.PACING[p] ? p : 'normal';
            this.applyPacing();

            // 倍速（没存过就用配置里的默认值）
            const r = Store.get('rate', null);
            if (typeof r === 'number' && r > 0 && r <= this.maxRate) {
                this._rate = r;
                CFG.human.playbackRate = r;
            } else {
                this._rate = CFG.human.playbackRate;
            }

            // 是否由外部插件接管倍速。
            //
            // 【注意】这里让【存储值优先】—— 面板上最后的选择要能持久生效。
            // 早先写成「配置里显式写了就以配置为准」，但默认配置里
            // externalController 恒为布尔 false，导致存储值永远被忽略，
            // 开关一刷新就弹回去。
            //
            // 存储为空（从没动过面板开关）时才用配置里的值。
            const stored = Store.get('externalRate', null);
            if (stored === true || stored === false) {
                CFG.speed = CFG.speed || {};
                CFG.speed.externalController = stored;
            }

            // 自动提交开关
            const as = Store.get('autoSubmit', null);
            if (as === true || as === false) CFG.behavior.autoSubmit = as;

            // 【v2.49】高正确率模式开关
            try {
                const ha = Store.get('highAccuracy', null);
                if (ha === true || ha === false) CFG.behavior.highAccuracy = ha;
            } catch (e) { /* 忽略 */ }

            log.debug(`速度设置已恢复：节奏=${this._pacing}，倍速=${this._rate}x`
                + `，外部接管倍速=${this.externalController}`
                + `，自动提交=${CFG.behavior.autoSubmit}`);
        },

        get pacing() { return this._pacing; },
        get pacingLabel() {
            return (this.PACING[this._pacing] || {}).label || '中';
        },
        get rate() { return this._rate || CFG.human.playbackRate || 1; },

        /**
         * 把区间按系数缩放。
         * 保底 1ms，并保证 max > min，避免出现空区间。
         */
        _scaleRange(range, scale) {
            const min = Math.max(1, Math.round(range[0] * scale));
            const max = Math.max(min + 1, Math.round(range[1] * scale));
            return [min, max];
        },

        /** 按当前档位重算 CFG.human 里的节奏参数 */
        applyPacing() {
            const cfgP = this.PACING[this._pacing] || this.PACING.normal;
            const scale = cfgP.scale;

            PACING_KEYS.forEach((k) => {
                const base = PACING_BASE[k];
                if (!base) return;
                if (Array.isArray(base)) {
                    CFG.human[k] = this._scaleRange(base, scale);
                } else if (typeof base === 'number') {
                    CFG.human[k] = Math.max(1, Math.round(base * scale));
                }
            });

            // 【取消假思考】关掉后每题之间不再"假装思考几秒"，
            // 直接进入点击环节，快很多。
            if (CFG.human.skipThinking) {
                CFG.human.perQuestionMs = [1, 2];
            }

            // 极速档把走神也彻底关掉
            if (this._pacing === 'turbo') {
                CFG.human.idleChance = 0;
            } else if (PACING_BASE.idleChance !== undefined) {
                CFG.human.idleChance = PACING_BASE.idleChance;
            }

            log.debug(`动作节奏=${cfgP.label}（×${scale}）`,
                'actionGap=' + JSON.stringify(CFG.human.actionGapMs),
                'perQuestion=' + JSON.stringify(CFG.human.perQuestionMs),
                '假思考=' + (CFG.human.skipThinking ? '关' : '开'));
        },

        /** 假思考是否已取消 */
        get skipThinking() {
            return !!CFG.human.skipThinking;
        },

        /**
         * 开关「假思考」。
         * 开（默认）= 每题之间停顿几秒，像人在思考
         * 关        = 不停顿，点完就下一题，快很多
         */
        setSkipThinking(skip) {
            CFG.human.skipThinking = !!skip;
            Store.set('skipThinking', !!skip);
            this.applyPacing();
            log.info(CFG.human.skipThinking
                ? '已取消「假思考」停顿 —— 答题速度会明显变快'
                : '已恢复「假思考」停顿（每道题之间会停几秒）');
            return true;
        },

        /** 设置动作节奏档位 */
        setPacing(mode) {
            if (!this.PACING[mode]) return false;
            this._pacing = mode;
            this.applyPacing();
            Store.set('pacing', mode);
            log.info(`动作节奏已切换为「${this.pacingLabel}」`);
            return true;
        },

        /**
         * 设置视频播放倍速。
         * 立即作用于当前播放器，并记住以便下一节也用这个值。
         */
        setRate(rate) {
            const r = Number(rate);
            if (!r || r <= 0 || r > this.maxRate) {
                log.warn(`倍速 ${rate} 超出允许范围（0 ~ ${this.maxRate}）`);
                return false;
            }

            // 【重要】外部插件接管倍速时，脚本不写数值，
            // 否则两者会互相拉锯（它设 2x，脚本 1 秒后改回去）。
            if (!this.managesRate) {
                log.warn('当前是「外部插件接管倍速」模式，脚本不会改动播放器。'
                    + '想用脚本控制请先关掉那个开关。');
                return false;
            }

            this._rate = r;
            CFG.human.playbackRate = r;
            Store.set('rate', r);

            const v = VideoModule.video || VideoModule.findVideo();
            if (v) {
                try {
                    v.playbackRate = r;
                    // defaultPlaybackRate 影响后续加载的媒体资源
                    v.defaultPlaybackRate = r;
                } catch (e) {
                    log.debug('设置播放器倍速失败:', e.message);
                }
            }

            log.info(`视频倍速已设为 ${r}x`
                + (v ? '' : '（当前没有播放器，将在视频出现时应用）'));
            return true;
        },
    };

    /* ======================================================================
     * 2.7 模型与思考模式
     * ----------------------------------------------------------------------
     * 两项都能在面板上随时切换，并自动记住：
     *
     *   模型      deepseek-flash（快、便宜）
     *             deepseek-v4-pro（更准、贵约 4 倍）
     *
     *   思考模式  off / low / high / max
     *             官方文档：思考模式默认开启且 effort=high，
     *             但对答题来说推理会吃掉大量 max_tokens，
     *             所以默认关闭；开启时自动把预算提到 thinkingMaxTokens。
     *
     * 参考：https://api-docs.deepseek.com/guides/thinking_mode
     * ==================================================================== */

    const ApiSettings = {
        /** 思考档位（顺序即由弱到强） */
        THINKING: [
            { id: 'off', label: '关', desc: '最快最省' },
            { id: 'low', label: '低', desc: '轻度思考' },
            { id: 'high', label: '高', desc: '官方默认档，日常推荐' },
            { id: 'max', label: '最高', desc: '最准，最慢最贵' },
        ],

        /** 可切换的模型列表（可在配置里覆盖） */
        get models() {
            const m = CFG.api && CFG.api.models;
            if (Array.isArray(m) && m.length) return m;
            return [
                { id: 'deepseek-flash', label: 'Flash', desc: '快、便宜' },
                { id: 'deepseek-v4-pro', label: 'V4 Pro', desc: '更准、更贵' },
            ];
        },

        get model() {
            return (CFG.api && CFG.api.model) || 'deepseek-flash';
        },

        get modelLabel() {
            const m = this.models.find(x => x.id === this.model);
            return m ? m.label : this.model;
        },

        get thinking() {
            return (CFG.api && CFG.api.thinking) || 'off';
        },

        get thinkingLabel() {
            const t = this.THINKING.find(x => x.id === this.thinking);
            return t ? t.label : this.thinking;
        },

        /** 思考是否开启 */
        get thinkingOn() {
            return this.thinking !== 'off';
        },

        /** 从存储恢复上次的选择 */
        init() {
            const m = Store.get('model', null);
            if (typeof m === 'string' && this.models.some(x => x.id === m)) {
                CFG.api.model = m;
            }

            const t = Store.get('thinking', null);
            if (typeof t === 'string' && this.THINKING.some(x => x.id === t)) {
                CFG.api.thinking = t;
            }

            log.debug(`模型设置已恢复：model=${this.model}，thinking=${this.thinking}`);
        },

        /** 切换模型 */
        setModel(id) {
            if (!this.models.some(x => x.id === id)) {
                log.warn('未知的模型:', id);
                return false;
            }
            CFG.api.model = id;
            Store.set('model', id);

            const m = this.models.find(x => x.id === id);
            log.info(`模型已切换为 ${m.label}（${id}）`
                + (m.desc ? ' —— ' + m.desc : ''));
            return true;
        },

        /** 切换思考档位 */
        setThinking(level) {
            if (!this.THINKING.some(x => x.id === level)) {
                log.warn('未知的思考档位:', level);
                return false;
            }
            CFG.api.thinking = level;
            Store.set('thinking', level);

            const t = this.THINKING.find(x => x.id === level);
            if (level === 'off') {
                log.info('思考模式已关闭（最快最省，但难题容易答错）');
            } else {
                log.info(`思考模式已开启：${t.label}（${t.desc}）—— `
                    + `token 上限 ${this.maxTokensLabel()}，更准但更慢更贵`);
            }
            return true;
        },

        /** 官方允许的 max_tokens 最大值：384K = 393216 */
        HARD_MAX: 393216,

        /**
         * 【v2.45.5】请求超时。
         * ------------------------------------------------------------------
         * 开了思考模式（尤其「最高」）之后，模型要想很久 —— 60 秒经常不够，
         * 实测日志一直报「请求超时(60000ms)」，表现为"不做题了"。
         * 思考开启时至少给 180 秒。
         */
        effectiveTimeoutMs() {
            const base = Number(CFG.api.timeoutMs) || 60000;
            if (this.thinkingOn) return Math.max(base, 180000);
            return base;
        },

        /**
         * 本次请求该用的 max_tokens。
         * ------------------------------------------------------------------
         * 官方文档（/api/create-chat-completion）：
         *   max_tokens 取值必须在 1 ~ 384K(393216) 之间。
         *   不传时服务端默认：非思考 8K / 思考 64K / 思考+max 档 128K。
         *
         * 返回 null 表示【不传这个参数】，由服务端决定上限。
         *
         * 【为什么默认用 393216】
         * 用户反馈答题错误率高，希望放开预算给思考留足空间。
         * 注意 max_tokens 只是【上限】，不会因为设得大就多花钱 ——
         * 计费按实际生成的 token 数算。
         * ----------------------------------------------------------------
         */
        effectiveMaxTokens() {
            const v = CFG.api.maxTokens;

            // null / 'auto' → 不传，服务端决定
            if (v === null || v === undefined || v === 'auto') return null;
            // 'max' → 官方允许的最大值
            if (v === 'max') return this.HARD_MAX;

            const n = Number(v);
            if (!n || n <= 0 || isNaN(n)) return null;

            // 显式设了较小数值又开了思考时，给一个安全下限，
            // 否则推理会把预算吃光，content 返回空
            if (this.thinkingOn) {
                const floor = CFG.api.thinkingMaxTokens || 16000;
                return Math.max(Math.min(n, this.HARD_MAX), floor);
            }
            return Math.min(n, this.HARD_MAX);
        },

        /** 给面板显示的预算说明 */
        maxTokensLabel() {
            const v = CFG.api.maxTokens;
            const eff = this.effectiveMaxTokens();
            if (eff === null) return '不限制（服务端默认）';
            if (v === 'max') return `${eff}（官方上限 384K）`;
            return String(eff);
        },
    };

    /* ======================================================================
     * 3. DeepSeek 客户端
     * ==================================================================== */

    const DeepSeek = {
        _active: 0,
        _queue: [],

        /** 简易信号量，控制并发数 */
        async _acquire() {
            if (this._active < CFG.api.concurrency) {
                this._active++;
                return;
            }
            await new Promise(resolve => this._queue.push(resolve));
            this._active++;
        },

        _release() {
            this._active--;
            const next = this._queue.shift();
            if (next) next();
        },

        /** 底层请求，带超时 */
        _request(body) {
            const key = Secure.get();
            if (!key) throw new Error('未设置 DeepSeek API Key');

            return new Promise((resolve, reject) => {
                let settled = false;
                // 【v2.45.5】思考模式下要等更久（见 effectiveTimeoutMs）
                let timeoutMs = CFG.api.timeoutMs;
                try {
                    if (ApiSettings && typeof ApiSettings.effectiveTimeoutMs === 'function') {
                        timeoutMs = ApiSettings.effectiveTimeoutMs();
                    }
                } catch (e) { /* 忽略 */ }

                const timer = setTimeout(() => {
                    if (!settled) {
                        settled = true;
                        reject(new Error(`请求超时(${timeoutMs}ms)`));
                    }
                }, timeoutMs);

                const done = (fn, arg) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    fn(arg);
                };

                try {
                    GM_xmlhttpRequest({
                        method: 'POST',
                        url: CFG.api.baseUrl.replace(/\/+$/, '') + '/chat/completions',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + key,
                        },
                        data: JSON.stringify(body),
                        timeout: timeoutMs,
                        onload: (res) => {
                            if (res.status >= 200 && res.status < 300) {
                                try {
                                    done(resolve, JSON.parse(res.responseText));
                                } catch (e) {
                                    done(reject, new Error('响应不是合法 JSON'));
                                }
                            } else {
                                let msg = `HTTP ${res.status}`;
                                try {
                                    const j = JSON.parse(res.responseText);
                                    if (j.error && j.error.message) msg += ': ' + j.error.message;
                                } catch (e) { /* 保留原始 msg */ }
                                done(reject, new Error(msg));
                            }
                        },
                        onerror: () => done(reject, new Error('网络错误，检查是否已 @connect api.deepseek.com')),
                        ontimeout: () => done(reject, new Error('请求超时')),
                    });
                } catch (e) {
                    done(reject, e);
                }
            });
        },

        /**
         * 调用模型并解析出 JSON。
         * ------------------------------------------------------------------
         * 【实测踩坑】DeepSeek 官方文档明确说明：
         *   "When using the JSON Output feature, the API may occasionally
         *    return empty content."
         * 实测确实撞到了 —— response_format=json_object 时返回空内容，
         * 连试 3 次都空，导致一道题都答不出来。
         *
         * 因此这里做两级策略：
         *   第 1~N 次：带 response_format=json_object（官方推荐，格式最稳）
         *   第 N+1 次起：【去掉 response_format】，改用纯文本模式，
         *              再从回复里解析 JSON。
         * 纯文本模式下模型同样会按 prompt 输出 JSON，只是少了强制约束，
         * 但能绕开「空内容」这个 bug。
         */
        async chatJSON(systemPrompt, userPrompt) {
            await this._acquire();
            try {
                let lastErr = null;
                const jsonModeTries = CFG.api.maxRetries;
                const fallbackTries = 2;                    // 纯文本兜底次数
                const totalTries = jsonModeTries + fallbackTries;

                // 本次调用是否携带 thinking 参数（参数不被支持时会自动关掉）
                let thinkingEnabled = true;

                for (let attempt = 1; attempt <= totalTries; attempt++) {
                    const useJsonMode = attempt <= jsonModeTries;
                    try {
                        log.debug(`调用 DeepSeek（第 ${attempt}/${totalTries} 次，`
                            + `${useJsonMode ? 'JSON 模式' : '纯文本兜底模式'}）…`);

                        // 【v2.49】高正确率模式：做题一律开思考、思考拉满
                        const highAcc = !!(CFG.behavior && CFG.behavior.highAccuracy);
                        const wantThinking = ApiSettings.thinkingOn || highAcc;

                        const body = {
                            model: ApiSettings.model,
                            messages: [
                                { role: 'system', content: systemPrompt },
                                { role: 'user', content: userPrompt },
                            ],
                            temperature: CFG.api.temperature,
                            stream: false,
                        };

                        // max_tokens 为 null 时【不传该参数】，
                        // 由服务端按自己的上限处理（非思考 8K / 思考 64K /
                        // 思考+max 档 128K）。
                        const mt = ApiSettings.effectiveMaxTokens();
                        if (mt !== null && mt !== undefined) {
                            body.max_tokens = mt;
                        }

                        // --------------------------------------------------
                        // 思考模式。
                        //
                        // 【实测踩坑】思考过程会消耗大量 max_tokens。
                        // 早期开思考 + maxTokens=4000 时，推理把预算吃光，
                        // content 返回空字符串 —— 表现为「模型没返回答案」，
                        // 看起来像 JSON Output 的 bug，实际是预算不够。
                        //
                        // 现在：开思考时走 ApiSettings.effectiveMaxTokens()，
                        // 预算自动提到 thinkingMaxTokens（默认 16000），
                        // 不会再出现这个问题。
                        //
                        // 若模型不支持该参数，下面的 catch 会自动去掉它重试。
                        // --------------------------------------------------
                        if (thinkingEnabled) {
                            if (wantThinking) {
                                body.thinking = { type: 'enabled' };
                                // 官方档位：low / high / max
                                // 【v2.49】高正确率模式 → 固定 max
                                body.reasoning_effort = highAcc ? 'max' : ApiSettings.thinking;
                            } else {
                                body.thinking = { type: 'disabled' };
                            }
                        }

                        if (useJsonMode) {
                            body.response_format = { type: 'json_object' };
                        }

                        const res = await this._request(body);

                        const choice = res && res.choices && res.choices[0];
                        const msgObj = choice && choice.message;
                        const content = msgObj && msgObj.content;

                        // 官方说明：开启 JSON Output 时偶尔会返回空内容
                        if (!content || !content.trim()) {
                            // --------------------------------------------------
                            // 诊断：把响应的关键字段打出来。
                            // 实测撞到「JSON 模式和纯文本模式都返回空内容」，
                            // 最可能的原因是模型开了【思考模式】，
                            // max_tokens 被推理过程吃光，content 变成空的，
                            // 而真正的文字在 reasoning_content 里。
                            // --------------------------------------------------
                            const diag = {
                                finish_reason: choice ? choice.finish_reason : '(无)',
                                content_len: content ? content.length : 0,
                                has_reasoning: !!(msgObj && msgObj.reasoning_content),
                                reasoning_len: (msgObj && msgObj.reasoning_content)
                                    ? msgObj.reasoning_content.length : 0,
                                usage_out: res && res.usage
                                    ? res.usage.completion_tokens : null,
                            };
                            log.warn('空内容诊断: ' + JSON.stringify(diag));

                            // 兜底：如果内容跑到 reasoning_content 里了，就用它
                            const reasoning = msgObj && msgObj.reasoning_content;
                            if (reasoning && reasoning.trim()) {
                                const parsedR = this._parseJSON(reasoning);
                                if (parsedR) {
                                    log.info('已从 reasoning_content 中解析出答案');
                                    return parsedR;
                                }
                            }

                            throw new Error(useJsonMode
                                ? '模型返回空内容（JSON Output 已知偶发问题）'
                                : '模型返回空内容');
                        }

                        const parsed = this._parseJSON(content);
                        if (!parsed) throw new Error('返回内容无法解析为 JSON');

                        const usage = res.usage || {};
                        log.debug(`Token 用量: 输入 ${usage.prompt_tokens || '?'} / `
                            + `输出 ${usage.completion_tokens || '?'}`);
                        if (!useJsonMode) {
                            log.info('已通过纯文本兜底模式取得答案');
                        }
                        return parsed;

                    } catch (e) {
                        lastErr = e;
                        log.warn(`第 ${attempt} 次调用失败:`, e.message);

                        // 如果是因为 thinking 参数不被接受，摘掉它再试，
                        // 避免因为一个可选参数导致整个流程失败
                        const m = String(e.message || '');
                        if (thinkingEnabled
                            && /thinking|unknown|unsupported|invalid.*param|400/i.test(m)) {
                            thinkingEnabled = false;
                            log.warn('thinking 参数似乎不被支持，已自动移除并重试');
                        }

                        if (attempt < totalTries) {
                            // 指数退避，应对限流；空内容问题也给一点冷却时间
                            const backoff = Math.min(800 * Math.pow(2, attempt - 1), 6000);
                            await sleep(backoff + randInt(0, 400));
                        }
                        // 从 JSON 模式切到纯文本模式时，明确提示
                        if (attempt === jsonModeTries && jsonModeTries < totalTries) {
                            log.warn('JSON 模式连续失败，切换到纯文本兜底模式重试…');
                        }
                    }
                }
                throw lastErr || new Error('调用失败');
            } finally {
                this._release();
            }
        },

        /** 容错解析：模型偶尔会用 ```json 包裹 */
        _parseJSON(text) {
            if (!text) return null;
            const tryParse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

            let r = tryParse(text);
            if (r) return r;

            // 去掉 markdown 代码块围栏
            const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
            if (fenced) {
                r = tryParse(fenced[1].trim());
                if (r) return r;
            }

            // 截取第一个 { 到最后一个 }
            const s = text.indexOf('{');
            const e = text.lastIndexOf('}');
            if (s !== -1 && e > s) {
                r = tryParse(text.slice(s, e + 1));
                if (r) return r;
            }
            return null;
        },

        /** 连通性自检 */
        async ping() {
            const r = await this.chatJSON(
                '你是一个测试助手，只输出 json。',
                '请输出 json：{"ok": true}'
            );
            return r && r.ok === true;
        },
    };

    /* ======================================================================
     * 4. 拟人化行为层
     * ==================================================================== */

    const Humanizer = {
        /** 随机停顿 */
        async pause(range) {
            const ms = randDelay(range || CFG.human.actionGapMs);
            log.debug(`停顿 ${ms}ms`);
            // 用可中断的等待：点停止后不用等它睡完
            await sleepAbortable(ms);
        },

        /**
         * 模拟鼠标移到元素上并点击。
         * 直接 el.click() 不产生 mousemove / mousedown / mouseup 序列，
         * 行为检测容易识别。这里补全事件序列。
         */
        async click(el) {
            if (!el) return false;
            if (CFG.debug.dryRun) {
                log.info('[dryRun] 本应点击:', el);
                return true;
            }

            try {
                el.scrollIntoView({ block: 'center', behavior: 'smooth' });
                await sleep(randDelay(CFG.human.clickSettleMs || [80, 240]));

                // ------------------------------------------------------------
                // 【重要】不要给 MouseEvent 传 view: window。
                //
                // 实测报错：Failed to read the 'view' property from 'UIEventInit':
                //   Failed to convert value to 'Window'.
                // 原因是脚本运行在隔离环境里，window 是被包装过的对象，
                // 不是原生 Window，构造 MouseEvent 时转换失败 →
                // 整个模拟点击抛异常 → 退回到原生 click()，
                // 拟人化轨迹就失效了（功能还在，但白做了轨迹）。
                //
                // 安全做法：用 document.defaultView（原生 Window），
                // 取不到就不传 view —— 它对点击行为本身没有影响。
                // ------------------------------------------------------------
                let nativeView = null;
                try {
                    nativeView = (document && document.defaultView) || null;
                } catch (e) { nativeView = null; }

                const mkOpts = (extra) => {
                    const o = Object.assign({
                        bubbles: true, cancelable: true,
                    }, extra);
                    if (nativeView) o.view = nativeView;
                    return o;
                };

                if (CFG.human.mouseMove) {
                    const r = el.getBoundingClientRect();
                    const x = r.left + r.width * (0.3 + Math.random() * 0.4);
                    const y = r.top + r.height * (0.3 + Math.random() * 0.4);

                    // 分几步移动过去，产生轨迹
                    const steps = randInt(4, 9);
                    const startX = x + randInt(-260, 260);
                    const startY = y + randInt(-180, 180);
                    for (let i = 1; i <= steps; i++) {
                        const t = i / steps;
                        const mx = startX + (x - startX) * t + randInt(-6, 6);
                        const my = startY + (y - startY) * t + randInt(-6, 6);
                        const opts = mkOpts({
                            clientX: Math.round(mx), clientY: Math.round(my),
                        });
                        try {
                            el.dispatchEvent(new MouseEvent('mousemove', opts));
                            document.dispatchEvent(new MouseEvent('mousemove', opts));
                        } catch (e) { /* 某些环境不接受 MouseEvent，忽略轨迹即可 */ }
                        await sleep(randDelay(CFG.human.mouseStepMs || [25, 70]));    // 鼠标轨迹每步
                    }
                }

                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2;
                const cy = r.top + r.height / 2;
                const base = mkOpts({
                    clientX: Math.round(cx), clientY: Math.round(cy), button: 0,
                });

                try {
                    el.dispatchEvent(new MouseEvent('mouseover', base));
                    el.dispatchEvent(new MouseEvent('mousedown', base));
                    await sleep(randDelay(CFG.human.clickHoldMs || [40, 120]));  // 按下到抬起
                    el.dispatchEvent(new MouseEvent('mouseup', base));
                } catch (e) {
                    log.debug('合成鼠标事件失败（不影响点击）:', e.message);
                }

                // ------------------------------------------------------------
                // 【关键】真正触发点击，且只触发一次。
                //
                // 踩过的坑：早期版本既 dispatch 合成 click，又调用 el.click()，
                // 等于点了两次。学习通的选项是「点击切换」语义
                // （再点一次会取消选中），所以两次点击恰好把答案取消了，
                // 表现为「填入后校验未通过 / 成功 0/N」。
                //
                // 实测：学习通响应原生 click()，所以优先用它，只调一次。
                // ------------------------------------------------------------
                if (typeof el.click === 'function') {
                    try {
                        el.click();
                    } catch (e) {
                        log.debug('原生 click 失败，改用合成 click:', e.message);
                        try { el.dispatchEvent(new MouseEvent('click', base)); }
                        catch (e2) { /* 两种都失败就只能放弃 */ }
                    }
                } else {
                    try { el.dispatchEvent(new MouseEvent('click', base)); }
                    catch (e) { /* 忽略 */ }
                }
                return true;
            } catch (e) {
                log.warn('模拟点击失败，回退到原生 click', e);
                try { el.click(); return true; } catch (e2) { return false; }
            }
        },

        /** 模拟真人输入（逐字） */
        async type(el, text) {
            if (!el) return false;
            if (CFG.debug.dryRun) {
                log.info('[dryRun] 本应输入:', text, '到', el);
                return true;
            }
            try {
                el.focus();
                await sleep(randDelay(CFG.human.focusMs || [80, 200]));

                // 清空
                if ('value' in el) {
                    el.value = '';
                } else {
                    el.textContent = '';
                }
                el.dispatchEvent(new Event('input', { bubbles: true }));

                const perChar = CFG.human.typingMs || [25, 80];
                const chars = String(text).split('');
                for (const ch of chars) {
                    if ('value' in el) {
                        el.value += ch;
                    } else {
                        el.textContent += ch;
                    }
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('keydown', { bubbles: true, key: ch }));
                    el.dispatchEvent(new Event('keyup', { bubbles: true, key: ch }));
                    // 打字速度走配置（可被节奏缩放）；偶尔停顿一下更像真人
                    await sleep(chance(0.08)
                        ? randDelay(perChar) * 3
                        : randDelay(perChar));
                }

                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('blur', { bubbles: true }));
                return true;
            } catch (e) {
                log.warn('模拟输入失败，回退到直接赋值', e);
                try {
                    el.value = text;
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                } catch (e2) { return false; }
            }
        },

        /** 随机走神 */
        async maybeIdle() {
            if (Abort.isOn) return;
            if (chance(CFG.human.idleChance)) {
                const ms = randDelay(CFG.human.idleMs);
                log.info(`模拟走神，暂停 ${(ms / 1000).toFixed(0)} 秒…`);
                // 可中断：走神最长十几秒，点停止要能立刻醒来
                await sleepAbortable(ms);
            }
        },

        /**
         * 正确率上限：以一定概率把这题标记为「应故意答错」。
         * 100% 正确率是不可能的人类数据，这是最容易被风控标记的点。
         */
        shouldFakeWrong() {
            return CFG.human.wrongRate > 0 && chance(CFG.human.wrongRate);
        },
    };

    /* ======================================================================
     * 5. 题目解析模块
     * ==================================================================== */

    const QuizParser = {
        /** 从题干文字判断题型 */
        detectType(stemText, optionCount, hasInput) {
            const t = (stemText || '').replace(/\s/g, '');
            if (/多选/.test(t)) return 'multiple';
            if (/判断/.test(t)) return 'judge';
            if (/填空/.test(t)) return 'fill';
            if (/简答|论述|名词解释/.test(t)) return 'short';
            if (/单选|选择/.test(t)) return 'single';
            // 类型标识缺失时按结构推断
            if (hasInput && optionCount >= 2) return 'single';
            if (hasInput) return 'fill';
            return 'short';
        },

        typeLabel(type) {
            return {
                single: '单选题', multiple: '多选题', judge: '判断题',
                fill: '填空题', short: '简答题',
            }[type] || '未知题型';
        },

        /** 抓取页面上所有题目 */
        parseAll() {
            const sel = CFG.selectors.quiz;

            // 【v2.36】按帧找：学习通的章节测验常常挂在同源 iframe 里，
            // 只在 document 上找会一个都捞不到（现场日志就是
            // 「题目容器: DIV#pageDiv.ans-cc / 共解析到 0 道题」）。
            let frames = [window];
            try { frames = TaskPoint._windows() || [window]; } catch (e) { /* 忽略 */ }

            let items = [];
            for (const w of frames) {
                let doc = null;
                try { doc = w.document; } catch (e) { continue; }
                if (!doc) continue;

                const markerCount = this._countMarkers(doc);

                // 1) 一页多题（有 2 个以上题号行）：必须按题号切成一道一容器。
                //    否则配置选择器会命中 .ans-cc 这种"整页"容器，
                //    把 84 道题当成一道，选项收出三四百个（真实事故）。
                if (markerCount >= 2) {
                    const byNo = this._splitByQuestionMarker(doc);
                    if (byNo.length) {
                        log.info(`按题号切分出 ${byNo.length} 道题`);
                        items = items.concat(byNo);
                        continue;
                    }
                }

                // 2) 配置选择器（剔除"装了好几个题号"的整页容器）
                const bySel = pickAll(sel.questionItem, doc)
                    .filter(el => this._countMarkers(el) <= 1);
                if (bySel.length) { items = items.concat(bySel); continue; }

                // 3) 按「1 【单选题】…」这种题型标记找
                const byMark = this._findByTypeMarker(doc);
                if (byMark.length) {
                    log.info(`按题型标记找到 ${byMark.length} 个题目容器`);
                    items = items.concat(byMark);
                    continue;
                }

                // 3) 通用启发式（结构特征）
                if (sel.heuristicFallback !== false) {
                    const h = this._heuristicFindItems(doc);
                    if (h.length) items = items.concat(h);
                }
            }

            // 去重（父容器已包含子容器时只留父）
            items = items.filter((el, i) => !items.some((o, j) => j !== i && o !== el && o.contains(el)));

            if (!items.length) {
                log.debug('未找到题目容器');
                return [];
            }

            const questions = [];
            items.forEach((item, idx) => {
                try {
                    const q = this._parseOne(item, idx + 1);
                    if (q) questions.push(q);
                } catch (e) {
                    log.warn(`第 ${idx + 1} 题解析失败:`, e);
                }
            });

            log.info(`共解析到 ${questions.length} 道题`);
            return questions;
        },

        /** 数一数一段文字里出现了几个「题号 + 题型」标记 */
        _countMarkers(node) {
            try {
                const t = node.textContent || '';
                const re = /\d{1,3}\s*[\.、]\s*[\(（]?\s*(单选题|多选题|判断题|填空题|简答题)/g;
                let n = 0;
                while (re.exec(t)) { n++; if (n > 20) break; }
                return n;
            } catch (e) { return 0; }
        },

        /**
         * 按题号切分成一道道题（v2.39.1）。
         * ------------------------------------------------------------------
         * 长测验页（比如 84 道单选）里，题目是「1.(单选题,1分) 题干 / 选项…」这样
         * 一路排下来的。以前靠"结构相似"去猜，很容易把好几道题装进同一个容器，
         * 变成一道 84 题的超级大题。
         *
         * 这里改成以「题号行」为锚：题号行的文字很短（≤40 字）且形如
         * 「1.(单选题,1分)」；往上找第一个既能装下选项、又【只含这一个题号】
         * 的祖先，就正好是一道题。
         */
        _splitByQuestionMarker(doc) {
            const root = doc || document;
            const out = [];
            const MARK = /^\s*\d{1,3}\s*[\.、]\s*[\(（]?\s*(单选题|多选题|判断题|填空题|简答题)/;

            let nodes;
            try { nodes = root.querySelectorAll('div, p, h3, h4, h5, section, li'); }
            catch (e) { return out; }

            for (const el of nodes) {
                let t = '';
                try { t = (el.textContent || '').trim(); } catch (e) { continue; }
                if (!t || t.length > 40) continue;
                if (!MARK.test(t)) continue;

                let node = el.parentElement;
                let best = null;
                for (let d = 0; d < 5 && node; d++) {
                    let optCnt = 0;
                    try {
                        optCnt = (this._heuristicFindOptions(node) || []).length;
                    } catch (e) { optCnt = 0; }
                    if (optCnt >= 2 && this._countMarkers(node) === 1) {
                        best = node;
                        break;
                    }
                    node = node.parentElement;
                }
                if (!best) continue;
                if (out.indexOf(best) >= 0) continue;
                out.push(best);
            }

            try {
                out.sort((a, b) => (a.compareDocumentPosition(b)
                    & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
            } catch (e) { /* 忽略 */ }
            return out;
        },
        /**
         * 按题型标记找题目容器（v2.36 新增）。
         * ------------------------------------------------------------------
         * 学习通章节测验的题干形如「1 【单选题】 ……」，这类页面
         * （#pageDiv.ans-cc 那一套）的类名不在我们的选择器里，
         * 结构启发式又容易把整个 #pageDiv 当成一道题 → 解析出 0 题。
         *
         * 这里换个锚点：先找「带题号 + 题型词」的那一行，再往上爬
         * 最多 4 层，找到第一个能识别出 ≥2 个选项的祖先，就是这题的容器。
         */
        _findByTypeMarker(doc) {
            const root = doc || document;
            const out = [];
            const RE = /^\s*\d{1,2}\s*[\.、）\)]?\s*【?\s*(单选|多选|判断|填空|简答)题/;

            let nodes;
            try { nodes = root.querySelectorAll('div, p, h3, h4, h5, li, span, td'); }
            catch (e) { return out; }

            for (const el of nodes) {
                let t = '';
                try { t = (el.textContent || '').trim(); } catch (e) { continue; }
                if (!t || t.length > 600) continue;
                if (!RE.test(t)) continue;

                // 往上找带选项的祖先
                let node = el;
                let best = null;
                for (let d = 0; d < 4 && node; d++) {
                    let opts = [];
                    try { opts = this._heuristicFindOptions(node) || []; } catch (e) { opts = []; }
                    // 只含一个题号的祖先才算"这一题"，否则会把整页装进去
                    if (opts.length >= 2 && this._countMarkers(node) === 1) {
                        best = node;
                        break;
                    }
                    node = node.parentElement;
                }
                if (!best) continue;

                // 同一容器别收两遍（父包含子时留父）
                if (out.some(x => x === best || x.contains(best))) continue;
                for (let i = out.length - 1; i >= 0; i--) {
                    if (best.contains(out[i])) out.splice(i, 1);
                }
                out.push(best);
            }

            try {
                out.sort((a, b) => (a.compareDocumentPosition(b)
                    & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
            } catch (e) { /* 忽略 */ }
            return out;
        },
        /**
         * 启发式题目探测
         * ------------------------------------------------------------------
         * 不依赖任何固定类名，靠「结构特征」找题干容器：
         *
         *   1. 容器里有 2~8 个平级的、结构相似的子项（选项）
         *   2. 容器文字里有题号（"1." "1、" "第1题"）或题型词（单选题/判断题）
         *   3. 容器不是导航、菜单、页脚
         *
         * 找到的容器会加一个临时标记类，供后续解析复用。
         */
        _heuristicFindItems(doc) {
            const root = doc || document;
            const results = [];
            const seen = new Set();

            // 排除明显不是题目的区域
            const isExcluded = (el) => {
                const t = (el.tagName || '').toLowerCase();
                if (['nav', 'header', 'footer', 'script', 'style'].includes(t)) return true;
                const cls = (el.className && typeof el.className === 'string')
                    ? el.className : '';
                const id = el.id || '';
                return /catalog|menu|nav|footer|header|sidebar|panel|cx-auto/i
                    .test(cls + ' ' + id);
            };

            // 题干的文字特征
            const hasQuestionSignal = (text) => {
                if (!text || text.length < 4) return false;
                // 题号：1. / 1、/ 1） / 第1题
                const numSignal = /(^|\s)\d{1,2}\s*[\.、）\)]/.test(text)
                    || /第\s*\d+\s*题/.test(text);
                // 题型词
                const typeSignal = /单选题|多选题|判断题|填空题|简答题|【.*题.*】|\[.*题.*\]/
                    .test(text);
                return numSignal || typeSignal;
            };

            // 找出所有「像一道题」的容器
            const all = root.querySelectorAll('div, li, section, article');
            for (const el of all) {
                if (isExcluded(el)) continue;
                if (seen.has(el)) continue;

                const kids = Array.from(el.children);
                if (kids.length < 2 || kids.length > 12) continue;

                // 【重要】题目容器本身不需要「子元素同标签」。
                // 一道题的典型结构是：<p>题干</p> + <div>选项组</div>，
                // 两个子元素标签并不相同。
                // 「同标签」是【选项组】的特征，不是题目容器的特征。
                //
                // 所以这里只要求：容器内部【存在】一组同标签的兄弟元素（那就是选项组），
                // 或者容器文字里有明显的题干特征。
                const hasOptionGroup = kids.some(k => {
                    const gk = Array.from(k.children);
                    if (gk.length < 2 || gk.length > 8) return false;
                    const tc = {};
                    gk.forEach(x => { tc[x.tagName] = (tc[x.tagName] || 0) + 1; });
                    return Math.max(...Object.values(tc)) >= 2;
                });

                // 容器自身要有题干特征
                const ownText = (el.textContent || '').trim();
                if (!hasQuestionSignal(ownText)) continue;
                if (ownText.length > 3000) continue;   // 太大，多半是整页容器

                // 至少要能组成一道题：
                //   有选项组，或者有输入框（填空题/简答题）
                const hasInput = el.querySelector(
                    'textarea, input[type="text"], [contenteditable="true"]');
                if (!hasOptionGroup && !hasInput) continue;

                // 容器不应包含另一个已选中的容器（避免嵌套重复）
                if (results.some(r => r.contains(el) || el.contains(r))) continue;

                seen.add(el);
                results.push(el);
            }

            // 按文档顺序排序，保证题号顺序正确
            results.sort((a, b) => {
                const pos = a.compareDocumentPosition(b);
                if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
                if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
                return 0;
            });

            return results;
        },

        /**
         * 判断某个元素「像不像一个选项」。
         * 用于把题干从选项组里剔除出去。
         */
        _looksLikeOption(el) {
            if (!el) return false;
            // 含原生输入控件 → 基本可以确定是选项
            try {
                if (el.querySelector
                    && el.querySelector('input[type="radio"], input[type="checkbox"]')) {
                    return true;
                }
            } catch (e) { /* 忽略 */ }

            const t = (el.textContent || '').trim();
            if (!t || t.length > 200) return false;
            // 以选项字母开头：A、/ A. / (A) / A 空格 / 甚至 "A球鞋" 这种连写
            return /^[（(\[]?\s*[A-Ha-h](\s|[）)\].、:：]|\S)/.test(t);
        },

        /**
         * 启发式选项探测
         * ------------------------------------------------------------------
         * 在题目容器内找「选项组」：一组数量 2~8、标签相同、各有文字的子元素。
         *
         * 【实测踩坑】早期版本只要求「同标签兄弟 + 有文字」，
         * 而且取「最深的」那一组。
         *
         * 但弹题的结构往往是：
         *   <div class="popDiv">
         *     <div>多选题 动物废弃物的收集符合？</div>   ← 题干，也是 div！
         *     <div class="row"><input><label>A、...</label></div>
         *     <div class="row">...</div> ×3
         *   </div>
         * 于是 5 个 div 全被当成选项 —— 题干混进来后，
         * A/B/C/D 标签【整体错位】：AI 说选 ABC，实际点到题干和错误的选项上。
         * 用户反馈的「多选题填不进去」正是这个原因。
         *
         * 现在改为：
         *   1. 先把「不像选项」的成员剔除（题干、说明文字）
         *   2. 多个候选组时按「像选项的程度」打分，同分再取更深的
         *   3. 剔除后不足 2 个就退回未过滤的结果（保证兼容性）
         */
        _heuristicFindOptions(item) {
            if (!item) return [];

            const candidates = [];

            const scan = (el, depth) => {
                if (!el || !el.children) return;
                const kids = Array.from(el.children);
                if (kids.length >= 2 && kids.length <= 8) {
                    const byTag = {};
                    kids.forEach(k => {
                        byTag[k.tagName] = (byTag[k.tagName] || 0) + 1;
                    });
                    const sameTag = Math.max(...Object.values(byTag));
                    // 至少 2 个同标签兄弟，且各自有文字
                    if (sameTag >= 2) {
                        const withText = kids.filter(k =>
                            (k.textContent || '').trim().length >= 1);
                        // 选项文字不应太长（超过 200 字多半不是选项）
                        const okLen = withText.length >= 2 && withText.every(k =>
                            (k.textContent || '').trim().length <= 200);

                        if (okLen) {
                            // 剔除不像选项的成员（题干等）
                            const filtered = withText.filter(k => this._looksLikeOption(k));
                            const group = filtered.length >= 2 ? filtered : withText;
                            candidates.push({
                                els: group,
                                depth: depth,
                                score: this._scoreOptionGroup(group),
                            });
                        }
                    }
                }
                // 递归（限制深度，避免性能问题）
                if (depth < 6) {
                    Array.from(el.children).forEach(k => scan(k, depth + 1));
                }
            };

            scan(item, 0);
            if (!candidates.length) return [];

            // 分数高的优先；同分取更深的（更贴近真实选项行）
            candidates.sort((a, b) => (b.score - a.score) || (b.depth - a.depth));
            return candidates[0].els;
        },

        /** 给候选选项组打分：越像选项分越高 */
        _scoreOptionGroup(els) {
            let score = 0;
            let letterHits = 0;
            const seenLetters = new Set();

            els.forEach((el) => {
                // 含原生输入控件 → 很可能是选项
                try {
                    if (el.querySelector
                        && el.querySelector('input[type="radio"], input[type="checkbox"]')) {
                        score += 3;
                    }
                } catch (e) { /* 忽略 */ }

                const t = (el.textContent || '').trim();

                // 以字母标记开头
                const m = t.match(/^[（(\[]?\s*([A-Ha-h])\s*[）)\].、:：]/);
                if (m) {
                    score += 2;
                    letterHits++;
                    seenLetters.add(m[1].toUpperCase());
                } else if (/^[A-Ha-h]\s*\S/.test(t)) {
                    score += 1;
                    seenLetters.add(t[0].toUpperCase());
                }

                // 文字过长 → 可能是题干
                if (t.length > 120) score -= 1;
            });

            // 字母标记互不相同 → 更像一组选项
            if (letterHits >= 2 && seenLetters.size === letterHits) score += 2;

            return score;
        },

        _parseOne(item, index) {
            // 题干
            const stemEl = pick(CFG.selectors.quiz.questionStem, item);
            let stem = '';
            let stemFromClone = false;

            if (stemEl && stemEl !== item) {
                stem = (stemEl.textContent || '');
            } else {
                // 【v2.39】直接读网页文本：把题目容器复制一份、删掉选项节点、
                // 取剩下的文字。比"拿选项文字去题干里找截断点"稳得多 ——
                // 判断题选项只有「对」「错」一个字，找截断点必然误判。
                try {
                    const clone = item.cloneNode(true);
                    // 只删「选项容器」，不删 optionText（里面含 a 之类，
                    // 题干里的链接会被一起删掉）。
                    const optSel = [].concat(
                        CFG.selectors.quiz.optionList || []
                    ).join(',');
                    if (optSel) {
                        clone.querySelectorAll(optSel).forEach(n => n.remove());
                    }
                    stem = clone.textContent || '';
                    stemFromClone = true;
                } catch (e) {
                    stem = item.textContent || '';
                }
            }
            stem = stem.trim();
            // 【v2.39.2】护栏二：题干超过 1200 字，基本可以断定把整页框进来了
            if (stem.length > 1200) {
                log.warn(`第 ${index} 题：题干 ${stem.length} 字 —— 疑似整页，跳过这道`);
                return null;
            }

            // 【v2.37】题型判定必须用「剥离选择题型标记之前」的原文，
            // 因为很多页面没有独立的题型标签，标记就在题干开头。
            const stemForType = stem;

            // 题型标识
            const typeEl = pick(CFG.selectors.quiz.questionType, item);
            const typeHint = typeEl ? (typeEl.textContent || '') : '';

            // 选项：三级降级查找
            let optionEls = pickAll(CFG.selectors.quiz.optionList, item);
            let optSource = '配置选择器';

            // 兜底 1：按结构特征找 —— 题目容器里
            // 「数量 2~8、彼此标签相同、各自有文字」的那一组子元素
            if (!optionEls.length) {
                optionEls = this._heuristicFindOptions(item);
                optSource = '结构启发式';
            }

            // 兜底 2：从输入控件反推。
            // 有些版本的选项是「自定义样式的 div + 隐藏的原生 input」，
            // 或者在 ul/li 之外用别的容器。只要容器里有 >=2 个
            // radio/checkbox，就能用它们反推出每个选项可点击的元素。
            if (!optionEls.length) {
                try {
                    const rawInputs = Array.from(item.querySelectorAll(
                        'input[type="radio"], input[type="checkbox"]'));

                    if (rawInputs.length >= 2) {
                        optionEls = rawInputs.map((inp) => {
                            // 优先 label[for=id]
                            let target = null;
                            try {
                                if (inp.id) {
                                    target = item.querySelector(
                                        'label[for="' + inp.id + '"]');
                                }
                            } catch (e) { target = null; }

                            // 其次包裹它的 label
                            if (!target && inp.closest) {
                                try { target = inp.closest('label'); }
                                catch (e) { target = null; }
                            }
                            // 再其次最近的块级父元素
                            if (!target && inp.parentElement) {
                                target = inp.parentElement;
                            }
                            // 结果元素要能显示文字，否则退回 input 的父级
                            if (target && !(target.textContent || '').trim()
                                && target.parentElement) {
                                target = target.parentElement;
                            }
                            return target || inp;
                        }).filter(Boolean);

                        if (optionEls.length >= 2) {
                            optSource = '输入控件反推';
                        } else {
                            optionEls = [];
                        }
                    }
                } catch (e) { /* 忽略 */ }
            }

            if (!optionEls.length) {
                log.warn(`第 ${index} 题：选项解析失败（三级降级都没命中）`);
                log.warn('  题目容器: ' + (item.tagName || '?')
                    + (item.id ? '#' + item.id : '')
                    + (typeof item.className === 'string' && item.className
                        ? '.' + item.className.trim().split(/\s+/).join('.') : ''));
            } else {
                log.debug(`第 ${index} 题：${optSource}找到 ${optionEls.length} 个选项`);
            }

            const options = [];
            optionEls.forEach((optEl, i) => {
                const textEl = pick(CFG.selectors.quiz.optionText, optEl);
                let text = ((textEl || optEl).textContent || '').trim();
                // 去掉开头的 "A." "A、" "A、" 之类
                const label = String.fromCharCode(65 + i);
                text = text.replace(/^[A-Za-z][\.\、\:：\s]+/, '').trim();
                if (text) options.push({ label, text, el: optEl });
            });

            // 【v2.39.2】护栏一：一道题不会有 27 个以上选项。
            // 出现这么多，只可能是容器选错（整页被当成一道题）。
            if (options.length > 26) {
                log.warn(`第 ${index} 题：收出 ${options.length} 个选项 —— 容器选错，跳过这道`);
                return null;
            }

            // 输入框
            const inputs = pickAll(CFG.selectors.quiz.textInput, item)
                .filter(el => isVisible(el) || el.tagName === 'TEXTAREA');

            // 去掉题干里混入的选项文字
            //
            // 【v2.38】以前是拿「第一个选项的前 12 个字」去题干里找，
            // 判断题的选项只有「对」「错」一个字 —— 题干里随便一个"对"
            // 字都会被当成选项起点，题干被从中间截断，模型看到的是残句。
            // 现在要求：选项文字至少 2 个字，而且截断点之后的文字里
            // 确实还拼得出两个以上选项，才允许截断。
            if (options.length && !stemFromClone) {
                const firstOptText = String(options[0].text || '').trim();
                if (firstOptText.length >= 2) {
                    const cut = stem.indexOf(firstOptText);
                    if (cut > 10) {
                        const rest = stem.slice(cut);
                        const hits = options.filter(o =>
                            o.text && rest.includes(o.text)).length;
                        if (hits >= Math.min(2, options.length)) {
                            stem = stem.slice(0, cut).trim();
                        }
                    }
                }
            }
            // 去掉题型前缀
            stem = stem.replace(/^\s*[（(]?\s*(单选题|多选题|判断题|填空题|简答题|论述题)\s*[)）]?\s*/i, '').trim();
            stem = stem.replace(/^\d+[\.\、]\s*/, '').trim();
            // 【v2.38】排版噪音：连续空白、末尾空的括号占位
            stem = stem.replace(/[\s\u00a0]+/g, ' ').trim();
            stem = stem.replace(/[（(]\s*[）)]\s*$/, '').trim();

            // 【v2.38】题干若把选项也一起框进来（整块容器常见），
            // 从尾部把「和某个选项一模一样」的那段削掉。
            if (options.length) {
                for (let k = options.length - 1; k >= 0; k--) {
                    const t = String(options[k].text || '').trim();
                    if (!t) continue;
                    if (stem.endsWith(t)) {
                        stem = stem.slice(0, stem.length - t.length).trim();
                    }
                }
            }

            if (!stem) return null;

            const type = this.detectType(typeHint + ' ' + stemForType, options.length, inputs.length > 0);

            const q = {
                index,
                type,
                typeLabel: this.typeLabel(type),
                stem,
                options,
                inputs,
                el: item,
            };
            // 【v2.38】把解析出来的题干/选项原样打出来 —— 题目答得对不对，
            // 第一嫌疑就是这里的文字是不是完整的。
            log.info(`第 ${index} 题 [${q.typeLabel}] ${stem.slice(0, 120)}`
                + (stem.length > 120 ? '…' : '')
                + (options.length
                    ? ' | 选项 ' + options
                        .map(o => o.label + '.' + String(o.text).slice(0, 14)).join(' ')
                    : ''));
            return q;
        },
    };

    /* ======================================================================
     * 6. 填答模块
     * ==================================================================== */

    const AnswerFiller = {
        /**
         * 把 AI 返回的答案填到页面上。
         * @returns {boolean} 是否成功填入
         */
        async fill(question, answerObj) {
            switch (question.type) {
                case 'single': return this._fillChoice(question, answerObj, false);
                case 'multiple': return this._fillChoice(question, answerObj, true);
                case 'judge': return this._fillJudge(question, answerObj);
                case 'fill': return this._fillText(question, answerObj, true);
                case 'short': return this._fillText(question, answerObj, false);
                default:
                    log.warn(`未知题型，跳过: ${question.type}`);
                    return false;
            }
        },

        /** 把 AI 的答案统一成字母数组 */
        _toLetters(raw, options) {
            let arr = [];
            if (Array.isArray(raw)) arr = raw.slice();
            else if (raw === null || raw === undefined) arr = [];
            else {
                const s = String(raw);
                // 模型经常把多选答案写成 "ABC" 这种连续字母串。
                // 必须先拆成单个字母，否则会被当成一个整体、只取到首字母。
                if (/^\s*[A-Za-z]{2,}\s*$/.test(s)) {
                    arr = s.trim().toUpperCase().split('');
                } else {
                    arr = s.split(/[,，、\s;；\/|]+/);
                }
            }

            const letters = [];
            const pushLetter = (ch) => {
                const idx = ch.charCodeAt(0) - 65;
                if (idx >= 0 && idx < options.length) letters.push(ch);
            };

            arr.forEach(a => {
                const rawText = String(a).trim();
                if (!rawText) return;
                const s = rawText.toUpperCase();

                // 1) 纯字母（"A" / "AB" 已在上面拆开）→ 直接当选项号
                if (/^[A-Z]{1,2}$/.test(s)) {
                    s.split('').forEach(pushLetter);
                    return;
                }

                // 2) "A." "A、" "(A)" "选项A" "答案：A" 这类
                const m = s.match(
                    /^(?:选项|答案|选)?\s*[\(（]?\s*([A-Z])\s*[\)）]?\s*[\.、:：,，]?\s*$/
                );
                if (m) { pushLetter(m[1]); return; }

                // 3) 含中文 → 按选项文字反查（先精确、再互为子串）
                //
                // 【v2.37 修】以前是先拿 "第一个 A-Z 字母"，于是
                // 模型答「社会保障」这种带英文缩写的文字时会被抓成字母 A/B，
                // 直接投错选项。中文答案必须走文字匹配。
                if (/[\u4e00-\u9fa5]/.test(rawText)) {
                    let found = options.find(o => o.text === rawText);
                    if (!found) found = options.find(o => o.text.includes(rawText));
                    if (!found) found = options.find(o => rawText.includes(o.text));
                    if (found) { pushLetter(found.label); return; }
                }

                // 4) 兜底：只认「长的像选项号」的首字母
                const m2 = s.match(/[A-Z]/);
                if (m2) pushLetter(m2[0]);
            });
            return Array.from(new Set(letters));
        },

        /** 打乱顺序后点击，避免总是从 A 开始点 */
        /**
         * 判断某个选项当前【是否已被选中】。
         * ------------------------------------------------------------------
         * 【为什么必须能判断状态】
         * 学习通的选项是「点击切换」语义 —— 已选中的再点一次会【取消】。
         * 所以任何"再填一次"的动作（校验失败重试、脚本被触发两次）
         * 都会把已经选好的答案点没，表现为「选上后又取消」。
         *
         * 只要能在点击前读出状态，就能做到幂等：
         * 已选中的跳过，未选中的才点。
         */
        _isOptionSelected(el) {
            if (!el) return false;

            // 学习通各种版本用过的"选中"标记
            const SELECTED_SEL = [
                'input[type="radio"]:checked',
                'input[type="checkbox"]:checked',
                '.check_answer',      // 学习通经典样式
                '.cur',               // 部分版本用这个
                '.selected',
                '.is-checked',
                '[aria-checked="true"]',
            ].join(', ');

            try {
                // 1. 元素自身
                if (el.matches && el.matches(SELECTED_SEL)) return true;
                // 2. 元素内部（原生 input 或内层标记）
                if (el.querySelector && el.querySelector(SELECTED_SEL)) return true;
            } catch (e) { /* 忽略 */ }

            return false;
        },

        /* ------------------------------------------------------------------
         * 「已点击」记录
         * ------------------------------------------------------------------
         * 【为什么必须记】学习通选项是【点击切换】语义：
         *   已选中的再点一次 = 取消选择。
         *
         * 而校验(verify)在识别不了这种选项样式时会误判成"没选上"，
         * 于是触发重试 → 第二次点击 → 把刚选好的取消了。
         * 用户看到的「勾选了 2 次反而没选上」就是这个。
         *
         * 所以：只要这一轮我们【点过】这个选项，就不再点第二次，
         * 而且校验遇到"点过但读不出状态"时返回 null（禁止重试）。
         * ------------------------------------------------------------------ */
        _clicked: null,

        _resetClicked() {
            try { this._clicked = new WeakSet(); }
            catch (e) { this._clicked = null; }
        },

        _markClicked(el) {
            try { if (this._clicked && el) this._clicked.add(el); }
            catch (e) { /* 忽略 */ }
        },

        _wasClicked(el) {
            try { return !!(this._clicked && el && this._clicked.has(el)); }
            catch (e) { return false; }
        },

        /**
         * 这一题的"选中状态"是否可被检测。
         * ------------------------------------------------------------------
         * 满足任一条件就算可检测：
         *   1. 已有某个选项报告"已选中" → 这种样式我们认识
         *   2. 选项里含原生 radio/checkbox → 一定能读 .checked
         *      （哪怕当前是未选中，也是可信的 false）
         *
         * 两个都不满足时返回 false，表示"看不懂这种样式"。
         * 这时绝不能因为"校验失败"就去重试 —— 会取消已选答案。
         */
        _canDetectSelection(question) {
            if (!question || !question.options) return false;
            try {
                // 1. 已有选中项 → 样式认识
                if (question.options.some(o => this._isOptionSelected(o.el))) {
                    return true;
                }
                // 2. 含原生输入控件 → 状态一定可读
                return question.options.some((o) => {
                    try {
                        return !!(o.el && o.el.querySelector
                            && o.el.querySelector(
                                'input[type="radio"], input[type="checkbox"]'));
                    } catch (e) { return false; }
                });
            } catch (e) {
                return false;
            }
        },

        async _fillChoice(question, answerObj, isMultiple) {
            const letters = this._toLetters(answerObj.answer, question.options);

            // 诊断：把「AI 给了什么」和「页面上解析出什么」都打出来。
            // 多选题填不进去时，这两项一看就知道问题在哪。
            log.info(`第 ${question.index} 题：AI 答案=`
                + JSON.stringify(answerObj.answer)
                + `，页面选项=${question.options.length} 个`
                + `[${question.options.map(o => o.label).join('')}]`
                + `，匹配到 [${letters.join('')}]`);

            if (!letters.length) {
                log.warn(`第 ${question.index} 题：无法把 AI 答案映射到页面选项`);
                if (!question.options.length) {
                    log.warn('  → 页面上一个选项都没解析出来，'
                        + '说明 selectors.quiz.optionList 需要更新');
                    // 把题目容器的结构打到面板，便于精确修选择器
                    try {
                        const html = question.el && question.el.outerHTML
                            ? question.el.outerHTML.slice(0, 700) : '(无)';
                        log.warn('  题目容器 HTML: ' + html);
                    } catch (e) { /* 忽略 */ }
                } else {
                    log.warn('  → 选项解析出来了但字母不匹配，'
                        + '检查 AI 返回的答案格式');
                    question.options.slice(0, 4).forEach(o => {
                        log.warn(`     ${o.label}: ${o.text.slice(0, 30)}`);
                    });
                }
                return false;
            }

            const targets = shuffle(
                question.options.filter(o => letters.includes(o.label))
            );

            let skipped = 0;

            for (const opt of targets) {
                // 点停止后立刻不再点下一个选项
                if (Abort.isOn) {
                    log.warn('已收到停止指令，中断填答');
                    return false;
                }

                // ----------------------------------------------------------
                // 【关键】先判断当前状态，已选中的【跳过不点】。
                //
                // 学习通是「点击切换」语义，再点一次会取消。
                // 早期版本无条件点一遍，于是校验失败重试时
                // 把刚选好的答案全部点了回来 ——
                // 用户反馈的「多选题选上后再取消」就是这个原因。
                //
                // 再加一道【已点击】判断：这一轮点过的一律不再点，
                // 哪怕状态读不出来也一样 —— 宁可不动，也不能点成取消。
                // ----------------------------------------------------------
                if (this._isOptionSelected(opt.el)) {
                    skipped++;
                    log.debug(`第 ${question.index} 题 ${opt.label} 已选中，跳过`);
                    continue;
                }
                if (this._wasClicked(opt.el)) {
                    skipped++;
                    log.info(`第 ${question.index} 题 ${opt.label} 本轮已经点过，`
                        + `不再点第二次（再点会取消选中）`);
                    continue;
                }

                let clickable = null;
                try {
                    clickable = pick(CFG.selectors.quiz.optionInput, opt.el);
                } catch (e) { clickable = null; }
                if (!clickable && opt.el && opt.el.querySelector) {
                    try { clickable = opt.el.querySelector('input'); } catch (e) { }
                }
                if (!clickable) clickable = opt.el;

                const how = clickable === opt.el ? '选项本身' : '内部输入控件';
                log.info(`第 ${question.index} 题选 ${opt.label}. `
                    + `${opt.text.slice(0, 20)}（点击${how}）`);
                await Humanizer.click(clickable);
                // 记下来：这一轮绝不对同一个选项点第二次
                this._markClicked(opt.el);
                // 【改】这里原来是硬编码 [400,1200]，不走节奏缩放，
                // 所以调「极速」也不快。现在走配置，可被缩放。
                await Humanizer.pause(CFG.human.optionClickMs);
            }

            if (skipped) {
                log.info(`第 ${question.index} 题：${skipped} 个选项本来就已选中，`
                    + `已跳过（避免点击切换成取消）`);
            }

            return true;
        },

        async _fillJudge(question, answerObj) {
            const raw = String(answerObj.answer || '').trim();
            const isTrue = /^(对|正确|是|true|T|√|A)$/i.test(raw);
            const isFalse = /^(错|错误|否|false|F|×|B)$/i.test(raw);

            let targetLabel = null;
            if (isTrue) targetLabel = 'A';
            else if (isFalse) targetLabel = 'B';
            else {
                log.warn(`第 ${question.index} 题：判断题答案无法识别 ->`, raw);
                return false;
            }

            const opt = question.options.find(o => o.label === targetLabel);
            if (!opt) {
                log.warn(`第 ${question.index} 题：找不到选项 ${targetLabel}`);
                return false;
            }
            log.info(`第 ${question.index} 题判断为 ${isTrue ? '对' : '错'}`);

            // ----------------------------------------------------------
            // 【修 bug】以前这里【无条件点击】。
            // 但判断题也是「点击切换」：如果这个答案本来就选中了，
            // 再点一次就取消了 —— 表现就是「选了反而没选上」。
            //
            // 所以先判断状态：已经选中、或者本轮已点过 → 不再点。
            // ----------------------------------------------------------
            if (this._isOptionSelected(opt.el)) {
                log.info(`第 ${question.index} 题已经是目标答案，跳过点击`);
                return true;
            }
            if (this._wasClicked(opt.el)) {
                log.info(`第 ${question.index} 题本轮已经点过，不再点第二次`);
                return true;
            }

            const clickable = pick(CFG.selectors.quiz.optionInput, opt.el) || opt.el;
            await Humanizer.click(clickable);
            this._markClicked(opt.el);
            return true;
        },

        /**
         * 填空题 / 简答题填答。
         * ------------------------------------------------------------------
         * 【填空的三种情况都要处理】
         *   A. 多个空 + 多个答案  → 一一对应
         *   B. 一个输入框 + 多个答案 → 合成一个字符串（用 blankJoin 连接）
         *      （学习通很多填空题是整段一个输入框，空与空之间用分号）
         *   C. 答案个数与空个数不等 → 按能填的填，其余留空并告警
         *
         * 【修掉的 bug】原来答案不够时会用 answers[0] 去填剩下的空，
         * 等于把同一个答案重复贴到每个空里 —— 基本必错。
         */
        async _fillText(question, answerObj, isMultiBlank) {
            let answers = answerObj.answer;
            if (!Array.isArray(answers)) answers = [answers];
            answers = answers
                .map(a => String(a == null ? '' : a).trim())
                .filter(s => s !== '');

            const inputs = question.inputs || [];
            if (!inputs.length) {
                log.warn(`第 ${question.index} 题：找不到输入框`);
                return false;
            }
            if (!answers.length) {
                log.warn(`第 ${question.index} 题：AI 没有给出可填内容`);
                return false;
            }

            // ---- 情况 B：一个输入框，多个答案 → 合并 ----
            if (inputs.length === 1 && answers.length > 1) {
                const joined = answers.join(CFG.human.blankJoin || '；');
                log.info(`第 ${question.index} 题：单个输入框，`
                    + `把 ${answers.length} 个答案合并填入`);
                await Humanizer.type(inputs[0], joined);
                await Humanizer.pause(CFG.human.blankGapMs);
                return true;
            }

            // ---- 情况 A / C：一一对应，能填多少填多少 ----
            const n = Math.min(inputs.length, answers.length);
            for (let i = 0; i < n; i++) {
                log.info(`第 ${question.index} 题填空 ${i + 1}: `
                    + `${answers[i].slice(0, 30)}`);
                await Humanizer.type(inputs[i], answers[i]);
                await Humanizer.pause(CFG.human.blankGapMs);
            }

            if (answers.length < inputs.length) {
                log.warn(`第 ${question.index} 题：共 ${inputs.length} 个空，`
                    + `但只给了 ${answers.length} 个答案 —— `
                    + `剩下的 ${inputs.length - answers.length} 个空保持空白，请人工补`);
            } else if (answers.length > inputs.length) {
                log.warn(`第 ${question.index} 题：共 ${inputs.length} 个空，`
                    + `但给了 ${answers.length} 个答案 —— `
                    + `多出的 ${answers.length - inputs.length} 个已忽略`);
            }

            return n > 0;
        },

        /**
         * 校验：填完之后页面上真的选中了吗。
         * ------------------------------------------------------------------
         * 返回三态：
         *   true  → 目标选项确实都选中了
         *   false → 检测可用，但目标没选上（真的失败，可以安全重试）
         *   null  → 【无法判断】这种选项样式不认识（不能重试！）
         *
         * 【实测踩坑】早期版本只判断「有没有任意选项被选中」：
         *
         *     const checked = el.querySelectorAll('...:checked, .check_answer, .cur');
         *     return checked.length > 0;
         *
         * 多选题只选对一部分时它也会返回 true；更要命的是，
         * 当选择题的实际样式不在这个列表里时它恒为 false，
         * 于是触发"重试"，把刚选好的答案【全部点了回来】——
         * 用户反馈的「多选题选上后再取消」正是这个原因。
         *
         * 现在改为逐项核对目标选项，并且区分"真的失败"和"看不懂"。
         */
        verify(question, answerObj) {
            try {
                if (question.type === 'single'
                    || question.type === 'judge'
                    || question.type === 'multiple') {

                    const letters = this._toLetters(
                        answerObj.answer, question.options);
                    const targets = question.options.filter(
                        o => letters.includes(o.label));

                    // 解析不出目标就无法校验，不要阻断流程
                    if (!targets.length) return null;

                    // 目标选项是否全部选中
                    if (targets.every(o => this._isOptionSelected(o.el))) {
                        return true;
                    }

                    // --------------------------------------------------
                    // 【关键】这些选项我们这一轮【确实点过】。
                    //
                    // 点过了却读不出"已选中"，说明是【检测不可靠】，
                    // 不是"真的没填上"。这时再去点第二次，
                    // 只会把刚选好的切换成取消 ——
                    // 用户报的「勾选了 2 次反而没选上」就是这个。
                    //
                    // 所以返回 null（不许重试），而不是 false。
                    // --------------------------------------------------
                    if (targets.every(o => this._wasClicked(o.el))) {
                        return null;
                    }

                    // 目标没全选中。再看这一题的样式能不能被识别：
                    // 只要有任一选项报告"已选中"，就说明检测是可用的，
                    // 这时可以安全地判定为"确实没填上"。
                    if (this._canDetectSelection(question)) return false;

                    // 一个选项都检测不到选中状态 —— 说明这种样式我们不认识，
                    // 【绝对不能】据此重试，否则会把已选的取消掉。
                    return null;
                }

                if (question.type === 'fill' || question.type === 'short') {
                    return question.inputs.some(
                        el => (el.value || el.textContent || '').trim());
                }
            } catch (e) { /* 校验异常不阻断流程 */ }

            return null;
        },
    };

    /* ======================================================================
     * 7. 测验模块
     * ==================================================================== */

    const QuizModule = {
        running: false,
        stats: { total: 0, filled: 0, submitted: 0, failed: 0 },

        /**
         * 当前页面是否是测验页
         * ------------------------------------------------------------------
         * 实测教训：不能只看 DOM 里有没有题目。
         * 学习通测验页（ananas/modules/work、work/doHomeWorkNew）是
         * 【异步渲染】的 —— 页面加载完时题目还没插入 DOM。
         * 如果这时判断「没有题目 → 不是测验页」，就会直接放弃。
         *
         * 所以：URL 特征优先，DOM 只作为补充。
         */
        /**
         * 当前页面是否是【考试页】。
         * ------------------------------------------------------------------
         * 【实测踩坑】考试页和章节测验是两套完全不同的导航：
         *
         *   章节测验  →  一页列出所有题，翻页是「下一节」
         *   考试      →  【一屏只有一道题】，翻页是「下一题」，
         *                另有一个题号面板可以跳转
         *
         * 早期版本只认识「下一节」，于是在考试页答完第一屏就
         * 去点「下一节」—— 当然找不到，流程就此结束。
         * 用户反馈的「考试时点全自动不会自动点击下一题」就是这个原因。
         *
         * 典型 URL：
         *   exam-ans/exam/test/reVersionTestStartNew?...
         *   exam-ans/exam/test/...
         * ------------------------------------------------------------------
         */
        isExamPage() {
            const u = location.href;
            if (/exam-ans\/exam|exam\/test|reVersionTest/i.test(u)) {
                log.debug('URL 表明这是考试页:', u.slice(0, 90));
                return true;
            }
            return false;
        },

        /** 按钮是否被禁用（考试最后一题的「下一题」会灰掉） */
        _isBtnDisabled(el) {
            if (!el) return true;
            try {
                if (el.disabled) return true;
                const cls = String(el.className || '');
                if (/(^|\s)disabled?(\s|$)/i.test(cls)) return true;
                if (el.style && el.style.pointerEvents === 'none') return true;
                const pe = el.getAttribute && el.getAttribute('disabled');
                if (pe !== null && pe !== undefined) return true;
            } catch (e) { /* 忽略 */ }
            return false;
        },

        /**
         * 找「下一题」按钮。
         * 三级降级：已知选择器 → 按文字 → 按 id/class 猜。
         * 被禁用（最后一题）时返回 null。
         */
        _findNextQuestionBtn() {
            const KNOWN = [
                '#nextQuestion', '.nextQuestion', '.next-question',
                '#nextBtn', '.examBtnNext', 'a[onclick*="nextQuestion"]',
                'a[onclick*="next"]',
            ];

            const usable = (el) => {
                if (!el) return false;
                try {
                    if (!isVisible(el)) return false;
                    if (el.closest && el.closest('#cx-auto-panel')) return false;
                } catch (e) { return false; }
                return !this._isBtnDisabled(el);
            };

            // 1. 已知选择器
            for (const sel of KNOWN) {
                try {
                    const el = document.querySelector(sel);
                    if (usable(el)) return el;
                } catch (e) { /* 忽略 */ }
            }

            // 2. 按文字
            let nodes = [];
            try {
                nodes = document.querySelectorAll(
                    'a, button, div[class*="btn"], span[class*="btn"], input[type="button"]');
            } catch (e) { nodes = []; }

            for (const el of nodes) {
                const t = (el.textContent || el.value || '').trim();
                if (t !== '下一题' && t !== '下一题>' && t !== '下一题 >') continue;
                if (usable(el)) {
                    log.debug('按文字找到「下一题」按钮');
                    return el;
                }
            }

            return null;
        },

        /** 当前这一屏的"指纹"，用来判断点击后题目是否真的切换了 */
        _pageSignature() {
            try {
                const items = pickAll(CFG.selectors.quiz.questionItem);
                const stem = items.length
                    ? (items[0].textContent || '').trim().slice(0, 100) : '';

                // 题号面板上高亮的那一格
                let cur = null;
                for (const s of ['#answerCard .cur', '.answerCard .cur',
                    '.questionNum.cur', '.cardNum.cur', '#cardStr']) {
                    try { cur = document.querySelector(s); } catch (e) { cur = null; }
                    if (cur) break;
                }
                const num = cur ? (cur.textContent || '').trim() : '';

                return `${num}|${stem}`;
            } catch (e) {
                return '';
            }
        },

        /* ==================================================================
         * 提交测验 / 作业
         * ------------------------------------------------------------------
         * 【重要背景】这块功能之前在 v2.11.0 被整个删掉过，
         * 原因是「一直无法正常工作」——具体是：
         *
         *   点完主「提交」按钮后，学习通会弹一个确认框：
         *
         *       提示
         *       确认提交?
         *       [ 取消 ]   [ 提交 ]     ← 两个按钮
         *
         *   而旧代码只认 ['确定','确认','是','好'] —— 【一个都匹配不上】，
         *   于是弹窗没人点，流程就卡死在那里。
         *
         * 更坑的是：主按钮和确认按钮的文字【完全一样】，都是「提交」，
         * 只能靠"是否已经点过"来区分。
         *
         * 现在按【按钮文字】找，并且：
         *   · 确认文字里包含「提交」
         *   · 显式维护「取消」禁点列表
         *   · 传入手动点过的按钮并排除它
         *   · 优先在弹窗容器内部找（天然避开页面底部的主按钮）
         * ================================================================== */
        /** 上次已作答页面的指纹（防止全自动重复作答把选项点掉） */
        _doneSig: null,

        /** 提交进行中的互斥锁，防止顶层和子帧同时提交 */
        _submitting: false,
        _confirming: false,   // 确认弹窗处理中（防重复点击）
        /** 上次提交时间，用于短时间内防重复 */
        _lastSubmitAt: 0,

        /** 弹层容器候选（layui / 学习通自研 aui / 通用 modal） */
        DIALOG_SEL: [
            '.layui-layer', '.aui_outer', '.aui_state_focus', '.aui_main',
            '.popDiv', '.popup', '.pop-box', '.mask-box',
            '[class*="dialog"]', '[class*="modal"]', '[class*="popup"]',
            '[class*="confirm"]', '[role="dialog"]',
        ].join(', '),

        /** 元素是否落在某个弹层里（确认框里的按钮不算主按钮） */
        _isInDialog(el) {
            try {
                return !!(el && el.closest && el.closest(this.DIALOG_SEL));
            } catch (e) { return false; }
        },

        /**
         * 列出【可以访问的文档】：本帧 + 同源的祖先帧。
         * ------------------------------------------------------------------
         * 【为什么需要】提交按钮在 iframe 里，而「确认提交」弹层
         * 经常挂在【顶层文档】。以前只能靠 postMessage 通知顶层去查，
         * 链路长、容易漏。
         *
         * 学习通是同源的，所以子帧其实可以【直接】访问顶层 document。
         * 这里把能访问的文档都列出来，查弹窗时逐个扫。
         * 跨域访问会抛异常，捕获后直接停止向上找。
         */
        _accessibleDocs() {
            const docs = [];
            const push = (d) => {
                try {
                    if (d && docs.indexOf(d) < 0) docs.push(d);
                } catch (e) { /* 忽略 */ }
            };

            push(document);

            let w = null;
            try { w = window; } catch (e) { w = null; }

            for (let i = 0; i < 4 && w; i++) {
                let p = null;
                try { p = w.parent; } catch (e) { p = null; }
                if (!p || p === w) break;
                try {
                    push(p.document);      // 跨域会在这里抛
                    w = p;
                } catch (e) {
                    break;                 // 跨域，不再往上找
                }
            }
            return docs;
        },

        /** 取元素的实际按钮文字（去掉所有空白） */
        _btnText(el) {
            if (!el) return '';
            let t = '';
            try { t = String(el.textContent || '').replace(/\s+/g, ''); }
            catch (e) { t = ''; }
            if (!t) {
                try { t = String(el.value || '').replace(/\s+/g, ''); }
                catch (e) { t = ''; }
            }
            return t;
        },

        /** 从多个命中里取最深的（排除包含其它命中的外层包装） */
        _deepest(list) {
            if (!Array.isArray(list) || !list.length) return null;
            const inner = list.filter((el) =>
                !list.some((other) => other !== el && el.contains(other)));
            return inner[0] || list[0];
        },

        /**
         * 找一个"真正可点"的提交按钮。
         * ------------------------------------------------------------------
         * 【踩坑】早期三级降级的第 3 级是
         *     [id*="submit"], [class*="submit"] → 取第一个可见元素
         * 这经常命中一个【容器 div】（如 #submitContainer），
         * 点它等于没点 —— 但代码照样报告"已提交"。
         * 用户反馈的「显示提交后并没有真实点击」就是这个原因。
         *
         * 现在：
         *   · 只接受 button / a / input[type=submit|button] / [role=button] / 带 btn 类的元素
         *   · 文字必须【完全等于】已知按钮文字
         *   · 排除弹层里的元素（那是确认框，不是主按钮）
         *   · 多个命中取【最深】的那个，避免点到外层包装
         */
        _findSubmitBtn() {
            const panelGuard = (el) => el && el.closest
                && el.closest('#cx-auto-panel');

            const TEXTS = ['提交', '提交答案', '交卷', '保存提交',
                '确定提交', '提交试卷', '交卷并查看结果'];

            const usable = (el) => {
                if (!el) return false;
                try {
                    if (!isVisible(el)) return false;
                    if (panelGuard(el)) return false;
                    if (this._isInDialog(el)) return false;
                } catch (e) { return false; }
                if (this._isBtnDisabled(el)) return false;
                return true;
            };

            // 1. 配置选择器
            try {
                const cands = pickAll(CFG.selectors.quiz.submitBtn).filter(usable);
                if (cands.length) {
                    log.debug('配置选择器命中提交按钮');
                    return this._deepest(cands);
                }
            } catch (e) { /* 忽略 */ }

            // 2. 按文字找（学习通各版本 class 差异大，但文字稳定）
            let nodes = [];
            try {
                nodes = Array.from(document.querySelectorAll(
                    'button, a, input[type="submit"], input[type="button"], '
                    + '[role="button"], .completeBtn, [class*="btn"]'));
            } catch (e) { nodes = []; }

            const hits = nodes.filter((el) =>
                usable(el) && TEXTS.includes(this._btnText(el)));
            if (hits.length) {
                const el = this._deepest(hits);
                log.debug('按文字找到提交按钮:', this._btnText(el));
                return el;
            }

            // 3. 按 id/class 猜 —— 只接受真正的按钮类元素
            try {
                const guess = Array.from(document.querySelectorAll(
                    'button[id*="submit" i], a[id*="submit" i], '
                    + 'input[type="submit"][id*="submit" i], '
                    + 'button[class*="submit" i], a[class*="submit" i]'))
                    .filter(usable);
                if (guess.length) {
                    log.debug('按 id/class 猜出提交按钮:',
                        guess[0].id || guess[0].className);
                    return this._deepest(guess);
                }
            } catch (e) { /* 忽略 */ }

            return null;
        },

        /** 主按钮点不动时的后备点击目标 */
        _altClickTarget(btn) {
            if (!btn) return null;
            try {
                const sub = btn.querySelector
                    && btn.querySelector(
                        'button, a, input[type="submit"], input[type="button"]');
                if (sub && sub !== btn) return sub;
            } catch (e) { /* 忽略 */ }

            try {
                const p = btn.parentElement;
                if (p && /btn/i.test(String(p.className || ''))) return p;
            } catch (e) { /* 忽略 */ }

            return null;
        },

        /** 页面上有没有出现"提交成功"类的文字 */
        _hasSuccessText() {
            try {
                const body = document.body;
                if (!body) return false;
                const txt = (body.textContent || '');
                return /(提交成功|已提交|交卷成功|保存成功|本次得分|得分[:：]\s*\d)/.test(txt);
            } catch (e) { return false; }
        },

        /** 确认弹窗是否已经出现（本帧或同源祖先帧里） */
        _dialogVisible() {
            const docs = this._accessibleDocs();
            for (const doc of docs) {
                let dialogs = [];
                try {
                    dialogs = Array.from(doc.querySelectorAll(this.DIALOG_SEL));
                } catch (e) { continue; }
                for (const d of dialogs) {
                    try {
                        if (!isVisible(d)) continue;
                        if (d.closest && d.closest('#cx-auto-panel')) continue;
                        return true;
                    } catch (e) { /* 忽略 */ }
                }
            }
            return false;
        },

        /**
         * 点完之后等一个"真的生效了"的证据。
         * 返回 'dialog' | 'submitted' | null（null = 毫无反应）
         */
        async _waitSubmitOutcome(snap, timeoutMs) {
            const start = Date.now();
            while (Date.now() - start < timeoutMs) {
                if (Abort.isOn) return null;

                // a) 弹出确认框
                if (this._dialogVisible()) return 'dialog';
                // b) URL 变了（有些版本提交后跳转）
                if (location.href !== snap.url) return 'submitted';
                // c) 出现成功/得分文字
                if (this._hasSuccessText()) return 'submitted';
                // d) 主按钮消失或变灰（说明已受理）
                if (snap.btn) {
                    try {
                        const still = document.contains
                            ? document.contains(snap.btn) : true;
                        if (!still) return 'submitted';
                        if (this._isBtnDisabled(snap.btn)) return 'submitted';
                    } catch (e) { /* 忽略 */ }
                }

                await sleep(300);
            }
            return null;
        },

        /**
         * 处理「确认提交?」二次确认弹窗。
         * 返回 true 表示点掉了确认按钮。
         */
        async _confirmSubmitDialog(clickedBtn) {
            // 互斥：顶层和子帧可能同时收到 confirm-submit，
            // 不加锁的话同一个确认按钮会被点两次 → 真实页面上会重复提交。
            if (this._confirming) {
                log.debug('已有确认流程在进行，跳过本次');
                return false;
            }
            this._confirming = true;
            try {
                return await this._confirmSubmitDialogInner(clickedBtn);
            } finally {
                this._confirming = false;
            }
        },

        async _confirmSubmitDialogInner(clickedBtn) {
            // 确认按钮可能的文字 —— 「提交」必须在里面（学习通就用这个词）
            const OK_TEXTS = [
                '提交', '确定', '确认', '是', '好', '继续',
                '提交答案', '确定提交', '确认提交',
            ];
            // 绝不能点（避免误点取消）
            const NO_TEXTS = ['取消', '关闭', '返回', '否', '再想想'];

            const panelGuard = (el) => el && el.closest
                && el.closest('#cx-auto-panel');

            const findIn = (root) => {
                let nodes = [];
                try {
                    nodes = root.querySelectorAll(
                        'a, button, span, div, input[type="button"]');
                } catch (e) { return null; }

                for (const b of nodes) {
                    const t = (b.textContent || b.value || '').trim();
                    if (!OK_TEXTS.includes(t)) continue;
                    if (NO_TEXTS.includes(t)) continue;
                    if (!isVisible(b)) continue;
                    if (panelGuard(b)) continue;
                    // 不要重复点刚才那个主提交按钮
                    if (clickedBtn && (b === clickedBtn || b.contains(clickedBtn))) {
                        continue;
                    }
                    return b;
                }
                return null;
            };

            // 弹窗容器候选（复用模块级的，避免两处定义不一致）
            const DIALOG_SEL = this.DIALOG_SEL;

            log.info('等待「确认提交」弹窗…');

            // 轮询等弹窗出现（有些版本是异步插入的）
            for (let i = 0; i < 12; i++) {
                await sleep(400);
                if (Abort.isOn) return false;

                // 1. 配置选择器
                try {
                    const byCfg = pick(CFG.selectors.quiz.confirmBtn);
                    if (byCfg && isVisible(byCfg) && !panelGuard(byCfg)
                        && !(clickedBtn && byCfg === clickedBtn)) {
                        const t = (byCfg.textContent || '').trim();
                        if (!NO_TEXTS.includes(t)) {
                            log.info(`点击确认按钮（配置选择器）：${t || '(无文字)'}`);
                            await Humanizer.click(byCfg);
                            await sleep(randInt(1500, 3000));
                            return true;
                        }
                    }
                } catch (e) { /* 忽略 */ }

                // 2. 在可见的弹窗容器内部找（本帧 + 同源祖先帧）
                const docs = this._accessibleDocs();
                for (const doc of docs) {
                    let dialogs = [];
                    try {
                        dialogs = Array.from(doc.querySelectorAll(DIALOG_SEL));
                    } catch (e) { dialogs = []; }

                    for (const d of dialogs) {
                        if (!isVisible(d)) continue;
                        if (panelGuard(d)) continue;
                        const hit = findIn(d);
                        if (hit) {
                            log.info('点击弹窗内的确认按钮：「'
                                + (hit.textContent || '').trim() + '」');
                            await Humanizer.click(hit);
                            await sleep(randInt(1500, 3000));
                            return true;
                        }
                    }
                }

                // 3. 兜底：全页找文字匹配（排除已点过的）
                for (const doc of docs) {
                    const globalHit = findIn(doc);
                    if (globalHit) {
                        log.info('点击确认按钮（全页兜底）：「'
                            + (globalHit.textContent || '').trim() + '」');
                        await Humanizer.click(globalHit);
                        await sleep(randInt(1500, 3000));
                        return true;
                    }
                }
            }

            log.debug('未出现「确认提交」弹窗（或已直接提交）');
            return false;
        },

        /**
         * 【v2.48】提交前的答案校验。
         * ------------------------------------------------------------------
         * 实测踩坑（2026-12-18）：脚本没把答案点上去（或者只填了一题），
         * 却照样点了「提交」→ 交上去的「我的答案」是空的，0 分。
         *
         * 所以点提交之前先数一遍：这页解析出几道题、有几道真的选上了。
         *   · 单选/多选/判断 → 有选项处于「已选中」状态（或本轮点过）
         *   · 填空/简答     → 输入框里有内容
         *
         * @returns {{total:number, answered:number, missing:number[]}}
         */
        _validateBeforeSubmit() {
            let qs = [];
            try { qs = QuizParser.parseAll() || []; } catch (e) { qs = []; }
            const total = qs.length || (this.stats.total || 0);
            const missing = [];
            let answered = 0;

            for (const q of qs) {
                let ok = false;
                try {
                    if (q.type === 'fill' || q.type === 'short') {
                        ok = (q.inputs || []).some((inp) => {
                            try {
                                const v = (inp.value === undefined)
                                    ? (inp.textContent || '') : inp.value;
                                return String(v || '').trim().length > 0;
                            } catch (e2) { return false; }
                        });
                    } else {
                        const opts = q.options || [];
                        ok = opts.some((o) => {
                            try { return !!AnswerFiller._isOptionSelected(o.el); }
                            catch (e2) { return false; }
                        });
                        // 样式认不出来时，退回到"本轮确实点过这个选项"的记录
                        if (!ok) {
                            ok = opts.some((o) => {
                                try { return !!AnswerFiller._wasClicked(o.el); }
                                catch (e2) { return false; }
                            });
                        }
                    }
                } catch (e) { ok = false; }
                if (ok) answered++;
                else missing.push(q.index);
            }
            return { total, answered, missing };
        },

        /**
         * 提交当前测验 / 作业。
         * 由面板上的「提交测验」按钮触发（不是自动执行的）。
         */
        async submitCurrent() {
            if (this._submitting) {
                log.info('提交已在进行中，忽略重复请求');
                return false;
            }
            // 5 秒内不重复提交，避免顶层和子帧同时触发
            const since = Date.now() - this._lastSubmitAt;
            if (this._lastSubmitAt && since < 5000) {
                log.info('刚刚提交过，忽略重复请求');
                return false;
            }

            this._submitting = true;
            this._lastSubmitAt = Date.now();

            try {
                const btn = this._findSubmitBtn();
                if (!btn) {
                    log.warn('本帧没找到提交按钮（可能在别的帧里，或还没渲染完）');
                    // 没找到不算大错 —— 顶层和子帧都会试
                    this._lastSubmitAt = 0;
                    return false;
                }

                log.info('找到提交按钮，准备提交…');

                // 【v2.48】提交前答案校验：有题没填上就不提交，绝不交白卷。
                if (CFG.behavior.submitRequireAllAnswered !== false) {
                    const v = this._validateBeforeSubmit();
                    if (v.total > 0 && v.missing.length > 0) {
                        log.error(`提交前校验未通过：共 ${v.total} 题，已答 ${v.answered} 题`
                            + `；未作答：第 ${v.missing.join('、')} 题`);
                        log.error('已取消自动提交 —— 请检查这几题（不会交白卷）');
                        UI.notify(`还有 ${v.missing.length} 道题没填上，已取消提交`, 'error');
                        UI.setStatus('答案校验未通过（未提交）');
                        this._lastSubmitAt = 0;
                        return false;
                    }
                    if (v.total > 0) {
                        log.info(`提交前校验通过：${v.answered}/${v.total} 题已作答`);
                    }
                }

                // 提交前的反悔窗口（可配置，默认 3 秒）
                const delay = (CFG.behavior.submitDelaySec || 3) * 1000;
                if (delay > 0) {
                    log.info(`将在 ${delay / 1000} 秒后提交…`);
                    UI.countdown(delay);
                    const ok = await sleepAbortable(delay);
                    if (!ok) {
                        log.warn('已取消提交');
                        this._lastSubmitAt = 0;
                        return false;
                    }
                }

                log.info('点击提交');
                const snap = { url: location.href, btn };
                await Humanizer.click(btn);

                // ------------------------------------------------------
                // 【关键】确认弹窗可能渲染在别的帧里（学习通的 aui/layui
                // 弹层常挂在顶层文档，而提交按钮在 iframe 里）。
                //
                // 必须在【点击之后立刻】通知其它帧，让它们各自去查。
                // 不能等本帧验证完再通知 —— 本帧看不到弹窗时会先放弃。
                //
                // 另外 _confirmSubmitDialog / _dialogVisible 现在会直接
                // 扫描同源祖先文档，所以同源情况下本帧自己也能点到。
                // 通知只是兜底（跨域时用）。
                // ------------------------------------------------------
                try { Frame.notifyOthers('confirm-submit', { from: 'submit' }); } catch (e) { }

                // ------------------------------------------------------
                // 【核心修复】点完必须验证"到底有没有生效"。
                //
                // 以前这里只是 sleep 一下，然后没看到弹窗就当成
                // "可能已直接提交"，照样返回 true、submitted++、
                // 状态改成「已提交」—— 用户看到的就是
                // 「显示提交了，但其实什么都没点」。
                //
                // 现在等一个真实证据：确认框出现 / URL 变 / 出现得分 /
                // 主按钮消失或变灰。一个都没有就判定失败。
                // ------------------------------------------------------
                let outcome = await this._waitSubmitOutcome(snap, 3500);

                // 第一次没反应 → 换一个更"实在"的点击目标重试一次
                if (!outcome) {
                    const alt = this._altClickTarget(btn);
                    if (alt) {
                        log.warn('第一次点击页面没有任何反应，'
                            + '改用后备元素再点一次…');
                        await Humanizer.click(alt);
                        outcome = await this._waitSubmitOutcome(snap, 3500);
                    }
                }

                if (!outcome) {
                    log.error('点了提交，但页面【没有任何变化】——'
                        + '很可能没点中真正的按钮');
                    log.error('  找到的元素: ' + (btn.tagName || '?')
                        + (btn.id ? '#' + btn.id : '')
                        + (btn.className ? '.' + String(btn.className).split(/\s+/)[0] : '')
                        + '，文字「' + this._btnText(btn) + '」');
                    log.error('  请手动点提交，并把上面这行发给我以便修选择器');
                    UI.notify('提交没生效（没点中按钮），请手动提交', 'error');
                    UI.setStatus('提交失败');
                    this._lastSubmitAt = 0;
                    return false;
                }

                log.info(outcome === 'dialog'
                    ? '确认弹窗已出现' : '页面已响应（URL 变化 / 出现得分 / 按钮变灰）');

                // 处理二次确认
                const confirmed = await this._confirmSubmitDialog(btn);

                // 读取得分
                let score = '';
                try {
                    const scoreEl = pick(CFG.selectors.quiz.scoreText);
                    if (scoreEl) score = (scoreEl.textContent || '').trim();
                } catch (e) { /* 忽略 */ }

                if (score) {
                    log.info('提交完成，得分：' + score);
                    UI.notify(`提交完成，得分：${score}`, 'success');
                } else if (confirmed) {
                    log.info('已确认提交');
                    UI.notify('已提交（可手动刷新看分数）', 'success');
                } else if (outcome === 'submitted') {
                    log.info('已直接提交（该版本没有二次确认框）');
                    UI.notify('已提交（这个版本没有确认框）', 'success');
                } else {
                    // 弹窗出现了但没点掉 —— 这不算成功
                    log.error('确认弹窗出现了但没能点掉「提交」按钮，'
                        + '请手动点确认');
                    UI.notify('确认框没点掉，请手动点「提交」', 'error');
                    UI.setStatus('提交未确认');
                    this._lastSubmitAt = 0;
                    return false;
                }

                this.stats.submitted = (this.stats.submitted || 0) + 1;
                UI.updateStats();
                UI.setStatus('已提交');
                return true;

            } catch (e) {
                log.error('提交出错:', e.message);
                this._lastSubmitAt = 0;
                return false;
            } finally {
                this._submitting = false;
            }
        },

        /**
         * 考试模式主流程：一屏一题，逐题作答并点「下一题」。
         * ------------------------------------------------------------------
         * 【重要】和章节测验一样，答完【不提交】，由人工检查后手动交卷。
         */
        async runExam() {
            if (this.running) {
                log.warn('答题流程已在运行中');
                return false;
            }
            this.running = true;

            try {
                log.info('=== 检测到【考试页】，逐屏作答模式 ===');
                log.info('脚本只作答、不交卷；全部做完后请检查再手动提交');

                const maxPages = CFG.behavior.maxExamPages || 200;
                const waitMs = (CFG.behavior.quizLoadTimeoutSec || 45) * 1000;
                let page = 0;
                let totalFilled = 0;
                let stuck = 0;

                while (!Abort.isOn && page < maxPages) {
                    page++;
                    UI.setStatus(`考试作答中（第 ${page} 屏）`);
                    log.info(`--- 第 ${page} 屏 ---`);

                    // 等本屏题目渲染出来（考试页也是异步渲染）
                    const questions = await waitFor(() => {
                        const q = QuizParser.parseAll();
                        return q.length ? q : null;
                    }, { timeout: waitMs, interval: 800, desc: '考试题目' });

                    if (!questions || !questions.length) {
                        if (page === 1) {
                            this._lastDiagnosis = {
                                level: Frame.isTop() ? 'top' : 'iframe',
                                url: location.href,
                                itemHits: pickAll(CFG.selectors.quiz.questionItem).length,
                                hint: '考试页未解析到题目。可能原因：'
                                    + '① 选项/题干选择器需更新；② 题目在 iframe 内；'
                                    + '③ 页面还没加载完就被点了。',
                            };
                        }
                        log.warn(`第 ${page} 屏没解析到题目，结束`);
                        break;
                    }

                    UI.clearStaleDiagnosis();
                    this.stats.total += questions.length;
                    log.info(`第 ${page} 屏解析到 ${questions.length} 道题`);

                    totalFilled += await this._answerQuestions(questions);

                    if (Abort.isOn) {
                        log.warn('已收到停止指令，中断考试作答');
                        break;
                    }

                    // ---- 找「下一题」 ----
                    const nextBtn = this._findNextQuestionBtn();
                    if (!nextBtn) {
                        log.info('找不到可用的「下一题」按钮 —— 应该是最后一题了');
                        break;
                    }

                    const sig = this._pageSignature();
                    log.info('点击「下一题」');
                    await Humanizer.click(nextBtn);
                    await Humanizer.pause([1200, 2400]);

                    // 等题目真的切换（否则会在同一题上反复作答）
                    const changed = await waitFor(() => {
                        const now = this._pageSignature();
                        return (now && now !== sig) ? now : null;
                    }, { timeout: 15000, interval: 500, desc: '题目切换' });

                    if (!changed) {
                        stuck++;
                        log.warn(`第 ${page} 屏：点了「下一题」但题目没切换`
                            + `（${stuck}/2）`);
                        if (stuck >= 2) {
                            log.warn('连续两屏都没有切换，停止以免在同一题上重复作答');
                            break;
                        }
                        await Humanizer.pause([2000, 3000]);
                    } else {
                        stuck = 0;
                    }
                }

                if (page >= maxPages) {
                    log.warn(`已达单次最多 ${maxPages} 屏的上限，自动停止`);
                }

                log.info(`考试作答完成：共处理 ${page} 屏，填答 ${totalFilled} 题`);
                UI.updateStats();

                // 被停止时明确返回 false，调用方不要再做任何动作
                if (Abort.isOn) {
                    log.warn('已收到停止指令，考试作答中断');
                    return false;
                }

                log.info('脚本不会交卷 —— 请检查后手动点「提交」');
                UI.notify('考试答案已填好，请检查后手动提交', 'warn');
                UI.setStatus('考试待手动提交');
                return true;

            } finally {
                this.running = false;
            }
        },

        /**
         * 这一页是不是【已交卷的批阅结果页】。
         * ------------------------------------------------------------------
         * 交卷后学习通会停在「我的答案 / 得分」那一页，
         * 题目和选项仍然留在 DOM 里。
         *
         * 如果不识别出来，全自动会把结果页当成"还没答的测验"：
         *   run() 被"本页已作答"挡住 → 返回 false
         *   → 认为"没活干" → 永远卡在「轮询中…」，既不下一节也不动。
         *
         * 判定特征（任一即可）：
         *   · 「我的答案」字样（交卷后的标准展示）
         *   · 「得分: 33.3」这类分数
         *   · 「重新测验 / 再次测验 / 查看详情」这类结果页操作
         */
        isResultPage() {
            try {
                const body = document.body;
                if (!body) return false;

                // 【v2.53】必须「看得见」才算结果页。
                // 章节里多个任务点共用一份 DOM：隐藏的旧结果 / 别的章节的结果
                // 用 innerText 也能读到（它只排 display:none，不排 visibility:hidden
                // 和移出屏幕的）。于是待完成的测验页也被判成「已交卷的批阅结果」，
                // 脚本直接跳过不做题 → 任务点永远完不成 → 「下一节」永远卡住。
                const vis = (el) => {
                    try {
                        const win = el.ownerDocument && el.ownerDocument.defaultView;
                        const cs = (win && win.getComputedStyle)
                            ? win.getComputedStyle(el) : null;
                        if (cs && (cs.display === 'none' || cs.visibility === 'hidden'
                            || cs.opacity === '0')) return false;
                        const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
                        if (!r || (Number(r.width) || 0) <= 0 || (Number(r.height) || 0) <= 0) {
                            return false;
                        }
                        const iw = Number(win && win.innerWidth) || 0;
                        const ih = Number(win && win.innerHeight) || 0;
                        if (iw > 0 && ih > 0
                            && (r.right <= 0 || r.bottom <= 0 || r.left >= iw || r.top >= ih)) {
                            return false;
                        }
                        return true;
                    } catch (e) { return true; }
                };

                let hit = false;
                let scanned = 0;
                try {
                    const nodes = body.querySelectorAll('*');
                    scanned = nodes ? nodes.length : 0;
                    for (const el of nodes) {
                        if (el.children && el.children.length > 2) continue;   // 只看叶子
                        const t = String(el.textContent || '').replace(/\s+/g, '');
                        if (!t || t.length > 60) continue;
                        const yes = t.includes('我的答案')
                            || /得分[:：]?\d+(\.\d+)?/.test(t)
                            || /重新测验|再次测验|查看详情|已交卷|已提交/.test(t);
                        if (yes && vis(el)) { hit = true; break; }
                    }
                } catch (e) { /* 忽略 */ }
                if (hit) return true;
                if (!scanned) {
                    // 一个元素都扫不到（测试桩 / 极端情况）→ 退回旧的整体文本判断
                    const raw = (typeof body.innerText === 'string')
                        ? body.innerText : body.textContent;
                    const txt = String(raw || '').replace(/\s+/g, '');
                    if (!txt) return false;
                    if (txt.includes('我的答案')) return true;
                    if (/得分[:：]?\d+(\.\d+)?/.test(txt)) return true;
                    if (/重新测验|再次测验|查看详情|已交卷|已提交/.test(txt)) return true;
                }
                return false;
            } catch (e) { /* 忽略 */ }
            return false;
        },

        isQuizPage() {
            const url = location.href;

            // URL 明确是测验/作业页 → 直接认定，不管当前有没有题目
            if (/ananas\/modules\/work|work\/doHomeWorkNew|work\/doHomeWork|exam\/test|mooc2-ans\/work/i
                .test(url)) {
                log.debug('URL 表明这是测验页:', url.slice(0, 80));
                return true;
            }

            // URL 不像，但页面上已有多个题目容器 → 也认定
            // 【v2.48】只数「看得见」的题 —— 章节里切到「8 阅读」后，
            // 隐藏的测验 DOM 还在，按原逻辑会一直被当成测验页。
            const items = pickAll(CFG.selectors.quiz.questionItem).filter((el) => {
                try { return isVisible(el); } catch (e) { return true; }
            });
            if (items.length >= 2) return true;

            // 启发式兜底
            try {
                if (QuizParser._heuristicFindItems().length >= 2) return true;
            } catch (e) { /* 忽略 */ }

            return false;
        },

        /**
         * 尝试打开测验
         * ------------------------------------------------------------------
         * 学习通很多情况下：章节测验是一个折叠的卡片/按钮，
         * 必须点一下才会把题目渲染出来。
         * 这里主动找这类入口并点击。
         */
        async _tryOpenQuiz() {
            // 常见的「开始答题 / 章节测验 / 查看题目」入口文字
            const keywords = ['章节测验', '开始答题', '开始测验', '查看题目',
                '去做题', '进入答题', '立即答题', '开始考试'];

            const candidates = document.querySelectorAll(
                'a, button, div[class*="btn"], span[class*="btn"], '
                + 'li, div[class*="card"], div[class*="item"]'
            );

            for (const el of candidates) {
                const txt = (el.textContent || '').trim();
                if (!txt || txt.length > 20) continue;
                if (!keywords.some(k => txt.includes(k))) continue;
                if (!isVisible(el)) continue;

                // 排除脚本自己的面板
                if (el.closest && el.closest('#cx-auto-panel')) continue;

                log.info('找到测验入口，尝试点击：', txt);
                await Humanizer.click(el);
                await Humanizer.pause(CFG.human.pageLoadMs);
                return true;
            }

            log.debug('未找到可点击的测验入口');
            return false;
        },

        /**
         * 当前测验页的指纹（URL + 题数 + 前几道题干）。
         * ------------------------------------------------------------------
         * 用来判断「这页是不是已经答过了」。
         *
         * 【为什么需要】全自动是持续轮询的：测验填完后脚本不会走开，
         * 5 秒后又会进到同一页再跑一次 run()。
         * 而学习通的选项是【点击切换】——多选题再点一次就等于取消选择！
         * 结果就是「填好的答案被自己点没了」，看起来非常怪。
         */
        _pageSig() {
            try {
                const qs = QuizParser.parseAll();
                const stems = qs.slice(0, 3)
                    .map(q => String(q.stem || '').replace(/\s+/g, '').slice(0, 40))
                    .join('|');
                return `${location.href}#${qs.length}#${stems}`;
            } catch (e) {
                return String(location.href);
            }
        },

        /** 已作答指纹在存储里的键 */
        _SIG_KEY: 'answeredSig',

        /** 读「本页已作答」记录（跨刷新/跨帧有效） */
        _getSavedSig() {
            try {
                const rec = Store.get(this._SIG_KEY, null);
                if (!rec || !rec.sig) return null;
                // 超过 30 分钟就作废，避免长期累积误跳过
                if (Date.now() - (rec.at || 0) > 30 * 60 * 1000) return null;
                return rec;
            } catch (e) { return null; }
        },

        /** 记下「本页已作答」 */
        _saveSig(sig) {
            try {
                Store.set(this._SIG_KEY, { sig: sig, at: Date.now() });
            } catch (e) { /* 忽略 */ }
            this._doneSig = sig;
        },

        /**
         * 屏幕上是否有【弹层】。
         * ------------------------------------------------------------------
         * 提交时会弹「确认提交?」框。脚本现在不处理提交，
         * 但这时候【绝不能】再去点选项 —— 否则会把刚提交的答案改掉，
         * 甚至让确认框消失。所以看到弹层就一律不动。
         */
        _dialogOnScreen() {
            try {
                const docs = this._accessibleDocs ? this._accessibleDocs() : [document];
                for (const doc of docs) {
                    let list = [];
                    try { list = Array.from(doc.querySelectorAll(this.DIALOG_SEL)); }
                    catch (e) { list = []; }
                    for (const d of list) {
                        try {
                            if (!isVisible(d)) continue;
                            if (d.closest && d.closest('#cx-auto-panel')) continue;
                            return true;
                        } catch (e) { /* 忽略 */ }
                    }
                }
            } catch (e) { /* 忽略 */ }
            return false;
        },

        /** 主流程 */
        async run(force) {
            if (this.running) {
                log.warn('测验流程已在运行中');
                return false;
            }

            // 新一轮：清空「已点击」记录（同一轮内绝不对同一选项点两次）
            AnswerFiller._resetClicked();

            // 有弹层（比如你点了提交、正在确认）→ 一律不动，避免把答案改掉
            if (this._dialogOnScreen()) {
                log.info('检测到弹窗（可能正在确认提交），本次不动任何选项');
                return false;
            }

            // 同一页已经答过 → 直接跳过，绝不重复点击
            const sig = this._pageSig();
            const saved = this._getSavedSig();
            const answeredBefore = (this._doneSig && this._doneSig === sig)
                || (saved && saved.sig === sig);

            if (answeredBefore && !force) {
                const ago = saved && saved.sig === sig
                    ? Math.round((Date.now() - saved.at) / 1000) : null;
                log.info('本页测验已经作答过'
                    + (ago !== null ? `（${ago} 秒前）` : '')
                    + '，跳过 —— 提交请自己点页面上的「提交」；'
                    + '想强制重做请再点一次「做测验」');
                return false;
            }

            this.running = true;
            try {
                log.info('=== 开始处理测验 ===');

                // 【重要】学习通测验页异步渲染，且可能点开才算正式开始。
                // 所以等待时间给足（默认 45 秒），期间不断重试解析。
                const waitMs = (CFG.behavior.quizLoadTimeoutSec || 45) * 1000;
                log.info(`等待题目加载（最多 ${waitMs / 1000} 秒）…`);

                let questions = await waitFor(
                    () => {
                        const q = QuizParser.parseAll();
                        return q.length ? q : null;
                    },
                    { timeout: waitMs, interval: 1200, desc: '题目加载' }
                );

                // 如果还没出来，尝试主动「展开」测验入口再等一轮
                if (!questions || !questions.length) {
                    log.info('第一轮未发现题目，尝试寻找并点击测验入口…');
                    const clicked = await this._tryOpenQuiz();
                    if (clicked) {
                        questions = await waitFor(
                            () => {
                                const q = QuizParser.parseAll();
                                return q.length ? q : null;
                            },
                            { timeout: 30000, interval: 1200, desc: '题目加载（点击后）' }
                        );
                    }
                }

                if (!questions || !questions.length) {
                    log.warn('等待超时，页面上仍未解析到题目');
                    // 把现场情况上报，便于面板显示
                    this._lastDiagnosis = {
                        level: Frame.isTop() ? 'top' : 'iframe',
                        url: location.href,
                        itemHits: pickAll(CFG.selectors.quiz.questionItem).length,
                        heuristic: (() => {
                            try { return QuizParser._heuristicFindItems().length; }
                            catch (e) { return 0; }
                        })(),
                        hint: '等待 ' + (waitMs / 1000) + ' 秒后仍无题目。'
                            + '可能原因：① 需要手动点开「章节测验」；'
                            + '② 页面结构改版；③ 题目在另一个 iframe 内。',
                    };
                    return false;
                }

                this.stats.total = questions.length;

                // 题目已找到 → 清掉之前那些过期的失败诊断，
                // 免得面板上同时显示「已找到 N 题」和「未识别到题目」。
                this._lastDiagnosis = null;
                UI.clearStaleDiagnosis();
                log.info(`共解析到 ${questions.length} 道题`);

                // 抽成公共方法，考试页也要复用同一套答题逻辑
                await this._answerQuestions(questions);

                // 中途被停止 → 明确返回 false，调用方不要再往下翻页
                if (Abort.isOn) {
                    log.warn('已收到停止指令，本次答题中断');
                    return false;
                }

                log.info(`填答完成：成功 ${this.stats.filled} / 共 ${this.stats.total}`);
                UI.updateStats();

                // ----------------------------------------------------------
                // 提交：完全不碰。
                //
                // 【设计决定】脚本只负责"把答案填对"，不代你提交。
                // 你自己点学习通页面上的「提交」比脚本模拟点击可靠得多 ——
                // 之前脚本的提交流程反复出问题（点不中、假成功），
                // 与其修那个，不如把这一步交回给人。
                // ----------------------------------------------------------
                log.info('答案已填好 —— 请检查后自己点页面上的「提交」');
                UI.notify('答案已填好，请自己点「提交」', 'warn');
                UI.setStatus('待你手动提交');

                // ----------------------------------------------------------
                // 记下本页已作答（写进存储，刷新/换帧后依然有效），
                // 防止全自动轮询、或提交后页面重载时又重新作答一遍。
                //
                // 【注意】只有【真的填进去了一些】才记录。
                // 一个都没填上（比如 API 全失败、选择器不对）时不能记，
                // 否则这一页就永远被跳过，你连想重试都得手动点「做测验」。
                // ----------------------------------------------------------
                const filledNow = (this.stats.filled || 0) > 0;
                if (filledNow) {
                    this._saveSig(sig);
                } else {
                    log.warn('这一页一个答案都没填进去 —— 不记为"已作答"，'
                        + '下次进来会重新尝试');
                }

                return filledNow;

            } finally {
                this.running = false;
            }
        },

        /**
         * 对一批 AI 答案做幻觉自检（只报警，不改答案）。
         * ------------------------------------------------------------------
         * 检查三类最容易出问题的情况：
         *   1. 条数不一致 —— 模型少答或多答
         *   2. 字母越界   —— 模型给了题面上不存在的选项（典型幻觉）
         *   3. 题型矛盾   —— 多选题只给 1 个 / 单选题给多个
         *
         * 不改答案是有意的：改判可能把"其实是对的"改错。
         * 这里只负责让问题【可见】。
         */
        _auditAnswers(batch, answers, batchIndex) {
            try {
                const tag = `第 ${(batchIndex || 0) + 1} 批`;
                if (answers.length !== batch.length) {
                    log.warn(`${tag} 答案条数不符：题目 ${batch.length} 道，`
                        + `AI 返回 ${answers.length} 条`);
                }

                batch.forEach((q, i) => {
                    const a = answers[i]
                        || answers.find(x => Number(x.index) === i + 1);
                    if (!a) return;

                    const isChoice = q.type === 'single' || q.type === 'multiple'
                        || q.type === 'judge';
                    if (!isChoice) return;

                    const valid = (q.options || []).map(o => String(o.label));
                    if (!valid.length) return;

                    const raw = a.answer;
                    const letters = (Array.isArray(raw) ? raw : [raw])
                        .map(x => String(x).toUpperCase().trim())
                        .filter(Boolean);

                    // 判断题的"对/错"不是字母，跳过越界检查
                    if (q.type !== 'judge') {
                        const bad = letters.filter(l => !valid.includes(l));
                        if (bad.length) {
                            log.warn(`第 ${q.index} 题：AI 给了题面上不存在的选项 `
                                + `[${bad.join(',')}]（本题只有 ${valid.join('')}）`
                                + ' —— 疑似幻觉，填答会失败');
                        }
                    }

                    if (q.type === 'multiple' && letters.length === 1) {
                        log.warn(`第 ${q.index} 题是多选题，但只给了 1 个答案 `
                            + `${letters[0]} —— 可能漏选`);
                    }
                    if (q.type === 'single' && letters.length > 1) {
                        log.warn(`第 ${q.index} 题是单选题，却给了 ${letters.length} 个答案 `
                            + `[${letters.join(',')}]`);
                    }
                    if (a.confidence === 'low') {
                        log.warn(`第 ${q.index} 题：AI 置信度低（${a.reason || '无说明'}）`
                            + ' —— 建议人工核对');
                    }
                });
            } catch (e) {
                log.debug('答案自检出错:', e.message);
            }
        },

        /**
         * 复核（v2.37.1）
         * ------------------------------------------------------------------
         * 一次模型调用就说定，很容易在「判断题」「没把握的选择题」上翻车。
         * 这里把这类题单独挑出来，用一个小提示词再问一遍，两次不一致时
         * 以复核结果为准（复核是单独的上下文，没有第一批的惯性）。
         *
         * 只在必要时发，最多 6 题，成本很低。
         */
        async _secondOpinion(batch, answers, batchIndex) {
            if (CFG.behavior.doubleCheck === false) return;
            try {
                const targets = [];
                batch.forEach((q, i) => {
                    const a = answers[i];
                    if (!a) return;
                    const isChoice = q.type === 'single'
                        || q.type === 'judge' || q.type === 'multiple';
                    if (!isChoice) return;
                    if (!q.options || q.options.length < 2) return;
                    if (q.type === 'judge' || a.confidence !== 'high') {
                        targets.push({ q, i });
                    }
                });
                if (!targets.length) return;

                const list = targets.slice(0, 6);
                log.info(`复核 ${list.length} 道题（判断题 / 低置信题）`);

                const sys = '你是课程测验的复核员。题目来自大学课程，'
                    + '请只依据公认的学科知识与常识独立作答，不要迎合任何先前结论。\n'
                    + '判断题答案只能写「对」或「错」；选择题只写选项字母。\n'
                    + '只输出 JSON：{"answers":[{"index":1,"answer":"A",'
                    + '"confidence":"high|medium|low","reason":"20字以内"}]}';

                const lines = [`共 ${list.length} 道题，index 从 1 开始。`, ''];
                list.forEach((it, n) => {
                    lines.push(`【${n + 1}】(index=${n + 1}，${it.q.typeLabel})`);
                    lines.push(it.q.stem);
                    if (it.q.options && it.q.options.length) {
                        lines.push(`可选字母：${it.q.options.map(o => o.label).join('/')}`);
                        it.q.options.forEach(o => lines.push(`  ${o.label}. ${o.text}`));
                    }
                    lines.push('');
                });

                const res = await DeepSeek.chatJSON(sys, lines.join('\n'));
                const got = (res && res.answers) || [];
                if (!got.length) return;

                list.forEach((it, n) => {
                    const a2 = got[n] || got.find(x => Number(x.index) === n + 1);
                    if (!a2) return;

                    const before = AnswerFiller._toLetters(
                        answers[it.i].answer, it.q.options);
                    const after = AnswerFiller._toLetters(a2.answer, it.q.options);

                    // 判断题：把"对/错"也折算成字母再比
                    const norm = (q, rawAns, letters) => {
                        if (q.type === 'judge') {
                            const t = String(Array.isArray(rawAns)
                                ? rawAns[0] : rawAns).trim();
                            if (/^(对|正确|是|true|T|√)$/i.test(t)) return ['A'];
                            if (/^(错|错误|否|false|F|×)$/i.test(t)) return ['B'];
                        }
                        return letters;
                    };
                    const b = norm(it.q, answers[it.i].answer, before).join('');
                    const c = norm(it.q, a2.answer, after).join('');
                    if (!c || b === c) return;
                    if (!after.length) return;

                    answers[it.i] = Object.assign({}, answers[it.i], {
                        answer: a2.answer,
                        confidence: a2.confidence || 'medium',
                        reason: '[复核] ' + String(a2.reason || ''),
                    });
                    log.info(`第 ${it.q.index} 题：复核改判 ${b || '?'} → ${c}`
                        + (a2.reason ? `（${String(a2.reason).slice(0, 20)}）` : ''));
                });
            } catch (e) {
                log.debug('复核出错（忽略）:', e.message);
            }
        },
        /**
         * 【v2.49】高正确率模式：把一道题的答案归一化成可比较的 key。
         * 判断题把 对/错 折算成 A/B；多选题字母排序；填空/简答去空白。
         */
        _voteKey(q, a) {
            try {
                if (!q || !a) return '';
                const raw = a.answer;
                if (q.type === 'judge') {
                    const t = String(Array.isArray(raw) ? raw[0] : raw).trim();
                    if (/^(对|正确|是|true|T|√)$/i.test(t)) return 'A';
                    if (/^(错|错误|否|false|F|×)$/i.test(t)) return 'B';
                    return t.toUpperCase();
                }
                if (q.type === 'fill' || q.type === 'short') {
                    return String(Array.isArray(raw) ? raw.join('|') : (raw || ''))
                        .replace(/\s+/g, '');
                }
                const letters = AnswerFiller._toLetters(raw, q.options || []);
                return letters.slice().sort().join('');
            } catch (e) {
                return String(a && a.answer);
            }
        },

        /**
         * 【v2.49】高正确率：一批题独立问 2 次，逐题比对；
         * 不一致的题再问第 3 次 → 多数票。返回按 batch 顺序对齐的 answers。
         */
        async _solveBatchHighAccuracy(batch, sysPrompt, userPrompt, bi) {
            const tag = `第 ${bi + 1} 批`;
            let sys = String(sysPrompt || '');
            sys += '\n\n【高正确率模式（最高标准）】\n'
                + '本次请用最高标准作答：\n'
                + '1) 先明确考点，再逐项比较每个选项；注意「绝对化表述」「偷换概念」'
                + '「张冠李戴」「范围扩大/缩小」这类常见陷阱；\n'
                + '2) 多选题：逐个选项独立判断「确实成立」才选，不要凑数；\n'
                + '3) 判断题：注意「所有/一定/必须」等绝对化词，有反例就判错；\n'
                + '4) 涉及计算的：把数算清楚再选；\n'
                + '5) confidence 如实填写，非常确定才写 high。\n'
                + '最终仍然只输出约定好的 JSON，不要输出思考过程。';

            const samples = [];
            const take = (res) => {
                const arr = (res && res.answers) || [];
                if (!arr.length) return false;
                const aligned = batch.map((q, i) => arr[i]
                    || arr.find(a => Number(a.index) === i + 1) || null);
                if (aligned.some(Boolean)) { samples.push(aligned); return true; }
                return false;
            };

            for (let k = 0; k < 2; k++) {
                if (Abort.isOn) break;
                try {
                    const r = await DeepSeek.chatJSON(sys, userPrompt);
                    take(r);
                } catch (e) {
                    log.warn(`${tag}：高正确率第 ${k + 1} 次调用失败 —— ${e.message}`);
                }
            }
            if (!samples.length) return [];

            // 两次答案不一样的题 → 再要一个样本
            const diff = [];
            batch.forEach((q, i) => {
                const a1 = samples[0] && samples[0][i];
                const a2 = samples[1] && samples[1][i];
                if (!a1 || !a2) { diff.push(i); return; }
                if (this._voteKey(q, a1) !== this._voteKey(q, a2)) diff.push(i);
            });
            if (diff.length) {
                const idxs = diff.map(i => batch[i].index).join('、');
                log.info(`${tag}：${diff.length} 道题两次答案不一致（第 ${idxs} 题）→ 再问一次投票`);
                try {
                    const r = await DeepSeek.chatJSON(sys, userPrompt);
                    take(r);
                } catch (e) {
                    log.warn(`${tag}：高正确率第 3 次调用失败 —— ${e.message}`);
                }
            }

            // 逐题多数票
            return batch.map((q, i) => {
                const vals = samples.map(s => s[i]).filter(Boolean);
                if (!vals.length) return null;
                const count = {};
                let best = vals[0];
                let bestN = 0;
                for (const v of vals) {
                    const k = this._voteKey(q, v);
                    if (!k) continue;
                    count[k] = (count[k] || 0) + 1;
                    if (count[k] > bestN) { bestN = count[k]; best = v; }
                }
                if (vals.length > 1) {
                    log.info(`${tag}：第 ${q.index} 题 投票 `
                        + JSON.stringify(count)
                        + (Object.keys(count).length > 1 ? '（有分歧，取多数）' : '（一致）'));
                }
                if (!bestN) return Object.assign({}, vals[0]);
                return Object.assign({}, best, {
                    confidence: bestN >= 2 ? 'high' : (best.confidence || 'medium'),
                });
            });
        },

        /**
         * 把一批题目交给 AI 并逐题填答。
         * ------------------------------------------------------------------
         * 从 run() 里抽出来，因为【考试页是一屏一题分页的】，
         * 需要在一页一页之间反复调用同一套逻辑。
         *
         * 返回本次成功填答的题数。
         */
        async _answerQuestions(questions) {
            if (!questions || !questions.length) return 0;

            // 分批送给 AI（一次太多会超 max_tokens）
            // 【v2.45.5】开思考（尤其 最高）时每批少一点：8 题一起想太慢，
            // 60s 超时就是这么来的。
            let BATCH = 8;
            try {
                const th = ApiSettings.thinking;
                if (th === 'max') BATCH = 3;
                else if (th === 'high') BATCH = 5;
            } catch (e) { /* 忽略 */ }
            // 【v2.49】高正确率：一次只喂 2 题，模型能想得更仔细
            if (CFG.behavior.highAccuracy) BATCH = 2;
            const batches = [];
            for (let i = 0; i < questions.length; i += BATCH) {
                batches.push(questions.slice(i, i + BATCH));
            }
            log.info(`题目分 ${batches.length} 批提交给 DeepSeek`);

            const buildPrompt = CFG.prompt.buildUserPrompt || function (qs) {
                return qs.map(function (q, i) {
                    const opts = (q.options || [])
                        .map(o => `${o.label}. ${o.text}`).join('\n');
                    return `${i + 1}. ${q.stem}` + (opts ? '\n' + opts : '');
                }).join('\n\n');
            };

            let filledHere = 0;

            for (let bi = 0; bi < batches.length; bi++) {
                if (Abort.isOn) {
                    log.warn('已收到停止指令，中断答题');
                    return filledHere;
                }

                const batch = batches[bi];
                log.info(`--- 第 ${bi + 1}/${batches.length} 批（${batch.length} 题）---`);

                const userPrompt = buildPrompt(batch);

                // 每次调用都是【全新的独立会话】：
                // messages 只包含 [system, user]，不携带任何历史。
                // 所以不同批次、不同题目之间不会互相污染。
                const sysPrompt = CFG.prompt.system || FALLBACK_SYSTEM_PROMPT;

                let result;
                let answers;
                if (CFG.behavior.highAccuracy) {
                    // 【v2.49】高正确率：多次独立作答 + 多数票（复核已由投票代替）
                    answers = await this._solveBatchHighAccuracy(
                        batch, sysPrompt, userPrompt, bi) || [];
                    if (Abort.isOn) {
                        log.warn('已收到停止指令，中断答题');
                        return filledHere;
                    }
                } else {
                    try {
                        result = await DeepSeek.chatJSON(sysPrompt, userPrompt);
                    } catch (e) {
                        if (Abort.isOn) {
                            log.warn('已收到停止指令，中断答题');
                            return filledHere;
                        }
                        log.error(`第 ${bi + 1} 批 AI 请求失败:`, e.message);
                        this.stats.failed += batch.length;
                        continue;
                    }
                    answers = (result && result.answers) || [];
                }

                if (!answers.length) {
                    log.warn(`第 ${bi + 1} 批没有返回 answers 字段`);
                    this.stats.failed += batch.length;
                    continue;
                }

                // ------------------------------------------------------
                // 幻觉自检（只报警，不改答案）
                //
                // 提示词里已经要求模型自查，但模型不一定听话。
                // 这里在客户端再核一遍最容易出错的三种情况，
                // 把可疑点直接打到面板上，方便一眼看出是"模型瞎编"还是"选择器错"。
                // ------------------------------------------------------
                this._auditAnswers(batch, answers, bi);
                if (!CFG.behavior.highAccuracy) {
                    await this._secondOpinion(batch, answers, bi);
                }

                for (let qi = 0; qi < batch.length; qi++) {
                    if (Abort.isOn) {
                        log.warn('已收到停止指令，中断答题');
                        return filledHere;
                    }

                    const q = batch[qi];
                    // AI 返回的 index 是批内序号，按位置对齐更稳
                    const ans = answers[qi]
                        || answers.find(a => Number(a.index) === qi + 1);
                    if (!ans) {
                        log.warn(`第 ${q.index} 题：AI 未作答`);
                        this.stats.failed++;
                        continue;
                    }

                    // 拟人化：每题思考时间
                    await Humanizer.pause(CFG.human.perQuestionMs);

                    // 【v2.50】不再「故意答错」：AI 的答案本来就会出错，
                    // 再随机改错只会白丢分。即使配置里 wrongRate > 0 这里也不再用它。
                    const finalAns = ans;

                    // 把 AI 的判断记到面板上，答错时能一眼看出是
                    // 「模型选错」还是「我们点错」。
                    log.info(`第 ${q.index} 题 → `
                        + (Array.isArray(finalAns.answer)
                            ? finalAns.answer.join('') : String(finalAns.answer))
                        + `（${finalAns.confidence || '-'}）`
                        + (finalAns.reason
                            ? ' · ' + String(finalAns.reason).slice(0, 28) : ''));
                    const ok = await AnswerFiller.fill(q, finalAns);

                    // --------------------------------------------------
                    // 【修 bug】填答本身失败（没点进去 / 找不到输入框）
                    // 必须算 failed。
                    //
                    // 以前写的是 `const verdict = ok ? verify() : null`，
                    // 于是 ok=false 时 verdict 也是 null，掉进下面
                    // 「无法确认选中状态」分支里 stats.filled++ ——
                    // 明明没填上却算成功，面板显示"成功 N/N"骗人，
                    // 还会把这页记成"已作答"。
                    // --------------------------------------------------
                    if (!ok) {
                        log.warn(`第 ${q.index} 题：填答失败（没点上/没填进去）`);
                        this.stats.failed++;
                    } else {
                        const verdict = AnswerFiller.verify(q, finalAns);

                        if (verdict === true) {
                            this.stats.filled++;
                            filledHere++;

                        } else if (verdict === null) {
                            // ------------------------------------------
                            // 【关键】"看不懂"时【绝不重试】。
                            //
                            // verify 返回 null 表示这种选项样式我们识别不了，
                            // 无法确认到底选上没有。此时如果"再填一次"，
                            // 因为学习通是点击切换语义，会把已经选好的答案
                            // 全部点回来 —— 这正是「多选题选上后再取消」。
                            // ------------------------------------------
                            this.stats.filled++;
                            filledHere++;
                            log.warn(`第 ${q.index} 题：无法确认选中状态`
                                + `（选项样式不认识），已保留现状、不会重试`
                                + ` —— 请人工核对一下这道题`);

                        } else {
                            // verdict === false：确认没选上，而且我们还没点过
                            // → 可以安全重试（点过的会被 _wasClicked 拦下）
                            log.warn(`第 ${q.index} 题填入后校验未通过，重试一次`);
                            await sleep(randInt(700, 1500));

                            const ok2 = await AnswerFiller.fill(q, finalAns);
                            const v2 = ok2
                                ? AnswerFiller.verify(q, finalAns) : null;

                            if (v2 === true) {
                                log.info(`第 ${q.index} 题重试后成功`);
                                this.stats.filled++;
                                filledHere++;
                            } else {
                                log.warn(`第 ${q.index} 题重试后仍未通过`
                                    + `（可能需要人工检查）`);
                                this.stats.failed++;
                            }
                        }
                    }

                    await Humanizer.maybeIdle();
                    await Humanizer.pause(CFG.human.actionGapMs);
                }
            }

            return filledHere;
        },

        /** 构造一个故意答错的答案（用于控制正确率） */
        _makeWrongAnswer(q, correct) {
            const clone = JSON.parse(JSON.stringify(correct));
            const letters = AnswerFiller._toLetters(correct.answer, q.options);
            const wrongOnes = q.options
                .map(o => o.label)
                .filter(l => !letters.includes(l));
            if (!wrongOnes.length) return correct;   // 没有别的选项可选，只能保持正确

            const pickWrong = wrongOnes[randInt(0, wrongOnes.length - 1)];
            if (q.type === 'multiple') {
                // 多选题：去掉一个正确项再加一个错误项
                const kept = letters.slice(0, Math.max(1, letters.length - 1));
                clone.answer = Array.from(new Set(kept.concat([pickWrong])));
            } else if (q.type === 'judge') {
                clone.answer = letters.includes('A') ? '错' : '对';
            } else {
                clone.answer = pickWrong;
            }
            clone.confidence = 'low';
            clone.reason = '[正确率上限策略]';
            return clone;
        },

        /* ----------------------------------------------------------------
         * 【已移除】自动提交
         * ----------------------------------------------------------------
         * 原 _findSubmitBtn / _confirmSubmitDialog / _submit 三个方法已删除。
         *
         * 原因：提交不可逆，而且学习通还有「确认提交?」二次弹窗
         * （按钮文字是「提交」而不是「确定」，自动化很容易在这里出错）。
         * 现在改为：脚本只填答案，检查与提交、翻页都由人工完成。
         * ---------------------------------------------------------------- */
    };

    /* ======================================================================
     * 8.0 任务点探针（v2.32 新增）
     * ----------------------------------------------------------------------
     * 【为什么要这个】
     * 视频「播到结尾」≠「学习通认定这个任务点完成」。
     * 学习通是按心跳累加服务端观看时长的，倍速、切后台、暂停都会让
     * 服务端记账落后于播放器；这时候急着点「下一节」会：
     *   1. 被「当前章节还有任务点未完成，是否去完成？」弹窗拦住；
     *   2. 即使闯过去，那一节的视频任务点也没补满。
     *
     * 所以翻页前必须先问平台自己：「这章的任务点到底完了没有」。
     * 可用的三个权威信号（沿用另一份刷课脚本的做法，实测有效）：
     *   a. 卡片页里的 .ans-job-icon —— 外层容器带 ans-job-finished 就表示完成；
     *   b. 视频模块帧里的 window.isUnFinishJob() —— 平台自己的判定函数；
     *   c. 都没有时 → 返回 unknown，交由调用方按老逻辑处理（不强拦）。
     * ==================================================================== */

    const TaskPoint = {
        /** 本帧 + 所有同源子帧（最多 3 层） */
        _windows() {
            return this._windowsIn(window, 0, []);
        },

        /** 在指定 window 里继续递归（做成静态方法，避免 this 丢失） */
        _windowsIn(win, depth, out) {
            if (depth > 3) return out;
            out.push(win);
            let frames = [];
            try { frames = Array.from(win.document.querySelectorAll('iframe')); }
            catch (e) { return out; }

            for (const f of frames) {
                let w = null;
                try { w = f.contentWindow; } catch (e) { w = null; }
                if (!w) continue;
                let doc = null;
                try { doc = w.document; } catch (e) { doc = null; }
                if (!doc) continue;
                if (out.includes(w)) continue;
                out = TaskPoint._windowsIn(w, depth + 1, out);
            }
            return out;
        },

        /** 收集所有任务点图标：[{ el, win, doc }] */
        icons() {
            const out = [];
            for (const win of this._windows()) {
                let list = [];
                try { list = Array.from(win.document.querySelectorAll('.ans-job-icon')); }
                catch (e) { continue; }
                for (const el of list) out.push({ el, win, doc: win.document });
            }
            return out;
        },

        /**
         * 单个图标是否「已完成」。
         * 学习通各版本把 ans-job-finished 加在不同层级：
         *   · 加在图标的父级（最常见）
         *   · 直接加在图标自己身上
         * 所以两种都认，并且往上多找几层兜底。
         */
        _iconDone(item) {
            try {
                const el = item.el;
                if (!el) return false;
                if (el.classList && el.classList.contains('ans-job-finished')) return true;
                let cur = el.parentElement;
                for (let i = 0; i < 4 && cur; i++) {
                    const cls = String(cur.className || '');
                    if (/\bans-job-finished\b/.test(cls)) return true;
                    cur = cur.parentElement;
                }
                return false;
            } catch (e) {
                return false;
            }
        },

        /** 图标对应的可读名字（给日志/面板看） */
        _iconName(item) {
            try {
                let cur = item.el.parentElement;
                for (let i = 0; i < 4 && cur; i++) {
                    const t = (cur.textContent || '').replace(/\s+/g, ' ').trim();
                    if (t && t.length <= 40) return t;
                    cur = cur.parentElement;
                }
            } catch (e) { /* 忽略 */ }
            return '';
        },

        /**
         * 平台自己的判定函数：window.isUnFinishJob()
         * ------------------------------------------------------------------
         * 视频模块帧（ananas/modules/video）里学习通会挂这个方法，
         * 返回 true = 本任务点还没完成。
         * 多个帧里都有时，任意一个说「没完成」就算没完成。
         */
        unFinishFlags() {
            const flags = [];
            for (const win of this._windows()) {
                try {
                    if (typeof win.isUnFinishJob !== 'function') continue;
                    const v = win.isUnFinishJob();
                    if (typeof v === 'boolean') flags.push(v);
                } catch (e) { /* 忽略 */ }
            }
            return flags;
        },

        /**
         * 当前章节任务点状态快照。
         * ------------------------------------------------------------------
         * 【判定以平台为准】pending 只看 window.isUnFinishJob()：
         *   它是学习通播放器自己维护的「本任务点还没完成」标志，
         *   和服务端记账一致，最可信。
         *
         * 【为什么不信 .ans-job-icon】
         *   章节页左侧目录里也会出现 .ans-job-icon（表示其它章节的
         *   任务点），把它们算进来会「永远有未完成任务点」，
         *   闸门就会一直拦着不翻页。所以图标只用来打日志。
         * ------------------------------------------------------------------
         * @returns {{known:boolean, pending:boolean, total:number,
         *            finished:number, pendingNames:string[], serverPending:boolean}}
         */
        status() {
            const icons = this.icons();
            let finished = 0;
            const pendingNames = [];

            for (const item of icons) {
                if (this._iconDone(item)) { finished++; continue; }
                const name = this._iconName(item);
                if (name) pendingNames.push(name);
            }

            const flags = this.unFinishFlags();
            const serverPending = flags.some((x) => x === true);

            const known = flags.length > 0;
            const pending = serverPending;

            return {
                known,
                pending,
                total: icons.length,
                finished,
                pendingNames: pendingNames.slice(0, 4),
                serverPending,
            };
        },

        /** 一句人话，用来打日志 */
        describe(st) {
            st = st || this.status();
            if (!st.known) {
                return '无法判断任务点状态（页面里没有 isUnFinishJob 可用）';
            }
            const parts = [];
            parts.push(st.serverPending ? '平台判定本任务点还没完成' : '平台判定本任务点已完成');
            if (st.total) parts.push(`章节图标 ${st.finished}/${st.total} 已完成`);
            if (st.pendingNames.length) parts.push('图标显示待完成：' + st.pendingNames.join('、'));
            return parts.join('；');
        },
    };

    /* ======================================================================
     * 8. 视频模块
     * ----------------------------------------------------------------------
     * 学习通的视频任务点是通过定时上报心跳累加观看时长的，
     * 单纯把 currentTime 设到结尾不会记账，反而会被判定异常。
     * 这里的做法是：正常播放 + 保持活跃 + 监控是否被暂停/弹窗打断。
     *
     * v2.32 起额外做两件事：
     *   1. 优先用学习通自带的 videojs 播放器 API（mute/倍速/play），
     *      平台外壳的状态能跟着同步，比自己改 <video> 稳；
     *   2. 播完不马上翻页 —— 先用 TaskPoint 问平台「这章到底学完没有」，
     *      没学完就继续播（心跳没攒够时从头再放一遍），绝不切章。
     * ==================================================================== */

    const VideoModule = {
        running: false,
        video: null,
        _timer: null,
        _lastTime: 0,
        _stuckCount: 0,
        // ---- 事件驱动监控的状态 ----
        _stopped: false,          // 是否已停止（停止后不再恢复播放）
        _ticking: false,          // 轮询重入守卫
        _resumeTimer: null,       // 待执行的恢复计划
        _resumeAttempts: 0,       // 连续恢复次数（防死循环）
        _resumeWindow: [],        // 最近恢复的时间戳（滑动窗口限流）
        _resumePaused: false,     // 是否已因频繁暂停而停止强行恢复
        _gaveUpLogged: false,     // 「已放弃」只提示一次
        _lastResyncAt: 0,         // 上次强制重同步时间（节流）
        /* ---- v2.36.1/v2.37 多视频：顺序队列相关 ---- */
        _doneVids: null,          // 已播完的视频（WeakSet，永不回头）
        _switchCount: 0,          // 本页已切换次数（防"操作异常"）
        _lastSwitchAt: 0,         // 上次切换时间（节流）
        _switchCapLogged: false,  // "切换过多"只提示一次
        _switchPageKey: '',       // 切换计数按页面重置
        _lastRestartAt: 0,        // 上次「从头重播」的时间（防抢进度）
        _yieldToTop: false,       // 子帧：顶层已接管视频队列，本帧待命
        _ownedByTop: false,       // 顶层：本帧正在统一管理视频队列
        _playResetTimer: null,    // 播够一段时间后清零计数
        _lastPlayingAt: 0,        // 上次开始播放的时间
        _backJumps: 0,            // 进度回退累计次数（诊断）
        _lastBackLogAt: 0,        // 回退日志限流
        _finishing: false,        // 防重复触发「播完翻页」
        _popupNoticeLogged: false, // 弹题提示只打一次日志
        _onPause: null,
        _onRateChange: null,
        _onEnded: null,
        _onPlay: null,
        _onVisibility: null,      // 页面可见性/焦点变化

        /**
         * 找到播放器。
         * ------------------------------------------------------------------
         * 【实测踩坑】学习通的播放器经常嵌在【同源 iframe】里
         * （例如 knowledge/cards 内部的 video 帧），
         * 早期版本只查当前文档，结果「找不到播放器元素」。
         *
         * 现在的查找顺序：
         *   1. 配置里的选择器（当前文档）
         *   2. 当前文档里的任意 <video>（含 shadow DOM 内部）
         *   3. 递归到同源 iframe 里找（最多 3 层）
         */
        findVideo() {
            // ------------------------------------------------------------
            // 收集【所有】候选，再统一打分挑最好的。
            //
            // 【为什么不能"配置选择器命中就返回"】
            //   `CFG.selectors.video.player` 里通常有裸 'video'，
            //   querySelector 会拿到【第一个】video —— 如果第一个是
            //   残留/占位的（暂停、0 尺寸），就会遮蔽真正的播放器。
            //   所以配置选择器只作为【加权候选】，不无条件优先。
            //
            // 【为什么不"本帧找到就 return"】
            //   早期写法本帧找到就直接返回，永远不去看 iframe，
            //   于是顶层占位元素会永久遮蔽帧内真正在播的播放器 ——
            //   表现为「视频在播，脚本却一直报恢复失败」。
            // ------------------------------------------------------------
            const cands = [];
            const bonus = new Set();

            // 1. 配置选择器（加权候选，+15）
            try {
                const v = pick(CFG.selectors.video.player);
                let target = null;
                if (v && v.tagName === 'VIDEO') target = v;
                else if (v && v.querySelector) {
                    const inner = v.querySelector('video');
                    if (inner) target = inner;
                }
                // 【v2.36.1】已脱离文档的不算 —— 否则换任务点后会一直
                // 拿到那个被换掉的旧元素，新元素永远接管不上
                if (target && !this._isDetached(target)) {
                    cands.push(target);
                    bonus.add(target);
                }
            } catch (e) { /* 忽略 */ }

            // 2. 本帧 + 所有同源 iframe
            this._collectVideos(document, cands, 0, 3);

            if (!cands.length) return null;

            // 去重（配置选择器那个可能被重复收集）
            const uniq = [];
            for (const c of cands) {
                if (c && uniq.indexOf(c) < 0) uniq.push(c);
            }
            if (uniq.length === 1) return uniq[0];

            return this._pickBestVideo(uniq, bonus);
        },

        /**
         * 只收集【本帧文档】里的 <video>，**不递归 iframe**。
         * ------------------------------------------------------------------
         * 【v2.40 关键修复：一个播放器只能有一个管理者】
         *
         * 脚本在所有帧里都会跑一份。而 `_collectVideos()` 会递归进同源
         * iframe —— 于是【顶层帧】和【播放器所在帧】都能看到同一个
         * <video>，各自的 VideoModule 同时去 play / pause / 判断播完，
         * 结果就是用户看到的：
         *
         *   · 在多个视频之间一直来回切换
         *   · 和学习通抢播放进度（一边播一边被拽）
         *
         * 现在改成：谁文档里真的有 <video>，谁才管；只有子帧里有视频的帧
         * 一律不接管（见 run() 里的让位逻辑）。
         * 递归扫描仍然保留，但只用于【只读】的状态判断
         * （`_unfinishedVideosDeep()` / 诊断），不用于接管播放。
         */
        _collectOwnVideos(out) {
            const arr = out || [];
            const push = (v) => {
                try {
                    if (v && !this._isDetached(v)) arr.push(v);
                } catch (e) { /* 忽略 */ }
            };

            try {
                const all = document.querySelectorAll('video');
                for (let i = 0; i < all.length; i++) push(all[i]);
            } catch (e) { /* 忽略 */ }

            // shadow DOM 里的播放器（部分新版播放器会这么实现）
            try {
                const nodes = document.querySelectorAll('*');
                for (let i = 0; i < nodes.length; i++) {
                    const sr = nodes[i].shadowRoot;
                    if (!sr) continue;
                    try {
                        const sv = sr.querySelector('video');
                        if (sv) push(sv);
                    } catch (e) { /* 忽略 */ }
                }
            } catch (e) { /* 忽略 */ }

            return arr;
        },

        /** 本帧文档里挑一个最像正文播放器的（找不到返回 null） */
        _pickOwnVideo() {
            const cands = this._collectOwnVideos();
            if (!cands.length) return null;
            if (cands.length === 1) return cands[0];
            try { return this._pickBestVideo(cands); }
            catch (e) { return cands[0]; }
        },

        /**
         * 递归收集本帧 + 同源 iframe 里的所有 <video>。
         * @param {Document} doc
         * @param {Element[]} out 收集容器
         */
        _collectVideos(doc, out, depth, maxDepth) {
            if (!doc || !out || depth > maxDepth) return;

            // 【v2.36.1】收集时就把已经脱离文档的元素丢掉。
            // 换任务点时旧 <video> 会被移除，但它可能还挂在某处引用里；
            // 若不剔除，findVideo()/ _pickActiveVideo() 会把它当候选返回，
            // 于是"换新元素"和"没有元素 → 停止"两条路都走不到。
            const push = (v) => {
                try {
                    if (v && !this._isDetached(v)) out.push(v);
                } catch (e) { /* 忽略 */ }
            };

            try {
                const all = doc.querySelectorAll('video');
                for (let i = 0; i < all.length; i++) push(all[i]);
            } catch (e) { /* 忽略 */ }

            // shadow DOM 里的播放器（部分新版播放器会这么实现）
            try {
                const nodes = doc.querySelectorAll('*');
                for (let i = 0; i < nodes.length; i++) {
                    const sr = nodes[i].shadowRoot;
                    if (!sr) continue;
                    try {
                        const sv = sr.querySelector('video');
                        if (sv) push(sv);
                    } catch (e) { /* 忽略 */ }
                }
            } catch (e) { /* 忽略 */ }

            // 递归同源 iframe
            let frames = [];
            try { frames = Array.from(doc.querySelectorAll('iframe')); }
            catch (e) { frames = []; }

            for (const f of frames) {
                let inner = null;
                try { inner = f.contentDocument; } catch (e) { inner = null; }
                if (!inner) continue;          // 跨域帧，跳过
                this._collectVideos(inner, out, depth + 1, maxDepth);
            }
        },

        /**
         * 给一个 <video> 打分，用来在【多个播放器】里挑出真正的那个。
         * ------------------------------------------------------------------
         * 【为什么需要】页面上可能不止一个 video：
         *   · 主播放器
         *   · 章节列表里的预览/试看
         *   · 隐藏的占位播放器（上一节残留、或笔记/摘要用的）
         *
         * 早期版本 `doc.querySelector('video')` 直接取【第一个】，
         * 很容易抓到隐藏的那个 —— 于是：
         *   · 面板进度跟着错元素的 currentTime 乱跳
         *   · 判成"播放卡住"，甚至报失败
         * 而用户眼前那个视频其实播得好好的。
         */
        _scoreVideo(v) {
            if (!v || v.tagName !== 'VIDEO') return -1;
            let s = 0;
            try {
                const r = (v.getBoundingClientRect ? v.getBoundingClientRect() : null);
                const w = r ? Math.max(0, Number(r.width) || 0) : 0;
                const h = r ? Math.max(0, Number(r.height) || 0) : 0;
                const area = w * h;

                // 尺寸：正常播放器都挺大；预览/隐藏元素很小或为 0
                if (area > 40000 && w > 200) s += 40;
                else if (area > 5000) s += 20;
                else if (area > 0) s -= 20;
                else s -= 40;                 // 宽或高为 0 → 基本是隐藏的

                if (v.duration && isFinite(v.duration) && v.duration > 60) s += 30;
                else if (v.duration && v.duration > 0) s += 5;

                if (v.readyState >= 2) s += 10;
                // 【v2.40】「正在播」只给很小的加分。
                // 早先给 +25，平台一自动切到别的播放器评分就反转，
                // 脚本跟着跳过去 —— 这正是"来回横跳"的推手之一。
                // 现在主要按尺寸/时长判断，谁在播几乎不影响选择。
                if (!v.paused) s += 5;
                if (v.currentTime > 0) s += 5;
                if (v.ended) s -= 30;
            } catch (e) { /* 忽略 */ }
            return s;
        },

        /**
         * 在一组候选里挑最可信的播放器。
         * @param {Element[]} list
         * @param {Set} [bonus] 需要额外加分的元素（配置选择器命中的）
         * 全都负分时退回第一个（总比没有强）。
         */
        _pickBestVideo(list, bonus) {
            const arr = (list || []).filter(v => v && v.tagName === 'VIDEO');
            if (!arr.length) return null;

            const scoreOf = (el) => this._scoreVideo(el)
                + (bonus && bonus.has && bonus.has(el) ? 15 : 0);

            let best = arr[0];
            let bestScore = scoreOf(best);
            for (let i = 1; i < arr.length; i++) {
                const sc = scoreOf(arr[i]);
                if (sc > bestScore) { best = arr[i]; bestScore = sc; }
            }
            return best;
        },

        /** 在单个文档里找 video（含 shadow DOM），多个时挑最可信的 */
        _findVideoInDoc(doc) {
            if (!doc) return null;

            // 收集所有候选
            const cands = [];
            try {
                const all = doc.querySelectorAll('video');
                for (let i = 0; i < all.length; i++) cands.push(all[i]);
            } catch (e) { /* 忽略 */ }

            // shadow DOM 里的播放器（部分新版播放器会这么实现）
            try {
                const nodes = doc.querySelectorAll('*');
                for (let i = 0; i < nodes.length; i++) {
                    const sr = nodes[i].shadowRoot;
                    if (!sr) continue;
                    try {
                        const sv = sr.querySelector('video');
                        if (sv) cands.push(sv);
                    } catch (e) { /* 忽略 */ }
                }
            } catch (e) { /* 忽略 */ }

            if (!cands.length) return null;
            if (cands.length === 1) return cands[0];
            return this._pickBestVideo(cands);
        },

        /** 递归在同源 iframe 里找 video */
        _findVideoInFrames(doc, depth, maxDepth) {
            if (!doc || depth > maxDepth) return null;
            let frames = [];
            try { frames = Array.from(doc.querySelectorAll('iframe')); }
            catch (e) { return null; }

            for (const f of frames) {
                let inner = null;
                try { inner = f.contentDocument; } catch (e) { inner = null; }
                if (!inner) continue;              // 跨域帧，跳过

                const v = this._findVideoInDoc(inner);
                if (v) {
                    log.debug(`在第 ${depth + 1} 层 iframe 里找到播放器`);
                    return v;
                }
                const deep = this._findVideoInFrames(inner, depth + 1, maxDepth);
                if (deep) return deep;
            }
            return null;
        },

        isVideoPage() {
            // 【v2.55】不能只看 URL 正则 —— `mycourse/studentstudy`（章节页）
            // 和 `ananas/modules/work`（章节测验 iframe）都会命中
            // /mycourse\/studentstudy|ananas\/modules/i，
            // 于是**测验页/结果页也会被当成视频页** → run() 找不到播放器 →
            // 日志「检测到视频页 → 开始处理视频 → 正在等待的视频已不可见」
            // 无限循环 → runAuto 一直在「轮询中…」，永远不翻页。
            try {
                if (this._collectAllVideos().length > 0) return true;   // 有看得见的播放器
            } catch (e) { /* 忽略 */ }
            // 只有明确是「视频模块」的帧才按视频页处理
            return /ananas\/modules\/video/i.test(location.href);
        },

        /**
         * 找不到播放器时，把现场信息报到面板。
         * ------------------------------------------------------------------
         * 视频相关问题（找不到播放器 / 不能翻页）很难靠猜，
         * 这个诊断会明确告诉用户：
         *   - 当前帧的 URL
         *   - 本帧有几个 iframe、各自指向哪里
         *   - 是否有 video 标签（含更深层）
         *   - 页面上的可疑 class（找播放器线索）
         */
        _reportNoVideo() {
            try {
                const frames = [];
                document.querySelectorAll('iframe').forEach((f, i) => {
                    let actual = '(不可访问)';
                    try { actual = String(f.contentWindow.location.href); }
                    catch (e) { actual = '(跨域)'; }
                    frames.push({
                        id: f.id, src: (f.src || '').slice(0, 80), actual: actual.slice(0, 90),
                    });
                });

                // 页面上的 class 线索（含 video 字样的）
                const hints = new Set();
                document.querySelectorAll('*').forEach(el => {
                    const c = typeof el.className === 'string' ? el.className : '';
                    c.split(/\s+/).forEach(x => {
                        if (/video|player|ans-|vjs/i.test(x)) hints.add(x);
                    });
                });

                const isTop = Frame.isTop();
                const hint = isTop
                    ? '顶层没有播放器。若下方 iframe 里有播放器，说明它在子帧内；'
                      + '请确认脚本对所有帧都启用（ScriptCat 会自动处理，无需设置）。'
                    : '本帧没有播放器。播放器可能在别的帧里。';

                Frame.reportToTop('diagnose', {
                    level: isTop ? 'top' : 'iframe',
                    url: location.href,
                    itemHits: 0,
                    heuristic: 0,
                    kind: 'video',
                    frames: frames,
                    hints: Array.from(hints).slice(0, 12),
                    hint: hint,
                });

                log.warn('播放器诊断：本帧 iframe 数 =', frames.length,
                    '，video 线索 =', Array.from(hints).join(', ') || '(无)');
            } catch (e) {
                log.debug('视频诊断失败:', e.message);
            }
        },

        /** 开始播放并保持 */
        async run() {
            if (this.running) return false;
            this.running = true;

            // 【v2.32】每次开始处理新视频都清掉上一次的残留状态：
            //   _player  —— 旧的 videojs 实例可能已经随页面销毁
            //   _replays  —— 「任务点没完成 → 从头重播」的计数器
            this._player = null;
            this._replays = 0;

            try {
                log.info('=== 开始处理视频 ===');

                // 【v2.40】让位：本帧文档里没有播放器，但同源子帧里有 ——
                // 说明播放器归子帧管，本帧【不要】接管，否则两个帧同时抢播放，
                // 表现就是「在视频之间来回切换 + 和学习通抢进度」。
                // ------------------------------------------------------
                // 【v2.41】视频队列：顶层统一排队，子帧一律待命
                //
                // 之前每个帧各播各的 → 一页多个视频同时播 / 来回切。
                // 现在：顶层扫描整章（含同源子帧）建一个队列，
                // 广播 video-owned 让子帧交出播放权，只由顶层按顺序推进。
                // 跨域子帧收不到广播 → 保留各自处理（退化到旧行为，不至于瘫痪）。
                // ------------------------------------------------------
                if (!Frame.isTop()) {
                    if (this._yieldToTop) {
                        log.debug('顶层已接管视频队列，本帧待命');
                        this.running = false;
                        return false;
                    }
                    // 还没收到接管通知：等一下再看（顶层要先扫一遍）
                    await sleep(2000);
                    if (this._yieldToTop) {
                        log.info('顶层已接管视频队列，本帧待命（不自己播）');
                        this.running = false;
                        return false;
                    }
                }

                if (Frame.isTop()) {
                    const allV = this._collectAllVideos();
                    if (allV.length) {
                        this._ownedByTop = true;
                        try { Frame.broadcast('video-owned'); } catch (e) { /* 忽略 */ }
                        const diag = this._videoDiagnostics();
                        if (diag) log.info(diag);
                        this._logQueue('开始处理视频：');
                    }
                }

                // 顶层只有本帧自己的播放器、子帧又是跨域读不到时，走旧逻辑
                let deepVideos = [];
                try {
                    this._collectVideos(document, deepVideos, 0, 3);
                } catch (e) { deepVideos = []; }

                const ownVideos = this._collectOwnVideos();
                const ownBest = ownVideos.length ? this._pickOwnVideo() : null;
                const ownScore = ownBest ? this._scoreVideo(ownBest) : -999;

                // 子帧里的（排除本帧自己的）
                const childVideos = deepVideos.filter(v => ownVideos.indexOf(v) < 0);

                // 【v2.43.1】本帧既没有自己的播放器、子帧里也没有可读的播放器 ——
                // 这就是「不是播放器帧」（字幕桥接 subtitle-bridge、统计、广告位……）。
                // 以前这种帧会干等 20 秒然后报「未找到播放器元素」，
                // 面板里天天刷屏 —— 其实它压根不是播放器帧，安静退出就行。
                if (!ownVideos.length && !childVideos.length && !Frame.isTop()) {
                    log.debug('本帧没有播放器（不是播放器帧），跳过:', location.href);
                    this.running = false;
                    return false;
                }

                // 子帧能读到（同源）且本帧没有播放器 → 顶层队列已经接管，直接推进
                if (!ownVideos.length && childVideos.length && !Frame.isTop()) {
                    log.info('播放器在子帧里 —— 本帧不接管（一个播放器只允许一个管理者）');
                    this.running = false;
                    return false;
                }

                // 本帧只有「不像播放器」的东西（隐藏的预览/广告小片子），
                // 而子帧里有正经播放器 → 让位，别在假播放器上死磕。
                // 【v2.41】顶层例外：它要负责整章排队，应该切到子帧里那个真的，
                // 而不是让位走人。
                if (!Frame.isTop() && ownVideos.length && childVideos.length && ownScore < 20) {
                    log.info(`本帧只有隐藏/预览小片子（得分 ${ownScore}），`
                        + '真正的播放器在子帧里 —— 本帧不接管');
                    this.running = false;
                    return false;
                }

                // 一页可能有多个视频任务点：
                // 优先盯「正在播的」或「还没播完的」，而不是简单取第一个
                const video = await waitFor(() => this._pickActiveVideo(),
                    { timeout: 20000, desc: '播放器加载' });

                if (!video) {
                    log.warn('未找到播放器元素');
                    // 把现场情况报到面板，方便定位
                    this._reportNoVideo();
                    return false;
                }
                this.video = video;

                // 等元数据就绪（duration 可用）
                if (!video.duration || isNaN(video.duration)) {
                    await waitFor(() => video.duration > 0,
                        { timeout: 15000, desc: '视频元数据' });
                }
                log.info(`视频时长: ${this._fmt(video.duration)}`);

                // 诊断：把最终选中的播放器打印出来。
                // 如果以后再出现「进度在两个位置之间跳」，
                // 看这行就知道脚本盯的是哪个元素。
                try {
                    const rc = video.getBoundingClientRect
                        ? video.getBoundingClientRect() : null;
                    log.info(`监控播放器：${video.id ? '#' + video.id : '(无 id)'}`
                        + (rc ? ` ${Math.round(rc.width)}x${Math.round(rc.height)}` : '')
                        + `，当前位置 ${this._fmt(video.currentTime)}`
                        + `，${video.paused ? '已暂停' : '播放中'}`);
                } catch (e) { /* 忽略 */ }


                // 设置倍速（外部插件接管时跳过，避免互相拉锯）
                if (!Speed.managesRate) {
                    log.info('倍速由外部插件管理，脚本不设置播放速度');
                } else {
                    const rate = CFG.human.playbackRate || 1;
                    if (rate !== 1) {
                        try {
                            video.playbackRate = rate;
                            log.info(`播放倍速设为 ${rate}x`);
                        } catch (e) {
                            log.warn('设置倍速失败', e.message);
                        }
                    }
                }

                // 开始播放
                // ------------------------------------------------
                // 【v2.32】优先用学习通自带的 videojs 播放器 API。
                // 参照另一份刷课脚本的做法：视频帧里就是 videojs，
                // 用 player.muted()/playbackRate()/play() 操作时，
                // 平台自己的播放状态会跟着同步，比直接改 <video> 更稳。
                // 拿不到播放器实例时再退回元素操作。
                // ------------------------------------------------
                const usedPlayer = this._playByVideojs(
                    Speed.managesRate ? (CFG.human.playbackRate || 1) : 1);

                if (!usedPlayer) {
                    try {
                        video.muted = true;   // 静音，很多浏览器不允许有声自动播放
                        const p = video.play();
                        if (p && p.catch) {
                            p.catch(err => log.warn('自动播放被拦截:', err.message,
                                '——请手动点一下播放键，脚本会接管后续'));
                        }
                    } catch (e) {
                        log.warn('调用 play() 失败', e);
                    }
                }

                // ------------------------------------------------------
                // 【v2.33】有些章节 play() 调得起来、画面却不动
                //（学习通播放器要一次真实点击）。等 1 秒看一眼，
                // 还没动就替用户点一下播放控件 —— 不用你亲手点。
                // ------------------------------------------------------
                try {
                    await sleep(1200);
                    // 缓冲低谷时 paused 会短暂为 true —— 再等半秒复核一次，
                    // 别把正在播、只是 momentarily 卡一下的视频当成"没播起来"。
                    if (video.paused && !video.ended) await sleep(500);
                    if (video.paused && !video.ended) {
                        log.info('视频还没动 —— 替用户点一下播放控件');
                        this._clickPlay(video);
                        await sleep(800);
                        if (video.paused) {
                            try {
                                const r = video.play();
                                if (r && r.catch) r.catch(() => { });
                            } catch (e) { /* 忽略 */ }
                        }
                    }
                } catch (e) { /* 忽略 */ }

                this._startMonitor();
                return true;

            } catch (e) {
                log.error('视频流程出错:', e);
                this.running = false;
                return false;
            }
        },

        /**
         * 如果现在盯着的 video 明显不如另一个候选，就切过去。
         * ------------------------------------------------------------------
         * 触发场景：页面上有好几个播放器（主播放器 + 预览/隐藏元素），
         * 一开始抓错了，导致面板进度乱跳、误判卡住。
         *
         * 只有新候选【明显更好】（分差 > 25）才切换，避免来回抖。
         */
        /**
         * 是否需要换一个视频。
         * ------------------------------------------------------------------
         * 【v2.37 只允许"向前推进"】
         *   当前这个还能播 → 绝不换（不管别的视频是不是在播）
         *   当前播完了 / 被移除 / 卡死且强制 → 才向后找下一个没播完的
         *
         * 这样就不会在两个视频之间来回横跳了。
         *
         * @param {boolean} allowStuck 卡住时允许前进（默认 false）
         */
        _maybeSwitchVideo(allowStuck) {
            try {
                const cur = this.video;
                if (!cur) return false;

                const queue = this._videoQueue();
                if (!queue.length) return false;

                const now = Date.now();

                // 换了页面 → 切换次数清零
                try {
                    if (this._switchPageKey !== location.href) {
                        this._switchPageKey = location.href;
                        this._switchCount = 0;
                        this._switchCapLogged = false;
                    }
                } catch (e) { /* 忽略 */ }

                // 节流 + 次数上限：频繁切换会被平台判操作异常
                const gap = CFG.human.minSwitchGapMs !== undefined
                    ? CFG.human.minSwitchGapMs : 4000;
                if (this._lastSwitchAt && now - this._lastSwitchAt < gap) {
                    return false;
                }
                const maxSwitches = CFG.human.maxVideoSwitches !== undefined
                    ? CFG.human.maxVideoSwitches : 8;
                if ((this._switchCount || 0) >= maxSwitches) {
                    if (!this._switchCapLogged) {
                        this._switchCapLogged = true;
                        log.warn(`本页已切换视频 ${this._switchCount} 次，`
                            + '为免被判操作异常，不再自动切换（请人工看一下）');
                        UI.notify('视频切换次数过多，已停止自动切换', 'warn');
                    }
                    return false;
                }

                const curInQueue = queue.indexOf(cur) >= 0 && !this._isDetached(cur);
                // 【v2.62】记住当前档位（换元素后按这个位置继续往后，不回头）
                if (curInQueue) this._curQueueIdx = queue.indexOf(cur);
                const curDone = this._isDoneV(cur);

                // 当前还能播 → 不换（这是"别横跳"的核心）
                if (curInQueue && !curDone && !allowStuck) return false;

                if (curDone) this._markDoneV(cur);

                // 从当前往后找（绝不回头）
                const idx = curInQueue ? queue.indexOf(cur) : -1;
                let next = null;
                for (let i = idx + 1; i < queue.length; i++) {
                    if (!this._isDoneV(queue[i])) { next = queue[i]; break; }
                }

                // 当前已不可用（被移除）时，从上一次的位置往后找
                // 【v2.62】不能从 queue[0] 开始 —— 那就是「回到第一个视频」。
                if (!next && !curInQueue) {
                    const base = Math.max(0, Number(this._curQueueIdx) || 0);
                    for (let i = base; i < queue.length; i++) {
                        if (!this._isDoneV(queue[i])) { next = queue[i]; break; }
                    }
                    if (!next) {
                        for (let i = 0; i < Math.min(base, queue.length); i++) {
                            if (!this._isDoneV(queue[i])) { next = queue[i]; break; }
                        }
                    }
                }

                if (!next) return false;

                const why = curDone ? '当前视频已播完'
                    : (curInQueue ? '当前视频卡住' : '当前视频已被移除');

                // 把「第几个 / 共几个 / 已经播到哪」写清楚 ——
                // 一页多视频时最需要的就是这个信息
                let pos = '';
                try {
                    const idxNext = queue.indexOf(next);
                    const d = Number(next.duration) || 0;
                    const t = Number(next.currentTime) || 0;
                    pos = `（第 ${idxNext + 1}/${queue.length} 个，`
                        + `已播 ${this._fmt(t)} / ${this._fmt(d)}）`;
                } catch (e) { /* 忽略 */ }

                log.info(`${why} —— 按顺序切到下一个未播完的视频`
                    + `${pos}（第 ${(this._switchCount || 0) + 1} 次切换）`);
                this._switchTo(next);
                return true;
            } catch (e) {
                log.debug('切换播放器失败:', e.message);
                return false;
            }
        },

        _fmt(sec) {
            sec = Math.max(0, Math.floor(Number(sec) || 0));
            const h = Math.floor(sec / 3600);
            const m = Math.floor((sec % 3600) / 60);
            const s = sec % 60;
            return (h ? h + ':' : '') + String(m).padStart(2, '0')
                + ':' + String(s).padStart(2, '0');
        },

        /* ------------------------------------------------------------------
         * 视频监控
         * ------------------------------------------------------------------
         * 【实测教训】早期版本只用 setInterval 每 3 秒轮询一次，
         * 导致视频被暂停后最多要等 3 秒才恢复 —— 用户反馈「重播太慢」。
         *
         * 现在改为【事件驱动 + 快速轮询兜底】：
         *   - 监听 pause 事件 → 立即安排恢复（延迟可配，默认 400ms）
         *   - 监听 ratechange → 立即恢复倍速
         *   - 监听 ended → 立即进入下一节
         *   - 1 秒轮询作为兜底（应对事件没触发的情况）
         *
         * 另外加了 _ticking 守卫，避免 setInterval 里 await 造成的重入
         * （上一轮还没跑完，下一轮又进来，可能重复触发 play/navigate）。
         * ------------------------------------------------------------------ */

        /** 绑定播放器事件（立即响应，不再依赖轮询间隔） */
        _attachEvents() {
            const v = this.video;
            if (!v || !v.addEventListener) return;
            this._detachEvents();

            this._onPause = () => {
                log.debug('收到 pause 事件');
                this._scheduleResume('pause 事件');
            };

            this._onRateChange = () => {
                // 【重要】外部插件接管倍速时绝不能纠正 ——
                // 否则会把它设的值改回去，两者反复拉锯。
                if (!Speed.managesRate) return;

                const want = CFG.human.playbackRate;
                if (!want) return;
                const vv = this.video;
                if (!vv) return;
                if (Math.abs(vv.playbackRate - want) > 0.01) {
                    log.debug('倍速被改，恢复为', want);
                    try { vv.playbackRate = want; } catch (e) { /* 忽略 */ }
                }
            };

            this._onEnded = () => {
                log.info('收到 ended 事件，视频播放完毕');
                this._finishAndNext('ended 事件');
            };

            this._onPlay = () => {
                // ----------------------------------------------------------
                // 【重要】不要立刻把恢复计数清零。
                //
                // 踩过的坑：学习通在页面不可见/被判定挂机时会【反复暂停】。
                // 原来 play 事件一到就清零，于是：
                //   暂停 → 脚本 play() → play 事件清零 → 又暂停 → 又"第 1 次"…
                // 上限 8 次永远触发不了，形成无限拉锯。
                // 每次拉锯学习通都会重同步播放器，用户看到的就是
                // 「进度来回跳」。
                //
                // 现在：只有【真的连续播够一段时间】才清零。
                // ----------------------------------------------------------
                this._lastPlayingAt = Date.now();
                if (this._playResetTimer) clearTimeout(this._playResetTimer);
                const need = CFG.human.playingResetMs || 15000;
                this._playResetTimer = setTimeout(() => {
                    this._playResetTimer = null;
                    const vv = this.video;
                    if (vv && !vv.paused && !vv.ended) {
                        this._resumeAttempts = 0;
                        this._resumePaused = false;   // 恢复正常，解除限流状态
                        this._gaveUpLogged = false;
                    }
                }, need);
            };

            v.addEventListener('pause', this._onPause);
            v.addEventListener('ratechange', this._onRateChange);
            v.addEventListener('ended', this._onEnded);
            v.addEventListener('play', this._onPlay);
            v.addEventListener('playing', this._onPlay);
        },

        _detachEvents() {
            const v = this.video;
            if (this._playResetTimer) {
                clearTimeout(this._playResetTimer);
                this._playResetTimer = null;
            }
            if (!v || !v.removeEventListener) return;
            try {
                if (this._onPause) v.removeEventListener('pause', this._onPause);
                if (this._onRateChange) v.removeEventListener('ratechange', this._onRateChange);
                if (this._onEnded) v.removeEventListener('ended', this._onEnded);
                if (this._onPlay) v.removeEventListener('play', this._onPlay);
                if (this._onPlay) v.removeEventListener('playing', this._onPlay);
            } catch (e) { /* 忽略 */ }
        },

        /**
         * 恢复播放的“限流器”。
         * ------------------------------------------------------------------
         * 学习通在页面不可见时会反复暂停视频；脚本如果每次都硬顶回去，
         * 就会形成拉锯 —— 而每次拉锯它都会重同步播放器，
         * 表现就是【进度来回跳】。
         *
         * 所以加一个滚动窗口：1 分钟内恢复次数超限就【停止强行恢复】，
         * 并明确告诉用户为什么。等窗口滑过去（或者真的播起来了）自动解除。
         *
         * @returns {boolean} 是否允许本次恢复
         */
        _allowResume() {
            const now = Date.now();
            const winMs = (CFG.human.resumeWindowSec || 60) * 1000;
            const limit = CFG.human.maxResumePerMinute || 12;

            this._resumeWindow = (this._resumeWindow || [])
                .filter(t => now - t < winMs);

            if (this._resumeWindow.length >= limit) {
                if (!this._resumePaused) {
                    this._resumePaused = true;
                    log.warn(`最近 ${Math.round(winMs / 1000)} 秒内已恢复播放 `
                        + `${this._resumeWindow.length} 次 —— 判定为`
                        + '【学习通在反复暂停】。');
                    log.warn('常见原因：学习通页面不在前台/被判定挂机'
                        + '（页面提示「观看时不可离开或使页面最小化」）。');
                    log.warn('已停止强行恢复，否则会和平台拉锯、'
                        + '导致视频进度来回跳。请让学习通标签保持可见。');
                    UI.notify('视频被平台反复暂停，已停止强行恢复 —— '
                        + '请让学习通页面保持在前台', 'warn');
                }
                return false;
            }

            this._resumeWindow.push(now);
            return true;
        },

        /**
         * 安排一次「恢复播放」。
         * 用短延迟而不是立即 play()，原因：
         *   - 学习通自己的暂停逻辑可能连着触发，立即播会被它再暂停
         *   - 太快也不自然
         * 多次调用会被合并（已有计划就不再重复安排）。
         */
        _scheduleResume(reason) {
            const v = this.video;
            if (!v || v.ended) return;
            if (!CFG.human.autoResumeVideo) return;
            if (this._stopped) return;
            if (this._resumeTimer) return;      // 已安排，合并

            // 【v2.35】页面在后台时，学习通自己会暂停播放。
            // 这时如果按秒去 play() 硬顶，就会变成
            // 「平台暂停 → 我们恢复 → 平台再暂停」的拉锯，
            // 表现就是用户说的「开着全自动视频一卡一卡」。
            // 后台先不顶，回到前台由 visibilitychange 自动接上。
            try {
                if (document.hidden) {
                    if (!this._hiddenNoted) {
                        this._hiddenNoted = true;
                        log.info('页面在后台，先不硬顶播放（切回来会自动继续）');
                    }
                    return;
                }
            } catch (e) { /* 忽略 */ }

            const delay = CFG.human.resumeDelayMs !== undefined
                ? CFG.human.resumeDelayMs : 400;

            this._resumeTimer = setTimeout(() => {
                this._resumeTimer = null;
                const vv = this.video;
                if (!vv || this._stopped) return;
                if (vv.ended) return;
                if (!vv.paused) return;         // 已经播起来了

                // 限流：1 分钟内反复恢复 → 说明平台在拉锯，别再硬顶
                if (!this._allowResume()) return;

                if (this._resumeAttempts >= (CFG.human.maxResumeAttempts || 8)) {
                    // 只提示一次，避免每个 pause 事件都刷一条
                    if (!this._gaveUpLogged) {
                        this._gaveUpLogged = true;
                        this._giveUpAt = Date.now();
                        log.warn('恢复播放连续失败，已放弃（可手动点一下播放键）');
                    }
                    // 【v2.57】放弃不是永久的 —— 60 秒后再试一轮。
                    // 以前 _resumeAttempts 到 8 就再也回不来了：
                    // 就算页面回到前台、平台不再暂停，视频也永远停在那。
                    if (Date.now() - (this._giveUpAt || 0) > 60000) {
                        this._resumeAttempts = 0;
                        this._gaveUpLogged = false;
                        this._giveUpAt = 0;
                        log.info('距上次放弃已过 60 秒 —— 再试一次恢复播放');
                        return;
                    }
                    // 【关键】连 8 次都播不起来，很可能【抓错了播放器元素】，
                    // 而不是真的播不动。去复核一下有没有更可信的候选。
                    // v2.37：允许「卡住时前进」，但仍然只往【后】走，不回退。
                    this._maybeSwitchVideo(true);
                    return;
                }
                this._resumeAttempts++;
                this._gaveUpLogged = false;

                log.info(`恢复播放（${reason}，第 ${this._resumeAttempts} 次）`);

                // 【v2.32】优先通过 videojs 播放器实例恢复：
                // 平台自己的播放器会同步内部状态，比直接 play() 元素
                // 更不容易触发「重新同步 → 进度回跳」。
                if (this._resumePlay('定时恢复')) return;

                try {
                    const p = vv.play();
                    if (p && p.catch) {
                        p.catch((e) => {
                            log.warn('恢复播放被拒绝:', e.message,
                                '——浏览器要求先有一次用户交互');
                        });
                    }
                } catch (e) {
                    log.warn('调用 play() 失败:', e.message);
                }
            }, delay);
        },

        /* ------------------------------------------------------------------
         * v2.36.1 / v2.37：多视频顺序播放的底层工具
         * ------------------------------------------------------------------
         * 旧策略是"谁在播就盯谁"，平台一自动切换就跟着跳，
         * 于是在多个视频之间反复横跳 —— 既播不完，也容易被判【操作异常】。
         *
         * 现在：按文档顺序排队，认准一个就死盯，播完才往后推进，永不回头。
         * ------------------------------------------------------------------ */

        /** 这个 <video> 是不是已经脱离文档了（跨 iframe 用 isConnected 才准） */
        _isDetached(v) {
            try {
                return !!(v && typeof v.isConnected === 'boolean' && !v.isConnected);
            } catch (e) { return false; }
        },

        /**
         * 这个 <video> 是不是真的显示在页面上（可见）。
         * ------------------------------------------------------------------
         * 【v2.44】学习通一章常常有多个任务点标签（1 视频学习 / 2 视频学习 /
         * 3 章节测验…），**不在当前标签页里的 iframe 是隐藏的**，但它的
         * `<video>` 仍然在 DOM 里、仍然能被 querySelectorAll 扫到。
         *
         * 之前队列把隐藏标签的播放器也算进去 → 当前视频播完就"切"到
         * 隐藏的播放器 → 平台又切回可见的那个 → 来回横跳 / 根本没在播。
         *
         * 这里顺着 frameElement 往上查：只要某一层 iframe 尺寸为 0，就说明
         * 这个播放器不在当前可见的标签页里。
         */
        _isVisibleVideo(v) {
            try {
                const r = v.getBoundingClientRect ? v.getBoundingClientRect() : null;
                if (!r || (Number(r.width) || 0) < 20 || (Number(r.height) || 0) < 20) {
                    return false;
                }

                // 【v2.51】被挪到视口外的（left:-9999px / 高度裁剪到 0）也算不可见。
                // getBoundingClientRect 仍然有正常宽高，光看尺寸看不出来。
                try {
                    const vwin0 = v.ownerDocument && v.ownerDocument.defaultView;
                    const iw0 = Number(vwin0 && vwin0.innerWidth) || 0;
                    const ih0 = Number(vwin0 && vwin0.innerHeight) || 0;
                    if (iw0 > 0 && ih0 > 0
                        && (r.right <= 0 || r.bottom <= 0 || r.left >= iw0 || r.top >= ih0)) {
                        return false;
                    }
                } catch (e) { /* 忽略 */ }

                // 【v2.45.3】光看尺寸不够：`visibility:hidden`（以及被别的层盖住）
                // 时元素仍然有正常尺寸。学习通切换任务点标签用的就是这类隐藏，
                // 于是隐藏标签里的视频被判成"可见在播" → 一直拦截翻页。
                // 这里再查一次计算样式 + offsetParent。
                try {
                    const vdoc = v.ownerDocument;
                    const vwin = vdoc && vdoc.defaultView;
                    if (vwin && typeof vwin.getComputedStyle === 'function') {
                        const cs = vwin.getComputedStyle(v);
                        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) {
                            return false;
                        }
                    }
                    if (v.offsetParent === null && v.parentElement) {
                        // 祖先有 display:none（position:fixed 的除外）
                        let cs2 = null;
                        try { cs2 = vwin.getComputedStyle(v); } catch (e) { cs2 = null; }
                        if (!cs2 || cs2.position !== 'fixed') return false;
                    }
                } catch (e) { /* 忽略 */ }

                let w = v.ownerDocument && v.ownerDocument.defaultView;
                let guard = 0;
                while (w && w !== window && guard++ < 8) {
                    let fe = null;
                    try { fe = w.frameElement; } catch (e) { fe = null; }
                    if (!fe) break;

                    // iframe 自身被隐藏（display:none / visibility:hidden / 祖先隐藏）
                    try {
                        const fdoc = fe.ownerDocument;
                        const fwin = fdoc && fdoc.defaultView;
                        if (fwin && typeof fwin.getComputedStyle === 'function') {
                            const fcs = fwin.getComputedStyle(fe);
                            if (fcs && (fcs.display === 'none' || fcs.visibility === 'hidden')) {
                                return false;
                            }
                            if (fe.offsetParent === null && fcs && fcs.position !== 'fixed') {
                                return false;
                            }
                        }
                    } catch (e) { /* 忽略 */ }

                    let fr = null;
                    try {
                        fr = fe.getBoundingClientRect ? fe.getBoundingClientRect() : null;
                    } catch (e) { fr = null; }
                    if (fr && ((Number(fr.width) || 0) < 20 || (Number(fr.height) || 0) < 20)) {
                        return false;
                    }

                    // 【v2.51】iframe 跑出视口外 → 也算不可见
                    if (fr) {
                        try {
                            const fwin2 = fe.ownerDocument && fe.ownerDocument.defaultView;
                            const fiw = Number(fwin2 && fwin2.innerWidth) || 0;
                            const fih = Number(fwin2 && fwin2.innerHeight) || 0;
                            if (fiw > 0 && fih > 0
                                && (fr.right <= 0 || fr.bottom <= 0
                                    || fr.left >= fiw || fr.top >= fih)) {
                                return false;
                            }
                        } catch (e) { /* 忽略 */ }
                    }
                    try { w = fe.ownerDocument ? fe.ownerDocument.defaultView : null; }
                    catch (e) { break; }
                }
                return true;
            } catch (e) {
                return true;   // 判断不了时不要误杀
            }
        },

        /**
         * 全帧收集：本帧 + 所有同源子帧里的 <video>（按帧顺序、文档顺序）。
         * 只在顶层用 —— 顶层的队列要看得见整章所有播放器。
         *
         * 【v2.44】只保留"看得见"的。
         * 【v2.46.1】去掉了"一个都看不见时退回全部"的兜底 —— 就是它让隐藏
         * 标签里的视频又跑回队列，导致状态栏一直「视频播放中… 0%」、
         * 闸门永远拦着「下一节」。
         */
        _collectAllVideos() {
            const out = [];
            try { this._collectVideos(document, out, 0, 4); }
            catch (e) { return []; }

            const alive = out.filter(v => v && !this._isDetached(v));
            const visible = alive.filter(v => this._isVisibleVideo(v));

            // 【v2.46.1】这里以前是 `return visible.length ? visible : alive;`
            // ——「一个都看不见时退回全部」。就是这行把 v2.45.3 的可见性修复全废了：
            // 切到「章节测验 / 批阅结果」标签后，视频 iframe 是隐藏的，
            // visible 为空 → 退回 alive → 隐藏的视频又成候选 → 状态栏
            // 「视频播放中… 0%」→ 闸门一直拦「下一节」。
            // 播放器还没渲染出来时 run() 的 waitFor 会每 500ms 重试，不需要这条兜底。
            return visible;
        },

        /**
         * 【v2.42】用【任务点完成状态】校验这个视频算不算完成。
         * ------------------------------------------------------------------
         * 只靠 currentTime 判断"播完了"并不可靠：
         *   · 上次已经看过的视频，重新打开时 currentTime 可能是 0
         *   · 平台记的是"任务点完成"，不是"进度条到了结尾"
         *   · 反过来，进度到了结尾但平台没记账的情况也常见
         *
         * 这里的信号比进度条更权威，两路都读：
         *   1) 播放器所在帧的 window.isUnFinishJob()
         *        false → 本任务点已完成；true → 还没完成
         *   2) 往上找 .ans-job-finished（学习通加在图标父级或自己身上）
         *
         * @returns {boolean|null} true=已完成 false=未完成 null=判断不了
         */
        _tpDoneForVideo(v) {
            try {
                const win = v && v.ownerDocument && v.ownerDocument.defaultView;

                // 1) 平台自己维护的标志（最权威）
                if (win && typeof win.isUnFinishJob === 'function') {
                    const r = win.isUnFinishJob();
                    if (r === false) return true;
                    if (r === true) return false;
                }

                // 2) 从播放器所在的 iframe 一路往上找 ans-job-finished
                let el = null;
                let w = win;
                let guard = 0;
                while (w && w !== window && guard++ < 8) {
                    let fe = null;
                    try { fe = w.frameElement; } catch (e) { fe = null; }
                    if (!fe) break;
                    el = fe;
                    w = fe.ownerDocument ? fe.ownerDocument.defaultView : null;
                }
                if (!el) el = v;

                let cur = el;
                for (let i = 0; i < 8 && cur; i++) {
                    let cls = '';
                    try { cls = String(cur.className || ''); } catch (e) { cls = ''; }
                    if (/\bans-job-finished\b/.test(cls)) return true;
                    try {
                        if (cur.classList && cur.classList.contains('ans-job-finished')) return true;
                    } catch (e) { /* 忽略 */ }
                    cur = cur.parentElement;
                }
                return null;
            } catch (e) {
                return null;
            }
        },

        /** 队列里每个视频的进度快照（v2.41：用户要"每个视频播到哪了"） */
        _queueState() {
            const list = this._videoQueue();
            return list.map((v, i) => {
                let dur = 0, cur = 0, paused = true, ready = 0;
                try {
                    dur = Number(v.duration) || 0;
                    cur = Number(v.currentTime) || 0;
                    paused = !!v.paused;
                    ready = Number(v.readyState) || 0;
                } catch (e) { /* 忽略 */ }
                const done = this._isDoneV(v);
                // 【v2.42】任务点校验结果：true 已完成 / false 未完成 / null 判断不了
                const tp = this._tpDoneForVideo(v);
                return { i, v, dur, cur, paused, ready, done, tp };
            });
        },

        /** 一行文字描述整个队列：1 ✓ 12:00/12:00 | 2 ▶ 3:20/12:00 | 3 ○ 0:00/8:00 */
        _queueLine(states) {
            const st = states || this._queueState();
            if (!st.length) return '（本页没有视频）';
            return st.map(s => {
                let mark = '○';
                if (s.done) mark = '✓';
                else if (!s.paused) mark = '▶';
                // 【v2.42】任务点状态与进度不一致时标出来，便于排查
                //   「进度在 0 但任务点已完成」→ 直接跳过
                //   「进度到头但任务点没完成」→ 需要重播
                let note = '';
                if (s.tp === true && !s.done) note = '〔任务点已完成〕';
                else if (s.tp === true && s.done) note = '〔任务点✓〕';
                else if (s.tp === false && s.done) note = '〔任务点未完成〕';
                return `${s.i + 1}${mark} ${this._fmt(s.cur)}/${this._fmt(s.dur)}${note}`;
            }).join(' | ');
        },

        /**
         * 【v2.44】一段诊断文字：页面上到底有几个 video、几个可见、
         * 有几个任务点标签 —— 多视频认不准时，这一行能直接看出问题在哪。
         */
        _videoDiagnostics() {
            try {
                const all = [];
                this._collectVideos(document, all, 0, 4);
                const alive = all.filter(v => v && !this._isDetached(v));
                const visible = alive.filter(v => this._isVisibleVideo(v));

                let tabs = '';
                try {
                    const list = Orchestrator._findTaskTabs() || [];
                    tabs = list.map(t => {
                        let act = '';
                        try { act = Orchestrator._isTabActive(t) ? '*' : ''; } catch (e) { act = ''; }
                        return `${t.num} ${t.kind}${act}`;
                    }).join(' / ');
                } catch (e) { tabs = '(读不到)'; }

                return `视频诊断：video ${alive.length} 个（可见 ${visible.length}）`
                    + `，任务标签 [${tabs || '无'}]`;
            } catch (e) {
                return '';
            }
        },

        /** 把队列打出来（开始、切换、播完时各一次） */
        _logQueue(tag) {
            try {
                const st = this._queueState();
                if (!st.length) return;
                const done = st.filter(s => s.done).length;
                const tpd = st.filter(s => s.tp === true).length;
                const extra = tpd ? `，其中平台已勾任务点 ${tpd} 个` : '';
                log.info(`${tag ? tag + ' ' : ''}视频队列（共 ${st.length} 个，已完成 ${done} 个${extra}）：`
                    + this._queueLine(st));
            } catch (e) { /* 忽略 */ }
        },

        /** 本页视频队列（文档顺序，剔除已脱离文档的） */
        _videoQueue() {
            let cands = [];
            try {
                // 【v2.41】顶层要看到整章所有视频（含子帧），才能排队；
                // 子帧只认自己的（顶层会让它待命）
                cands = Frame.isTop() ? this._collectAllVideos() : this._collectOwnVideos();
            } catch (e) { return []; }

            const out = [];
            for (const v of cands) {
                if (!v || this._isDetached(v)) continue;
                try {
                    const d = Number(v.duration);
                    if (!isFinite(d) || d <= 0) continue;   // 时长还没读出来的先不进队列
                    if (out.indexOf(v) < 0) out.push(v);
                } catch (e) { /* 忽略 */ }
            }
            return out;
        },

        /** 这个视频是不是已经播完了（含本轮标记过的） */
        _isDoneV(v) {
            if (!v) return true;
            try {
                if (this._doneVids && this._doneVids.has(v)) return true;
            } catch (e) { /* 忽略 */ }
            try {
                if (v.ended) return true;
                const d = Number(v.duration);
                if (isFinite(d) && d > 0 && Number(v.currentTime) >= d - 1) return true;
            } catch (e) { /* 忽略 */ }

            // 【v2.42】再加一道"任务点是否完成"的校验：
            // 上次已经看过的视频，重新打开时进度可能是 0，
            // 但任务点已经打勾 —— 这种不能再当成"没看过"去重播。
            try {
                if (this._tpDoneForVideo(v) === true) return true;
            } catch (e) { /* 忽略 */ }
            return false;
        },

        /** 记下"这个已经播完了"，之后永不回头 */
        _markDoneV(v) {
            try {
                if (!this._doneVids) this._doneVids = new WeakSet();
                if (v) this._doneVids.add(v);
            } catch (e) { /* 忽略 */ }
        },

        /**
         * 本页所有【还没播完】的视频（可排除某个元素）。
         * ------------------------------------------------------------------
         * 【为什么需要】一个章节里常常有【多个视频任务点】，
         * 它们同时渲染在同一页里（上下排布）。
         *
         * 早期脚本只盯一个 <video>：播完就翻页，
         * 于是第二个视频根本没播 —— 用户看到的
         * 「一页有 2 个视频，分不清哪个播完哪个没播」。
         *
         * 判定"没播完"的条件：
         *   · 没有 ended
         *   · 有可用时长，且 currentTime 还没到结尾
         *   · 元数据已就绪（readyState >= 1），否则可能是还没加载的占位
         */
        _unfinishedVideos(exceptEl) {
            let cands = [];
            // 【v2.44】用统一的队列（顶层 = 整章可见的视频，子帧 = 自己的），
            // 别再各取各的：否则顶层看不到子帧的、子帧看不到顶层的。
            try { cands = this._videoQueue(); }
            catch (e) { return []; }

            const out = [];
            for (const v of cands) {
                if (!v || v === exceptEl) continue;
                try {
                    // 【v2.36.1】已被换掉的元素不能当候选
                    // 【v2.37】用统一的"播完了"判定，把本轮标记过的也排除，
                    // 否则已播完的视频会一直被当成"还没播完"，导致反复回头。
                    if (this._isDetached(v)) continue;
                    if (this._isDoneV(v)) continue;
                    const d = Number(v.duration);
                    if (!isFinite(d) || d <= 0) continue;      // 时长未知 → 可能还没加载
                    if (v.readyState !== undefined && v.readyState < 1) continue;
                    out.push(v);
                } catch (e) { /* 忽略 */ }
            }
            return out;
        },

        /**
         * 递归版（含同源子帧）：**只读**，不用于接管播放。
         * 用途：本帧没有播放器时，判断"子帧里是不是还有视频没播完"。
         */
        _unfinishedVideosDeep() {
            const cands = [];
            try { this._collectVideos(document, cands, 0, 3); }
            catch (e) { return []; }

            const out = [];
            for (const v of cands) {
                if (!v) continue;
                try {
                    if (this._isDetached(v)) continue;
                    if (this._isDoneV(v)) continue;
                    const d = Number(v.duration);
                    if (!isFinite(d) || d <= 0) continue;
                    if (v.readyState !== undefined && v.readyState < 1) continue;
                    out.push(v);
                } catch (e) { /* 忽略 */ }
            }
            return out;
        },

        /**
         * 这一页到底该不该「因为视频」被拦住（v2.34 合并版）。
         * ------------------------------------------------------------------
         * 判据按可信度从高到低：
         *   1) 本章任务点全部完成 → 不拦。学习通会把播完的 <video> 留在
         *      DOM 里，只按元素判断会永远觉得"还没看完"。
         *   2) 当前高亮的是「章节测验/文档」等非视频任务点 → 不拦。
         *   3) 页面上（含同源子帧）确实还有没播完的视频 → 拦。
         *      （学习通会把本章测验也渲染进 DOM，早期先判测验再判视频，
         *       于是视频还在播就跑去填答案了 —— 这就是第 3 条存在的理由。）
         */
        _videoBlocking() {
            // 1.5 秒内复用上一次结论：翻页判断 + 页面分发每秒都可能问一次，
            // 每次都全帧扫描会让视频掉帧（用户反馈的「全自动一卡一卡」）。
            const now = Date.now();
            if (this._vbAt && now - this._vbAt < 1500) return this._vbCache;

            const result = this._videoBlockingNow();
            this._vbAt = now;
            this._vbCache = result;
            return result;
        },

        _videoBlockingNow() {
            try {
                const st = TaskPoint.status();
                if (st.known && !st.pending) {
                    log.debug('本章任务点已完成，不再以视频为由拦截');
                    return false;
                }
            } catch (e) { /* 忽略 */ }

            try {
                const tabs = Orchestrator._findTaskTabs();
                const act = tabs.find(t => Orchestrator._isTabActive(t));
                if (act && !/视频|音频/.test(act.kind)) return false;
            } catch (e) { /* 忽略 */ }


            try {
                for (const v of this._unfinishedVideos(null)) {
                    const d = Number(v.duration) || 0;
                    // 只认像正文视频的（广告/预览小片子通常很短）
                    if (d > 10 || Number(v.currentTime) > 0) return true;
                }

                // 【v2.40】本帧没有播放器时（视频在子帧里），用只读的递归扫描兜底，
                // 否则顶层帧会以为"没有视频"，提前翻页 / 放行闸门。
                if (!this._collectOwnVideos().length) {
                    for (const v of this._unfinishedVideosDeep()) {
                        // 【v2.45.3】隐藏标签页里的视频不算"还在播" ——
                        // 否则在测验/批阅页看到隐藏的视频任务点，就一直被拦住。
                        if (!this._isVisibleVideo(v)) continue;
                        const d = Number(v.duration) || 0;
                        if (d > 10 || Number(v.currentTime) > 0) return true;
                    }
                }

                // 元素扫描不到时，用播放器实例兜底
                // 【v2.45.3】只要页面上还能找到任何 <video>，就不要用播放器实例兜底 ——
                // 否则隐藏标签里的那个 player 会把闸门永久卡住。
                let anyVideoEls = [];
                try { this._collectVideos(document, anyVideoEls, 0, 4); } catch (e) { anyVideoEls = []; }
                if (!anyVideoEls.length) {
                    const p = this._videojsPlayer();
                    if (p) {
                        const d = Number(p.duration()) || 0;
                        const t = Number(p.currentTime()) || 0;
                        if (d > 10 && t < d - 1.5) return true;
                    }
                }
            } catch (e) { /* 忽略 */ }

            return false;
        },

        /**
         * 替用户点一下播放键（v2.33 新增）。
         * ------------------------------------------------------------------
         * 学习通的播放器是 videojs，很多情况下 play() 能调起来但不走画面，
         * 必须点一下播放控件。合成 click 对 videojs 自己的监听器是有效的。
         */
        _clickPlay(video) {
            // 【v2.35.2 关键修正】`.vjs-play-control` 是「播放/暂停」切换键！
            // 视频正在播时点它 = 把视频【暂停】。之前「播到一半老是暂停一下
            // 再重新启动」就是它干的：缓冲瞬间 paused 会短暂为 true，
            // 我们误以为没播起来，点了一下切换键 → 真的暂停 → 再被拉起 → 一卡一卡。
            //
            // 所以现在分两类：
            //   startOnly —— 只负责「开始」的控件（大播放键、遮罩、自定义开始键）
            //   toggles   —— 播放/暂停切换键，只在【确认处于暂停】时才敢点
            const startOnly = ['.vjs-big-play-button',
                ...(CFG.selectors.video.playMask || [])];
            const toggles = ['.vjs-play-control'];

            let frames;
            try { frames = TaskPoint._windows(); } catch (e) { frames = [window]; }

            const clickSel = (list, onlyWhenPaused) => {
                for (const win of frames) {
                    for (const s of list) {
                        let el = null;
                        try { el = win.document.querySelector(s); } catch (e) { continue; }
                        if (!el) continue;
                        if (typeof isVisible === 'function' && !isVisible(el)) continue;
                        // 切换键：视频在播就绝不碰
                        if (onlyWhenPaused && !(video && video.paused)) continue;
                        try {
                            el.click();
                            log.info('替用户点了一下播放控件：' + s);
                            return true;
                        } catch (e) { /* 换下一个 */ }
                    }
                }
                return false;
            };

            let clicked = clickSel(startOnly, false);
            if (!clicked) clicked = clickSel(toggles, true);

            // 点完复核：万一还是把它点停了，立刻救回来
            if (clicked && video) {
                setTimeout(() => {
                    try {
                        if (video.paused && !video.ended) {
                            log.debug('那一下把视频点停了，重新 play()');
                            this._resumePlay('点击复核');
                        }
                    } catch (e) { /* 忽略 */ }
                }, 400);
            }
            return clicked;
        },

        /**
         * 挑出"现在该盯哪个视频"。
         * 优先级：正在播的 > 还没播完的 > 打分最高的
         */
        _pickActiveVideo() {
            const queue = this._videoQueue();

            // 【v2.45.2】关键修复：duration 还没读出来时不能直接返回 null。
            //
            // 学习通的 videojs 播放器在「点开播放之前」duration 常常是 NaN
            // （preload 没拉元数据）。而 _videoQueue() 只收 duration > 0 的，
            // 于是队列为空 → 老逻辑返回 null → run() 里 waitFor 死等 20 秒 →
            // 「未找到播放器元素」→ 放弃。界面上就是**黑屏 + 播放键**，
            // 人又没点它 → 永远卡住（用户报的「不能自动点击开始播放」）。
            //
            // 所以：队列为空时退回"不要求时长"的候选，先拿到播放器去点它。
            let any = [];
            try {
                any = Frame.isTop() ? this._collectAllVideos() : this._collectOwnVideos();
            } catch (e) { any = []; }
            if (!queue.length) {
                if (any.length) return any[0];
                return this._pickOwnVideo();
            }

            const cur = this.video;

            // 【v2.62】记下"当前拍到队列第几个"，换元素/元素被平台重建后靠它继续
            // 往后走 —— 不能从 queue[0] 重新找，否则会回到前面那个没播完的视频
            // （用户反复报的「队列来回跳 / 不按队列播放」）。
            const curIdx = cur ? queue.indexOf(cur) : -1;
            if (curIdx >= 0) this._curQueueIdx = curIdx;

            // 【v2.37 关键】它还在队列里、还没播完 → 就【死盯它】。
            // 绝不因为"别的视频正在播"就换过去 —— 那正是来回横跳的来源。
            if (cur && curIdx >= 0 && !this._isDoneV(cur)) {
                return cur;
            }

            // 从当前位置往后找未播完的（换元素时 cur 不在队列里 → 用上次的档位）
            const start = (curIdx >= 0)
                ? curIdx + 1
                : Math.max(0, Number(this._curQueueIdx) || 0);
            for (let i = start; i < queue.length; i++) {
                if (!this._isDoneV(queue[i])) {
                    this._curQueueIdx = i;
                    return queue[i];
                }
            }
            // 后面确实没有了 → 才回头找前面剩下的
            for (let i = 0; i < Math.min(start, queue.length); i++) {
                if (!this._isDoneV(queue[i])) {
                    this._curQueueIdx = i;
                    return queue[i];
                }
            }

            // 本页全播完了 → 返回最后一个（调用方会走翻页流程）
            return queue[queue.length - 1] || null;
        },

        /** 切换到另一个视频继续播（不翻页） */
        _switchTo(v) {
            if (!v) return false;
            try { this._detachEvents(); } catch (e) { /* 忽略 */ }

            // 【v2.41】同一时刻只允许一个视频在播：
            // 切过去之前先把队列里其它仍在播的暂停掉，
            // 否则多个视频同时出声/同时走进度，平台会来回切"当前任务点"。
            try {
                for (const other of this._videoQueue()) {
                    if (other === v) continue;
                    if (!other.paused) {
                        other.pause();
                        log.debug('暂停队列里的其它视频（同时只播一个）');
                    }
                }
            } catch (e) { /* 忽略 */ }

            this.video = v;
            // 【v2.58】换视频必须丢掉旧的 videojs 播放器实例 ——
            // 否则恢复播放的指令会发到【上一个视频】的播放器上。
            this._player = null;
            // 【v2.62】同步"当前档位"（后面换元素/继续往后找时靠它）
            try {
                const qi = this._videoQueue().indexOf(v);
                if (qi >= 0) this._curQueueIdx = qi;
            } catch (e) { /* 忽略 */ }
            this._lastTime = 0;
            this._stuckCount = 0;
            this._resumeAttempts = 0;
            this._resumeWindow = [];
            this._gaveUpLogged = false;
            this._stopped = false;
            // 【v2.37】记录切换时间/次数：用于节流与"操作异常"保护
            this._lastSwitchAt = Date.now();
            this._switchCount = (this._switchCount || 0) + 1;

            // 滚到可见位置，尽量让平台认为这个任务点在视野里
            try { v.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
            catch (e) { /* 忽略 */ }

            try {
                // 优先走 videojs（平台自己的播放器接口更稳）
                if (!this._resumePlay('切换视频')) {
                    const p = v.play();
                    if (p && p.catch) p.catch((e) => log.debug('切换后播放被拒:', e.message));
                }
            } catch (e) { /* 忽略 */ }

            this._attachEvents();
            return true;
        },

        /* ==================================================================
         * v2.32 新增：videojs 接管 + 弹题处理 + 任务点确认
         * ==================================================================
         * 这三块的共同目的，是解决「视频播完了但任务点没完成，
         * 脚本却已经翻到下一章」这个问题。
         * ================================================================== */

        /** 找到「当前这个 <video>」对应的 videojs 播放器实例 */
        _videojsPlayer() {
            const v = this.video || null;

            // 【v2.58】必须确认播放器实例管的就是当前这个 <video>。
            // 以前只要 this._player 有值就直接返回，而 _switchTo() 又没清它 ——
            // 一章两个视频时，缓存里是【第一个视频】的播放器，
            // _resumePlay() 一调 p.play() 播的就是第一个视频
            //（用户："只要我一动就回到第一个视频 / 恢复播放的指令发错视频"）。
            const belongs = (p) => {
                if (!p) return false;
                if (!v) return true;
                try {
                    const tech = (typeof p.tech === 'function') ? p.tech() : null;
                    const el = tech
                        ? (typeof tech.el === 'function' ? tech.el() : tech.el_) : null;
                    if (el) return el === v;
                } catch (e) { /* 忽略 */ }
                try {
                    if (typeof p.el === 'function') {
                        const root = p.el();
                        if (root && root.querySelector) {
                            const q = root.querySelector('video');
                            if (q) return q === v;
                        }
                    }
                } catch (e) { /* 忽略 */ }
                return true;    // 判断不了，维持原逻辑
            };

            if (this._player) {
                if (belongs(this._player)) return this._player;
                this._player = null;
            }

            // 优先在「当前 <video> 所在的 window」里找 ——
            // 不能随便拿 TaskPoint._windows() 的第一个，那可能是别的视频帧的播放器。
            const wins = [];
            try {
                if (v && v.ownerDocument && v.ownerDocument.defaultView) {
                    wins.push(v.ownerDocument.defaultView);
                }
            } catch (e) { /* 忽略 */ }
            try {
                for (const w of TaskPoint._windows()) {
                    if (wins.indexOf(w) < 0) wins.push(w);
                }
            } catch (e) { /* 忽略 */ }

            const ids = ['video_html5_api', 'videoHtml5'];
            for (const win of wins) {
                try {
                    if (typeof win.videojs !== 'function') continue;
                    for (const id of ids) {
                        try {
                            const p = win.videojs(id);
                            if (p && typeof p.play === 'function' && belongs(p)) {
                                this._player = p;
                                return p;
                            }
                        } catch (e) { /* 这个 id 没有实例 */ }
                    }
                } catch (e) { /* 忽略 */ }
            }
            return null;
        },

        /** 用 videojs API 静音 + 设倍速 + 播放；成功返回 true */
        _playByVideojs(rate) {
            const p = this._videojsPlayer();
            if (!p) return false;

            let ok = false;
            try { p.muted(true); ok = true; } catch (e) { /* 忽略 */ }
            try {
                if (rate && Math.abs(rate - 1) > 0.01) p.playbackRate(rate);
            } catch (e) { /* 忽略 */ }
            try { p.play(); ok = true; } catch (e) { /* 忽略 */ }

            if (ok) log.info('已接管学习通 videojs 播放器（静音 + 播放）');
            return ok;
        },

        /** 恢复播放：有 player 走 player，否则退回 <video>.play() */
        _resumePlay(tag) {
            // 【v2.58】用 _videojsPlayer()（带「是否管当前 <video>」校验），
            // 不再直接拿缓存的 this._player —— 那可能是上一个视频的播放器。
            let p = null;
            try { p = this._videojsPlayer(); } catch (e) { p = this._player; }
            if (p) {
                try {
                    // 【v2.57】恢复播放前先确认静音（平台重同步后会把 muted 重新打开）
                    try {
                        if (CFG.behavior.mutePlayback !== false) {
                            if (typeof p.muted === 'function') p.muted(true);
                        }
                    } catch (e) { /* 忽略 */ }
                    p.play();
                    log.debug('通过 videojs 恢复播放', tag || '');
                    return true;
                } catch (e) { /* 落到元素上 */ }
            }
            const v = this.video;
            if (v) {
                try {
                    if (CFG.behavior.mutePlayback !== false) v.muted = true;
                    const r = v.play();
                    if (r && r.catch) r.catch(() => { });
                    return true;
                } catch (e) { /* 忽略 */ }
            }
            return false;
        },

        /**
         * 视频中途弹题。
         * ------------------------------------------------------------------
         * 【为什么不答题】弹题结构极不稳定，答错还影响成绩（沿用原设计）。
         * 【为什么还要处理】弹题会把视频暂停，有些版本不点掉它就不允许
         * 继续播放 —— 于是视频卡在弹题上直到超时。
         * 这里只做「让它继续播」：找关闭/继续类按钮点一下，
         * 找不到就再调一次 play()（多数版本弹题不拦播放）。
         * ------------------------------------------------------------------
         * @returns {boolean} 是否做了动作
         */
        _handlePopup() {
            let popup = null;
            let popupRoot = document;

            // 【v2.43.2】弹题在【播放器所在帧】的文档里。
            // v2.41 起顶层统一排队、由顶层管理子帧里的 <video>，
            // 而这里原先只在顶层 document 里找 —— 弹题在一个跨不了的 iframe 里
            // 就永远找不到，视频就一直卡在弹题上（用户报「自动播放失效」）。
            // 现在把播放器所在的 document 也纳入查找范围。
            const docs = [];
            try {
                const vd = this.video && this.video.ownerDocument;
                if (vd && vd !== document) docs.push(vd);

                // 【v2.45.5】弹题常常还嵌在播放器帧里的【子 iframe】（例如
                // #popFrameId）里 —— 只在播放器自己的 document 里找也找不到，
                // 视频就一直卡在 0%。这里连同源子帧文档一起收进来（最多 2 层）。
                const collectDocs = (d, depth) => {
                    if (!d || depth > 2) return;
                    let frames = [];
                    try { frames = d.querySelectorAll('iframe'); } catch (e2) { frames = []; }
                    for (const f of frames) {
                        let inner = null;
                        try { inner = f.contentDocument; } catch (e2) { inner = null; }
                        if (!inner) continue;
                        if (docs.indexOf(inner) < 0) docs.push(inner);
                        collectDocs(inner, depth + 1);
                    }
                };
                if (vd) collectDocs(vd, 0);
                collectDocs(document, 0);
            } catch (e) { /* 忽略 */ }
            docs.push(document);

            for (const d of docs) {
                try { popup = pick(CFG.selectors.video.popupQuestion, d); }
                catch (e) { popup = null; }
                if (popup && isVisible(popup)) { popupRoot = d; break; }
            }
            if (!popup || !isVisible(popup)) return false;

            if (!this._popupNoticeLogged) {
                this._popupNoticeLogged = true;
                log.info('视频中弹出题目（按设置：不作答，只让它继续播）');
            }

            // 1. 先找「继续播放 / 跳过 / 我知道了」这类按钮
            //    【为什么排在最前】这种按钮只是把弹窗收起来，
            //    不涉及作答，最安全。
            try {
                const TEXT = ['继续播放', '继续观看', '跳过', '我知道了', '知道了'];
                const scope = popup.closest('.vjs-modal-dialog, .ans-video-question, .popDiv')
                    || popup.parentElement || popupRoot;

                const nodes = scope.querySelectorAll('a, button, div, span');
                for (const n of nodes) {
                    let t = '';
                    try { t = (n.textContent || '').trim(); } catch (e) { continue; }
                    if (!t || t.length > 8) continue;
                    if (!TEXT.includes(t)) continue;
                    try {
                        if (!isVisible(n)) continue;
                        n.click();
                        log.info(`已点「${t}」让视频继续`);
                        return true;
                    } catch (e) { /* 忽略 */ }
                }
            } catch (e) { /* 忽略 */ }

            // 2. 再找关闭按钮（同样要在【弹题所在文档】里找，v2.43.2）
            try {
                const close = pick(CFG.selectors.video.popupClose, popupRoot);
                if (close && isVisible(close)) {
                    close.click();
                    log.info('已点掉视频弹题浮层');
                    return true;
                }
            } catch (e) { /* 忽略 */ }

            // 3. 兜底：把弹层收起来 + 直接再播一次
            //    【用户要求】遇到弹题「直接接着播放」，不答题。
            //    有些版本的弹题没有「跳过/关闭」按钮，只有一个「提交」；
            //    不处理的话视频会一直停在弹题上（自动播放就像"失效"了）。
            //    这里把弹层隐藏掉（只是视觉上收起，不提交、不改答案），再继续播。
            try {
                if (CFG.behavior.skipVideoPopup !== false
                    && popup && popup.style && popup.style.display !== 'none') {
                    popup.style.display = 'none';
                    log.info('视频弹题浮层已隐藏，继续播放（不答题）');
                }
            } catch (e) { /* 忽略 */ }
            this._resumePlay('弹题兜底');
            try { if (this.video) this._clickPlay(this.video); } catch (e) { /* 忽略 */ }
            return true;
        },

        /**
         * 播完后确认「学习通真的记完账了」。
         * ------------------------------------------------------------------
         * 【用户要求】自动化开着的时候，任务点没完成不许切章。
         * 所以这里在翻页前做一次确认：
         *   · 平台说完成（图标 done / isUnFinishJob() === false）→ 放行
         *   · 平台说没完成，或迟迟不给结论        → 从头重播，继续攒时长
         *   · 页面上根本没有任务点信息            → 判断不了，按老逻辑放行
         *
         * @returns {'done'|'unknown'|'pending'|'aborted'}
         * ================================================================== */
        async _confirmTaskPoint(reason) {
            const limit = (CFG.behavior.taskPointConfirmMs !== undefined)
                ? CFG.behavior.taskPointConfirmMs : 90000;
            const interval = 1500;
            let start = Date.now();
            let unknownSince = 0;
            let lastLog = 0;

            while (!Abort.isOn) {
                const st = TaskPoint.status();

                if (st.known && !st.pending) {
                    log.info('平台已确认本节任务点完成 —— ' + TaskPoint.describe(st));
                    UI.setStatus('任务点已完成');
                    this._replays = 0;
                    return 'done';
                }

                if (!st.known) {
                    if (!unknownSince) unknownSince = Date.now();
                    // 判断不了就别硬拦，等 8 秒仍判断不了就按播放结束处理
                    if (Date.now() - unknownSince > 8000) {
                        log.info('页面上没有任务点信息，判断不了 —— 按播放结束处理');
                        return 'unknown';
                    }
                } else if (Date.now() - lastLog > 10000) {
                    lastLog = Date.now();
                    log.warn('视频已播完，但平台还没记账（'
                        + TaskPoint.describe(st) + '），继续等待…');
                    UI.setStatus('等待任务点确认…');
                }

                // 【v2.47】等 20 秒还没确认 —— 学习通偶尔要刷新一次页面才会
                // 把「任务点已完成」画出来（实测手动 F5 就好了）。
                // 这里自动刷一次，刷新后 boot 读 autoOn 自己恢复全自动。
                if (st.known && st.pending && Date.now() - start > 20000) {
                    if (Orchestrator._maybeReloadForPendingTP('视频播完等任务点')) {
                        return 'pending';
                    }
                }

                if (Date.now() - start > limit) {
                    let ended = false;
                    try {
                        const v = this.video || this.findVideo();
                        ended = !!(v && (v.ended
                            || (Number(v.duration) > 0
                                && Number(v.currentTime) >= Number(v.duration) - 1)));
                    } catch (e) { /* 忽略 */ }

                    // ----------------------------------------------------
                    // 【v2.33 关键】视频还没播完 → 什么都不做，继续等。
                    // 绝不 here 倒回 0：早期版本在超时后调 restartFromStart()，
                    // 用户看到的就是「一开全自动，视频从头重播」。
                    // ----------------------------------------------------
                    if (!ended) {
                        log.info('视频还在播 —— 继续等它播完（不倒回、不翻页）');
                        UI.setStatus('继续播放中…');
                        start = Date.now();
                        await sleep(interval);
                        continue;
                    }

                    const max = (CFG.behavior.maxReplayOnUnfinished !== undefined)
                        ? CFG.behavior.maxReplayOnUnfinished : 1;
                    this._replays = this._replays || 0;

                    if (this._replays < max) {
                        this._replays++;
                        log.warn('本节已播完，但平台还没记任务点 → 从头再看一遍'
                            + `（第 ${this._replays}/${max} 次，不翻页）`);
                        UI.notify('任务点没记上，正在重看本节（不会切章）', 'warn');
                        this._stopped = false;
                        await this.restartFromStart();
                        return 'pending';
                    }

                    log.error('重看 ' + max + ' 次后平台仍未标记完成 —— '
                        + '已停止翻页，请检查本节任务点');
                    UI.notify('任务点仍未完成，已停在当前章节（不会切章）', 'error');
                    UI.setStatus('任务点未完成');
                    return 'pending';
                }

                await sleep(interval);
            }
            return 'aborted';
        },

        async _finishAndNext(reason) {
            if (this._finishing) return;        // 防止重复触发
            this._finishing = true;
            try {
                const finished = this.video;
                log.info('视频播放完毕', reason ? `(${reason})` : '');

                // 【v2.37】把它记为"已完成"，之后永不回头
                this._markDoneV(finished);

                // ------------------------------------------------------
                // 【关键】先看这一页还有没有别的视频没播完。
                // 有就切过去继续播，【不要】翻页 ——
                // 否则第二个视频会被整个跳过。
                //
                // 【v2.37】_unfinishedVideos 已按文档顺序返回，
                // 所以这里天然就是"从上一个往后推进"，不会回头。
                // ------------------------------------------------------
                const rest = this._unfinishedVideos(finished);
                // 【v2.57】只往后找 —— 队列里排在 finished 前的视频，
                // 就算被误判成"没播完"（元素被平台重建 → _doneVids 的标记丢了），
                // 也绝不能再回头播。用户反复看到的
                // 「播完（二）又回到第一个视频」就是这么来的。
                try {
                    const q0 = this._videoQueue();
                    const iFin = q0.indexOf(finished);
                    if (iFin >= 0) {
                        const onlyAfter = rest.filter(v => q0.indexOf(v) > iFin);
                        if (onlyAfter.length !== rest.length) {
                            log.info(`本页还有 ${rest.length - onlyAfter.length} 个排在后面的`
                                + '（已播过的）视频被误判成未播完 —— 跳过，不回头');
                        }
                        if (onlyAfter.length) {
                            rest.length = 0;
                            rest.push.apply(rest, onlyAfter);
                        } else {
                            rest.length = 0;
                        }
                    }
                } catch (e) { /* 忽略 */ }
                if (rest.length) {
                    const next = rest[0];
                    try {
                        const t = Number(next.currentTime) || 0;
                        const d = Number(next.duration) || 0;
                        log.info(`本页还有 ${rest.length} 个视频没播完，`
                            + `按顺序切换到下一个继续播放（${this._fmt(t)} / ${this._fmt(d)}）`);
                    } catch (e) { /* 忽略 */ }
                    this._switchTo(next);
                    return;
                }

                // ------------------------------------------------------
                // 【v2.32 关键闸门】播完 ≠ 平台记账完成。
                // 先问平台「本节任务点到底完成没有」：
                //   · 完成了 → 继续往下（可能切下一任务点 / 翻页）
                //   · 没完成 → 从头重播攒心跳，本次【绝不翻页】
                //
                // 只在顶层做：视频常在 iframe 里，而「下一节」按钮和
                // 任务点图标都在顶层 —— 子帧里查不到本章任务点，
                // 让顶层 Navigator.next() 里的闸门去判断更准。
                // ------------------------------------------------------
                if (Frame.isTop()) {
                    // 【v2.59】不再用 _confirmTaskPoint() 卡在「整章任务点」上等。
                    // 实测：视频播完，平台还没记账（「章节图标 3/4 已完成」）
                    // → 等 90 秒 → 判定 pending → restartFromStart() 倒回去从头重播
                    // → 用户看到「不会自动跳到下一个视频」。
                    // 播完直接交给 Navigator.next()：
                    //   · 本章还有别的任务点（章节测验等）→ 闸门会切过去
                    //   · 平台还没记账 → 闸门里 _maybeReloadForPendingTP 自动刷新同步
                    //   · 真的不让翻 → blocked，等下一轮
                    log.info('视频播完 —— 交给翻页闸门处理（切任务点 / 刷新同步 / 下一节）');
                }

                this.stop();
                UI.updateStats();

                if (!CFG.behavior.autoNext) {
                    log.info('自动翻页已关闭，停在当前页');
                    return;
                }

                // ----------------------------------------------------------
                // 【实测踩坑】「下一节」按钮在【顶层文档】里，
                // 而视频播放器常常在 iframe 里。
                //
                // 早期版本在这里直接调用 Navigator.next()，
                // 结果是在 iframe 自己的文档里找按钮 → 永远找不到 →
                // 「无法自动切换到下一节」。
                //
                // 正确做法：不在顶层时，请顶层去点。
                // ----------------------------------------------------------
                if (Frame.isTop()) {
                    await Navigator.next();
                } else {
                    log.info('视频在子帧内，请求顶层翻到下一节');
                    Frame.reportToTop('request-next', {
                        from: 'video-ended',
                        url: location.href,
                    });
                }
            } finally {
                this._finishing = false;
            }
        },

        /**
         * 绑定「页面可见性」处理。
         * ------------------------------------------------------------------
         * 【关于后台运行的现实】
         *
         * 浏览器会对【隐藏标签页】做定时器节流：
         *   setInterval / setTimeout 被压到约 1 秒一次，
         *   长时间隐藏后甚至压到 1 分钟一次。
         *
         * 但【事件监听不受节流影响】—— 页面隐藏时，
         * 播放器的 pause 事件仍然会立刻触发。
         *
         * 所以「事件驱动」的设计天然比「轮询」更耐后台：
         * 即使轮询被压慢，pause 事件依然能立刻唤起恢复逻辑
         * （只是内部的 setTimeout 延迟会被拉长到约 1 秒）。
         *
         * 另外注意：学习通页面明确写了「观看时不可离开或使页面最小化」，
         * 它会主动暂停视频，观看时长也在服务端统计。
         * 所以「纯后台」有客观上限 —— 我们能做的是尽量抗节流、
         * 并在切回前台时立刻重新同步状态。
         * ------------------------------------------------------------------
         */
        _attachVisibility() {
            if (this._onVisibility) return;
            this._onVisibility = () => {
                if (this._stopped) return;
                if (document.hidden) {
                    log.info('页面切到后台（定时器会被节流，但事件仍会触发）');
                    // 后台时先尝试保持播放
                    this._scheduleResume('切到后台');
                } else {
                    log.info('页面回到前台，立即重新同步状态');
                    this._hiddenNoted = false;      // 回到前台，允许重新提示
                    this._forceResync('回到前台');
                }
            };
            try {
                document.addEventListener('visibilitychange', this._onVisibility);
                // ------------------------------------------------------
                // 【重要】这里【不再】监听 window 的 focus 事件。
                //
                // 踩过的坑：focus 极其嘈杂 —— 播放器内部任何元素获得焦点
                // 都会触发 window focus。而 _forceResync 里会调用 play()，
                // play() 又可能让播放器重新聚焦 → 再次 focus → 再次 play…
                //
                // 结果就是每秒一次的自我循环：
                //   页面回到前台 → 恢复播放 → 页面回到前台 → 恢复播放 …
                // 每次 play() 都会打断学习通的播放器，让它重新同步位置，
                // 表现就是【进度在两个位置之间来回跳】。
                //
                // visibilitychange 才是真正的"切前后台"信号，够用了。
                // ------------------------------------------------------
            } catch (e) { /* 忽略 */ }
        },

        _detachVisibility() {
            if (!this._onVisibility) return;
            try {
                document.removeEventListener('visibilitychange', this._onVisibility);
                window.removeEventListener('focus', this._onVisibility);
            } catch (e) { /* 忽略 */ }
            this._onVisibility = null;
        },

        /**
         * 立即重新同步播放状态。
         * 用于「切回前台」等场景：把恢复次数上限重置，
         * 并立刻检查暂停与倍速。
         */
        _forceResync(reason) {
            const v = this.video;
            if (!v || this._stopped) return;

            // ----------------------------------------------------------
            // 节流：不管谁触发的，N 秒内只真正同步一次。
            //
            // 之前被 window focus 拖成了每秒一次的自我循环，
            // 每次 play() 都会打断播放器、让它重同步位置，
            // 表现就是进度在两个位置之间来回跳。
            // 这里加一道硬性节流，保证再怎么触发也不会成环。
            // ----------------------------------------------------------
            const now = Date.now();
            const gap = (CFG.human.resyncMinGapMs !== undefined)
                ? CFG.human.resyncMinGapMs : 3000;
            if (this._lastResyncAt && now - this._lastResyncAt < gap) {
                log.debug(`最近刚同步过（${now - this._lastResyncAt}ms），跳过本次重同步`);
                return;
            }
            this._lastResyncAt = now;

            // 注意：这里【不】无条件清零 _resumeAttempts。
            // 切回前台确实应该重试一次，但如果页面在前台/后台之间反复切换，
            // 每次都清零会让上限失效、变成无限拉锯。
            if (this._resumeAttempts >= (CFG.human.maxResumeAttempts || 8)) {
                // 只在真的允许时给一次机会（限流器会拦掉过度频繁的情况）
                if (this._allowResume()) this._resumeAttempts = 0;
            }

            // 倍速同步（外部插件接管时跳过）
            if (Speed.managesRate) {
                const want = CFG.human.playbackRate;
                if (want && Math.abs(v.playbackRate - want) > 0.01) {
                    try { v.playbackRate = want; } catch (e) { /* 忽略 */ }
                }
            }

            // 暂停则恢复
            if (v.paused && !v.ended) {
                log.info('重新同步：视频被暂停，恢复播放（' + reason + '）');
                this._scheduleResume(reason);
            }
        },

        /** 监控循环：事件之外的兜底检查 */
        _startMonitor() {
            if (this._timer) clearInterval(this._timer);
            this._stopped = false;
            this._ticking = false;
            this._resumeAttempts = 0;

            this._attachEvents();
            this._attachVisibility();

            const interval = CFG.human.monitorIntervalMs || 1000;

            this._timer = setInterval(async () => {
                // 守卫：上一轮还没跑完就跳过本轮，避免重入
                if (this._ticking) return;
                this._ticking = true;
                try {
                    await this._tick();
                } catch (e) {
                    log.debug('监控轮询出错:', e.message);
                } finally {
                    this._ticking = false;
                }
            }, interval);

            log.info(`视频监控已启动（事件驱动 + ${interval}ms 兜底轮询）`);
        },

        /** 单次检查（轮询兜底） */
        async _tick() {
            const v = this.video;
            if (!v || this._stopped) return;

            // 【v2.56】窗口重新获得焦点 → 学习通失焦时会暂停视频，
            // 这时恢复一次并把重试额度（maxResumeAttempts）放回去。
            // 用轮询检测而不是 window focus 事件：focus 事件太嘈杂
            // （播放器内部元素聚焦也会触发），以前因此形成 play→focus→play 死循环。
            try {
                const focused = (typeof document.hasFocus === 'function')
                    ? document.hasFocus() : true;
                if (this._wasFocused === false && focused) {
                    this._blurNoted = false;
                    if (this._resumeAttempts >= (CFG.human.maxResumeAttempts || 8)) {
                        if (this._allowResume()) this._resumeAttempts = 0;
                    }
                    log.info('窗口重新获得焦点 → 重新同步播放状态');
                    this._forceResync('窗口获得焦点');
                }
                this._wasFocused = focused;
            } catch (e) { /* 忽略 */ }

            // 【v2.45.3】播放器已经不可见（切到别的任务点标签、或者 iframe 被隐藏）
            // → 它不再"在播"，停止监控。否则顶层会一直把它当"还在播的视频"，
            // 闸门不放行 → 「下一节点不了」。
            try {
                if (this._isVisibleVideo && !this._isVisibleVideo(v)) {
                    log.info('视频已不可见（切到别的任务点/标签了）→ 停止监控');
                    this.stop({ keepPlaying: true });
                    return;
                }
            } catch (e) { /* 忽略 */ }

            // 【v2.57】确保静音。
            // 学习通在「重新同步播放器」之后会把 muted 重置成 false（自动播放
            // 又被改成有声），这里每轮补回来。默认静音，配置 behavior.mutePlayback=false 可关。
            try {
                if (CFG.behavior.mutePlayback !== false && !v.muted) {
                    v.muted = true;
                    try { if (this._player && this._player.muted) this._player.muted(true); } catch (e) { /* 忽略 */ }
                    if (!this._muteNoted) {
                        this._muteNoted = true;
                        log.info('已重新静音播放');
                    }
                }
            } catch (e) { /* 忽略 */ }

            // 0. 播放器已经不在文档里（换页/换任务点了）→ 停止监控。
            //    【为什么】换页后旧的 <video> 元素被移除，currentTime 永远
            //    不动，于是每 20 秒刷一条「播放停滞约 20 秒」——
            //    既没用，又让人以为出了故障。
            try {
                // 【v2.36 关键修正】以前这里用 document.contains(v) 判断
                // "播放器被移除了"。但学习通的正片在【同源 iframe】里，
                // 元素不在当前 document 上 → 顶层每轮都误判"已移除" →
                // stop() 还把视频【暂停】了 → 下一轮又发现没播完、重新
                // 接管并 play() → 于是每 2 秒"停一下再重启"，就是用户
                // 说的「开全自动一卡一卡」。
                // isConnected 跨 iframe 依然为 true，才是正确的判据。
                if (typeof v.isConnected === 'boolean' && !v.isConnected) {
                    // 也许是换任务点时换了新的 <video> 元素：先试着重新抓
                    try {
                        const next = this._pickActiveVideo();
                        if (next) {
                            this.video = next;
                            this._attachEvents();
                            log.info('播放器元素换了，已重新接管（不重启、不倒回）');
                            return;
                        }
                    } catch (e) { /* 忽略 */ }

                    log.info('播放器已从页面移除（已翻页/换任务点），停止视频监控');
                    this.stop({ keepPlaying: true });   // 换页时别去暂停
                    return;
                }
            } catch (e) { /* 忽略 */ }

            // 0. 每 10 次轮询复核一次：现在盯着的还是不是真正的播放器？
            //    【为什么】页面上可能有好几个 video，一开始容易抓错，
            //    抓错就会表现为「进度乱跳 / 误判卡住 / 报失败」。
            this._tickCount = (this._tickCount || 0) + 1;
            if (this._tickCount % 10 === 0 && this._maybeSwitchVideo()) {
                return;   // 已经换过元素，本轮按新的来，下轮再统计
            }

            // 1. 播放结束（事件没触发时的兜底）
            // 【v2.55】停在片尾（≥98.5%）又恢复不了播放 → 也按播完处理。
            // 【v2.61】但要等「恢复播放确实连续失败」之后才算 ——
            // 以前只要 paused && ≥98.5% 就判播完：外部倍速插件（Global Speed）把
            // 速度调高时视频频繁被暂停，脚本就**误判视频播完** → 翻页被闸门拦 →
            // 回来又「恢复播放」→ 死循环（用户报的「误判播完、不断恢复播放」）。
            const nearEnd = !!(v.duration && v.duration > 0
                && Number(v.currentTime) >= Number(v.duration) * 0.985);
            const stuckNearEnd = nearEnd && v.paused
                && (this._resumeAttempts >= (CFG.human.maxResumeAttempts || 8)
                    || this._gaveUpLogged === true);
            if (v.ended || (v.duration && v.currentTime >= v.duration - 0.5)
                || stuckNearEnd) {
                await this._finishAndNext('轮询检测');
                return;
            }

            // 2. 被暂停 → 走统一的恢复逻辑（带延迟与合并）
            if (v.paused) {
                this._scheduleResume('轮询检测');
            }

            // 3. 倍速被重置 → 改回来
            //    【重要】外部插件（如 Global Speed）接管时跳过，
            //    否则会把它设的倍速改回去，两者反复拉锯。
            if (Speed.managesRate
                && CFG.human.playbackRate
                && Math.abs(v.playbackRate - CFG.human.playbackRate) > 0.01) {
                try { v.playbackRate = CFG.human.playbackRate; } catch (e) { /* 忽略 */ }
            }

            // 4. 中途弹出答题窗 —— 【v2.32】不再完全不管
            //
            // 【仍然不答题】弹题结构非常不稳定（题干和选项常常同为 div），
            // 自动作答容易选错，答错还影响成绩 —— 这一条沿用原设计。
            //
            // 【但要做「让它继续播」】有些版本的弹题不点掉就一直暂停视频，
            // 于是视频卡在弹题上，监控只能反复 play() 硬顶，还可能被
            // 平台判成异常。_handlePopup() 只做一件事：
            // 找「关闭 / 继续播放 / 跳过」类按钮点一下，找不到就再 play()。
            //
            // 顺带说明：章节测验 / 作业的自动答题不受影响，
            // 由 QuizModule 正常处理。
            if (this._handlePopup()) {
                // 弹题处理过了，本轮不再往下走（避免刚点完就判「卡住」）
                this._lastTime = v.currentTime;
                return;
            }

            // 4.5 进度【回退】检测（诊断）
            //
            // 【背景】用户报「进度来回跳」。常见原因是：
            //   学习通在页面不可见时反复暂停，脚本又硬顶回去，
            //   每次拉锯平台都会重同步播放器 → 进度被拉回。
            //
            // 这里只做诊断：发现明显回退就记一条，并累计次数。
            // 不做任何纠正（盲目 seek 会让情况更糟）。
            try {
                const prev = this._lastTime;
                if (prev > 0 && v.currentTime < prev - 5 && !v.ended) {
                    this._backJumps = (this._backJumps || 0) + 1;
                    const now = Date.now();
                    // 限流：最多每 10 秒打一条，避免刷屏
                    if (!this._lastBackLogAt || now - this._lastBackLogAt > 10000) {
                        this._lastBackLogAt = now;
                        log.warn(`检测到进度回退：${prev.toFixed(1)}s → `
                            + `${v.currentTime.toFixed(1)}s（累计 ${this._backJumps} 次）`);
                        log.warn('  多半是学习通在重新同步播放器；'
                            + '如果频繁出现，请让学习通页面保持前台可见');
                    }
                }
            } catch (e) { /* 忽略 */ }

            // 5. 进度卡住检测
            if (Math.abs(v.currentTime - this._lastTime) < 0.3 && !v.paused) {
                this._stuckCount++;
                if (this._stuckCount >= 20) {   // 约 20 秒没动（1 秒轮询）
                    this._stuckCount = 0;

                    // --------------------------------------------------
                    // 【改】不再调用 v.load()。
                    //
                    // 早期这里做的是「load() → 恢复 currentTime」，
                    // 但 load() 会把媒体元素整个重置：学习通的播放器外壳
                    // 会跟着重新初始化，然后按它自己记的位置重新定位 ——
                    // 表现就是【进度来回跳】，甚至被判成播放失败。
                    //
                    // 现在只做轻量尝试：重新 play() 一次。
                    // 真的卡住了让它自己重连，我们不破坏播放器状态。
                    // --------------------------------------------------
                    log.warn('播放停滞约 20 秒，尝试重新播放（不改动播放器状态）');
                    try {
                        const p = v.play();
                        if (p && p.catch) {
                            p.catch((e) => log.debug('重新播放被拒绝:', e.message));
                        }
                    } catch (e) {
                        log.debug('重新播放失败', e.message);
                    }

                    // 顺便确认一下是不是抓错了播放器元素
                    this._maybeSwitchVideo();
                }
            } else {
                this._stuckCount = 0;
            }
            this._lastTime = v.currentTime;

            // 更新面板
            UI.updateVideoProgress(v.currentTime, v.duration);
        },

        /**
         * 视频中途弹题：不处理。
         * ------------------------------------------------------------------
         * 【设计决定】弹题不答也能继续播放，所以脚本完全不管它，
         * 视频照常播下去（见 _tick 第 4 步的说明）。
         *
         * 章节测验 / 作业的自动答题不受影响，由 QuizModule 正常处理。
         */

        /**
         * 从头开始看当前章节的视频。
         * ------------------------------------------------------------------
         * 【场景】点「下一节」时被"任务点未完成"挡住，
         * 取消跳转后要把本章视频重新看一遍 —— 否则进度停在中间，
         * 任务点永远补不满。
         *
         * 注意：学习通在任务点未完成时限制拖拽（页面上写着
         * 「当前视频不可拖拽」），所以 seek(0) 可能被拦。
         * 这里做的是尽力而为：先试 currentTime=0，不行就只重新 play()。
         */
        async restartFromStart() {
            try {
                const v = this.video
                    || this._pickOwnVideo()
                    || (Frame.isTop() ? null : null);

                if (!v) {
                    log.info('本章没有视频（或视频在别的帧里），无需从头播放');
                    return false;
                }

                // ------------------------------------------------------
                // 【v2.40】防「和学习通抢播放进度」
                //
                // 早先只要被叫到就无条件把进度拽回 0。可平台自己会按服务端
                // 记录的位置续播，我们一拽、它一推，就是用户看到的
                // 「一边播一边被拽回去」。
                //
                // 现在的规则：
                //   1. 30 秒内只允许重播一次（挡住反复触发）
                //   2. 只有【真的播到结尾】才拽回 0；
                //      中途的话保留进度继续播 —— 任务点是累计时长的，
                //      没必要非得从头看一遍
                // ------------------------------------------------------
                const now = Date.now();
                if (this._lastRestartAt && now - this._lastRestartAt < 30000) {
                    log.warn('刚刚才重播过，先不重复回开头（避免和学习通抢进度），继续播');
                    try { await this._resumePlay('重播节流'); } catch (e) { /* 忽略 */ }
                    return false;
                }
                this._lastRestartAt = now;

                const dur = Number(v.duration) || 0;
                const cur = Number(v.currentTime) || 0;
                const nearEnd = dur > 0 && cur >= dur - 5;

                if (cur > 1 && nearEnd) {
                    log.info('从头重新播放本章视频');
                    try {
                        v.currentTime = 0;
                        await sleep(400);
                    } catch (e) {
                        log.debug('视频拖拽被限制（任务点未完成时常见），只重新播放:',
                            e.message);
                    }
                } else if (cur > 1) {
                    log.info(`视频已看到 ${this._fmt(cur)} / ${this._fmt(dur)}，`
                        + '保留进度继续播（不拽回开头）');
                } else {
                    log.info('从头重新播放本章视频');
                }

                try {
                    v.muted = v.muted !== false;   // 保持原来的静音状态
                } catch (e) { /* 忽略 */ }

                try {
                    const p = v.play();
                    if (p && p.catch) p.catch(() => { });
                } catch (e) { /* 忽略 */ }

                // 重新挂上监控，确保它不会再被暂停
                try {
                    if (!this.running) {
                        this.video = v;
                        this._stopped = false;
                        this.running = true;
                        this._startMonitor();
                    }
                } catch (e) {
                    log.debug('重新挂监控失败:', e.message);
                }

                return true;
            } catch (e) {
                log.debug('从头播放失败:', e.message);
                return false;
            }
        },

        stop(opts) {
            const keepPlaying = !!(opts && opts.keepPlaying);
            this._stopped = true;
            this._detachEvents();
            this._detachVisibility();
            if (this._resumeTimer) {
                clearTimeout(this._resumeTimer);
                this._resumeTimer = null;
            }
            if (this._timer) {
                clearInterval(this._timer);
                this._timer = null;
            }
            this.running = false;

            // ------------------------------------------------------------
            // 【重要】真的把视频停下来。
            //
            // 早期版本只停了监控 —— 视频还在播，用户看到的就是
            // 「按了停止，程序还在跑」。点停止的语义应该是
            // 「现在就停」，而不是「不再管它」。
            // ------------------------------------------------------------
            if (keepPlaying) return;    // 内部换页/换元素：只停监控，不动播放

            try {
                const v = this.video || this.findVideo();
                if (v && !v.paused) {
                    v.pause();
                    log.info('已暂停视频');
                }
            } catch (e) {
                log.debug('暂停视频失败:', e.message);
            }
        },
    };

    /* ======================================================================
     * 9. 翻页模块
     * ==================================================================== */

    const Navigator = {
        _inFlight: false,      // 是否正在翻页
        _lastNavAt: 0,         // 上次翻页时间（用于冷却）
        _cooldownMs: 10000,    // 翻页冷却：10 秒内忽略重复请求

        /**
         * 内容版本号。
         * ------------------------------------------------------------------
         * 切换到本章的另一个任务点（视频 → 章节测验）时【URL 是不变的】，
         * 只是 iframe 里的内容换了。
         *
         * 而所有"等待页面变化"的地方（_waitForDelegated / _waitForVideoDone）
         * 都只认 location.href 变化 —— 于是切完标签它们会一直傻等，
         * 直到超时才结束。
         *
         * 所以每次成功切换任务点时把这里 +1，等待方用它判断"内容换了"。
         */
        _epoch: 0,

        /** 内容版本号 +1（切换任务点、或内容明显刷新时调用） */
        bumpEpoch(reason) {
            this._epoch++;
            log.debug('内容版本号 → ' + this._epoch + (reason ? '（' + reason + '）' : ''));
            return this._epoch;
        },

        get epoch() { return this._epoch; },

        /**
         * 翻到下一节。
         * ------------------------------------------------------------------
         * 【实测踩坑】翻页有多个触发来源：
         *   1. 视频播完的 ended 事件
         *   2. 视频帧通过 postMessage 发来的 request-next
         *   3. runAuto 主循环
         *   4. 用户在面板上点按钮
         *
         * 早期版本没有守卫，这些来源会叠加触发 ——
         * 用户反馈的「点下一节的时候点多了」就是这么来的：
         * 一次翻页请求被点成了好几次，甚至会点到弹窗上的「下一节」。
         *
         * 现在加两道守卫：
         *   - _inFlight：正在翻页时，忽略新请求
         *   - _cooldownMs：刚翻过页后的一段时间内，忽略新请求
         * ------------------------------------------------------------------
         */
        /**
         * 任务点闸门（v2.32 新增）。
         * ------------------------------------------------------------------
         * 【用户硬要求】自动化开着的时候，任务点没完成不许切章。
         *
         * 翻页前先问平台一句：本节的任务点到底完成了没有？
         *   · 完成了 / 判断不了 → 'pass'，照常翻页
         *   · 没完成，但本章还有别的任务点 → 'switched'，切过去做
         *   · 没完成，也没得切 → 'blocked'，拦下这次翻页
         * ------------------------------------------------------------------
         * @returns {'pass'|'switched'|'blocked'}
         */
        /**
         * 【v2.47】任务点记账延迟 → 自动刷一次页面同步。
         * ------------------------------------------------------------------
         * 实测：视频明明播完了，页面上「任务点」还挂着「未完成」，
         * 手动 F5 一下它就变成「已完成」了（学习通的延迟记账）。
         * 这里让脚本自己刷：同一个 URL 3 分钟内只自动刷一次，避免刷死循环。
         * 刷新后 boot 会读 autoOn 持久化，全自动自己接着跑。
         */
        _maybeReloadForPendingTP(reason) {
            try {
                if (typeof sessionStorage === 'undefined') return false;
                const key = 'cx_tp_reload';
                const now = Date.now();
                let last = null;
                try { last = JSON.parse(sessionStorage.getItem(key) || 'null'); }
                catch (e) { last = null; }
                if (last && last.url === location.href && now - last.at < 180000) {
                    return false;
                }
                try {
                    sessionStorage.setItem(key, JSON.stringify({ url: location.href, at: now }));
                } catch (e) { /* 忽略 */ }

                log.warn('平台还没把任务点记上（' + (reason || '') + '）'
                    + '—— 自动刷新页面同步一次（同一页 3 分钟内只刷一次）');
                UI.setStatus('刷新以同步任务点…');
                UI.notify('任务点还没记上，自动刷新一下同步', 'info');
                setTimeout(() => {
                    try { location.reload(); } catch (e) { /* 忽略 */ }
                }, 900);
                return true;
            } catch (e) {
                return false;
            }
        },

        async _taskPointGate() {
            if (CFG.behavior.taskPointGate === false) return 'pass';

            // 每次翻页尝试都先把上一次的「被任务点拦下」标记清掉，
            // 免得一次拦截让后面每次失败都显示成「任务点未完成」。
            this._lastBlockedByTaskPoint = false;

            // 【最硬的一条】本章还有没播完的视频 → 一律不切任务点、不翻页。
            // 不依赖任何页面标记，纯按播放进度判断。
            try {
                if (CFG.behavior.autoVideo && VideoModule._videoBlocking()) {
                    log.warn('本章视频还没播完 —— 先播完再切任务点/翻页');
                    UI.setStatus('视频未播完');
                    UI.notify('视频还没播完，已阻止切章', 'warn');
                    this._lastBlockedByTaskPoint = true;

                    this._keepVideoGoing(400);
                    return 'blocked';
                }
            } catch (e) { /* 忽略 */ }

            const st = TaskPoint.status();
            if (!st.known || !st.pending) return 'pass';

            log.warn('任务点未完成 —— ' + TaskPoint.describe(st) + '，先不翻页');
            UI.setStatus('任务点未完成');

            // 本章还有别的任务点（比如本章测验）→ 切过去先做完
            try {
                const switched = await Orchestrator._gotoNextTaskTab();
                if (switched) {
                    log.info('已切到未完成的任务点，本次不翻页');
                    this.bumpEpoch('任务点未完成，切过去');
                    return 'switched';
                }
            } catch (e) {
                log.debug('切任务点失败:', e.message);
            }

            // 没得切 → 拦下这次翻页，并把本节视频拉起来接着做
            // 【v2.45.3】但没有"下一个"任务点时，很可能当前在测验标签、本章还有
            // 视频标签没做 —— 这时要切回视频标签去播，否则会卡在测验标签上
            // （用户报的「下一节点不了」）。
            try {
                const back = await Orchestrator._gotoVideoTaskTab();
                if (back) {
                    log.info('已切回视频任务点，本次不翻页');
                    this.bumpEpoch('任务点未完成，切回视频');
                    return 'switched';
                }
            } catch (e) {
                log.debug('切回视频任务点失败:', e.message);
            }

            // 【v2.48】能切的都切过了、视频也不在播 —— 任务点却还挂着未完成。
            // 多半是平台记账延迟（提交完 / 看完视频，刷新一次页面才会变完成）。
            // 自动刷一次同步；同一页 3 分钟内只刷一次（sessionStorage 防刷死循环）。
            try {
                if (this._maybeReloadForPendingTP('任务点没显示完成')) {
                    this._lastBlockedByTaskPoint = true;
                    return 'blocked';
                }
            } catch (e) { /* 忽略 */ }

            this._lastBlockedByTaskPoint = true;
            UI.notify('任务点未完成，已阻止切章（先把本节做完）', 'warn');

            this._keepVideoGoing(600);

            return 'blocked';
        },

        /**
         * 让本节视频继续播 —— 只接管、只播，【绝不倒回去】。
         * ------------------------------------------------------------------
         * 早期闸门里调的是 restartFromStart()，它会把看到一半的视频拽回 0，
         * 用户看到的就是「一开全自动视频就从头重播」。现在两个拦截面
         * （视频没播完 / 任务点没完成）都走这里。
         */
        _keepVideoGoing(delay) {
            if (!CFG.behavior.autoVideo) return;

            if (VideoModule.running) {
                try { VideoModule._resumePlay('闸门：继续播'); } catch (e) { /* 忽略 */ }
                return;
            }

            setTimeout(() => {
                try { VideoModule.run(); } catch (e) { log.debug('拉起视频失败:', e.message); }
            }, delay || 400);
        },

        async next() {
            // ---- 守卫 0：已停止 ----
            // 点停止后绝不能再翻页，否则会跳到下一节继续跑
            if (Abort.isOn) {
                log.info('已停止，不再翻页');
                return false;
            }

            if (!CFG.behavior.autoNext) {
                log.info('自动翻页已关闭');
                return false;
            }

            // 【v2.46.2】每次进入先把「被任务点拦下」标记归零。
            // 否则「冷却中 / 正在翻页」这些提前 return 的分支会沿用上一次的 true，
            // runAuto 就会误报「任务点未完成」，日志看着像闸门在拦，其实只是冷却。
            this._lastBlockedByTaskPoint = false;

            // ---- 守卫 1：正在翻页 ----
            if (this._inFlight) {
                log.info('翻页已在进行中，忽略重复请求');
                return false;
            }

            // ---- 守卫 2：冷却期 ----
            const sinceLast = Date.now() - this._lastNavAt;
            if (this._lastNavAt && sinceLast < this._cooldownMs) {
                log.info(`距上次翻页仅 ${Math.round(sinceLast / 1000)} 秒（冷却 `
                    + `${this._cooldownMs / 1000} 秒），忽略重复请求`);
                return false;
            }

            // ----------------------------------------------------------
            // 【关键】上锁必须在【任何 await 之前】。
            //
            // 踩过的坑 1：早先把 _inFlight = true 放在
            // `await this._handleUnfinishedDialog()` 之后，
            // 结果两个并发请求都能通过守卫 ——
            // 第一个在 await 处让出控制权，第二个进来时 _inFlight 还是 false。
            // 表现就是「点下一节的时候点多了」。
            //
            // 踩过的坑 2（v2.32 又踩了一遍）：任务点闸门是 async 的，
            // 如果把它放在上锁之前，两个并发请求会依次通过守卫 1
            //（此时 _inFlight 仍是 false），各自 await、各自回来，
            // 然后各点一次「下一节」。
            //
            // 所以：锁 = 闸门 + 后续全部动作，统一在 try/finally 里。
            // ----------------------------------------------------------
            this._inFlight = true;
            try {
                // ---- 守卫 3：任务点闸门（v2.32 新增）----
                // 【用户硬要求】自动化开着时，任务点没完成不许切章。
                const tpGate = await this._taskPointGate();
                if (tpGate === 'switched') return true;
                if (tpGate === 'blocked') return false;

                // ======================================================
                // 第 0 步：先看【本章还有没有别的任务点】
                // ------------------------------------------------------
                // 【用户建议的做法，也是对的】
                // 一个章节可能同时有「1 视频」「2 章节测验」两个任务点。
                // 视频播完就急着翻「下一节」的话：
                //   1. 同章的测验被跳过；
                //   2. 学习通会因为"任务点未完成"弹窗拦住，流程卡死。
                //
                // 所以翻页前必须先检查：本章还有任务点就切过去，不翻页。
                // ======================================================
                try {
                    const switched = await Orchestrator._gotoNextTaskTab();
                    if (switched) {
                        log.info('本章还有任务点，已切过去 —— 本次不翻下一节');
                        this.bumpEpoch('切换任务点');
                        return true;
                    }
                } catch (e) {
                    log.debug('检查任务点标签失败:', e.message);
                }

                // ---- 第 1 步：处理已存在的「任务点未完成」弹窗 ----
                const dialogHandled = await this._handleUnfinishedDialog();
                if (dialogHandled) {
                    log.warn('已处理「任务点未完成」弹窗，本次不翻页（避免跳错章节）');
                    // 【v2.45.4】这是"任务点未完成"拦下的 —— 标记一下，
                    // 让全自动继续轮询/去补任务点，而不是直接"结束"。
                    this._lastBlockedByTaskPoint = true;
                    return false;
                }

                log.info('准备翻到下一节…');
                await Humanizer.pause(CFG.human.betweenSectionMs);

                const btn = pick(CFG.selectors.navigation.nextBtn);
                if (!btn) {
                    log.warn('找不到「下一节」按钮，可能是最后一节，或选择器需要更新');
                    UI.notify('找不到下一节按钮，流程结束', 'warn');
                    return false;
                }

                if (btn.disabled || btn.classList.contains('disabled')) {
                    log.info('下一节按钮不可用，可能已完成全部章节');
                    UI.notify('已到达最后一节', 'success');
                    return false;
                }

                const beforeUrl = location.href;
                log.info('点击下一节');
                await Humanizer.click(btn);

                // 等待页面跳转
                const changed = await waitFor(
                    () => location.href !== beforeUrl,
                    { timeout: 15000, interval: 500, desc: '页面跳转' }
                );

                if (changed) {
                    log.info('已跳转到:', location.href);
                    return true;
                }

                // ======================================================
                // 第 2 步：URL 没变 —— 大概率是被「任务点未完成」弹窗挡住了
                // ------------------------------------------------------
                // 【实测踩坑·关键】这个弹窗是【点完「下一节」之后才出现】的！
                //
                // 所以第 1 步检查时它还不存在，永远查不到。
                // 早期版本就是漏了这里：点了下一节 → 弹窗弹出来 →
                // 没人点「去学习」→ 卡在弹窗上 →
                // 用户看到的就是「并没有自动点击去学习」。
                //
                // 现在点完再查一次（带轮询，等弹窗渲染出来）。
                // ======================================================
                log.info('URL 未变化，检查是否被「任务点未完成」弹窗挡住…');
                const lateDialog = await this._waitAndHandleDialog(6000);
                if (lateDialog) {
                    log.warn('点「下一节」被弹窗拦住，已取消跳转并留在本章');
                    // 【v2.45.4】同上：让全自动继续轮询，别因此"结束"。
                    this._lastBlockedByTaskPoint = true;
                    return false;
                }

                // 有些版本是 ajax 局部刷新，URL 不变但内容变了
                log.info('没发现弹窗，可能是局部刷新，等待新内容加载');
                this.bumpEpoch('局部刷新');
                await Humanizer.pause(CFG.human.pageLoadMs);
                return true;
            } finally {
                this._inFlight = false;
                this._lastNavAt = Date.now();
            }
        },

        /**
         * 轮询等待「任务点未完成」弹窗出现并处理它。
         * 点完「下一节」之后弹窗是异步渲染的，所以要等一会儿。
         */
        async _waitAndHandleDialog(timeoutMs) {
            const start = Date.now();
            while (Date.now() - start < timeoutMs) {
                if (Abort.isOn) return false;
                const handled = await this._handleUnfinishedDialog();
                if (handled) return true;
                await sleep(400);
            }
            return false;
        },

        /**
         * 处理「当前章节还有任务点未完成，是否去完成？」弹窗。
         * ------------------------------------------------------------------
         * 实测：任务点没完成就翻页时学习通会弹这个确认框，
         * 里面同时有「去学习」和「下一节」两个按钮。
         * 如果脚本盲目再点一次「下一节」，就会点到弹窗上的按钮，
         * 造成连续跳章。
         *
         * 这里的策略：识别到弹窗就点「去学习」返回当前章节继续做任务点，
         * 而不是硬闯过去。
         */
        async _handleUnfinishedDialog() {
            try {
                const KEYWORDS = ['还有任务点未完成', '任务点未完成', '是否去完成'];
                const els = document.querySelectorAll(
                    'div, p, span, h3, .popWord, .AlertCon02');

                let dialog = null;
                for (const el of els) {
                    const t = (el.textContent || '').trim();
                    if (!t || t.length > 120) continue;
                    if (!KEYWORDS.some(k => t.includes(k))) continue;
                    if (!isVisible(el)) continue;
                    dialog = el;
                    break;
                }
                if (!dialog) return false;

                log.warn('检测到「任务点未完成」弹窗 —— 说明当前章节还没学完');

                // 找「去学习」按钮（优先），避免点到「下一节」
                // 【v2.45.4】把匹配放宽：用 includes（按钮文字常带空格/图标），
                // 多几个常见说法，并加"常见弹层容器 / 整个文档"的兜底查找。
                // 之前是精确相等 + 只往上找 6 层，找不到就卡住 →
                // 「下一节」永久点不了 + 全自动结束。
                const GO = ['去学习', '继续学习', '去完成', '去观看', '继续观看'];

                const findGo = (root) => {
                    let bs = [];
                    try { bs = root.querySelectorAll('a, button, div, span'); }
                    catch (e) { bs = []; }
                    for (const b of bs) {
                        let t = '';
                        try { t = (b.textContent || '').trim(); } catch (e) { continue; }
                        if (!t || t.length > 12) continue;
                        if (!GO.some(k => t.includes(k))) continue;
                        try { if (!isVisible(b)) continue; } catch (e) { continue; }
                        return b;
                    }
                    return null;
                };

                let goBtn = null;
                let container = dialog;
                for (let up = 0; up < 6 && container; up++) {
                    goBtn = findGo(container);
                    if (goBtn) break;
                    container = container.parentElement;
                }

                if (!goBtn) {
                    try {
                        const boxes = document.querySelectorAll(
                            '.aui_state_focus, .aui_state_highlight, .aui_state_box, '
                            + '.layui-layer, .layui-layer-btn, .popDiv, .popBox, '
                            + '[class*="dialog"], [class*="modal"], [class*="pop"]');
                        for (const box of boxes) {
                            goBtn = findGo(box);
                            if (goBtn) break;
                        }
                    } catch (e) { /* 忽略 */ }
                }
                if (!goBtn) {
                    try { goBtn = findGo(document); } catch (e) { goBtn = null; }
                }

                if (goBtn) {
                    log.warn('章节任务点未完成 → 点「去学习」留在本章继续（不跳走）');
                    UI.notify('任务点未完成，已留在本章继续学习', 'warn');
                    await Humanizer.click(goBtn);
                    await sleep(randInt(1500, 2500));
                    // 【用户要求】取消"下一章"这个动作后，从头把本章的视频看一遍
                    await VideoModule.restartFromStart();
                    return true;
                }

                // 找不到「去学习」→ 试着关弹窗；绝不点「下一节」
                let closeBtn = null;
                let cur = dialog;
                for (let up = 0; up < 6 && cur && !closeBtn; up++) {
                    try {
                        closeBtn = cur.querySelector(
                            '.popClose, .close, .layui-layer-close, .aui_close');
                    } catch (e) { closeBtn = null; }
                    if (!closeBtn) cur = cur.parentElement;
                }
                if (closeBtn && isVisible(closeBtn)) {
                    log.info('关闭「任务点未完成」弹窗');
                    await Humanizer.click(closeBtn);
                    await sleep(randInt(800, 1500));
                    await VideoModule.restartFromStart();
                    return true;
                }

                // 方便排查：把页面上的按钮文字打出来
                try {
                    const seen = new Set();
                    document.querySelectorAll('a, button, input[type="button"], input[type="submit"]')
                        .forEach(b => {
                            const t = (b.textContent || b.value || '').trim();
                            if (t && t.length <= 16) seen.add(t);
                        });
                    log.warn('页面上的按钮文字：[' + Array.from(seen).slice(0, 15).join(' / ') + ']');
                } catch (e) { /* 忽略 */ }

                log.warn('弹窗里没找到「去学习」，本次不翻页以免跳错章节');
                return true;
            } catch (e) {
                log.debug('处理未完成弹窗出错:', e.message);
                return false;
            }
        },

    };

    /* ======================================================================
     * 9.5 视频弹题：不处理，直接继续播放
     * ----------------------------------------------------------------------
     * 【设计决定】学习通视频中途弹出的题目，不答也能继续播放，
     * 所以这里【不自动作答】，弹窗出现时视频照常播下去。
     *
     * 早期版本尝试过自动答题，但弹题的结构非常不稳定
     * （题干和选项常常同为 div，导致选项标签整体错位），
     * 修起来性价比很低，而且答错还会影响成绩。
     *
     * 注意：章节测验 / 作业的自动答题【不受影响】，
     * 那部分由 QuizModule 正常处理。
     * ==================================================================== */

    /* ======================================================================
     * 10. 悬浮控制面板
     * ==================================================================== */

    const UI = {
        panel: null,
        _countdownTimer: null,
        _videoBar: null,
        _hidden: false,          // 面板当前是否被隐藏
        _hotkeyBound: false,     // 热键监听是否已绑定

        init() {
            if (this.panel) return;
            // 面板只是「遥控器」，即使构建失败，自动化逻辑也应继续可用。
            // 所以这里分步 try/catch，任何一步出错都只降级，不抛出。
            try {
                this._injectStyles();
            } catch (e) {
                log.warn('注入样式失败（不影响功能）:', e.message);
            }
            try {
                this._build();
            } catch (e) {
                log.error('构建面板失败，将以无面板模式运行:', e.message);
                this.panel = null;
            }
            log.toPanel = (msg, level) => this.log(msg, level);

            // ----------------------------------------------------------
            // 还原上次的隐藏状态 —— 这是用户反馈的核心问题：
            // 「隐藏后刷新界面就会重新出现」。
            //
            // 现在把隐藏状态存进 GM 存储，刷新后仍然是隐藏的。
            // 要唤回来只能按热键（默认小键盘 1）。
            // ----------------------------------------------------------
            try {
                this._applyBootVisibility();
            } catch (e) {
                log.debug('还原面板可见性失败:', e.message);
            }

            // 绑定热键（即使面板隐藏也要生效）
            try {
                this.bindHotkey();
            } catch (e) {
                log.debug('绑定热键失败:', e.message);
            }
        },

        /** 页面加载时决定面板是否显示 */
        _applyBootVisibility() {
            if (!this.panel) return;

            const alwaysShow = !!(CFG.ui && CFG.ui.alwaysShow);

            // 逃生口：URL 里带 #cxshow 或 ?cxshow=1 就强制显示并清掉标记。
            // 万一热键冲突/按不出来，还能这样把面板叫回来。
            let forceShow = false;
            try {
                forceShow = /[#&?]cxshow(=1)?\b/.test(location.href);
            } catch (e) { forceShow = false; }

            const savedHidden = Store.get('panelHidden', false);
            const hidden = forceShow ? false : (alwaysShow ? false : !!savedHidden);

            if (forceShow) Store.set('panelHidden', false);

            this._hidden = hidden;
            this.panel.style.display = hidden ? 'none' : '';

            const hotkeyText = (CFG.ui && CFG.ui.hotkey) || 'numpad1';
            log.info(hidden
                ? `面板已按上次状态隐藏 —— 按「${hotkeyText}」可唤回`
                : `面板已显示（隐藏请点右上角 ✕，之后按「${hotkeyText}」唤回）`);
        },

        _injectStyles() {            const style = document.createElement('style');
            style.textContent = `
                #cx-auto-panel {
                    position: fixed; top: 16px; right: 16px; width: 320px;
                    background: #1e1f26; color: #e6e6e6; border-radius: 10px;
                    font: 13px/1.6 -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif;
                    box-shadow: 0 8px 32px rgba(0,0,0,.45); z-index: 2147483600;
                    overflow: hidden; border: 1px solid #34363f;
                }
                #cx-auto-panel.collapsed .cx-body { display: none; }
                #cx-auto-panel .cx-head {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 10px 12px; background: #262832; cursor: move; user-select: none;
                }
                #cx-auto-panel .cx-title { font-weight: 600; font-size: 13px; }
                #cx-auto-panel .cx-head-btns { display: flex; gap: 6px; }
                #cx-auto-panel .cx-head-btns button {
                    background: none; border: none; color: #9aa0ac; cursor: pointer;
                    font-size: 14px; padding: 2px 6px; border-radius: 4px;
                }
                #cx-auto-panel .cx-head-btns button:hover { background: #34363f; color: #fff; }
                #cx-auto-panel .cx-body { padding: 12px; max-height: 70vh; overflow-y: auto; }
                #cx-auto-panel .cx-row {
                    display: flex; align-items: center; justify-content: space-between;
                    margin-bottom: 8px; gap: 8px;
                }
                #cx-auto-panel .cx-row label { color: #b8bcc6; flex: 1; }
                #cx-auto-panel .cx-btn {
                    background: #3b6ef0; color: #fff; border: none; padding: 7px 12px;
                    border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: 500;
                    flex: 1;
                }
                #cx-auto-panel .cx-btn:hover { background: #4f7ef5; }
                #cx-auto-panel .cx-btn:disabled { background: #3a3d47; color: #6b7080; cursor: not-allowed; }
                #cx-auto-panel .cx-btn.danger { background: #d8453f; }
                #cx-auto-panel .cx-btn.danger:hover { background: #e35a54; }
                #cx-auto-panel .cx-btn.ghost { background: #34363f; }
                #cx-auto-panel .cx-btn.ghost:hover { background: #3f424d; }
                #cx-auto-panel .cx-stats {
                    background: #191a20; border-radius: 6px; padding: 8px 10px;
                    margin: 8px 0; font-size: 12px; color: #9aa0ac;
                }
                #cx-auto-panel .cx-stats b { color: #7fd18a; font-weight: 600; }
                /* ---------- 日志区（可折叠） ---------- */
                #cx-auto-panel .cx-log-head {
                    display: flex; align-items: center; justify-content: space-between;
                    margin-top: 10px; padding: 4px 8px;
                    background: #22242c; border-radius: 5px;
                    font-size: 12px; color: #9aa0ad; cursor: pointer;
                    user-select: none;
                }
                #cx-auto-panel .cx-log-head:hover { background: #2a2d36; }
                #cx-auto-panel .cx-log-caret { font-size: 11px; opacity: .8; }
                #cx-auto-panel .cx-log {
                    background: #14151a; border-radius: 6px; padding: 8px;
                    height: 140px; overflow-y: auto; font-size: 11px;
                    font-family: Consolas, Monaco, monospace; margin-top: 6px;
                }
                /* 折叠状态：隐藏日志正文，只留标题条 */
                #cx-auto-panel .cx-log.collapsed { display: none; }
                #cx-auto-panel .cx-log div { margin-bottom: 3px; color: #8b909c; word-break: break-all; }
                #cx-auto-panel .cx-log .info { color: #6fa8f5; }
                #cx-auto-panel .cx-log .warn { color: #e8b84b; }
                #cx-auto-panel .cx-log .error { color: #e8605a; }
                #cx-auto-panel .cx-log .success { color: #7fd18a; }
                #cx-auto-panel input[type=text], #cx-auto-panel input[type=password] {
                    flex: 1; background: #14151a; border: 1px solid #34363f;
                    color: #e6e6e6; padding: 5px 8px; border-radius: 4px;
                    font-size: 12px; min-width: 0;
                }
                #cx-auto-panel .cx-video-bar {
                    height: 4px; background: #34363f; border-radius: 2px;
                    overflow: hidden; margin: 6px 0;
                }
                #cx-auto-panel .cx-video-bar > div {
                    height: 100%; background: #3b6ef0; width: 0; transition: width .3s;
                }
                #cx-auto-panel .cx-hint { font-size: 11px; color: #6b7080; margin-top: 4px; }
                #cx-auto-panel .cx-warn-box {
                    background: #3a2a1a; border-left: 3px solid #e8b84b;
                    padding: 8px 10px; border-radius: 4px; font-size: 11px;
                    color: #e8c88b; margin-bottom: 8px;
                }
                /* ---- 速度控制 ---- */
                #cx-auto-panel .cx-section {
                    border-top: 1px solid #34363f; padding-top: 8px; margin-top: 8px;
                }
                #cx-auto-panel .cx-section-title {
                    font-size: 11.5px; color: #9aa0ac; margin-bottom: 6px;
                }
                #cx-auto-panel .cx-btn-group {
                    display: flex; gap: 5px;
                }
                #cx-auto-panel .cx-mini {
                    flex: 1; background: #34363f; color: #c8ccd4;
                    border: 1px solid #3f424d; padding: 5px 0; border-radius: 5px;
                    cursor: pointer; font-size: 11.5px; font-weight: 500;
                    transition: background .15s, color .15s, border-color .15s;
                }
                #cx-auto-panel .cx-mini:hover { background: #3f424d; color: #fff; }
                #cx-auto-panel .cx-mini.active {
                    background: #3b6ef0; color: #fff; border-color: #3b6ef0;
                }
                #cx-auto-panel .cx-mini.rate-warn {
                    border-color: #e8b84b; color: #e8c88b;
                }
            `;
            document.head.appendChild(style);
        },

        _build() {
            const panel = document.createElement('div');
            panel.id = 'cx-auto-panel';
            panel.innerHTML = `
                <div class="cx-head">
                    <span class="cx-title">🎓 学习通助手</span>
                    <div class="cx-head-btns">
                        <button data-act="collapse" title="折叠">—</button>
                        <button data-act="close" title="隐藏">✕</button>
                    </div>
                </div>
                <div class="cx-body">
                    <div class="cx-row">
                        <label>API Key</label>
                    </div>
                    <div class="cx-row">
                        <input type="password" id="cx-key" placeholder="sk-...">
                        <button class="cx-btn ghost" data-act="savekey">保存</button>
                    </div>

                    <hr style="border:none;border-top:1px solid #34363f;margin:10px 0">

                    <div class="cx-row">
                        <button class="cx-btn" data-act="video">▶ 做视频</button>
                        <button class="cx-btn" data-act="quiz">📝 做测验</button>
                    </div>
                    <div class="cx-row">
                        <button class="cx-btn ghost" data-act="test">🔌 测试 API</button>
                        <button class="cx-btn ghost" id="cx-auto-toggle" data-act="auto">
                            🤖 全自动：关
                        </button>
                    </div>
                    <div class="cx-row">
                        <button class="cx-btn ghost" id="cx-autosubmit-toggle" data-act="autosubmit">
                            📤 自动提交：关
                        </button>
                        <button class="cx-btn ghost" id="cx-accuracy-toggle" data-act="accuracy">
                            🎯 高正确率：关
                        </button>
                    </div>
                    <div class="cx-row">
                        <button class="cx-btn danger" data-act="stop">■ 停止</button>
                    </div>

                    <div class="cx-video-bar" id="cx-vbar" style="display:none"><div></div></div>

                    <div class="cx-stats" id="cx-stats">
                        状态：<b>待机</b>
                    </div>

                    <!-- ============ 模型 / 思考 ============ -->
                    <div class="cx-section">
                        <div class="cx-section-title">模型</div>
                        <div class="cx-btn-group" id="cx-model-group">
                            ${ApiSettings.models.map(m =>
                                `<button class="cx-mini" data-model="${m.id}">`
                                + `${m.label}</button>`
                            ).join('')}
                        </div>
                    </div>

                    <div class="cx-section">
                        <div class="cx-section-title">思考模式</div>
                        <div class="cx-btn-group" id="cx-think-group">
                            ${ApiSettings.THINKING.map(t =>
                                `<button class="cx-mini" data-thinking="${t.id}">`
                                + `${t.label}</button>`
                            ).join('')}
                        </div>
                    </div>
                    <!-- ============ /模型 /思考 ============ -->

                    <!-- ============ 速度控制 ============ -->
                    <div class="cx-section">
                        <div class="cx-section-title">播放倍速</div>
                        <div class="cx-row" style="font-size:12px;margin-bottom:6px">
                            <label title="开启后脚本完全不碰 playbackRate，
由 Global Speed 之类的插件接管倍速">
                                交给外部插件</label>
                            <input type="checkbox" id="cx-ext-rate" style="flex:0 0 auto">
                        </div>
                        <div class="cx-btn-group" id="cx-rate-group">
                            ${Speed.RATE_PRESETS.map(r =>
                                `<button class="cx-mini" data-rate="${r}">${r}x</button>`
                            ).join('')}
                        </div>
                        <!-- 【v2.61】内置倍速快捷键提示（原来要装 Global Speed） -->
                        <div style="font-size:11px;color:#8b8f9a;margin-top:4px">
                            快捷键：<b>[</b> 减速 / <b>]</b> 加速
                        </div>
                    </div>

                    <div class="cx-section">
                        <div class="cx-section-title">动作节奏</div>
                        <div class="cx-btn-group" id="cx-pacing-group">
                            ${Object.keys(Speed.PACING).map(k =>
                                `<button class="cx-mini" data-pacing="${k}">`
                                + `${Speed.PACING[k].label}</button>`
                            ).join('')}
                        </div>

                        <!-- 取消假思考：每题之间不再停顿，明显加快 -->
                        <div class="cx-row" style="font-size:12px;margin-top:6px">
                            <label title="关掉「每题思考几秒」的停顿，点完就下一题">
                                取消假思考（更快）</label>
                            <input type="checkbox" id="cx-skip-thinking"
                                   style="flex:0 0 auto">
                        </div>
                    </div>
                    <!-- ============ /速度控制 ============ -->

                    <div class="cx-log-head" data-act="togglelog" title="点击折叠/展开日志">
                        <span class="cx-log-title">日志</span>
                        <span class="cx-log-caret" id="cx-log-caret">▾</span>
                    </div>
                    <div class="cx-log" id="cx-log"></div>
                </div>
            `;
            document.body.appendChild(panel);
            this.panel = panel;

            // 事件绑定（防御性：任何一步失败都不应让面板整体不可用）
            panel.addEventListener('click', (e) => {
                const t = e.target;
                if (!t) return;

                // 速度控制：倍速按钮
                const rateBtn = t.closest ? t.closest('button[data-rate]') : null;
                if (rateBtn) {
                    this._onRateClick(Number(rateBtn.dataset.rate));
                    return;
                }

                // 模型切换
                const modelBtn = t.closest ? t.closest('button[data-model]') : null;
                if (modelBtn) {
                    this._onModelClick(modelBtn.dataset.model);
                    return;
                }

                // 思考档位
                const thinkBtn = t.closest ? t.closest('button[data-thinking]') : null;
                if (thinkBtn) {
                    this._onThinkingClick(thinkBtn.dataset.thinking);
                    return;
                }

                // 速度控制：节奏按钮
                const paceBtn = t.closest ? t.closest('button[data-pacing]') : null;
                if (paceBtn) {
                    this._onPacingClick(paceBtn.dataset.pacing);
                    return;
                }

                // 日志折叠标题（是 div，不是 button，所以单独匹配）
                const logHead = t.closest ? t.closest('[data-act="togglelog"]') : null;
                if (logHead) {
                    this.toggleLogCollapsed();
                    return;
                }

                // 普通动作按钮
                const btn = t.closest ? t.closest('button[data-act]') : null;
                if (!btn) return;
                this._handle(btn.dataset.act);
            });

            // 初始化速度控件的选中状态
            this._refreshSpeedUI();
            this._refreshModelUI();

            // 「交给外部插件」开关
            const extCb = panel.querySelector('#cx-ext-rate');
            if (extCb) {
                extCb.checked = Speed.externalController;
                extCb.addEventListener('change', () => {
                    Speed.setExternalController(extCb.checked);
                    this.log(extCb.checked
                        ? '倍速已交给外部插件（如 Global Speed）——'
                          + '脚本不再改动播放速度。记得在插件里给学习通配好规则。'
                        : '倍速改回由脚本管理',
                        extCb.checked ? 'success' : 'info');
                    this._refreshSpeedUI();
                });
            }

            // 自动提交开关：按钮文字跟当前状态同步（v2.45）
            this._refreshAutoSubmitUI();
            // 【v2.49】高正确率模式按钮
            try { this._refreshAccuracyUI(); } catch (e) { /* 忽略 */ }

            // 「取消假思考」开关
            const skipCb = panel.querySelector('#cx-skip-thinking');
            if (skipCb) {
                skipCb.checked = Speed.skipThinking;
                skipCb.addEventListener('change', () => {
                    Speed.setSkipThinking(skipCb.checked);
                    this._refreshSpeedUI();
                    this.log(skipCb.checked
                        ? '已取消「假思考」停顿，答题会明显变快'
                        : '已恢复「假思考」停顿', 'info');
                });
            }

            this._makeDraggable(panel);

            const keyInput = panel.querySelector('#cx-key');
            if (keyInput) keyInput.value = '';
            const keyMask = panel.querySelector('#cx-key-mask');
            if (keyMask) keyMask.textContent = Secure.masked();

            // 恢复日志折叠状态（刷新后保持）
            this._restoreLogCollapsed();
        },

        /** 全自动按钮的开关状态 */
        _autoOn: false,

        /**
         * 折叠 / 展开日志区。
         * 日志刷屏时很占地方，折叠后只留一条标题栏。
         * 状态记在 Store 里，刷新后保持。
         */
        toggleLogCollapsed(force) {
            const box = this.panel && this.panel.querySelector('#cx-log');
            const caret = this.panel && this.panel.querySelector('#cx-log-caret');
            if (!box) return false;

            const cur = box.classList.contains('collapsed');
            const next = (force === undefined) ? !cur : !!force;

            if (next) box.classList.add('collapsed');
            else box.classList.remove('collapsed');
            if (caret) caret.textContent = next ? '▸' : '▾';

            try { Store.set('logCollapsed', next); } catch (e) { /* 忽略 */ }
            return next;
        },

        /** 从存储恢复日志折叠状态 */
        _restoreLogCollapsed() {
            let v = false;
            try { v = !!Store.get('logCollapsed', false); } catch (e) { v = false; }
            this.toggleLogCollapsed(v);
        },

        /**
         * 更新「全自动」按钮的显示。
         * 开启时变蓝、文字变「全自动：开」，再点一次就是关闭。
         */
        _setAutoToggle(on) {
            this._autoOn = !!on;
            const panel = this.panel;
            if (!panel) return;

            let btn = null;
            try { btn = panel.querySelector('#cx-auto-toggle'); } catch (e) { btn = null; }
            if (!btn) return;

            btn.textContent = this._autoOn ? '🤖 全自动：开' : '🤖 全自动：关';
            if (this._autoOn) {
                btn.classList.add('active');
                btn.style.background = '#3b6ef0';
                btn.style.color = '#fff';
            } else {
                btn.classList.remove('active');
                btn.style.background = '';
                btn.style.color = '';
            }
        },

        /** 【v2.45】同步「自动提交」按钮的显示 */
        _refreshAutoSubmitUI() {
            const panel = this.panel;
            if (!panel) return;
            let btn = null;
            try { btn = panel.querySelector('#cx-autosubmit-toggle'); }
            catch (e) { btn = null; }
            if (!btn) return;

            const on = !!CFG.behavior.autoSubmit;
            btn.textContent = on ? '📤 自动提交：开' : '📤 自动提交：关';
            if (on) {
                btn.classList.add('active');
                btn.style.background = '#3b6ef0';
                btn.style.color = '#fff';
            } else {
                btn.classList.remove('active');
                btn.style.background = '';
                btn.style.color = '';
            }
        },

        /** 【v2.49】同步「高正确率」按钮的显示 */
        _refreshAccuracyUI() {
            const panel = this.panel;
            if (!panel) return;
            let btn = null;
            try { btn = panel.querySelector('#cx-accuracy-toggle'); }
            catch (e) { btn = null; }
            if (!btn) return;

            const on = !!CFG.behavior.highAccuracy;
            btn.textContent = on ? '🎯 高正确率：开' : '🎯 高正确率：关';
            if (on) {
                btn.classList.add('active');
                btn.style.background = '#8a5cf6';
                btn.style.color = '#fff';
            } else {
                btn.classList.remove('active');
                btn.style.background = '';
                btn.style.color = '';
            }
        },

        /** 刷新模型 / 思考模式控件 */
        _refreshModelUI() {
            const panel = this.panel;
            if (!panel) return;

            // ---- 模型 ----
            const curModel = ApiSettings.model;
            const modelBtns = panel.querySelectorAll('button[data-model]');
            Array.prototype.forEach.call(modelBtns, (b) => {
                const on = b.dataset.model === curModel;
                b.classList[on ? 'add' : 'remove']('active');
            });

            const modelHint = panel.querySelector('#cx-model-hint');
            if (modelHint) {
                const m = ApiSettings.models.find(x => x.id === curModel);
                modelHint.textContent = `当前：${ApiSettings.modelLabel}`
                    + (m && m.desc ? `（${m.desc}）` : '');
            }

            // ---- 思考模式 ----
            const curThink = ApiSettings.thinking;
            const thinkBtns = panel.querySelectorAll('button[data-thinking]');
            Array.prototype.forEach.call(thinkBtns, (b) => {
                const on = b.dataset.thinking === curThink;
                b.classList[on ? 'add' : 'remove']('active');
                // 非关闭档给个提示色，提醒会更慢更贵
                if (b.dataset.thinking === 'off') {
                    b.classList.remove('rate-warn');
                } else {
                    b.classList.add('rate-warn');
                }
            });

            const thinkHint = panel.querySelector('#cx-think-hint');
            if (thinkHint) {
                const t = ApiSettings.THINKING.find(x => x.id === curThink);
                if (curThink === 'off') {
                    thinkHint.textContent = '当前：关（最快最省，难题易错）';
                } else {
                    thinkHint.textContent = `当前：${t.label}（${t.desc}）`
                        + ` — token 预算 ${ApiSettings.effectiveMaxTokens()}`;
                }
            }
        },

        /** 点击模型按钮 */
        _onModelClick(id) {
            if (!ApiSettings.setModel(id)) {
                this.log('切换模型失败', 'error');
                return;
            }
            this._refreshModelUI();
            this.log(`模型已切换为 ${ApiSettings.modelLabel}，下次答题生效`,
                'success');
        },

        /** 点击思考档位按钮 */
        _onThinkingClick(level) {
            if (!ApiSettings.setThinking(level)) {
                this.log('切换思考档位失败', 'error');
                return;
            }
            this._refreshModelUI();

            if (level === 'off') {
                this.log('思考模式已关闭（最快最省）', 'info');
            } else {
                this.log(`思考模式已开启：${ApiSettings.thinkingLabel}`
                    + `，token 预算 ${ApiSettings.effectiveMaxTokens()}`
                    + ' —— 更准但更慢更贵，下次答题生效', 'warn');
            }
        },

        /** 刷新速度控件的高亮与提示文字 */
        _refreshSpeedUI() {
            const panel = this.panel;
            if (!panel) return;

            const external = Speed.externalController;
            const actual = Speed.readActualRate();

            // ---- 倍速按钮 ----
            // 外部接管时：按钮变灰、不高亮，读播放器实际值来显示
            const curRate = external ? (actual === null ? null : actual) : Speed.rate;
            const rateBtns = panel.querySelectorAll('button[data-rate]');
            Array.prototype.forEach.call(rateBtns, (b) => {
                const r = Number(b.dataset.rate);
                const on = curRate !== null && Math.abs(r - curRate) < 0.001;
                b.classList[on ? 'add' : 'remove']('active');
                b.classList[r > 2 ? 'add' : 'remove']('rate-warn');
                b.disabled = external;
                b.style.opacity = external ? '0.45' : '';
                b.style.cursor = external ? 'not-allowed' : 'pointer';
            });

            const rateHint = panel.querySelector('#cx-rate-hint');
            if (rateHint) {
                if (external) {
                    rateHint.textContent = actual === null
                        ? '外部插件接管中（尚未检测到播放器）'
                        : `外部插件接管中，播放器当前 ${actual}x`;
                } else {
                    const warn = curRate > 2
                        ? '（>2x 可能被判定异常，任务点未完成时也会被锁回 1x）'
                        : '';
                    rateHint.textContent = `当前：${curRate}x ${warn}`;
                }
            }

            // ---- 节奏按钮 ----
            const paceBtns = panel.querySelectorAll('button[data-pacing]');
            Array.prototype.forEach.call(paceBtns, (b) => {
                const on = b.dataset.pacing === Speed.pacing;
                b.classList[on ? 'add' : 'remove']('active');
            });

            const paceHint = panel.querySelector('#cx-pacing-hint');
            if (paceHint) {
                const g = CFG.human.actionGapMs;
                const q = CFG.human.perQuestionMs;
                paceHint.textContent = `当前：${Speed.pacingLabel}`
                    + `（动作间隔 ${g[0]}~${g[1]}ms，每题 ${(q[0] / 1000).toFixed(1)}`
                    + `~${(q[1] / 1000).toFixed(1)}s）`;
            }
        },

        /** 点击倍速按钮 */
        _onRateClick(rate) {
            if (Speed.externalController) {
                this.log('当前是「交给外部插件」模式，请先关掉那个开关；'
                    + '或者在插件里设置倍速', 'warn');
                return;
            }
            if (!Speed.setRate(rate)) {
                this.log(`倍速 ${rate}x 未生效（超出允许范围或已被拒绝）`, 'error');
                return;
            }
            this._refreshSpeedUI();

            const v = VideoModule.video;
            if (v) {
                // 立刻读回实际生效的值（学习通可能拒绝）
                setTimeout(() => {
                    const actual = v.playbackRate;
                    if (Math.abs(actual - rate) > 0.01) {
                        this.log(`注意：播放器实际倍速是 ${actual}x`
                            + '（学习通可能因任务点未完成而拒绝倍速）', 'warn');
                    } else {
                        this.log(`✓ 播放器倍速已生效：${actual}x`, 'success');
                    }
                    this._refreshSpeedUI();
                }, 600);
            } else {
                this.log(`倍速已记住 ${rate}x，视频出现时生效`, 'info');
            }
        },

        /** 点击节奏按钮 */
        _onPacingClick(mode) {
            if (!Speed.setPacing(mode)) {
                this.log('无效的节奏档位', 'error');
                return;
            }
            this._refreshSpeedUI();

            const speedWord = mode === 'fast' ? '更快'
                : (mode === 'slow' ? '更慢（更像真人）' : '默认');
            this.log(`动作节奏已切换为「${Speed.pacingLabel}」——${speedWord}`, 'success');
        },

        /* ==================================================================
         * 面板隐藏 / 唤回
         * ------------------------------------------------------------------
         * 【用户需求】
         * 原来点「✕」只是 display:none，刷新页面面板又冒出来。
         * 现在把隐藏状态存起来，刷新后保持隐藏；
         * 只有按热键（默认小键盘 1）或重新开关插件才会再显示。
         * ================================================================== */

        /** 隐藏面板并记住这个状态 */
        hidePanel(reason) {
            if (!this.panel) return false;
            this._hidden = true;
            this.panel.style.display = 'none';
            Store.set('panelHidden', true);

            const hotkeyText = (CFG.ui && CFG.ui.hotkey) || 'numpad1';
            log.info(`面板已隐藏（${reason || '手动'}）—— 按「${hotkeyText}」唤回`);
            return true;
        },

        /** 显示面板并清掉隐藏状态 */
        showPanel(reason) {
            if (!this.panel) return false;
            this._hidden = false;
            this.panel.style.display = '';
            Store.set('panelHidden', false);
            log.info(`面板已显示（${reason || '手动'}）`);
            return true;
        },

        /** 切换面板可见性；返回切换后是否可见 */
        togglePanel(reason) {
            if (!this.panel) {
                // 面板还没建（比如构建失败或尚未 init）→ 尝试补建
                try { this.init(); } catch (e) { /* 忽略 */ }
                if (!this.panel) return false;
            }
            return this._hidden
                ? (this.showPanel(reason || '热键'), true)
                : (this.hidePanel(reason || '热键'), false);
        },

        /**
         * 判断键盘事件是否命中配置的热键。
         * 支持 'numpad1'、'ctrl+shift+h'、'alt+1' 这类写法。
         */
        _matchHotkey(e) {
            const spec = String((CFG.ui && CFG.ui.hotkey) || 'numpad1')
                .toLowerCase().trim();
            if (!spec) return false;

            const parts = spec.split('+').map(s => s.trim()).filter(Boolean);
            if (!parts.length) return false;
            const mainKey = parts.pop();

            const need = {
                ctrl: parts.includes('ctrl'),
                alt: parts.includes('alt'),
                shift: parts.includes('shift'),
                meta: parts.includes('meta') || parts.includes('cmd')
                    || parts.includes('win'),
            };

            if (!!e.ctrlKey !== need.ctrl) return false;
            if (!!e.altKey !== need.alt) return false;
            if (!!e.shiftKey !== need.shift) return false;
            if (!!e.metaKey !== need.meta) return false;

            const code = String(e.code || '').toLowerCase();
            const key = String(e.key || '').toLowerCase();

            if (code && code === mainKey) return true;
            if (key && key === mainKey) return true;

            // 兼容：'1' 也能匹配小键盘 1（反之亦然），省得用户记错
            if (mainKey === '1' && code === 'numpad1') return true;
            if (mainKey === 'numpad1' && key === '1') return true;

            return false;
        },

        /**
         * 绑定热键。
         * 每帧都绑 —— 因为用户的焦点常常在 iframe 里，
         * 只在顶层绑的话按了没反应。
         */
        bindHotkey() {
            if (this._hotkeyBound) return;
            this._hotkeyBound = true;

            const onKey = (e) => {
                // 输入框里打字时不抢键
                try {
                    const t = e.target;
                    const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
                    if (tag === 'input' || tag === 'textarea'
                        || (t && t.isContentEditable)) return;
                } catch (err) { /* 忽略 */ }

                // 【v2.61】内置倍速快捷键：`[` 减速 / `]` 加速。
                // 原来要装 Global Speed 之类的插件才能随手调倍速 —— 现在内置了。
                // 子帧里按的 → 转发给顶层（播放器和 Speed 状态都在顶层）。
                if (!e.ctrlKey && !e.altKey && !e.metaKey
                    && (e.key === '[' || e.key === ']')) {
                    try { e.preventDefault(); } catch (err) { /* 忽略 */ }
                    try { e.stopPropagation(); } catch (err) { /* 忽略 */ }
                    const dir = e.key === ']' ? 1 : -1;
                    if (Frame.isTop()) {
                        if (Speed.bumpRate(dir)) {
                            try { UI._refreshSpeedUI(); } catch (err2) { /* 忽略 */ }
                            log.info(`倍速 → ${Speed.rate}x（快捷键 ${e.key}）`);
                        }
                    } else {
                        Frame.reportToTop('bump-rate', { dir });
                    }
                    return;
                }

                if (!this._matchHotkey(e)) return;

                try { e.preventDefault(); } catch (err) { /* 忽略 */ }
                try { e.stopPropagation(); } catch (err) { /* 忽略 */ }

                if (Frame.isTop()) {
                    this.togglePanel('热键');
                } else {
                    // 在 iframe 里按的 → 让顶层去切
                    log.info('在子帧内按下唤回热键，转发给顶层');
                    Frame.reportToTop('ui-toggle-panel', {});
                }
            };

            try {
                window.addEventListener('keydown', onKey, true);
                log.debug('热键已绑定:', (CFG.ui && CFG.ui.hotkey) || 'numpad1');
            } catch (e) {
                log.debug('绑定热键监听失败:', e.message);
            }
        },

        _makeDraggable(panel) {
            const head = panel.querySelector('.cx-head');
            if (!head || typeof head.addEventListener !== 'function') return;
            let dragging = false, ox = 0, oy = 0;
            head.addEventListener('mousedown', (e) => {
                if (e.target.closest('button')) return;
                dragging = true;
                const r = panel.getBoundingClientRect();
                ox = e.clientX - r.left;
                oy = e.clientY - r.top;
                e.preventDefault();
            });
            document.addEventListener('mousemove', (e) => {
                if (!dragging) return;
                panel.style.left = (e.clientX - ox) + 'px';
                panel.style.top = (e.clientY - oy) + 'px';
                panel.style.right = 'auto';
            });
            document.addEventListener('mouseup', () => { dragging = false; });
        },

        async _handle(act) {
            switch (act) {
                case 'collapse':
                    this.panel.classList.toggle('collapsed');
                    break;
                case 'close':
                    // 【改】隐藏后要记住，刷新页面不再自己冒出来。
                    // 唤回方式：按热键（默认小键盘 1）。
                    this.hidePanel('手动关闭');
                    break;
                case 'savekey': {
                    const input = this.panel.querySelector('#cx-key');
                    if (!input) { this.log('找不到 Key 输入框', 'error'); return; }
                    const v = input.value.trim();
                    if (!v) { this.log('Key 为空，未保存', 'warn'); return; }
                    Secure.set(v);
                    input.value = '';
                    const mask = this.panel.querySelector('#cx-key-mask');
                    if (mask) mask.textContent = Secure.masked();
                    this.log('API Key 已保存', 'success');
                    break;
                }
                case 'test':
                    await this._testApi();
                    break;
                case 'video':
                    this.log('手动启动视频流程（已广播到所有子帧）');
                    // 先广播到深层 iframe（视频在内容帧里）
                    Frame.broadcast('run-video');
                    // 只有顶层本身确实有播放器时才在顶层跑
                    if (VideoModule.findVideo()) {
                        await VideoModule.run();
                    } else {
                        this.log('播放器在子帧内，等待子帧结果…');
                    }
                    break;
                case 'quiz':
                    // 手动点「做测验」= 强制重做（忽略"已作答"记录）
                    this.log('手动启动测验流程（强制重做，已广播到所有子帧）');
                    Frame.broadcast('run-quiz', { force: true });
                    // 【重要】只有顶层本身确实有题目时才在顶层跑。
                    // 否则会在顶层空跑一遍，把统计污染成「已填 0/1」，
                    // 让人误以为答题失败（实测踩到的坑）。
                    if (pickAll(CFG.selectors.quiz.questionItem).length >= 2) {
                        await QuizModule.run(true);
                    } else {
                        this.log('题目在子帧内，等待子帧结果…');
                    }
                    break;
                case 'submit':
                    // 【已下线】提交改由用户自己点学习通页面上的「提交」。
                    // 保留这个分支只是为了兼容旧的跨帧消息，不再做任何事。
                    this.log('提交已交给人工 —— 请直接点学习通页面上的「提交」', 'warn');
                    break;

                case 'confirm-submit':
                    // 别的帧点了提交 → 确认弹窗可能飘到本帧文档里，
                    // 所以本帧也去找一遍确认按钮。
                    // 不传 clickedBtn：本帧没有那个主按钮，无需排除。
                    QuizModule._confirmSubmitDialog(null).catch(() => { });
                    break;

                case 'auto':
                    // ----------------------------------------------------------
                    // 【改成切换式】按钮就是一个开关：
                    //   关 → 开（启动全自动）
                    //   开 → 关（停止）
                    // 再点一次等于「停止」，不用再去够那个红色的停止键。
                    // ----------------------------------------------------------
                    if (this._autoOn) {
                        this.log('关闭全自动', 'warn');
                        this._setAutoToggle(false);
                        // 【v2.45.3】手动关掉时也要清掉持久化的开关 ——
                        // 否则刷新后又被自动恢复成"开"。
                        try { Store.set('autoOn', false); } catch (e) { /* 忽略 */ }
                        Frame.broadcast('stop');
                        Orc_stop();
                        VideoModule.stop();
                        this.setStatus('已停止');
                        this.notify('全自动已关闭', 'warn');
                        break;
                    }

                    this.log('启动全自动模式');
                    this._setAutoToggle(true);
                    // 【v2.45.2】全自动开关持久化：翻下一节通常整页刷新，
                    // 内存里的开关会丢 —— 用户睡一觉起来发现「没在播」就是这个。
                    try { Store.set('autoOn', true); } catch (e) { /* 忽略 */ }
                    // 【v2.60】喊子帧重新看一眼当前页。
                    // 页面加载时子帧已经跑过 autoDetectOnce（那时还没点全自动），
                    // 之后点全自动如果不重跑，已交卷的结果页就没人翻 —— 顶层
                    // 只能 'delegated' 干等 10 分钟。
                    try { Frame.broadcast('eval-page'); } catch (e) { /* 忽略 */ }
                    try {
                        await Orchestrator.runAuto();
                    } finally {
                        // 【v2.46】用户要求：点一次就一直常开，直到手动关闭。
                        // 所以这里【不再】自动把开关弹回去 / 清持久化 ——
                        // 只有「点全自动关掉」或「点停止」时才关。
                        log.info('全自动循环结束（开关保持原样，点「停止」可关闭）');
                    }
                    break;
                case 'autosubmit': {
                    // 【v2.45】自动提交开关：答完测验自动点「提交」。
                    //   关（默认）→ 只填答案，你自己点提交
                    //   开       → 填完自动提交（含「确认提交?」二次确认弹窗）
                    const on = !CFG.behavior.autoSubmit;
                    CFG.behavior.autoSubmit = on;
                    try { Store.set('autoSubmit', on); } catch (e) { /* 忽略 */ }
                    this._refreshAutoSubmitUI();
                    try { Frame.broadcast('autosubmit', { on }); } catch (e) { /* 忽略 */ }
                    this.log(on
                        ? '自动提交已开启：测验填完会自动点「提交」'
                        : '自动提交已关闭：只填答案，提交由你自己点',
                        on ? 'warn' : 'info');
                    this.notify(on ? '自动提交已开启' : '自动提交已关闭', on ? 'warn' : 'info');
                    break;
                }
                case 'accuracy': {
                    // 【v2.49】高正确率模式开关：
                    //   开 → 做题强制「思考：最高」+ 每题多次独立作答、多数票
                    const on = !CFG.behavior.highAccuracy;
                    CFG.behavior.highAccuracy = on;
                    try { Store.set('highAccuracy', on); } catch (e) { /* 忽略 */ }
                    try { this._refreshAccuracyUI(); } catch (e) { /* 忽略 */ }
                    try { Frame.broadcast('accuracy', { on }); } catch (e) { /* 忽略 */ }
                    this.log(on
                        ? '高正确率模式已开启：思考拉满 + 每题多次独立作答多数票（耗 token、慢一点）'
                        : '高正确率模式已关闭', on ? 'warn' : 'info');
                    this.notify(on ? '高正确率模式：开' : '高正确率模式：关', on ? 'warn' : 'info');
                    break;
                }
                case 'stop':
                    this.log('已停止所有自动化', 'warn');
                    // 【关键】先广播到所有后代帧再停自己。
                    // 真正的视频播放、答题都在 iframe 里，
                    // 只停顶层自己的实例是没用的 ——
                    // 用户反馈的「停止键并没有正常工作」就是这个原因。
                    Frame.broadcast('stop');
                    Orc_stop();
                    VideoModule.stop();
                    this._setAutoToggle(false);     // 全自动开关也弹回来
                    // 【v2.46】点「停止」= 用户主动关闭全自动 → 清掉持久化开关
                    try { Store.set('autoOn', false); } catch (e) { /* 忽略 */ }
                    this.setStatus('已停止');
                    this.notify('所有自动化已停止（含子页面）', 'warn');
                    break;
            }
        },

        /** 本帧有没有提交按钮（用来决定要不要在顶层跑） */
        _hasLocalSubmitBtn() {
            try {
                return !!QuizModule._findSubmitBtn();
            } catch (e) {
                return false;
            }
        },

        async _testApi() {
            if (!Secure.has()) {
                this.log('请先填写 API Key', 'error');
                this.notify('请先填写 API Key', 'error');
                return;
            }
            this.log('正在测试 API 连通性…', 'info');
            this.setStatus('测试中…');
            try {
                const ok = await DeepSeek.ping();
                if (ok) {
                    this.log('API 连通正常 ✓', 'success');
                    this.notify('API 连通正常', 'success');
                    this.setStatus('待机');
                } else {
                    this.log('API 返回异常', 'warn');
                    this.setStatus('API 异常');
                }
            } catch (e) {
                this.log('API 测试失败: ' + e.message, 'error');
                this.notify('API 测试失败：' + e.message, 'error');
                this.setStatus('API 失败');
            }
        },

        log(msg, level = 'info') {
            console.log(LOG_PREFIX, msg);
            const box = this.panel && this.panel.querySelector('#cx-log');
            if (!box) return;
            const line = document.createElement('div');
            line.className = level;
            const t = new Date().toLocaleTimeString('zh-CN', { hour12: false });
            line.textContent = `[${t}] ${msg}`;
            box.appendChild(line);
            box.scrollTop = box.scrollHeight;
            while (box.children.length > 200) box.removeChild(box.firstChild);
        },

        setStatus(text) {
            const el = this.panel && this.panel.querySelector('#cx-stats');
            if (el) el.innerHTML = `状态：<b>${text}</b>`;
        },
        updateStats() {
            const s = QuizModule.stats;
            this.setStatus(`已填 ${s.filled}/${s.total}，失败 ${s.failed}`);
        },

        updateVideoProgress(cur, dur) {
            const bar = this.panel && this.panel.querySelector('#cx-vbar');
            if (!bar) return;
            if (!dur || isNaN(dur)) {
                try { bar.style.display = 'none'; } catch (e) { /* 忽略 */ }
                return;
            }
            try { bar.style.display = 'block'; } catch (e) { /* 忽略 */ }

            const pct = Math.min(100, (cur / dur) * 100);

            // 进度条内层的 div 必须判空：
            // 面板结构若与预期不符（或元素被移除），
            // 直接取 .style 会抛异常，把整个监控轮询打断。
            const inner = bar.querySelector ? bar.querySelector('div') : null;
            if (inner && inner.style) {
                inner.style.width = pct + '%';
            }

            this.setStatus(`视频 ${pct.toFixed(1)}%`);
        },

        countdown(ms) {
            if (this._countdownTimer) clearInterval(this._countdownTimer);
            let left = Math.ceil(ms / 1000);
            this.setStatus(`${left} 秒后自动提交`);
            this._countdownTimer = setInterval(() => {
                left--;
                if (left <= 0) {
                    clearInterval(this._countdownTimer);
                    this._countdownTimer = null;
                    this.setStatus('提交中…');
                } else {
                    this.setStatus(`${left} 秒后自动提交`);
                }
            }, 1000);
        },

        notify(text, level = 'info') {
            this.log(text, level);
        },

        /**
         * 在面板上显示诊断信息。
         * 抓不到题目时，这比让你去翻控制台方便得多。
         * info.success = true 时显示为「成功」样式（绿），否则是警告（黄）。
         */
        showDiagnosis(info) {
            const box = this.panel && this.panel.querySelector('#cx-log');
            if (!box) return;
            const ok = !!info.success;
            const isVideo = info.kind === 'video';
            const line = document.createElement('div');
            line.className = ok ? 'success' : 'warn';
            line.style.cssText = ok
                ? 'background:#16281a;padding:7px;border-radius:4px;margin:6px 0;'
                  + 'border-left:3px solid #7fd18a'
                : 'background:#2a2216;padding:7px;border-radius:4px;margin:6px 0;'
                  + 'border-left:3px solid #e8b84b';

            let html = ok
                ? '<b>✅ 题目识别正常</b><br>'
                : (isVideo ? '<b>⚠ 未找到视频播放器</b><br>'
                           : '<b>⚠ 未识别到题目</b><br>');

            html += '层级：' + (info.level || '?') + '<br>';

            if (!ok) {
                html += 'URL：' + String(info.url || '').slice(0, 80) + '<br>';
            }

            if (ok) {
                html += '识别到题目：<b>' + (info.itemHits || 0) + '</b> 道<br>';
            } else if (isVideo) {
                // 视频诊断：把 iframe 情况和 class 线索列出来
                if (info.frames && info.frames.length) {
                    html += '本帧 iframe（' + info.frames.length + ' 个）：<br>';
                    info.frames.slice(0, 5).forEach((f) => {
                        html += '&nbsp;· id="' + (f.id || '') + '"'
                            + (f.actual ? ' → ' + String(f.actual).slice(0, 60) : '')
                            + '<br>';
                    });
                } else {
                    html += '本帧没有 iframe<br>';
                }
                if (info.hints && info.hints.length) {
                    html += '视频相关 class：'
                        + info.hints.slice(0, 8).join(', ') + '<br>';
                }
            } else {
                html += '配置选择器命中：' + (info.itemHits || 0) + '<br>';
                if (info.heuristic !== undefined) {
                    html += '启发式候选：' + info.heuristic + '<br>';
                }
            }

            html += '<span style="color:' + (ok ? '#7fd18a' : '#8b909c') + '">'
                + (info.hint || '') + '</span>';

            line.innerHTML = html;
            // 打上标记，便于成功时把过期的失败诊断清掉
            line.setAttribute('data-cx-diag', ok ? 'ok' : 'fail');
            box.appendChild(line);
            box.scrollTop = box.scrollHeight;
        },

        /**
         * 清掉之前那些「未识别到题目」的失败诊断。
         * ------------------------------------------------------------------
         * 【实测反馈】失败诊断会一直留在面板里。
         * 等题目后来识别成功了，面板上会同时显示
         *   「状态：已找到 5 题」
         *   「⚠ 未识别到题目 / 等待 45 秒仍无题目」
         * 两句互相矛盾的话，非常误导 —— 让人以为是这次又失败了。
         *
         * 所以识别成功时把过期的失败诊断移除。
         */
        clearStaleDiagnosis() {
            const box = this.panel && this.panel.querySelector('#cx-log');
            if (!box) return;
            try {
                const stale = box.querySelectorAll('[data-cx-diag="fail"]');
                Array.prototype.forEach.call(stale, (el) => {
                    if (el.parentNode) el.parentNode.removeChild(el);
                });
            } catch (e) { /* 忽略 */ }
        },
    };

    /* ======================================================================
     * 11. 编排器：决定当前页面该干什么
     * ==================================================================== */

    // 中止标志（真正的状态在 Abort 模块里，这里只是兼容旧调用名）
    // ----------------------------------------------------------------------
    // 【实测踩坑】面板的「停止」按钮在【顶层帧】，
    // 但真正干活的模块（视频、答题）在【iframe】里。
    // 早期版本只停了顶层自己的实例，iframe 里的视频照播不误 ——
    // 用户反馈「停止键并没有正常工作」就是这个原因。
    //
    // 现在：顶层点停止会 broadcast 到所有后代帧，
    // 每一帧收到后把自己的中止标志置为 true，
    // 所有长循环、等待、点击前都会检查它并立刻退出。

    function Orc_stop() { Abort.on(); }
    function Orc_reset() { Abort.off(); }
    function Orc_isAborted() { return Abort.isOn; }

    const Orchestrator = {
        _startTime: Date.now(),

        /**
         * 找「本章的任务点标签页」。
         * ------------------------------------------------------------------
         * 【实测场景】一个章节里可以同时有多个任务点，
         * 页面顶部是一排标签：
         *
         *     [ 1 视频 ]  [ 2 章节测验 ]  [ 3 文档 ]
         *
         * 早期脚本只做「当前页的那一件事」，做完就直接翻下一节，
         * 导致同一章里的「章节测验」被跳过 ——
         * 用户反馈的「一章节内同时有视频和测验」就是这个情况。
         *
         * 这里按文字识别这些标签（学习通各版本 class 不一样，
         * 但「数字 + 任务点类型」的文字形式很稳定）。
         */
        _findTaskTabs() {
            const RE = /^(\d+)\s*(视频|音频|章节测验|测验|作业|文档|PPT|讨论|阅读|考试)/;
            const found = [];

            let nodes = [];
            try {
                nodes = document.querySelectorAll('a, div, li, span, button');
            } catch (e) { return []; }

            for (const el of nodes) {
                let t = '';
                try { t = (el.textContent || '').trim(); } catch (e) { continue; }
                if (!t || t.length > 24) continue;

                const m = t.match(RE);
                if (!m) continue;

                try {
                    if (!isVisible(el)) continue;
                    if (el.closest && el.closest('#cx-auto-panel')) continue;
                } catch (e) { continue; }

                found.push({ el, num: Number(m[1]), kind: m[2], text: t });
            }

            // 去重：同一题号可能被父子元素各匹配一次，保留最外层（DOM 靠前的）
            const seenNum = new Set();
            const out = [];
            for (const f of found) {
                if (seenNum.has(f.num)) continue;
                seenNum.add(f.num);
                out.push(f);
            }
            out.sort((a, b) => a.num - b.num);

            // 【v2.52】只保留「成组出现」的 —— 真正的任务点是内容区上面那一排
            // （1 视频 / 2 章节测验，同一个父容器）。
            // 右侧目录里单独一行「8 阅读」（章节标题）也会被这条正则命中，
            // 之前被当成"下一个任务点"点过去 → 直接跳到第 8 章，
            // 表现就是「下一节永远点不动」+「很后面的阅读干扰判断」。
            const groupByDepth = (depth) => {
                const m = new Map();
                for (const f of out) {
                    let p = f.el;
                    for (let i = 0; i < depth && p; i++) p = p.parentElement;
                    // p 可能是 null（测试桩里的游离节点）—— 那就把它们算同一组
                    if (!m.has(p)) m.set(p, []);
                    m.get(p).push(f);
                }
                let best = [];
                m.forEach((g) => { if (g.length > best.length) best = g; });
                return best.length >= 2 ? best : null;
            };
            const grouped = groupByDepth(1) || groupByDepth(2);
            if (grouped) {
                grouped.sort((a, b) => a.num - b.num);
                return grouped;
            }
            // 找不到成组的一排（很老的结构）→ 宁可不切，也别点错到目录里去
            return [];
        },

        /** 判断某个标签当前是否处于选中状态 */
        _isTabActive(tab) {
            try {
                const RE = /\b(cur|active|on|selected|current)\b/i;
                const cls = String(tab.el.className || '');
                if (RE.test(cls)) return true;

                // 【v2.45.1】高亮类可能挂在子元素上（学习通常见：
                // <div class="tab"><p class="cur">1</p>视频学习</div>）
                try {
                    if (tab.el.querySelector
                        && tab.el.querySelector('.cur, .active, .on, .selected, .current')) {
                        return true;
                    }
                } catch (e) { /* 忽略 */ }

                // 有些版本把高亮类加在父级
                const p = tab.el.parentElement;
                if (p) {
                    const pc = String(p.className || '');
                    if (RE.test(pc)) return true;
                }

                // aria 状态
                try {
                    if (tab.el.getAttribute
                        && tab.el.getAttribute('aria-selected') === 'true') return true;
                    if (p && p.getAttribute
                        && p.getAttribute('aria-selected') === 'true') return true;
                } catch (e) { /* 忽略 */ }
            } catch (e) { /* 忽略 */ }
            return false;
        },

        /**
         * 切到本章的下一个任务点（视频 → 章节测验）。
         * 成功返回 true，说明还有活可干，调用方应该继续循环。
         */
        async _gotoNextTaskTab() {
            const tabs = this._findTaskTabs();
            if (tabs.length < 2) return false;

            // 找当前在哪个任务点
            let curNum = null;
            const active = tabs.find(t => this._isTabActive(t));
            if (active) {
                curNum = active.num;
            } else {
                // 【v2.33】看不出高亮时不瞎猜「第 1 个」，改按【页面内容】推断：
                // 页面上有视频 → 当前在视频任务点；否则按测验/作业/考试。
                // 这样「视频做完 → 切到章节测验」能正常走，也不会把测验跳过。
                let hasVideo = false;
                try {
                    // 【v2.45.1】只看【可见的】视频：隐藏的任务点标签里的 iframe
                    // 仍然可能有 <video>，用 findVideo()（深度扫描）会把
                    // 「当前在视频任务点」判错 —— 明明在测验页，却被 guessing
                    // 成视频页 → 又切回视频任务点 → 「下一节」永远走不出去。
                    hasVideo = VideoModule._collectAllVideos().length > 0;
                } catch (e) { /* 忽略 */ }

                const guess = tabs.find(t => (hasVideo
                    ? /视频|音频/
                    : /测验|作业|考试|文档|PPT|讨论|阅读/).test(t.kind));

                if (!guess) {
                    log.info('看不出当前处在哪个任务点，先不切（避免误切）');
                    return false;
                }
                curNum = guess.num;
                log.info(`没看出高亮，按页面内容推断当前是「${guess.text}」`);
            }

            let next = tabs.find(t => t.num === curNum + 1);

            // 【v2.53】当前在「视频/音频」任务点 → 视频还没播完（或播放器还没加载）
            // 就先别切走。否则就是「视频还没开始播放就跳到答题」，
            // 视频任务点永远做不完 → 下一节永远卡住。
            try {
                const curTab = tabs.find(t => t.num === curNum);
                if (curTab && /视频|音频/.test(curTab.kind)) {
                    let vids = [];
                    try { vids = VideoModule._collectAllVideos() || []; }
                    catch (e) { vids = []; }
                    const allDone = vids.length > 0
                        && vids.every(v => VideoModule._isDoneV(v));
                    if (!allDone) {
                        log.info('当前在视频任务点、视频还没播完（或播放器还没加载）—— 先不切走');
                        return false;
                    }
                }
            } catch (e) { /* 忽略 */ }
            if (!next) {
                // 【v2.46.2】任务点编号不一定是 1,2,3… —— 学习通会把「8 阅读」
                // 这种编号大的排在最后（实测：1 视频 / 2 章节测验 / 8 阅读）。
                // 以前按 curNum + 1 找 → 2 → 3 找不到 → 以为"已到最后一个" →
                // 阅读任务点永远走不到 → 任务点未完成 → 「下一节」被闸门永久拦住。
                // 找不到 num+1 就按数组顺序往后挪一格。
                const ci = tabs.findIndex(t => t.num === curNum);
                if (ci >= 0 && ci + 1 < tabs.length) {
                    next = tabs[ci + 1];
                    log.info(`下一个任务点编号不是 ${curNum + 1}`
                        + `（是 ${next.num}），按顺序切过去`);
                }
            }
            if (!next) {
                log.info(`本章共 ${tabs.length} 个任务点，已到最后一个`);
                return false;
            }

            // 【v2.45.1】防抖：刚切到过的任务点 8 秒内不再重复切，
            // 防止"切过去 → 又被判定在另一个任务点 → 再切回来"的来回跳。
            const now = Date.now();
            if (this._lastTabSwitch && this._lastTabSwitch.num === next.num
                && now - this._lastTabSwitch.at < 8000) {
                log.info(`刚刚才切到过「${next.text}」，先不再重复切（避免来回跳）`);
                return false;
            }
            this._lastTabSwitch = { num: next.num, at: now };

            log.info(`本章还有下一个任务点「${next.text}」，切过去继续处理`);
            UI.setStatus(`切换到 ${next.text}`);
            await Humanizer.click(next.el);
            // 【v2.48】阅读 / 文档 / 讨论 这类任务点没法"填答案"，
            // 打开后平台要过一会儿才记完成 —— 停留久一点，
            // 否则 3 秒后又判"任务点没完成"再切走，来回跳。
            if (/阅读|文档|PPT|讨论|音频/.test(next.kind)) {
                log.info(`「${next.text}」是阅读类任务点 —— 停留一会儿让平台记完成`);
                await Humanizer.pause([12000, 15000]);
            } else {
                await Humanizer.pause([2500, 4000]);
            }
            return true;
        },

        /**
         * 【v2.45.3】切到本帧的【视频/音频】任务点标签。
         * ------------------------------------------------------------------
         * 场景：章节里「1 视频 / 2 章节测验」。测验做完了要翻下一节时，
         * 闸门发现任务点未完成（视频还没看）→ 拦住。但这时：
         *   · 当前已经在「2 章节测验」标签上，`_gotoNextTaskTab()` 找不到 3
         *   · `_keepVideoGoing()` 去 run() 视频，可视频iframe是隐藏的 → 找不到播放器
         * 结果就是用户说的「下一节点不了」——卡在测验标签上。
         *
         * 这里补一步：任务点没完成、当前又不在视频标签时，切回视频标签去播。
         */
        async _gotoVideoTaskTab() {
            const tabs = this._findTaskTabs();
            if (tabs.length < 2) return false;

            const active = tabs.find(t => this._isTabActive(t));

            // 【v2.63】当前已经在「视频/音频」任务点上 → 不要再切。
            // 一章有两个「视频学习」标签时，原来 videoTab 取的是第一个 →
            // 从 tab2 切回 tab1、tab1 又切 tab2 …… 来回切换
            //（用户报的「像这种条件下还是多个视频来回切换」）。
            if (active && /视频|音频/.test(active.kind)) return false;

            const vidTabs = tabs.filter(t => /视频|音频/.test(t.kind));
            if (!vidTabs.length) return false;
            let videoTab = vidTabs[0];
            if (active) {
                const ai = tabs.indexOf(active);
                const after = vidTabs.find(t => tabs.indexOf(t) > ai);
                if (after) videoTab = after;
            }

            // 防抖：8 秒内不重复切同一个标签
            const now = Date.now();
            if (this._lastTabSwitch && this._lastTabSwitch.num === videoTab.num
                && now - this._lastTabSwitch.at < 8000) {
                return false;
            }
            this._lastTabSwitch = { num: videoTab.num, at: now };

            log.info(`任务点未完成 —— 切回视频任务点「${videoTab.text}」`);
            UI.setStatus(`切换到 ${videoTab.text}`);
            await Humanizer.click(videoTab.el);
            await Humanizer.pause([2500, 4000]);
            return true;
        },

        /** 全自动模式：当前页做完自动翻下一页，直到结束或超时 */
        async runAuto() {
            // 重置中止标志（同时清掉上一轮的 _aborted）
            Orc_reset();
            this._startTime = Date.now();
            UI.setStatus('全自动运行中');

            while (!Abort.isOn) {
                // 超时保护
                // 【v2.46】用户要求「点一下就一直常开，直到我关闭为止」：
                // 到时间不再自动停 —— 只提醒一次，重置计时继续跑。
                const elapsedMin = (Date.now() - this._startTime) / 60000;
                if (elapsedMin > CFG.human.maxRunMinutes) {
                    log.info(`已连续运行 ${CFG.human.maxRunMinutes} 分钟 —— `
                        + '全自动保持开启（点「停止」才会关闭）');
                    UI.notify('已到单次运行时长，全自动保持开启', 'info');
                    this._startTime = Date.now();
                }

                const acted = await this.handleCurrentPage();
                if (!acted) {
                    if (Abort.isOn) break;

                    // --------------------------------------------------
                    // 【改成轮询】没活干时【不退出】，等一会儿再查。
                    //
                    // 用户反馈：全自动在任务完成后会自动关闭，
                    // 而他们希望"只要打开就一直轮询"。
                    //
                    // 所以这里从 break 改成 continue：
                    // 换章节、手动点开某个任务点、页面慢慢渲染出来……
                    // 都能在下一轮被自动接上，不用重新点开关。
                    // --------------------------------------------------
                    log.info('当前页暂时没有可执行的任务，'
                        + '5 秒后重新检查（全自动保持开启，点「停止」可退出）');
                    UI.setStatus('轮询中…');
                    await sleepAbortable(5000);
                    continue;
                }
                if (Abort.isOn) break;

                // ----------------------------------------------------------
                // 内容在同源子帧里（顶层看不见题目/视频）：
                // 等子帧处理完并请求翻页，不要在这里直接翻。
                // ----------------------------------------------------------
                if (acted === 'delegated') {
                    UI.setStatus('子帧处理中…');
                    const r = await this._waitForDelegated();
                    if (Abort.isOn) break;

                    if (r === 'navigated') {
                        log.info('子帧已处理完并翻页');
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    // 切到了本章的另一个任务点（视频 → 章节测验）：
                    // URL 没变，但内容换了，重新评估当前页即可。
                    if (r === 'switched') {
                        log.info('本章已切到下一个任务点，继续处理');
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    if (r === 'timeout') {
                        // 子帧没动静 → 兜底自己翻一次
                        log.warn('等待子帧超时，尝试自行翻到下一节');
                        const moved = await Navigator.next();
                        if (!moved) {
                            if (Navigator._lastBlockedByTaskPoint) {
                                log.warn('任务点未完成 —— 先不翻页，等视频做完再试');
                                UI.setStatus('任务点未完成');
                                await sleepAbortable(4000);
                                continue;
                            }
                            log.warn('无法翻到下一页，5 秒后重试（全自动保持开启，点「停止」可退出）');
                            UI.setStatus('重试中…');
                            await sleepAbortable(5000);
                            continue;
                        }
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    UI.setStatus('子帧处理中…（全自动仍在开，点「停止」可退出）');
                    await sleepAbortable(3000);
                    continue;
                }

                // ----------------------------------------------------------
                // 【关键】视频页不能立刻翻页。
                //
                // VideoModule.run() 是「启动播放就返回」，
                // 播放结束由视频模块自己翻页。所以这里要等它播完。
                //
                // 早期版本在这里直接 Navigator.next()，导致每个视频
                // 刚一开始播就被跳过（用户反馈的「点多了」）。
                // ----------------------------------------------------------
                if (acted === 'video') {
                    log.info('视频已开始播放，等待播放完成（播完会自动翻页）');
                    UI.setStatus('视频播放中…');
                    const r = await this._waitForVideoDone();
                    if (Abort.isOn) break;

                    if (r === 'navigated') {
                        log.info('视频结束，已翻到下一节');
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    // 切到了本章另一个任务点：Navigator.next() 内部已经处理过
                    // 任务点判断，这里只要重新评估当前页即可。
                    if (r === 'switched') {
                        log.info('本章已切到下一个任务点，继续处理');
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    if (r === 'done') {
                        // 视频停了但页面没变化 → 补一次翻页。
                        // 【注意】任务点判断已经在 Navigator.next() 里做了，
                        // 这里不要再重复调用 _gotoNextTaskTab()，
                        // 否则会在同一章里切换两次、把测验任务点跳过去。
                        log.info('视频已停止但页面未跳转，尝试翻到下一节');
                        const moved = await Navigator.next();
                        if (!moved) {
                            if (Navigator._lastBlockedByTaskPoint) {
                                log.warn('任务点未完成 —— 先不翻页，等视频做完再试');
                                UI.setStatus('任务点未完成');
                                await sleepAbortable(4000);
                                continue;
                            }
                            log.warn('无法翻到下一页，5 秒后重试（全自动保持开启，点「停止」可退出）');
                            UI.setStatus('重试中…');
                            await sleepAbortable(5000);
                            continue;
                        }
                        await Humanizer.pause(CFG.human.pageLoadMs);
                        continue;
                    }
                    // timeout / stopped
                    log.info('结束等待视频（' + r + '），全自动保持开启，稍后重试');
                    UI.setStatus('重试中…');
                    await sleepAbortable(5000);
                    continue;
                }

                // ----------------------------------------------------------
                // 考试页：runExam() 已经把整份卷子逐屏答完了。
                //
                // 【重要】这里【绝对不能】再调 Navigator.next()。
                //   1. 考试页的分页是「下一题」，不是「下一节」
                //   2. 答完就该停下来让用户检查、手动交卷
                // 早期版本在这里统一翻页，所以考试页会报
                // 「找不到下一节按钮」然后结束 ——
                // 用户反馈的「考试时不会自动点下一题」就是这个原因。
                // ----------------------------------------------------------
                if (acted === 'exam') {
                    log.info('考试已逐屏作答完毕，脚本停下等你手动交卷（全自动仍然开着）');
                    UI.setStatus('考试待手动提交');
                    // 【v2.46】不再结束循环：过一会儿再查（考试页没有动手的事就继续等）
                    await sleepAbortable(8000);
                    continue;
                }

                // 测验页：答完直接翻页
                const moved = await Navigator.next();
                if (!moved) {
                    if (Navigator._lastBlockedByTaskPoint) {
                        // 【v2.33】被任务点/未播完视频拦下 → 不回退、不结束，
                        // 继续在主循环里等视频播完，再自动往下走。
                        log.warn('任务点未完成 —— 先不翻页，等视频做完再试');
                        UI.setStatus('任务点未完成');
                        await sleepAbortable(4000);
                        continue;
                    }
                    // 【v2.46】翻页失败也不结束（用户要「常开到底」）→ 稍后重试
                    log.warn('无法翻到下一页，5 秒后重试（全自动保持开启，点「停止」可退出）');
                    UI.setStatus('重试中…');
                    await sleepAbortable(5000);
                    continue;
                }

                // 等新页面加载完
                await Humanizer.pause(CFG.human.pageLoadMs);
            }
        },

        /**
         * 处理当前页面。
         * ------------------------------------------------------------------
         * 返回值不再是简单的 true/false，而是【状态字符串】：
         *   'quiz'  —— 测验已处理完，调用方可以翻页了
         *   'video' —— 视频【已开始播放】，但还没播完；
         *              播完由视频模块自己翻页，调用方【绝对不要】立刻翻页
         *   false   —— 本页没有可做的事
         *
         * 【实测踩坑】早期版本视频也返回 true，于是 runAuto 把它当成
         * 「这页做完了」，立刻调用 Navigator.next() ——
         * 结果每个视频刚一开始播就被跳过，并弹出
         * 「当前章节还有任务点未完成，是否去完成？」。
         * 用户反馈的「点下一节点多了」就是这个原因。
         */
        async handleCurrentPage() {
            // ------------------------------------------------------------
            // 【考试页优先】考试和章节测验是两套导航：
            //   考试     → 一屏一题，翻页是「下一题」，需要逐屏循环
            //   章节测验 → 一页多题，翻页是「下一节」
            // 必须先判考试，否则会被当成普通测验、答完第一屏就去找
            // 「下一节」，找不到就结束。
            // ------------------------------------------------------------
            if (CFG.behavior.autoQuiz && QuizModule.isExamPage()) {
                log.info('检测到考试页（一屏一题，将逐屏作答）');
                const r = await QuizModule.runExam();
                return r ? 'exam' : false;
            }

            // ------------------------------------------------------------
            // 【v2.32 修复·关键】本章视频还没播完 → 先播视频，别去答题。
            //
            // 学习通章节页会把「本章测验」也渲染在 DOM 里（切任务点时
            // 只是显示/隐藏），所以 isQuizPage() 在视频还在播时也可能为真。
            // 早期逻辑「测验优先」，结果视频放着没播完，人就跑去填答案了。
            //
            // 现在把「视频没播完」放到最前面（考试除外），直接压过测验。
            // ------------------------------------------------------------
            // 【v2.35】视频正在播 → 立刻回去等它，别再往下走。
            // 否则随着视频播放，下面「判测验 / 判视频」会反复全帧扫描，
            // 表现为开着全自动视频一卡一卡（用户反馈）。
            // 【v2.52】先看当前高亮的是哪个任务点标签。
            // 高亮的是「视频/音频」→ 这一页就是视频页；哪怕隐藏的测验 DOM 里
            // 还留着「我的答案」（innerText 也会带出来），也不能把它当结果页/测验页。
            // 播放器还没加载出来时也要等它，而不是立刻「跳到答题」。
            try {
                if (CFG.behavior.autoVideo) {
                    const tabsV = Orchestrator._findTaskTabs();
                    const actV = tabsV.find(t => Orchestrator._isTabActive(t));
                    if (actV && /视频|音频/.test(actV.kind)) {
                        if (VideoModule.running) return 'video';
                        if (VideoModule._videoBlocking()) {
                            log.info(`当前高亮「${actV.text}」→ 先播视频`);
                            const rv3 = await VideoModule.run();
                            if (rv3) return 'video';
                        }
                        let hasVid = [];
                        try { hasVid = VideoModule._collectAllVideos() || []; }
                        catch (e) { hasVid = []; }
                        if (!hasVid.length) {
                            log.info('当前在视频任务点，但播放器还没加载出来 —— 等它，不切去答题');
                            return false;
                        }
                        // 视频在、而且都已完成后才继续往下（可能会去答题/翻页）
                    }
                }
            } catch (e) { /* 忽略 */ }

            if (CFG.behavior.autoVideo && VideoModule.running) {
                // 【v2.51】正在等的视频如果已经不可见（切了任务点标签）→
                // 停掉监控、重新判断当前页；别拿着一个看不见的视频一直「0%」。
                try {
                    const vv = VideoModule.video;
                    if (vv && !VideoModule._isVisibleVideo(vv)) {
                        log.info('正在等待的视频已不可见 —— 停止监控，重新判断当前页');
                        VideoModule.stop({ keepPlaying: true });
                    } else {
                        return 'video';
                    }
                } catch (e) {
                    return 'video';
                }
            }

            if (CFG.behavior.autoVideo && VideoModule._videoBlocking()) {
                if (VideoModule.running) {
                    log.info('本章视频还没播完 —— 继续播视频，暂不处理测验');
                    UI.setStatus('视频未播完，继续播放');
                    return 'video';
                }
                log.info('检测到没播完的视频 —— 先播视频，暂不处理测验');
                const rv = await VideoModule.run();
                if (rv) return 'video';
            }

            // ------------------------------------------------------------
            // 【已交卷的批阅页】
            //
            // 你手动提交后，学习通会停在「我的答案 / 得分」那一页，
            // 题目和选项都还在 DOM 里。早期脚本会把它当成【还没答的测验】，
            // 于是跑一轮 run() → 被"本页已作答"挡住 → 返回 false
            // → 全自动认为"没活干"，就永远卡在「轮询中…」。
            //
            // 现在识别出这是结果页，直接去下一节。
            // ------------------------------------------------------------
            if (CFG.behavior.autoQuiz && QuizModule.isResultPage()) {
                log.info('这一页是已交卷的批阅结果 —— 不再作答，直接进入下一节');
                UI.setStatus('已交卷，进入下一节');
                return 'result';
            }

            // 优先判断测验页（测验页有时也含 video 元素）
            if (CFG.behavior.autoQuiz && QuizModule.isQuizPage()) {
                log.info('检测到测验页');
                const r = await QuizModule.run();
                // 【v2.45】本帧就能看到题目（测验在顶层文档）时，也要自动提交
                if (r && CFG.behavior.autoSubmit) {
                    await this._autoSubmitQuiz();
                }
                if (!r) {
                    // 【v2.54】本页测验之前已经答过 → run() 直接跳过并返回 false。
                    // 以前这里 return false → runAuto 每 5 秒轮询、永远不翻页
                    // —— 就是「看完视频后不动了 / 不会自动下一个」。
                    // 这种情况按「已交卷」处理，让上层继续走「下一节」。
                    try {
                        if (QuizModule.isResultPage()) return 'result';
                        const sig = QuizModule._pageSig();
                        const saved = QuizModule._getSavedSig();
                        const answeredBefore = (QuizModule._doneSig && QuizModule._doneSig === sig)
                            || (saved && saved.sig === sig);
                        if (answeredBefore) {
                            log.info('本页测验之前已经做过 —— 按已交卷处理，去下一节');
                            return 'result';
                        }
                    } catch (e) { /* 忽略 */ }
                }
                return r ? 'quiz' : false;
            }

            if (CFG.behavior.autoVideo && VideoModule.isVideoPage()) {
                log.info('检测到视频页');
                const r = await VideoModule.run();
                // 注意：这里返回 'video' 而不是 true，
                // 调用方必须等播放结束，不能立刻翻页
                return r ? 'video' : false;
            }

            // ------------------------------------------------------------
            // 本帧没有可做的事，但内部有同源 iframe → 内容在子帧里。
            //
            // 【实测踩坑】顶层帧的 isQuizPage() 只查当前文档
            // （不像 findVideo 会递归），所以顶层看不到 iframe 里的测验。
            // 早先这里直接返回 false，导致 runAuto 认为「无任务」立刻退出 ——
            // 用户反馈的「做完章节测验后无法下一节」就是这个原因。
            //
            // 现在返回 'delegated'，让 runAuto 交给子帧处理并等待。
            // ------------------------------------------------------------
            if (this._hasSameOriginFrame()) {
                log.info('本帧没有可处理的活，但检测到同源子帧 —— 交给子帧');
                return 'delegated';
            }

            log.debug('当前页面类型未识别');
            return false;
        },

        /**
         * 章节测验答完后的收尾（通常在子帧里调用）。
         * ------------------------------------------------------------------
         * 【设计决定】脚本只填答案，【不提交、也不翻页】。
         *
         * 原因：提交不可逆，而且"确认提交"弹窗的按钮文字是「提交」
         * 而不是「确定」，自动化在这里很容易出错卡死。
         * 所以测验做完后停下来，由人工检查、提交、点下一节。
         *
         * （视频不受影响：播完后仍会自动翻页，见 VideoModule。）
         */
        /**
         * 【v2.45】自动提交：把填好的答案交给学习通（含「确认提交?」二次弹窗）。
         * 只在面板「自动提交」开关打开时才会走到。
         * @returns {Promise<boolean>} 是否提交成功
         */
        async _autoSubmitQuiz() {
            log.info('自动提交已开启 → 提交本次测验');
            UI.setStatus('自动提交中…');
            let ok = false;
            try {
                ok = await QuizModule.submitCurrent();
            } catch (e) {
                log.error('自动提交出错:', e && e.message);
                ok = false;
            }

            if (ok) {
                log.info('自动提交成功 ✓（可以在面板上关闭「自动提交」）');
                UI.notify('已自动提交', 'success');
                UI.setStatus('已自动提交');
            } else {
                log.warn('自动提交没成功 —— 请手动点「提交」');
                UI.notify('自动提交没成功，请手动点提交', 'warn');
                UI.setStatus('自动提交失败，请手动提交');
            }
            return ok;
        },

        async afterQuizDone() {
            const s = QuizModule.stats;

            UI.clearStaleDiagnosis();
            Frame.reportToTop(s.total > 0 ? 'quiz-found' : 'quiz-done', {
                filled: s.filled,
                total: s.total,
                url: location.href,
            });

            // 【v2.45】面板「自动提交」打开时：填完直接交卷
            if (CFG.behavior.autoSubmit) {
                const ok = await this._autoSubmitQuiz();
                if (ok) {
                    // 交卷后休息一下再请顶层翻页（等平台把结果页渲染出来）
                    await sleep(1200);
                    try { Frame.reportToTop('request-next', { from: 'auto-submit' }); }
                    catch (e) { /* 忽略 */ }
                    return true;
                }
                // 没提交成功 → 退回手动提示
                UI.setStatus('待手动提交');
                return false;
            }

            log.info('章节测验已填完，脚本就此停下 —— '
                + '请检查答案后自己点「提交」，再点「下一节」');
            UI.notify('答案已填好，请手动提交并进入下一节', 'warn');
            UI.setStatus('待手动提交');
            return false;
        },

        /** 本帧内部是否有同源 iframe（内容可能在其中） */
        _hasSameOriginFrame() {            try {
                return Array.from(document.querySelectorAll('iframe')).some((f) => {
                    try { return !!f.contentDocument; } catch (e) { return false; }
                });
            } catch (e) {
                return false;
            }
        },

        /**
         * 等待「委托给子帧」的结果。
         * 子帧处理完会通过 request-next 让顶层翻页，翻页后 URL 变化。
         *
         * 返回：'navigated' | 'timeout' | 'stopped'
         */
        async _waitForDelegated() {
            const startUrl = location.href;
            // 内容版本号：切任务点时 URL 不变，靠它判断"内容换了"
            const startEpoch = Navigator.epoch;
            // 给足时间：子帧要抓题、调 AI、逐题填答
            const limitMs = Math.min(
                (CFG.human.maxRunMinutes || 90) * 60000,
                10 * 60000
            );
            const start = Date.now();
            let lastLog = 0;
            let lastPoke = 0;

            while (!Abort.isOn) {
                if (location.href !== startUrl) return 'navigated';
                // 切换到本章另一个任务点了 → 内容变了，重新评估当前页
                if (Navigator.epoch !== startEpoch) return 'switched';
                if (Date.now() - start > limitMs) return 'timeout';

                // 【v2.60】子帧半天没动静 → 广播喊一声，让它们重新评估当前页。
                // 典型场景：页面加载时子帧的 autoDetectOnce 已经跑过（当时还没点全自动），
                // 之后点全自动 → 顶层 'delegated' 干等 10 分钟 → 结果页永远不翻页。
                if (Date.now() - start > 4000 && Date.now() - lastPoke > 15000) {
                    lastPoke = Date.now();
                    try { Frame.broadcast('eval-page'); } catch (e) { /* 忽略 */ }
                }

                if (Date.now() - lastLog > 20000) {
                    lastLog = Date.now();
                    log.info('等待子帧处理完成…');
                }
                await sleep(1000);
            }
            return 'stopped';
        },

        /**
         * 等待视频播放结束。
         * ------------------------------------------------------------------
         * 视频是「启动后慢慢播」的，播完由 VideoModule._finishAndNext() 翻页。
         * 所以 runAuto 在这里等，而不是立刻翻页。
         *
         * 返回：
         *   'navigated' —— 已自动翻到下一节
         *   'done'      —— 视频停了但 URL 没变（翻页可能失败）
         *   'timeout'   —— 等太久
         *   'stopped'   —— 用户点了停止
         */
        async _waitForVideoDone() {
            const startUrl = location.href;
            const startEpoch = Navigator.epoch;
            const limitMs = (CFG.human.maxRunMinutes || 90) * 60000;
            const start = Date.now();
            let lastLog = 0;
            // 【v2.51】卡住检测：进度 90 秒没前进就放弃等待、回去重新判断
            let lastT = -1;
            let lastMoveAt = Date.now();

            while (!Abort.isOn) {
                if (Date.now() - start > limitMs) {
                    log.warn('等待视频播放结束超时');
                    return 'timeout';
                }
                // 已经翻页了
                if (location.href !== startUrl) return 'navigated';
                // 切到本章另一个任务点了（URL 不变，只看版本号）
                if (Navigator.epoch !== startEpoch) return 'switched';
                // 视频模块停了（播完或出错）
                if (!VideoModule.running) return 'done';

                // 【v2.51】进度长时间不动（卡 0% / 缓冲死）→ 别无限等
                try {
                    const vv = VideoModule.video;
                    if (vv) {
                        const tt = Number(vv.currentTime) || 0;
                        if (tt > lastT + 0.5) { lastT = tt; lastMoveAt = Date.now(); }
                        else if (Date.now() - lastMoveAt > 90000) {
                            const dd = Number(vv.duration) || 0;
                            const pct2 = dd > 0 ? ((tt / dd) * 100).toFixed(0) : '?';
                            log.warn(`视频停在 ${pct2}%，90 秒没动 —— 停止等待，回去重新判断当前页`);
                            try { VideoModule.stop({ keepPlaying: true }); } catch (e) { /* 忽略 */ }
                            return 'done';
                        }
                    }
                } catch (e) { /* 忽略 */ }

                // 每 30 秒报一次进度，让用户知道还在等
                if (Date.now() - lastLog > 30000) {
                    lastLog = Date.now();
                    const v = VideoModule.video;
                    if (v && v.duration) {
                        const pct = ((v.currentTime / v.duration) * 100).toFixed(0);
                        log.info(`视频播放中… ${pct}%`);
                    }
                }

                await sleep(1000);
            }
            return 'stopped';
        },

        /** 页面加载后自动判断（非全自动模式：只处理当前页一次） */
        async autoDetectOnce() {
            if (!CFG.behavior.enabled) {
                log.info('自动化总开关已关闭（behavior.enabled = false），仅显示面板');
                return false;
            }
            const acted = await this.handleCurrentPage();

            if (acted === 'video') {
                log.info('视频已开始播放，会在播完后自动翻页。'
                    + '想连续处理多节请点面板的「全自动」。');
            } else if (acted) {
                log.info('当前页面处理完成。要继续下一节请点面板的「全自动」。');
            }
            return acted;
        },
    };

    /* ======================================================================
     * 12. 跨 iframe 协作
     * ----------------------------------------------------------------------
     * 实测确认的学习通结构（三层嵌套）：
     *
     *   顶层 studentstudy            → 目录 + 「下一节」按钮 + 面板
     *     └ iframe#iframe            → mooc-ans/knowledge/cards    （包装帧）
     *         └ iframe               → ananas/modules/work         （包装帧）
     *             └ iframe#frame_content → mooc-ans/work/doHomeWorkNew  ★ 题目在这里
     *
     * 所以：
     *   - 顶层负责：显示面板、翻页
     *   - 内容帧负责：抓题答题、控制视频
     *   - 顶层的按钮必须【广播到所有后代帧】，否则点「做测验」只会
     *     在顶层空跑（顶层没有题目）—— 这是实测踩到的坑。
     * ==================================================================== */

    const Frame = {
        // 是否是顶层文档
        isTop() {
            try { return window.top === window.self; } catch (e) { return false; }
        },

        // 是否是承载正文的 iframe（URL 含 cards / knowledge）
        isContentFrame() {
            return /knowledge\/cards|ananas\/modules|work\/doHomeWork|exam\/test/i
                .test(location.href);
        },

        MSG_NS: 'cx-auto-',

        /**
         * 递归向所有后代同源帧广播指令。
         * 因为学习通嵌套了三层，只广播一层是不够的。
         */
        broadcast(type, payload) {
            const visit = (win, depth) => {
                if (depth > 6) return;
                let frames = [];
                try { frames = Array.from(win.document.querySelectorAll('iframe')); }
                catch (e) { return; }
                frames.forEach((f) => {
                    let w = null;
                    try { w = f.contentWindow; } catch (e) { return; }
                    if (!w) return;
                    try {
                        w.postMessage({ ns: this.MSG_NS, type, payload }, '*');
                    } catch (e) { /* 跨域帧，跳过 */ }
                    // 只有同源才能继续往下递归
                    try { visit(w, depth + 1); } catch (e) { /* 忽略 */ }
                });
            };
            visit(window, 1);
            log.debug('已广播指令:', type);
        },

        /** 子帧 → 顶层：报告状态 */
        reportToTop(type, payload) {
            if (this.isTop()) return;
            try {
                window.top.postMessage({
                    ns: this.MSG_NS, type, payload,
                }, '*');
            } catch (e) {
                log.debug('postMessage 到顶层失败:', e.message);
            }
        },

        /**
         * 通知【其它帧】（后代 + 顶层），但【不】在本帧再处理一次。
         * ------------------------------------------------------------------
         * 【为什么需要】
         * 学习通的「确认提交?」弹层（aui/layui）经常渲染在【顶层文档】，
         * 而提交按钮却在 iframe 里：
         *   iframe 点了提交 → 弹窗出现在顶层 → iframe 自己查不到弹窗
         *   顶层没点提交     → 也不会去查弹窗
         *   ⇒ 弹窗永远没人点，卡死（这就是"确认提交点不了"）。
         *
         * 【为什么是"其它帧"而不是"所有帧"】
         * 调用方（submitCurrent）紧接着自己也会处理一次。
         * 如果这里再自调用一次，同一个确认按钮会被点两下 ——
         * 真实页面上可能造成重复提交。
         */
        notifyOthers(type, payload) {
            this.broadcast(type, payload);
            this.reportToTop(type, payload);
        },

        /** 顶层监听子帧消息 */
        listen() {
            if (!this.isTop()) return;
            window.addEventListener('message', (ev) => {
                const d = ev.data;
                if (!d || d.ns !== this.MSG_NS) return;
                log.debug('收到子帧消息:', d.type, d.payload);
                this._handle(d.type, d.payload);
            });
        },

        _handle(type, payload) {
            switch (type) {
                case 'quiz-found': {
                    // 这是最重要的一条：找到了题目
                    const n = payload.total || 0;
                    const f = payload.filled || 0;

                    // 既然题目已经找到，就把之前那些「未识别到题目」的
                    // 过期失败诊断清掉，避免面板上自相矛盾。
                    UI.clearStaleDiagnosis();

                    if (f > 0) {
                        UI.notify(`✅ 已找到 ${n} 道题，成功填答 ${f} 道`, 'success');
                    } else if (!Secure.has()) {
                        // 找到题但填不了 —— 99% 是没填 API Key
                        UI.notify(`✅ 已找到 ${n} 道题，但【未设置 API Key】所以无法作答`,
                            'error');
                        UI.showDiagnosis({
                            level: 'iframe',
                            url: payload.url,
                            itemHits: n,
                            heuristic: 0,
                            hint: '题目识别正常！请在面板上方填入 DeepSeek API Key，'
                                + '然后刷新页面即可自动答题。',
                            success: true,
                        });
                    } else {
                        UI.notify(`找到 ${n} 道题，但一道也没填进去（检查选择器或 API 错误）`,
                            'warn');
                    }
                    UI.setStatus(`已找到 ${n} 题`);
                    break;
                }
                case 'quiz-done':
                    UI.notify(`子页面答题完成：${payload.filled}/${payload.total}`, 'success');
                    UI.updateStats();
                    break;
                case 'video-done':
                    UI.notify('子页面视频播放完成', 'success');
                    break;
                case 'log':
                    UI.log(payload.msg, payload.level || 'info');
                    break;
                case 'request-next':
                    UI.notify('子页面请求翻到下一节', 'info');
                    Navigator.next();
                    break;
                // 【v2.61】子帧里按了倍速快捷键 [ / ] → 顶层来调
                case 'bump-rate':
                    try {
                        const dir = (payload && Number(payload.dir)) || 0;
                        if (dir && Speed.bumpRate(dir)) {
                            UI._refreshSpeedUI();
                            log.info(`倍速 → ${Speed.rate}x（快捷键，来自子帧）`);
                        }
                    } catch (e) { /* 忽略 */ }
                    break;
                // 子帧点了提交 → 确认弹窗可能挂在顶层文档里，
                // 顶层必须去找一下，否则弹窗没人点（这就是"确认提交点不了"）
                case 'confirm-submit':
                    log.info('子帧点了提交，本帧查找确认弹窗…');
                    QuizModule._confirmSubmitDialog(null).catch(() => { });
                    break;
                // 子页面报告诊断信息（抓不到题时用）
                case 'diagnose':
                    UI.showDiagnosis(payload);
                    break;
                // 子帧里按了唤回热键 → 顶层切换面板
                case 'ui-toggle-panel':
                    UI.togglePanel('子帧热键');
                    break;
                // 停止指令（子帧转发或面板发出）
                case 'stop':
                    log.warn('收到停止指令');
                    Orc_stop();
                    VideoModule.stop();
                    UI.setStatus('已停止');
                    break;
            }
        },

        /** 遍历同源 iframe，返回承载正文的那个 */
        findContentFrames() {
            const out = [];
            document.querySelectorAll('iframe').forEach((f) => {
                try {
                    // 同源才能访问 contentDocument
                    const doc = f.contentDocument;
                    if (!doc) return;
                    const href = (f.contentWindow && f.contentWindow.location.href) || f.src || '';
                    if (/knowledge\/cards|ananas\/modules|doHomeWork|exam\/test/i.test(href)) {
                        out.push({ el: f, win: f.contentWindow, doc });
                    }
                } catch (e) { /* 跨域 iframe，跳过 */ }
            });
            return out;
        },
    };

    /* ======================================================================
     * 13. 启动
     * ==================================================================== */

    async function boot() {
        const inTop = Frame.isTop();
        log.info(`学习通自动化助手 v2.63.0 已加载`);
        log.info(`层级: ${inTop ? '顶层文档' : 'iframe 内'}`);
        log.info(`当前页面: ${location.href}`);

        // 恢复上次的倍速与动作节奏设置。
        // 【注意】必须在任何自动化动作之前调用 ——
        // 它会改写 CFG.human 里的节奏参数和 playbackRate。
        Speed.init();
        ApiSettings.init();
        log.info(`速度设置：倍速 ${Speed.rate}x，动作节奏「${Speed.pacingLabel}」`);
        log.info(`模型设置：${ApiSettings.modelLabel}`
            + `，思考模式「${ApiSettings.thinkingLabel}」`
            + (ApiSettings.thinkingOn
                ? `（token 预算 ${ApiSettings.effectiveMaxTokens()}）` : ''));

        // ------------------------------------------------------------------
        // 情况 A：在 iframe 内（正文 / 题目 / 视频都在这里）
        // ------------------------------------------------------------------
        if (!inTop) {
            // iframe 内不放面板（会被裁切），只干活，结果上报给顶层
            log.toPanel = (msg, level) => Frame.reportToTop('log', { msg, level });

            // ------------------------------------------------------------
            // 也绑定唤回热键。
            // 用户看视频/答题时焦点通常在这个 iframe 里，
            // 只在顶层绑的话按键收不到 —— 面板就永远叫不回来。
            // 这里只负责把指令转发给顶层实际切换。
            // ------------------------------------------------------------
            try { UI.bindHotkey(); } catch (e) { log.debug('子帧绑定热键失败:', e.message); }

            // ------------------------------------------------------------
            // 监听顶层面板的指令。
            // 顶层按钮（做测验/做视频）只能操作顶层文档，
            // 而题目在深层 iframe 里，所以顶层会广播指令下来。
            // ------------------------------------------------------------
            window.addEventListener('message', (ev) => {
                const d = ev.data;
                if (!d || d.ns !== Frame.MSG_NS) return;
                if (d.type === 'run-quiz') {
                    log.info('收到顶层指令：开始答题');
                    QuizModule.running = false;   // 允许重跑
                    // 顶层手动点「做测验」会带 force:true → 忽略"已作答"记录
                    QuizModule.run(!!(d.payload && d.payload.force)).then((ok) => {
                        const s = QuizModule.stats;
                        if (ok && s.total > 0) {
                            Frame.reportToTop('quiz-found', {
                                filled: s.filled, total: s.total, url: location.href,
                            });
                        } else {
                            Frame.reportToTop('log', {
                                msg: '本帧没有可答的题目', level: 'warn',
                            });
                        }
                    }).catch((e) => {
                        Frame.reportToTop('log', {
                            msg: '答题出错: ' + e.message, level: 'error',
                        });
                    });
                } else if (d.type === 'run-video') {
                    // 【v2.41】顶层已经接管视频队列时，子帧一律待命，
                    // 否则每个帧各播各的 → 多个视频同时播 / 来回切。
                    if (VideoModule._yieldToTop) {
                        log.info('顶层已接管视频队列，本帧待命（不自己播）');
                        return;
                    }
                    log.info('收到顶层指令：开始视频');
                    VideoModule.running = false;
                    VideoModule.run().catch(() => { });

                } else if (d.type === 'video-owned') {
                    // 顶层声明"视频由我统一排队管理" → 本帧交出播放权
                    VideoModule._yieldToTop = true;
                    try {
                        const v = VideoModule.video || VideoModule._pickOwnVideo();
                        if (v && !v.paused) {
                            v.pause();
                            log.info('顶层已接管视频队列，本帧暂停自己的播放器');
                        }
                    } catch (e) { /* 忽略 */ }
                    try { VideoModule.stop({ keepPlaying: false }); } catch (e) { /* 忽略 */ }

                } else if (d.type === 'submit-quiz') {
                    // 顶层点了「提交测验」→ 本帧如果有提交按钮就执行。
                    // 题目和提交按钮通常在 iframe 里，所以要传到每一帧。
                    log.info('收到顶层指令：提交当前测验');
                    QuizModule.submitCurrent().catch((e) => {
                        Frame.reportToTop('log', {
                            msg: '提交出错: ' + e.message, level: 'error',
                        });
                    });

                } else if (d.type === 'confirm-submit') {
                    // 别的帧点了提交 → 确认弹窗可能飘到本帧，这里也查一遍
                    QuizModule._confirmSubmitDialog(null).catch(() => { });

                } else if (d.type === 'autosubmit') {
                    // 【v2.45】顶层点了「自动提交」开关 → 各帧同步（答题在子帧里）
                    const on = !!(d.payload && d.payload.on);
                    CFG.behavior.autoSubmit = on;
                    log.info(`自动提交已${on ? '开启' : '关闭'}（来自面板）`);

                } else if (d.type === 'accuracy') {
                    // 【v2.49】高正确率模式开关同步到子帧（答题常在子帧里）
                    const on = !!(d.payload && d.payload.on);
                    CFG.behavior.highAccuracy = on;
                    log.info(`高正确率模式已${on ? '开启' : '关闭'}（来自面板）`);

                } else if (d.type === 'eval-page') {
                    // 【v2.60】顶层在 _waitForDelegated 里等子帧没动静时发来的"喊一声"。
                    // 典型场景：页面加载时子帧的 autoDetectOnce 已经跑过一次
                    //（当时用户还没点全自动），之后点全自动 → 顶层 'delegated'
                    // 干等 10 分钟 → 结果页永远不翻页。
                    (async () => {
                        try {
                            const done = await Orchestrator.handleCurrentPage();
                            if (done === 'result') {
                                log.info('子帧：当前是已交卷的结果页 —— 请顶层翻到下一节');
                                Frame.reportToTop('request-next', { from: 'eval-page' });
                            } else if (done === 'quiz') {
                                await Orchestrator.afterQuizDone();
                            } else if (done === 'video') {
                                log.info('子帧：开始播放视频');
                            }
                        } catch (e) {
                            log.debug('eval-page 出错:', e && e.message);
                        }
                    })();

                } else if (d.type === 'stop') {
                    // 【关键】停止指令必须传到 iframe ——
                    // 真正在播视频、在答题的模块都在这里
                    log.warn('收到停止指令，中断本帧所有自动化');
                    Orc_stop();
                    VideoModule.stop();
                }
            });

            await sleep(2500);

            if (!CFG.behavior.enabled) {
                log.info('自动化总开关已关闭');
                return;
            }

            // ------------------------------------------------------------
            // 包装帧判断（避免用误导性警告淹没面板）
            //
            // 实测学习通的嵌套结构（3 层）：
            //   top(studentstudy)
            //     └ knowledge/cards        ← 只有批注工具栏
            //         └ ananas/modules/work ← 只有外壳
            //             └ #frame_content → doHomeWorkNew  ← ★ 题目在这里
            //
            // 【重要】判断顺序必须是「先看本帧有没有活干」。
            //
            // 踩过的坑：早期版本只要「本帧内部还有同源 iframe」就整帧跳过，
            // 结果【带视频的帧也被跳过了】—— 因为播放器所在的帧内部
            // 往往还嵌着别的 iframe（例如弹题帧），
            // 于是表现为「找不到播放器元素」。
            //
            // 正确逻辑：
            //   有活干（找到播放器 / 是答题页）→ 照常处理
            //   没活干 且 内部还有 iframe      → 安静跳过（是包装帧）
            //   没活干 且 内部没有 iframe      → 报告诊断（内容帧但没认出内容）
            // ------------------------------------------------------------
            const hasInnerSameOriginFrame = (() => {
                try {
                    return Array.from(document.querySelectorAll('iframe')).some(f => {
                        try { return !!f.contentDocument; } catch (e) { return false; }
                    });
                } catch (e) { return false; }
            })();

            // 本帧有没有活干？（注意：findVideo 会递归查同源 iframe，
            // 所以这里能覆盖「播放器在更深一层」的情况）
            let workVideo = null;
            try { workVideo = VideoModule.findVideo(); } catch (e) { workVideo = null; }

            const workQuizByUrl = CFG.behavior.autoQuiz
                && /ananas\/modules\/work|work\/doHomeWorkNew|work\/doHomeWork|exam\/test|mooc2-ans\/work/i
                    .test(location.href);

            let workQuizDom = false;
            try {
                workQuizDom = CFG.behavior.autoQuiz
                    && pickAll(CFG.selectors.quiz.questionItem).length > 0;
            } catch (e) { workQuizDom = false; }

            const hasWork = (!!workVideo && CFG.behavior.autoVideo)
                || workQuizByUrl || workQuizDom;

            if (!hasWork && hasInnerSameOriginFrame) {
                log.debug('本帧没有可处理的活，且内部还有 iframe → 视为包装帧，跳过');
                return;
            }

            try {
                const done = await Orchestrator.handleCurrentPage();

                if (done === 'video') {
                    // 视频帧：播完后 VideoModule._finishAndNext() 会
                    // 自己发 request-next 请顶层翻页，这里不需要额外动作。
                    log.info('视频已开始在子帧内播放，播完后会请求顶层翻页');

                } else if (done === 'quiz') {
                    await Orchestrator.afterQuizDone();

                } else if (done) {
                    const s = QuizModule.stats;
                    Frame.reportToTop(s.total > 0 ? 'quiz-found' : 'quiz-done', {
                        filled: s.filled,
                        total: s.total,
                        url: location.href,
                    });
                } else {
                    // 没干成事 → 把现场信息发给顶层，方便排查
                    let diag = QuizModule._lastDiagnosis;
                    if (!diag) {
                        const sel = CFG.selectors.quiz;
                        const itemSel = Array.isArray(sel.questionItem)
                            ? sel.questionItem : [sel.questionItem];
                        let hits = 0;
                        let hitSel = '';
                        for (const s of itemSel) {
                            try {
                                const n = document.querySelectorAll(s).length;
                                if (n > hits) { hits = n; hitSel = s; }
                            } catch (e) { /* 忽略无效选择器 */ }
                        }
                        let heuristic = 0;
                        try {
                            heuristic = QuizParser._heuristicFindItems().length;
                        } catch (e) { /* 忽略 */ }

                        diag = {
                            level: 'iframe',
                            url: location.href,
                            itemHits: hits,
                            hitSel,
                            heuristic,
                            hint: hits > 0
                                ? `命中选择器 ${hitSel}（${hits} 个），但解析失败`
                                : (heuristic > 0
                                    ? `配置选择器未命中，启发式找到 ${heuristic} 个候选容器`
                                    : '此帧内没有题目。正文可能在别的 iframe，或需要先点开「章节测验」'),
                        };
                    }
                    Frame.reportToTop('diagnose', diag);
                    log.warn('iframe 内未识别到可处理内容。');
                }
            } catch (e) {
                log.error('iframe 内处理出错:', e);
                Frame.reportToTop('log', {
                    msg: '出错: ' + e.message, level: 'error',
                });
            }
            return;
        }

        // ------------------------------------------------------------------
        // 情况 B：在顶层文档（面板 + 翻页 + 目录）
        // ------------------------------------------------------------------
        UI.init();
        Frame.listen();

        if (!Secure.has()) {
            UI.notify('尚未设置 DeepSeek API Key，请在面板中填写', 'warn');
        }
        if (CFG.debug.dryRun) {
            UI.notify('dryRun 模式已开启：只记录不操作', 'warn');
        }

        await sleep(2000);

        // 顶层自身也可能就是内容页（例如独立打开的测验页）
        try {
            const acted = await Orchestrator.autoDetectOnce();
            if (!acted) {
                const frames = Frame.findContentFrames();
                if (frames.length) {
                    UI.notify(`正文在 ${frames.length} 个 iframe 内，已由子页面处理`, 'info');
                } else {
                    UI.notify('当前页面未识别到可自动化内容（可能需要在课程目录中打开一节）', 'info');
                }
            }
        } catch (e) {
            log.error('自动检测流程出错:', e);
            UI.notify('出错: ' + e.message, 'error');
        }

        // 【v2.45.2】上次全自动还开着 → 刷新/翻页后自动恢复。
        // 学习通翻下一节常常是整页刷新，内存里的开关会丢；
        // 不恢复的话，睡觉时播完一节就停在那了。
        try {
            if (Store.get('autoOn', false)) {
                log.info('检测到上次「全自动」没关 —— 自动恢复运行');
                UI._setAutoToggle(true);
                Orchestrator.runAuto().catch((e) => {
                    log.error('恢复全自动出错:', e && e.message);
                }).finally(() => {
                    // 【v2.46】保持常开：不自动关按钮、不清持久化开关
                    log.info('恢复的全自动循环结束（开关保持，点「停止」可关闭）');
                });
            }
        } catch (e) { /* 忽略 */ }
    }

    // 暴露到全局便于控制台调试
    window.__CX__ = {
        CFG, Secure, DeepSeek, Humanizer, QuizParser,
        AnswerFiller, QuizModule, VideoModule, Navigator, UI, Orchestrator, Frame,
        Speed, Store, ApiSettings, TaskPoint,
        Abort, Orc_stop, Orc_reset, Orc_isAborted,
        stop: () => { Orc_stop(); VideoModule.stop(); },
        config: () => CFG,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
