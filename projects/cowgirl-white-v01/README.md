# 牛仔小人 · 极简低多边形白模 V1

## 任务与边界
依据用户在 2026-12-25 提供的 16 格牛仔小人参考图建模。只做低多边形大轮廓：宽沿牛仔帽、大头、头发总体积、短躯干、T 姿态短四肢和靴子。无五官、手指、流苏、扣子、枪套、刺绣、纹饰；无贴图、UV、顶点色。不是 AI 概念图、不是 Sprite Stacking 或图像伪挤出。图中的各角度存在比例差异，正/侧/背为主，倾斜角度只辅助理解体积；不能称为摄影测量精确重建。

独立候选，不覆盖已有猎人原画、像素游戏人物、动画或原低模工程。

## 几何

- 453 个源顶点，443 个四边面；导出渲染三角化后 886 个三角形。
- `Body_Continuous`：261 顶点，259 四边面，518 三角形。头、颈、躯干、双臂、骨盆、腿和靴子通过共享顶点相连，为一个闭合连通网格，不是互相插入的独立圆柱。
- 独立帽子、头发总体积、左右发尾，共五个可编辑网格对象。帽檐有厚度，帽冠有内腔。
- 所有角色网格使用同一个中性白色材质与平面着色；形体亮暗来自几何与灯光。不使用细分或 Decimate 自动减面。
- 坐标：OBJ / JSON 为 Z 向上、-Y 向前；GLB 转为 Y 向上。

`build_mesh.py` 明确构造轮廓环和面连接，使用 Python 标准库。`audit.json` 为真实运行得到的检查结果：逐模块边界边 0、非流形边 0、一个连通分量、正体积、无零面积三角形，双侧镜像顶点误差 0。闭合性不等于已经通过动画变形验收；尚无骨架、蒙皮或游戏动作。附件连接根部允许为装配关系，不声明整套五物件是单一布尔实体或已完成全局交叉检测。

## 复现

```sh
python3 projects/cowgirl-white-v01/build_mesh.py
blender -b --factory-startup --python-exit-code 1 --python projects/cowgirl-white-v01/blender_scene.py
```

输出原生 `cowgirl_white.blend`、保留四边面的 `cowgirl_white.obj` / `.mtl`、游戏导入用 `cowgirl_white.glb`、明确网格 `mesh.json`、检查 `audit.json`，以及六张真正从 Blender 几何渲染的 PNG。原生工程包含单独的摄影棚地面、相机和灯光；角色只在 `MODEL - editable white quad meshes` 集合中。这些摄影棚物件不在 OBJ/GLB 角色导出中。

Ubuntu Blender 4.0.2 缺少 OpenImageDenoiser，第一次 CI 已真实失败；后续脚本禁用降噪，使用 48 次 CPU 采样。以对应 Actions 实际结果为准，不能把提交或排队当作渲染成功。

审查页：`site/card-battle/lowpoly-studio/cowgirl-white-v01/`。网页软件光栅器读取真实三维顶点与面，通过深度缓冲绘制，可拖动旋转、缩放、查看正侧背、纯主体与原四边面线框，不依赖 GIF 或外部服务。页面本身不是模型文件。

## 查阅资料与实际采用内容

1. Blender 官方 Mirror Modifier：镜像与合并中心边界的工作原则。本次源程序直接建立对称坐标与共享接口，并验证镜像误差；不谎称保留了未应用 Mirror 修改器。
   https://docs.blender.org/manual/en/4.5/modeling/modifiers/generate/mirror.html
2. Blender 官方 Shade Flat / Smooth：平面法线保留折面，而平滑着色不改变真实轮廓。本次全部角色面使用平面着色。
   https://docs.blender.org/manual/en/4.0/scene_layout/object/editing/shading.html
3. YILING0013 / quad-retopology：读取项目作者 README 的布线规划、区域检查、线框验收原则。该工具明确要求已有成型表面，不负责从零造型；本次没有假称用其从参考图自动生成角色，也未宣称已运行其全部自检脚本。
   https://github.com/YILING0013/quad-retopology
4. Khronos glTF 官方 Meshes 教程：POSITION、NORMAL、索引三角形和材质定义。用于本次无纹理 GLB 2.0 导出。
   https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_009_Meshes.html

## 下一验收范围
先审大轮廓和头身比，不添加细节掩饰形体。当前交付是静态白模，不是绑定完毕的游戏人物。只有进一步得到用户轮廓认可后，才进入关节布线/蒙皮与动作验证。
