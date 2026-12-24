"""把三关开场白录成 mp3，音色和语速跟《拾字岛》（三年级语文游戏）一样，都是微软“晓晓”。

用法（在项目根目录）：~/.venvs/edge-tts/bin/python tools/voice.py
台词直接取自 src/intro.js。录音写进 voice/，每个字的开始时间写进 src/voice.js，字才能跟着声音亮。
只把这三句台词发给微软的朗读服务。
"""
import asyncio, json, os, re, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE, RATE = sys.argv[1:3] if len(sys.argv) > 2 else ('zh-CN-XiaoxiaoNeural', '-10%')
HAN = re.compile(r'[\u4e00-\u9fff]')


async def record(i, text):
    audio, words = b'', []
    async for c in edge_tts.Communicate(text, VOICE, rate=RATE, boundary='WordBoundary').stream():
        if c['type'] == 'audio':
            audio += c['data']
        elif c['type'] == 'WordBoundary':
            words.append((c['offset'] / 1e4, c['duration'] / 1e4, c['text']))
    at = []
    for start, length, word in words:
        han = HAN.findall(word)
        at += [round(start + length * k / len(han)) for k in range(len(han))]
    want = HAN.findall(text)
    assert [h for *_, w in words for h in HAN.findall(w)] == want, f'第 {i} 句的字对不上：{words}'
    open(os.path.join(ROOT, 'voice', f'{i}.mp3'), 'wb').write(audio)
    return {'clip': f'./voice/{i}.mp3', 'at': at, 'end': round(words[-1][0] + words[-1][1])}


async def main():
    src = open(os.path.join(ROOT, 'src', 'intro.js'), encoding='utf-8').read()
    lines = [''.join(re.findall(r'[\u4e00-\u9fff，。？]', s)) for s in re.findall(r"^  '(.+)',$", src, re.M)]
    assert len(lines) == 3, lines
    out = await asyncio.gather(*(record(i + 1, t) for i, t in enumerate(lines)))
    with open(os.path.join(ROOT, 'src', 'voice.js'), 'w', encoding='utf-8') as f:
        f.write('// tools/voice.py 自动生成：每句录音，和每个字开始念的时间（毫秒）\nexport default ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n  {').replace('[{', '[\n  {', 1).replace('}]', '},\n]') + ';\n')
    for t, o in zip(lines, out):
        print(t, o['end'], 'ms')

asyncio.run(main())
