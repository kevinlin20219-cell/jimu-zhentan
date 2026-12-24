# 积木小侦探

3D 解谜网页游戏，练观察、空间想象和记忆。小怪兽把宝石藏进积木堆，分三步破案：

1. **怪兽的照片**：看照片，猜它站在哪个脚印上。
2. **透视灯**：看两面墙上的光点，找出宝石藏在哪几块积木里。
3. **谁动了积木**：帐篷升起后，找出被动过的积木。

## 闯关和奖励

- 小鸡、狐狸、猫头鹰、神龙、怪兽王是五章，难度依次加大，每章六关，一关破一个案子。五章都能直接开始，章内按顺序解锁。
- 每一步第一次就答对得一颗星，一关最多三颗，至少两颗才算过关。没过就换一道题再试，重玩成绩只会变好。
- 过关得到一件立体玩具，三颗星换金底座，六关全过得奖章，都收在玩具柜里。
- 六关以后可以一直玩下去（第 7 关、第 8 关……），只记关数，没有奖励。
- 怪兽王最难：换成 4×4 格的大底板，第 1 关 13 块积木，每关多一块，到 20 块为止。
- 星星累积升侦探等级，从见习侦探到传奇侦探。进度只存在当前浏览器里。

也可以自己搭积木出题考家人。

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
- `src/progress.js`：关卡、星星、玩具和等级；`src/toys.js`：奖励模型；`pics/`：玩具照片，用 `tools/toy-photos.mjs` 重拍
- `src/stage.js`、`src/look.js`、`src/materials.js`：舞台、画面后期、材质
- `src/room.js`、`src/props.js`、`src/animals.js`：房间、道具、动物，全部由代码生成
- `voice/`：每关开场的录音，用 `tools/voice.py` 生成（微软“晓晓”合成语音）

## 第三方

- [three.js](https://threejs.org)：MIT，见 `vendor/three-LICENSE.txt`
- 站酷快乐体：SIL OFL 1.1，见 `vendor/zcool-kuaile-LICENSE.txt`
