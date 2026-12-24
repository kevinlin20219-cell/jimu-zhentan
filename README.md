# 积木小侦探

3D 解谜网页游戏，练观察、空间想象和记忆。小怪兽把宝石藏进积木堆，分三步破案：

1. **怪兽的照片**：看照片，猜它站在哪个脚印上。
2. **透视灯**：看两面墙上的光点，找出宝石藏在哪几块积木里。
3. **谁动了积木**：帐篷升起后，找出被动过的积木。

有小鸡、狐狸、猫头鹰、神龙四档难度，也可以自己搭积木出题考家人。

**在线玩：** https://kevinlin20219-cell.github.io/jimu-zhentan/

## 在电脑上运行

需要 Node.js，没有其他依赖，也不用打包。

```bash
npm start
```

然后打开 http://localhost:5178 。检查题目是否公平：

```bash
npm test
```

## 文件

- `src/puzzle.js`：出题和公平检查；`src/main.js`：游戏流程；`src/maker.js`：我来出题
- `src/stage.js`、`src/look.js`、`src/materials.js`：舞台、画面后期、材质
- `src/room.js`、`src/props.js`、`src/animals.js`：房间、道具、动物，全部由代码生成
- `voice/`：每关开场的录音，用 `tools/voice.py` 生成（微软“晓晓”合成语音）

## 第三方

- [three.js](https://threejs.org)：MIT，见 `vendor/three-LICENSE.txt`
- 站酷快乐体：SIL OFL 1.1，见 `vendor/zcool-kuaile-LICENSE.txt`
