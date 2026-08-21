# Ice-paper-wake

让一张静止图片在快速指针经过时像柔性纸面一样被掀起、卷曲，并留下逐渐消散的 Dither 尾迹。

![Ice-paper-wake 金属材质效果](./assets/preview/ice-paper-wake-chrome.jpg)

Ice-paper-wake 是一个面向 Codex 的 Three.js / WebGL Skill，同时附带可直接移植到 React 或 Next.js 项目中的组件和 Shader starter。它不是在图片上叠一层模糊滤镜：指针轨迹会进入顶点着色器，真实改变细分网格和图片外轮廓；有序抖动只负责强化被掀起区域的碎化尾迹。

## 效果特点

- 图片静止时保持原始、平整、清晰。
- 快速移动指针会连续绘制轨迹，不会出现断裂的圆点。
- 网格沿轨迹局部隆起、卷曲和拖拽，折痕抵达边缘时会改变真实轮廓。
- 折痕前方产生高光，后方形成遮蔽阴影，方向会随指针运动反转。
- 尾迹包含方向性模糊、Bayer Dither、色阶量化和可选像素脱落。
- 停止移动后，轨迹衰减到明确阈值，图片完整恢复。
- 组件卸载时会释放事件监听、纹理、Render Target、Geometry 和 Material。

## 安装 Skill

最简单的方式是直接告诉 Codex：

```text
请从 https://github.com/MegD1/Ice-paper-wake 安装这个 Skill。
```

也可以手动安装：

```bash
git clone https://github.com/MegD1/Ice-paper-wake.git /tmp/ice-paper-wake
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R /tmp/ice-paper-wake "${CODEX_HOME:-$HOME/.codex}/skills/ice-paper-wake"
```

重新启动 Codex 后即可通过 `$ice-paper-wake` 显式调用；符合描述的 WebGL 纸面交互任务也可以自动触发。

## 使用示例

上传一张图片后，可以这样描述：

```text
用 $ice-paper-wake 把这张图做成指针快速划过时会被掀起、卷曲并留下碎化尾迹的效果。静止时保持原图，图片不要铺满全屏。
```

Skill 会优先保留宿主项目的框架、布局、图片比例和交互方式，只移植需要的 GPU 渲染管线。

## 在 React / Next.js 中使用 starter

将 `assets/ice-paper-wake-starter/` 中的 `components/` 和 `gl/` 复制到项目根目录，并安装 Three.js：

```bash
npm install three
```

然后传入公开可访问的图片路径：

```jsx
import IcePaperWake from "@/components/IcePaperWake";

export default function Demo() {
  return <IcePaperWake imageUrl="/artwork.jpg" />;
}
```

`IcePaperWake` 只负责一个自适应画布，页面背景、尺寸、标题和切换按钮仍由宿主界面决定。

## 工作原理

每帧大致经过以下流程：

```text
指针线段
   ↓
半浮点 Trail Ping-Pong Buffer（强度 + 有符号速度）
   ├─→ 顶点着色器：抬升、卷曲、拖拽、轮廓变化
   └─→ 合成着色器：方向模糊、Bayer Dither、量化、脱落
                         ↓
                      屏幕输出
```

核心参数集中在 `assets/ice-paper-wake-starter/gl/standalone.js`：

- 物理形变：`trailRadius`、`meshLift`、`meshCurl`、`meshDrag`、`paperSlope`
- 表面光照：`paperHighlight`、`paperShadow`
- 尾迹碎化：`trailBlur`、`trailWarp`、`trailAmount`、`trailScale`、`trailLevels`
- 恢复速度：`trailDecay`、`trailIdleDelay`、`trailIdleDecay`、`trailCutoff`

当需求是“更像掀起纸面”时，应先增加轨迹范围和网格卷曲，而不是简单放大 Blur 或 Dither。

## 测试素材

这张高反差金属网格用于检验 Ice-paper-wake 能否在复杂反射纹理上仍然产生可辨认的几何隆起，而不是只制造二次模糊。

![Ice-paper-wake 金属网格测试素材](./assets/demo/chrome-source.jpg)

## 目录结构

```text
ice-paper-wake/
├── SKILL.md
├── agents/openai.yaml
├── assets/
│   ├── ice-paper-wake-starter/
│   ├── preview/
│   └── demo/
├── references/
└── scripts/check-uniform-wiring.mjs
```

## 验证

修改 Shader uniform 后运行：

```bash
node scripts/check-uniform-wiring.mjs \
  --shader assets/ice-paper-wake-starter/gl/shaders/standalone.js \
  --provider assets/ice-paper-wake-starter/gl/standalone.js
```

文本检查不能替代浏览器验证。发布前还应在真实 WebGL 页面中检查静止、快速划过、边缘变形、空闲恢复、尺寸变化和控制台日志。

## 授权

Ice-paper-wake 代码以 MIT License 发布。

README 中的测试图片与效果截图是演示素材，不自动获得与代码相同的 MIT 授权；转载前请确认图片权利。
