# Eyesball · 视觉创作平台

五幕互动漫画官网。双击 index.html 可本地预览，也可把整个目录部署为静态网站。字体和动画库随项目提供，无需构建。

## 更换素材及入口

编辑根目录的 [config.js](config.js)，保留引号。资源用相对于 index.html 的路径，文件名大小写必须一致。

| 字段 | 示例 | 说明 |
| --- | --- | --- |
| eye | assets/eye.webp | 张开的黑白眼睛内景，横向比例 940 × 360，瞳孔居中。填入后仍有眼睑开合，静态图片中的瞳孔不跟随指针。若要连外框与睫毛一起重绘，修改 ink.js 的 makeEye。 |
| demo | assets/demo.mp4 | 16:9、H.264、静音循环的混剪成片。进入第二幕的形状阶段播放，前半段仍为黑白列车扫描。整段替换可改 remix.js 的 remix。 |
| product | 完整的 https 地址 | 第五幕进入产品按钮 |
| homepage | 完整的 https 地址 | 页脚个人主页 |

保持空字符串时，眼睛和列车由程序绘制，两个入口显示未开放提示。演示为预制视觉效果，此站不处理上传。第三幕用鼠标或触摸拖动 TYPE，也能用键盘方向键旋转。点击散开字母可切换到飞行，再点击聚回字母。↺ 恢复默认角度。

## 维护

- index.html 和 style.css 管理文案、分格与移动端布局。
- story.js 管理滚动进度、眨眼、声音、导航与入口。ink.js 绘制眼睛和纸面墨线。remix.js 绘制分层街景和图形。type.js 负责字母网格、透视投影与手势。
- GitHub Pages 使用 main 分支根目录。提交修改后等待 Pages 构建完成。
- assets 下附 Knewave、Bangers 与 Permanent Marker 的字体许可。vendor 内 GSAP 与 ScrollTrigger 保留原授权说明。
