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

## V10 · 联盟议会 / 约一小时战役
- 标准模式 40 轮、双人每人每轮 45 秒（自由战役可关闭计时），理论玩家时间上限约60分钟，不含电脑结算和网络等待。完成40轮后积分胜负；可能提前结束。尚未测得真实人类平均时长。
- 30位跨地域历史英杰，R/SR/SSR基础概率60/30/10%，第10抽SSR保底，初始3券、每4轮获券，重复转碎片、1–5星升级；只消耗局内资源，无付费。六维统帅/武力/智谋/政治/经济/文化实际影响战力和城市收益，委任每轮一次，技能冷却5轮。卡面当前是职业徽章和雷达图，非真实人物肖像。
- 双方可在非行动回合提出、接受、撤回、拒绝金币/科研/文化/闲置英雄交换；托管资产、3轮到期返还、原子结算、防重复确认。联合科研、建设、救援须双方签署。战术消息、快捷指令、共享地图定位。每5轮肉鸽三选一。战略移动与建造仍然回合制。
- 本地 Chromium 932×430触控、320×568窄屏实测。18项常规检查全部通过；40轮结束（内部轮数41），电脑联军获胜，12座城市、60单位、26次玩家招募、18次事件选择、2次新城建设、最大规则回合24ms（不含绘制）。15项额外规则/协议检查通过：模拟可靠有序通道的两独立浏览器全量同步、回合外签约、消息、队友抽卡、回合同步、保底、英雄托管交换、委任收益、禁止重复委任、技能、冷却、升级、到期。JS错误0。实际 WebRTC 交换码成功，ICE状态new，数据通道未打开；本地HTTP导航被管理员策略阻止。不能宣称公网联机通过。未测试真实设备性能、真实60分钟人工战役、线上部署。
- V10页面 Git blob SHA 0236428c58a50d2fde4a6af19aa33c5cad460954。参考 Civilization VI great people https://www.civilopedia.net/en-US/gathering-storm/concepts/greatpeople_3/ 与 MDN reliable ordered data channels https://developer.mozilla.org/en-US/docs/Games/Techniques/WebRTC_data_channels 。
