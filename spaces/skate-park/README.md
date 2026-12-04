# 滑板公园 / Skate Park

单人海滨滑板公园。键盘方向键移动、Space 跳跃、Esc 暂停；手机使用画面内触屏控件。
入口仅显示开始按钮，游戏中没有联机入口或跨标签页联机。
原项目为 Shopify BFCM 2026；来源和改动见 [SOURCE.md](SOURCE.md)。

## 开发和构建

```sh
npm ci
npm run dev
npm test
npm run build
```

`src/main.js` 是应用入口，`src/application.js` 管理加载和全局状态，
`src/game.js` 管理游戏画面，`src/world.js` 为恢复的场景/角色/物理逻辑。
`src/engine` 对接 npm 引擎及原有定制渲染逻辑；`public/assets` 是随应用发布的
模型、贴图、音频、字体与解码器，不需要访问原站。未来修改直接编辑这些源码，
构建不下载、不执行原站的部署包，也不再对原站 bundle 做运行时字符串补丁。
恢复源码中的部分短变量名来自编译产物，并非原始 TypeScript。

## 模型

`modeling/park-elements.blend` 保留地球和抽象雕塑的可编辑模型。
在 Blender 中运行 `modeling/create-elements.py` 可重新导出 `public/models/*.glb`；
运行 `python3 modeling/install-elements.py` 将新模型装入可编辑公园副本；原始底稿存于 modeling/base-*.glb。
实际公园 GLB 中的对应装饰网格也已替换，场景/轨道碰撞保留。为使编辑生效，移除了包含旧标识的预烘焙合批网格，使用场景原有的逐网格渲染路径。

## 存档

Space 内通过 SDK JSON 保存；独立开发时使用浏览器 localStorage。
读取失败不会以空存档覆盖数据。公共包不包含存档、账号或用户上传内容。
