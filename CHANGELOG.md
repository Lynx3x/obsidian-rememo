# Changelog

## 1.0.5 — 2026-12-14

### 中文版

#### 开发者的话

距离上一次更新好像有 3 个月了，这期间其实也没干什么，单纯就是拖延而已。关于想添加的新功能，其实在上次更新的时候就已经想好方向了。裸辞之后，大部分时候还是在重新感受生活，趁着有自己的时间了，多玩一玩，多学一学自己想学的事物。

AI 成熟之后，现在的插件开发，含人量太低了。至少对于我来说，99%的开发工作都是由 AI 完成的，我在其中仅仅是担任了产品经理的职责，不停的提需求和验收需求而已。所以我想要在开发日志中加上这么一个模块，能够跟我的插件的使用者以异步的方式交流感受，让这个插件本身不至于那么人机味。

说回这次更新的内容吧，加了一个 AI 推荐标签的功能。目前完全是按照自己的需求和使用场景进行开发的，所以仅支持本地模型去跑。Copilot 插件有一个检索关联笔记的功能，以此为灵感，我做了个推荐关联标签的功能。能够根据你过往的 memo 的标签情况，去尝试给类似的 memo 内容做推荐。当然，肯定也有很多用户并不常用标签功能，原有的数据并不足以支撑推荐标签功能，所以还加了一个 chat 模型推荐标签的功能，但也只是支持本地小模型就是了。设置里姑且是支持了去配置一些个性化的规则 prompt，因为每个人的标签体系应该是会差异比较大的，我也不想做一些“好为人师”的行为，强行把我个人的标签用法按着头让你们用，所以还是选择在插件中，不做任何标签用法推荐。

除此之外，优化了下高级搜索功能。新增了些条件，支持自定义快捷筛选，也能够使用这个高级搜索去做随机抽取卡片，个人感觉是能够满足大部分的需求的（稍微需要一点学习和研究成本，但基本都是大白话，应该看一看就可以明白怎么使用了）。

加了点音效在随机访问和切换任务状态相关的部分，感觉更有趣了一点。也没有说要把这个插件做得像游戏一样，现在这种程度我觉得就足够了。

之前在使用过程中，输入样式和评论样式都稍微有些 bug，修复了下。然后还是会小概率出现发送 memo 但是丢失的情况，也是尝试修复了下，加了个检测，应该是不会有问题了。实在没发出去，现在输入框也是能够 `Ctrl + Z` 撤回回来的。

之前点击天数的话，是会有个时间轴展示当天 memo 的功能的，我感觉是以前插件从其他地方借鉴来的功能，我个人不使用并且也觉得不好用，所以就主观地将其移除了。

想说的暂时就这么多了。说实话，我在没更新的这几个月，断断续续也能看到不少其他人，因为各种各样的原因，开发了自己的类 Memo 插件。我觉得我这个插件主要的特性，就是能够兼容旧 Memos 插件的数据。到目前为止我也还没做什么宣传，但好像市场上，我这个插件也能够有 2k 的下载量，我觉得挺神奇的。

后续感觉就没有什么想要添加的新功能了，有 BUG 就修 BUG，如果不顺畅了可能会考虑优化，但其他再多的，暂时就想不到了。插件的本意还是多注重于记录本身，让人可以无痛的、畅快的记录自己的碎片想法，所思所想。

噢，还有移动端的兼容，这个我再看一看吧。因为一直是电脑开发，没搞明白电脑端要怎么调试手机版本的插件。先欠着先吧。山水有相逢！

#### 新增

- **AI 标签建议（可选，全本地运行）**
  - 写 memo 停顿时，用本机 embedding 模型从相似的旧 memo 里找出合适的标签，点一下即可插入；首次使用会在后台建立索引，之后只补新增/修改的 memo。
  - 支持导入 Copilot 插件已建好的笔记语义索引（实验性）：普通笔记的标签也能参与建议；只读，不会修改 Copilot 的文件。
  - 工具栏新增星形按钮：可用本地 chat 模型按你写的自然语言规则建议标签；系统指令、标签规则、是否允许新标签都可自行调整；建议按「已有 / 规则 / 新标签候选」分组显示，新标签点击才插入。
  - 只请求你配置的本地地址（Ollama / OpenAI 兼容接口），没有云调用，也没有遥测。
