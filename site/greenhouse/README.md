# 群星纪元 · 文明策略 V2

原入口 /greenhouse/ 已彻底重构为原创 4X 回合制。旧塔防保留于 tower-defense-archive.html，不再作为主菜单游戏。

247 格六边地图、六种地形、四文明、六种单位、八科技、三城区、邻接加成、城市人口、生产、地块改良、战争、迷雾探索、自动存档、科技/征服/100轮积分胜利。单人对三AI或同屏两人对两AI。初始和平，AI第20轮起可能宣战。没有跨设备网络联机、完整外交交易、海军或多时代美术。

测试：node --test tests/atlas-engine.test.cjs。实际回读源码后在 V8 模拟 DOM 中验证11项规则：地图、迷雾、移动、双人轮换、轮次、科技、城区候选/选址/完工、宣战、胜利。固定种子 241 的测试第29轮结算、18座城市。不是 Chromium 试玩，未检查真实画面、移动端或 Pages 发布，不能宣称视觉验收。

参考：2K 官方 Civilization VI 游戏介绍 https://newsroom.2k.com/games/sid-meiers-civilization-vi （玩法方向，不复制原作美术与代码）。
