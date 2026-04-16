# rn-dev-demo

一个基于 React Native 技术栈的个人 Demo 工程。

这个仓库不走“业务 App”方向，而是把常见的 RN 能力点集中到一个可运行项目里，方便持续验证和沉淀：

- React Native 基础工程搭建
- React Navigation 页面组织
- Tab + Native Stack 混合导航
- JS 与原生模块桥接
- Deep Link 调试
- 接口调试 / 请求重放
- 常用开发者工具页

当前本地工程名仍保留默认 target 名 `AwesomeProject`，仓库定位按 `rn-dev-demo` 维护。

## 当前功能

### 1. 开发者工具箱

首页展示工具列表，点击后通过根栈 `push` 进入详情页，详情页会自然隐藏 TabBar。

已实现工具：

- JSON 工具：格式化、压缩、校验
- 时间戳转换：秒 / 毫秒 / 日期互转
- 编码解码：Base64、URL
- UUID 工具：批量生成、格式校验、本机 UUID 获取
- JWT 解析：Header / Payload / Signature 查看
- Deep Link 调试：解析、构造、检测、直接唤起、最近收到链接回看

### 2. 接口调试平台

第二个 Tab 当前是一个简化版 API Desk，方向接近轻量 Postman，而不是单纯抓包页。

已实现能力：

- 请求模板 / 接口集合
- 环境切换
- 环境变量替换，如 `{{token}}`
- Query 参数编辑
- Headers / Body 编辑
- Mock 响应模式
- 发送前请求预览
- 最近响应查看
- 应用内 `fetch` 请求抓取与历史回填

## 技术栈

- React 19
- React Native 0.84
- TypeScript
- React Navigation 7
  - `@react-navigation/native`
  - `@react-navigation/bottom-tabs`
  - `@react-navigation/native-stack`
- `react-native-gesture-handler`
- `react-native-safe-area-context`
- `react-native-screens`

## 这个 Demo 主要在验证什么

这个项目的重点不是组件库封装，而是通过一个实际可运行的 App，持续验证 RN 常见技术点：

- 页面结构如何组织得更接近原生体验
- Tab 页点击后如何 `push` 新页面并隐藏 TabBar
- 原生能力如何通过桥接暴露给 JS
- Deep Link 如何在 iOS / Android 两端接通
- 请求捕获、请求重放、环境切换这类开发工具是否适合放在 RN 中做

## 目录结构

```text
src/
  features/
    deepLinkTool.ts
    developerTools.ts
    requestReplayTool.ts
  modules/
    deviceIdentity.ts
  navigation/
    AppNavigator.tsx
    types.ts
  screens/
    DeveloperToolDetailScreen.tsx
    DeveloperToolsHomeScreen.tsx
    RequestReplayScreen.tsx
```

## 启动方式

先安装依赖：

```bash
npm install
cd ios && pod install && cd ..
```

启动 Metro：

```bash
npm run start
```

运行 Android：

```bash
npm run android
```

运行 iOS：

```bash
npm run ios
```

## iOS 真机说明

如果跑真机，需要先在 Xcode 中配置签名：

- 打开 `ios/AwesomeProject.xcworkspace`
- 选中 target `AwesomeProject`
- 在 `Signing & Capabilities` 中勾选自动签名
- 选择你自己的 Development Team
- 使用你自己的 Bundle Identifier

如果只跑模拟器，一般不需要配置 Team。

## Deep Link 调试示例

当前工程已注册测试 scheme：

```text
awesomeproject://toolbox/open?tool=json&from=debug
```

可以直接在工具箱里的 Deep Link 调试页测试：

- 解析链接结构
- 检测系统是否可打开
- 直接触发 `openURL`
- 回看 App 最近收到的链接

## 校验命令

```bash
npx tsc --noEmit
npx eslint .
npx jest --runInBand --watchman=false
```

## 后续方向

这个仓库后面会继续沿着“RN 技术栈个人实验场”方向演进，优先考虑：

- cURL 导入 / 导出
- 请求签名工具
- JSON Diff
- 本地存储查看器
- Deep Link 与应用内路由联动

