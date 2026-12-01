# 群星纪元 / Global Atlas V8

原 /greenhouse/ 游戏入口，897 格全球六边形地图。原创双人 PvE、同屏轮流执政，两个电脑文明对抗；可单人。旧塔防保留在 tower-defense-archive.html。

## V8
- 战斗：地形防御、筑防 +6、生命影响实际战力、经验每8点提升3战力（最多9）、近战反击，弓手不占城，敌方相邻控制区耗尽行动力，围城停止自动回血。
- 经济：项目各自保留生产进度、城市科研边际收益递减、科研成本提高、部队规模上限及维护费、电脑根据开拓/战争选择生产。
- 寻路：按地形成本的 A* 二叉堆、预计算六邻接关系；局部选格查询、视口裁剪、静态地形缓存。
- 演出：单位220ms插值、受击数字和粒子、攻击轨迹。当前可见单位与已探索地形分离。
- 联机实验版：WebRTC 邀请/应答码，主机验证语义指令，有序可靠传输，修订号、全量初始同步、增量状态同步、分包与缓冲阈值。没有 TURN 或自动匹配，公网直连尚未验收。

## 本轮测试
2026-12-01，本地 Chromium 手机触控模拟 932×430：开局、筑防、P1/P2轮换、移动动画、全球地图、战役结算，无 JavaScript pageerror。固定种子241的加速引擎回归，关闭绘制和界面刷新但保留所有规则：第56轮电脑联军胜利，11座城市、50个单位、70次人类方交战，2座人类新城，科技7/7/8/8。规则回合最大14ms，整段规则模拟680ms（不含渲染，不等于真实手机帧率）。此前可见界面长局跑到52轮、71次交战，未完成结算即达到测试进程时限。
两独立浏览器上下文真实 WebRTC 邀请/应答码交换成功，但 data channel 10秒内未打开；不能宣称双设备联网通过。320×568 城市页面/结束回合可见。持久存储、真实设备、线上 Pages、跨网络、丢包重连未验证。

参考：2K Civilization VI 游戏手册（区域控制、城市生产）；Unciv https://github.com/yairm210/Unciv （开源策略游戏架构）；Polytopia https://store.steampowered.com/app/874390/ （回合制策略）；MDN https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels 与 https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel/bufferedAmount （可靠通道和缓冲）；https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame （动画）。

## V9
新增住房、宜居、粮食短缺、忠诚生产惩罚、城市发展倾向、12项带前置科技、六种文化政策、商路、两项全球唯一奇观和八轮付费停战。全面缺口与测试见 [4X-COVERAGE.md](4X-COVERAGE.md)。
