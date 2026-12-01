# 群星纪元 · 全球双人 PvE / 手游界面 V6

入口 /greenhouse/。保留897格全球地图、两名同盟玩家与两名电脑势力、共享探索、援助、城市生产、科技、宣战和团队胜负。当前多人为同屏回合制，不是跨设备联机。

## 设计参考（2026-12-01）
- Civilization VI iPad: https://appleinsider.com/articles/18/08/22/hands-on-there-need-to-be-more-games-like-civilization-vi — 独立城市生产、项目说明、所需回合。
- Rise of Kingdoms: https://apps.apple.com/us/app/rise-of-kingdoms/id1354260888 — 地图优先、资源信息与战略缩放。
- The Battle of Polytopia: https://apps.apple.com/us/app/the-battle-of-polytopia/id1006393168 — 简洁触屏动作与清晰科技入口。
仅借鉴信息架构，未复制原作美术。

## V6实际变更
顶部资源分色与每回合收入，联盟发展任务进度，微缩地图及视野框，移动指令卡，独立结束回合，城市生产分类（部队/建筑/城区）、生产进度与回合预估，独立科研进度卡、外交势力卡及援助，城区选址取消，菜单统一配色。横屏管理页分栏，竖屏采用双列，顶部和底部固定，管理内容独立滚动。地图海岸线、海面曲线、地形颜色调整。

## QA
最终页面 blob SHA 42c458b403450617396a20e9fd5b1efdd7cb63fb。
真实 Chromium / Playwright 触摸事件模拟，844×390、390×844、320×568、932×430、768×1024。五个尺寸分别验证无页面溢出、城市生产与分类、科技选择、援助、P1/P2切换、双指缩放、菜单。每组 JS 错误 0。
第一次验收发现管理页遮挡顶部与底部，已修复独立滚动视口并重新运行上述测试。
本次未完成实体 iOS/Android、真实跨设备网络、线上部署验收、完整战役回归、美术商业品质验收。地图依然是程序化2D，未实现真实3D或完整科技树前置依赖，GIF为真实浏览器截图序列。
