# 暮光小屋

打开 `dist/index.html` 即可在浏览器里进入小屋。这个文件包含完整的 3D 场景、角色和画册，可以单独发送。浏览器需要支持 WebGL 2。

点击地板行走，或点物品上的星光，小人会自己绕开家具走过去。电脑可用 WASD 或方向键移动，拖动环顾，按 E 互动、Esc 返回。手机用左下摇杆移动，在空白处滑动环顾。

## 换成自己的礼物

在 `src/gift.js` 修改称呼、信件、署名和画册文字。画册图片在 `assets/window.webp`，左右两页分别取插画的左侧和右侧。修改后，在项目目录运行下面的命令重新生成网页。

```sh
npm ci
npm run build
```

## 手机预览

电脑与手机连接同一 Wi-Fi 时，在项目目录运行 `python -m http.server 5181 --bind 0.0.0.0 --directory dist`。手机浏览器打开电脑的局域网地址和端口 5181。按 Ctrl+C 可停止预览。

## GitHub Pages 公网部署

在仓库的 **Settings → Pages → Build and deployment** 中，选择 **Deploy from a branch**，分支选 **main**，目录选 **/ (root)**，保存后等待首次部署完成。

项目首页为 [暮光小屋](https://jrgavin.github.io/2026-3d-birthday-home-codex/)。仓库根目录的入口会打开已经构建好的 `dist/index.html`。后续更新场景时，运行 `npm run build`，将新的构建文件随源码推送到 `main`，Pages 会自动发布该版本。
