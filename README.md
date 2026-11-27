# 晋阳云栖里 · 社区数字孪生大屏

山西小区楼盘大屏演示，项目、楼栋、户数和销售数据均为虚构，仅用于界面与三维交互验证。

## 已实现

- Three.js 三维小区：10 栋住宅、道路、园林、水景、停车位和周边城市剪影。
- 地图锚点：WGS84 演示坐标 `37.8706° N / 112.5489° E`。
- 楼栋交互：点击右侧楼栋列表或三维楼栋，可定位并查看楼栋去化信息。
- 监控标识：每栋楼有独立的 `CAM` 标识，点击打开监控弹窗。
- 监控弹窗：基于同一三维场景渲染模拟监控，支持主入口、单元大堂、园区侧门三个机位。
- 场景控制：总览、园林、楼栋镜头，绿化图层、停车图层、日景和夜景切换。
- 响应式布局：桌面大屏和手机宽度均已检查。

## 运行

```bash
cd /Users/mac/Desktop/山西楼盘大屏
npm install
npm run dev
```

本地地址：`http://127.0.0.1:4173/`

生产构建：

```bash
npm run build
```

交互测试：

```bash
npm run test
```

## 文件说明

```text
index.html                 页面结构和大屏布局
src/data.js                虚构楼盘、楼栋、趋势和镜头数据
src/scene.js               Three.js 场景、楼栋、监控标识和模拟监控渲染
src/main.js                页面交互、楼栋列表、监控弹窗和数据填充
src/style.css              大屏视觉和响应式样式
public/anchor.json         地图锚点示例
model-spec.md              3ds Max、GLB 和坐标交付规范
tests/dashboard.spec.js    Playwright 交互验证
```

## 真实监控接入

当前监控画面是浏览器内实时渲染的三维模拟画面，不是真实摄像头视频。

正式接入时，浏览器不能直接稳定播放摄像头的 RTSP 流，需要先通过媒体服务转换为 HLS、HTTP-FLV 或 WebRTC。建议在楼栋数据中增加：

```js
{
  id: 'C2',
  streamUrl: 'https://media.example.com/live/c2-entrance.m3u8',
  streamType: 'hls'
}
```

- HLS：使用 `hls.js`。
- HTTP-FLV：使用 `flv.js`。
- 低延迟实时监控：使用 WebRTC 或厂商网关提供的播放器。
- 私有内网：确认大屏机器可以访问媒体服务器，并处理跨域、鉴权和证书。

## 数据与坐标说明

- 楼栋和销售数据在 `src/data.js`，全部属于虚构演示。
- 当前三维模型为程序化占位模型，镜头和监控标识按楼栋局部坐标生成。
- 地图锚点示例在 `public/anchor.json`，正式项目需要替换为真实测绘基准和控制点。
- 正式 GIS 坐标不要直接混用 WGS84、CGCS2000、GCJ-02 和 BD-09。
