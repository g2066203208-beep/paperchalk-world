# quad-retopology 接入规范 · 2026-12-13
来源：https://github.com/YILING0013/quad-retopology，main 分支；MIT。已阅读 README.md 与 SKILL.md，核对目录及脚本入口；尚未在本项目 Blender 环境安装、运行自检或实际重拓扑。上游实验分支 feature/anatomical-edge-flow 据作者说明稳定性不一，默认不用。保留上游许可和版权声明；不把外部技能当作已验证的自有算法。
## 安装（在 Codex 所在机器执行）
macOS/Linux: `git clone https://github.com/YILING0013/quad-retopology.git ~/.codex/skills/quad-retopology`
Windows PowerShell: `git clone https://github.com/YILING0013/quad-retopology.git "$env:USERPROFILE\.codex\skills\quad-retopology"`
若设置 CODEX_HOME，以其 skills 子目录为准；已安装时检查现有版本，不重复覆盖。确认 SKILL.md 存在，记录 git rev-parse HEAD；新开 Codex 会话后显式调用 $quad-retopology。README 声明测试环境为 Blender 5.2.4 LTS（上游自述，非本项目验证）；先检查实际 Blender 版本、Python/numpy、运行 python scripts/selftest.py 和 Blender 后台 smoketest；不凭安装成功宣布通过。
## 与 Esukevi 像素低模工作流结合
本技能只对已有成型网格重新铺四边面，不能由 GIF 或原画直接生成形体。先用原作真实可见帧完成轮廓及体块，冻结经认可的目标模型，复制为 RETOPO；V46/V48 等原资产不覆盖。源模型并非 Esukevi 作者真实网格；不要把参考外观误作已有布线参考。保持原角色的低面数、像素材质、头身比例、剪影及硬折面，不盲目细分或为了全四边面无限加线。脸部、肩带、肋弓、骨盆、肘膝、腕踝分别读上游 references/ 对应章节；不预设作者使用了固定环数。先画主环、开放弧和接口边数方案，记录实际尺寸及局部三角面预算，再逐区实施，优先处理已知变形缺陷。硬表面道具不照搬人体肌肉环线，静止物体优先保持剪影及合理面数。
## 实施及验收
1. 冻结目标形体、材质与UV基线；按需保留手足、配件接口、已有拓扑。每次重建另存工作副本。用 LOOP_*、ARC_*、RG_*、TZ_*、FEATURE_*、LOCK 标注；规划极点、边数奇偶及关节展开方向。
2. 先只处理一处（推荐肩带及上臂过渡）；逐区检查主环是否可续选、极点是否远离主要弯折、界面点序、对称、肩/肘抬臂变形。连接错先重接，不用平滑掩盖。用 retopo_loops.py 验环、retopo_metrics.py 按区域度量、retopo_views.py 输出裸线框/热图/必要细分诊断；retopo_optimize.py 仅在主线正确后局部切向滑点。quad_patch.py 用于受控面片重建。
3. 低模成品看不细分的实际游戏渲染；细分图仅诊断曲面。源控制网格和导出三角化分别统计，不以四边面比例代替真实拓扑、轮廓及关节质量。
4. 本项目附加验收：静态和动画逐帧非邻接三角相交、重复面、非流形、UV与纹理稳定性、权重、体积与关节变形、部件穿插；肩肘髋膝腕踝的极限姿势、关键帧间加密检测及游戏实际渲染。上游追环及度量不是全姿态无穿模证明。对照真实参考和冻结目标，输出同角度白模、材质、裸线框、GIF、定量记录及回归报告；只有实际运行和检查过的项目可标通过。
## 直接给 Codex 的入口
“安装并显式调用 $quad-retopology。先读 ESUKEVI_PIXEL_CODEX_TASK.md、QUAD_RETOPOLOGY_INTEGRATION.md 与技能的 SKILL.md。先评审已成型人物的肩部/上臂过渡，明确主环、开放弧、极点、边数和原始剪影；不要从零改人物，不覆盖冻结素体。选一处独立重拓扑，输出裸线框、静态与动作同角度对比和真实几何检查。通过视觉验收后再推进其他区域。”