- **筛选与随机访问**
  - 筛选条件改为保存在插件目录的 `filters.json`，旧版 `query.md` / `query.json` 会自动迁移。
  - 新增快捷筛选面板与日期条件；筛选可设为「随机访问」方式（侧栏和快捷筛选都有入口）。
  - 随机访问浮窗：在筛选范围内抽卡、洗牌/真随机、固定顶部自适应高度、换卡过渡，并配骰子音效。
  - 新增任务勾选/取消、列表/任务切换音效，可分别开关和调音量。
- **Memo 详情与删除保护**
  - 详情浮窗改为一张连续的纸：链接与评论分区，正文统一 Markdown 渲染，支持双链点击跳转；跳转或离开 Memos 视图时自动关闭。
  - 有评论的 memo 删除前会提示后果，可一并处理关联评论；删除按钮倒计时解锁。
  - 列表卡片删除也接入同一个确认弹窗。

#### 改进

- **侧栏响应式**：按视图宽度在固定侧栏与抽屉间切换；抽屉支持遮罩、点外和 Esc 关闭；汉堡钮改为 36×36 独立热区；窄屏样式统一跟随移动视图。
- **编辑体验**：发送后撤销历史归零，不会 Ctrl+Z 把已发送内容捞回来；粘贴独立成一步撤销；长词折行；粘贴后占位与发送按钮状态同步；恢复实时预览与折行。
- **新建日记写入保护**：新建日记写入后再核对一次，避免被 Templater 等初始化模板的竞态覆盖丢 memo。
- **渲染**：长链接/长词按字符折行，不再把卡片撑出横向滚动；引用与评论预览去掉固定字数上限，按容器宽度省略；图片增加加载骨架与失败占位。
- **旧 memo 提示**：不再一闪而过，检测完成后从首张卡上方淡入。
- 筛选相关的日历/热力图/选择器交互一并修复收口。

#### 变更

- 移除每日时间轴（DAY 统计入口与弹窗），相关文案统一为「筛选 / FILTERS」。
- 补齐 AI 功能的英文、简体中文、法文、葡萄牙文（含巴西葡语）文案。

#### 修复

- 修复新建日记初始化竞态导致 memo 丢失。
- 修复编辑器撤回/粘贴语义、长词折行、占位与发送状态不同步。
- 修复长链接导致卡片/弹窗横向滚动。
- 修复旧 memo 提示闪断与全量读取失败。

---

### English

#### A note from the developer

It's been about three months since the last update. I didn't really do much in between — I just procrastinated. As for the new features I wanted to add, I'd actually already figured out the direction during the last update. After quitting my job without a backup plan, I've mostly been rediscovering life — now that I have time of my own, I want to play more and learn the things I've been meaning to learn.

Now that AI has matured, plugin development these days has far too little human in it. At least for me, 99% of the work is done by AI; all I really do is act as the product manager — keep making requests and signing off on them. So I wanted to add a section like this to the changelog: a way to trade thoughts asynchronously with the people who use my plugin, so the plugin itself feels a little less machine-made.

Back to this update. I added AI tag suggestions. It's built entirely around my own needs and use cases, so it only supports local models for now. The Copilot plugin has a feature that searches for related notes; that inspired me to make a related-tags suggestion feature. It looks at how you've tagged past memos and tries to suggest tags for similar new content. Of course, plenty of users don't use tags much, and their existing data isn't enough to power suggestions. So I also added chat-model-based tag suggestions — though again, only local small models are supported for now. Settings let you configure your own rule prompt, since everyone's tagging system is probably quite different. I didn't want to be preachy and force my own tagging habits on you, so the plugin deliberately doesn't prescribe any tag usage.

Besides that, I improved the advanced search. There are new conditions, custom quick filters, and you can use the advanced search to draw random cards. I think it covers most needs — there's a bit of a learning curve, but it's all plain language, so a quick look should be enough.

I added some sound effects to random access and switching task states; it makes things a little more fun. I'm not trying to make the plugin feel like a game — this amount is enough for me.

