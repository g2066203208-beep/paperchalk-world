# 牛仔小人 · 极简白模 V1

这是独立静态白模候选，不覆盖游戏角色。源程序和查阅资料见 `projects/cowgirl-white-v01/`。

真实几何：453 源顶点 / 443 四边面 / 886 导出三角形。角色使用统一白材质；无贴图、UV、顶点色、五官、服饰纹饰、细分或自动减面。完整头/颈/躯干/四肢为单个闭合连通网格；帽、发型总体积、左右发尾可独立编辑。

- [旋转和线框检查](index.html)：真实三角形深度缓冲渲染，支持手机触控，不使用 GIF。
- [原生 Blender 工程](cowgirl_white.blend)
- [GLB](cowgirl_white.glb)
- [四边面 OBJ](cowgirl_white.obj) / [白色 MTL](cowgirl_white.mtl)
- [三维网格](mesh.json) / [几何审计](audit.json)
- [Blender 三分之四视角](blender_three_quarter.png)、[正面](blender_front.png)、[侧面](blender_side.png)、[背面](blender_back.png)、[线框](blender_wire.png)、[纯主体](blender_body.png)

## 实际验收
GitHub Actions run **51812275563**，job **160179831899**：真实原生 Blender 建模、六张 CPU Cycles 渲染、BLEND/GLB/OBJ 检查和产物归档全部成功。输入提交 `d047a50965bdeb5c92e46b5def43cef0923bce11`。

逐模块边界边 0、非流形边 0、一个连通分量、无零面积三角形、正体积、左右顶点镜像误差 0。各模块装配根部并非布尔并集；不宣称已经完成所有自交/穿插/变形验证。

原生工程内有独立摄影棚地面、灯光和相机，不属于角色模型。OBJ/GLB 只含五个角色模块。

本地桌面和 390×844 模拟触屏通过视角、线框和纯主体控制测试；渲染使用 CPU 三角形光栅器。本页对应发布仍须以 Pages 完成后的实际 HTTP 结果为准。没有骨架、蒙皮和动画；不是最终游戏资产。