There were some minor bugs in the editor and comment styles; those are fixed. Also, occasionally a sent memo could get lost. I attempted a fix with an extra check, and it should be gone now. If it really doesn't send, `Ctrl + Z` in the editor now brings your text back.

Clicking on a day used to show a timeline of that day's memos. I think it was a feature borrowed from elsewhere; I neither use it nor find it useful, so I removed it — a subjective call.

That's about all I wanted to say for now. Honestly, during these months without updates, I've seen quite a few other people build their own memo-like plugins for all sorts of reasons. I think the main thing that sets mine apart is compatibility with data from the old Memos plugin. I haven't done any promotion yet, but apparently the plugin has reached around 2k downloads in the marketplace — which feels pretty amazing to me.

Going forward I don't really have more new features in mind. Fix bugs when they show up, maybe optimize if something feels sluggish — but beyond that, I can't think of anything for now. The point of the plugin is still to focus on recording itself: letting you capture your fleeting thoughts and ideas painlessly and freely.

Oh, and mobile compatibility — I'll take another look at that. I've been developing on desktop and haven't figured out how to debug the mobile version from a computer yet, so I owe you that one for now. Until our paths cross again!

#### New

- **AI tag suggestions (optional, fully local)**
  - Pause while writing a memo and a local embedding model suggests tags from similar existing memos; click one to insert it. The first run builds a vector index in the background, then only new or changed memos are updated.
  - Optionally import the note index already built by the Copilot plugin (experimental) so regular notes' tags can be suggested too. Read-only; Copilot's files are never modified.
  - New sparkle button in the editor toolbar: ask a local chat model to apply your natural-language tag rules. The system prompt, rules, and whether new tags are allowed are configurable. Suggestions are grouped into existing tags, rule suggestions, and new tag candidates; new tags are inserted only when clicked.
  - Requests go only to the local endpoint you configure (Ollama / OpenAI-compatible). No cloud calls, no telemetry.
- **Filters and random access**
  - Filters are now stored in `filters.json` in the plugin folder; old `query.md` / `query.json` files migrate automatically.
  - New quick-filter panel and date conditions; a filter can open in "random access" mode (from the sidebar and quick filter).
  - The random-access popup draws from the filtered range, supports shuffle/true random, a fixed top, and card-swap transitions, with a dice sound.
  - New sounds for ticking tasks and switching list/task mode, each with its own toggle and volume.
- **Memo details and delete protection**
  - The detail popup is now a continuous sheet: links and comments in separate sections, body rendered as Markdown, clickable wiki links; closes when navigating away or leaving Memos.
  - Deleting a memo with comments warns about the consequences and can handle linked comments; the delete button unlocks after a countdown.
  - List-card deletion uses the same confirmation dialog.

#### Improvements

- **Responsive sidebar**: switches between a fixed sidebar and a drawer based on width; the drawer has an overlay and closes on outside click/Esc; the hamburger is a 36×36 hit area; narrow-screen styles follow the mobile view.
- **Editor**: undo history resets after sending; paste is its own undo step; long words wrap; placeholder and send-button state stay in sync after paste; live preview and native wrapping restored.
- **New daily note safety**: after creating a daily note, Rememo re-checks the memo and repairs it if a Templater-style initialization overwrites the file.
- **Rendering**: long links and words wrap by character instead of causing horizontal scrolling; reference and comment previews drop fixed character limits and truncate by container width; images get a loading skeleton and a failure placeholder.
- **Legacy memo hint**: no longer flashes; it fades in above the first card after detection.
- Calendar/heatmap/selector interactions around filters were cleaned up.

#### Changes

- Removed the daily timeline (DAY stats entry and popup); wording unified to "Filter / FILTERS".
- Added English, Simplified Chinese, French, Portuguese and Brazilian Portuguese strings for the AI features.

#### Fixes

- Fixed lost memos caused by the new-daily-note initialization race.
- Fixed editor undo/paste semantics, long-word wrapping, and placeholder/send-state sync.
- Fixed horizontal scrolling caused by long links.
- Fixed the flashing legacy-memo hint and full-read failure.
