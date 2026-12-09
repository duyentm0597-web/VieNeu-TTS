"""Tạo sẵn thư viện giọng MC cho Lô Tô Hard-Teached bằng VieNeu-TTS (Apache-2.0).

Cách chạy (Windows/macOS/Linux, chạy được trên CPU):
    pip install vieneu imageio-ffmpeg
    python generate_mc_voices.py            # tạo toàn bộ 10 giọng
    python generate_mc_voices.py nu01 nam03 # chỉ tạo vài giọng

Kết quả: thư mục voices/<id>/*.mp3 và voices/manifest.json, đặt cạnh index.html của game.
Mỗi giọng: n01..n90 (gọi số), q01..q90 (hỏi "có ai đợi con ... không"), và các câu dẫn.
Chạy lại sẽ bỏ qua file đã có, nên có thể dừng giữa chừng rồi chạy tiếp.
"""
import json
import os
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
STYLES = json.load(open(os.path.join(HERE, "mc_styles.json"), encoding="utf-8"))
OUT = os.path.join(HERE, "..", "voices")

U = ["", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]


def vi(n):
    if n < 10:
        return U[n]
    if n == 10:
        return "mười"
    t, u = divmod(n, 10)
    s = "mười" if t == 1 else U[t] + " mươi"
    if u == 0:
        return s
    if u == 1:
        return s + (" một" if t == 1 else " mốt")
    if u == 5:
        return s + " lăm"
    if u == 4 and t > 1:
        return s + " tư"
    return s + " " + U[u]


def fill(tpl, n):
    v = vi(n)
    return tpl.replace("{V}", v[0].upper() + v[1:]).replace("{v}", v)


SUF = ["", "b", "c", "d", "e"]


def jobs_for(st):
    calls = st["call"] if isinstance(st["call"], list) else [st["call"]]
    asks = st["ask"] if isinstance(st["ask"], list) else [st["ask"]]
    j = []
    if st.get("plain"):
        j += [("m%02d" % n, fill(st["plain"], n)) for n in range(1, 91)]
    for i, tpl in enumerate(calls):
        j += [("n%02d%s" % (n, SUF[i]), fill(tpl, n)) for n in range(1, 91)]
    for i, tpl in enumerate(asks):
        j += [("q%02d%s" % (n, SUF[i]), fill(tpl, n)) for n in range(1, 91)]
    j += list(st["lines"].items())
    return j


def main():
    want = set(sys.argv[1:])
    import imageio_ffmpeg
    from vieneu import Vieneu

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    os.environ["FFMPEG_BIN"] = ffmpeg
    tts = Vieneu()
    try:
        presets = [str(v) for v in tts.list_preset_voices()]
    except Exception:
        presets = []
    print("Giọng có sẵn:", presets)
    os.makedirs(OUT, exist_ok=True)
    manifest = {"version": STYLES["version"], "engine": STYLES["engine"], "voices": []}
    for st in STYLES["styles"]:
        voice = st["voice"]
        if presets and not any(voice in p for p in presets):
            print("!! Không thấy giọng", voice, "trong bản VieNeu đang cài. Bỏ qua", st["id"])
            continue
        entry = {k: st[k] for k in ("id", "name", "gender", "desc", "voice")}
        entry["lines"] = sorted(st["lines"].keys())
        entry["calls"] = len(st["call"]) if isinstance(st["call"], list) else 1
        entry["asks"] = len(st["ask"]) if isinstance(st["ask"], list) else 1
        entry["plain"] = 1 if st.get("plain") else 0
        if want and st["id"] not in want:
            continue
        manifest["voices"].append(entry)
        d = os.path.join(OUT, st["id"])
        os.makedirs(d, exist_ok=True)
        t0 = time.time()
        for i, (key, text) in enumerate(jobs_for(st)):
            mp3 = os.path.join(d, key + ".mp3")
            if os.path.exists(mp3) and os.path.getsize(mp3) > 1000:
                continue
            audio = tts.infer(text, voice=voice)
            with tempfile.TemporaryDirectory() as td:
                wav = os.path.join(td, "a.wav")
                tts.save(audio, wav)
                af = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=%s,loudnorm=I=-16:TP=-1.5" % st.get("tempo", 1.0)
                subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", wav, "-af", af, "-ac", "1", "-ar", "24000", "-b:a", "48k", mp3], check=True)
            # Cắt âm thừa phía sau (tiếng lạ sau khoảng lặng dài) — xem tools/trim_voice.py
            try:
                sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
                import trim_voice
                gap = 0.3 if key[0] == "m" else (0.9 if not key[0] in "nq" else None)
                if gap:
                    trim_voice.save(trim_voice.trim(trim_voice.load(mp3), gap), mp3)
            except Exception as e:
                print("  (bỏ qua bước cắt âm thừa:", e, ")")
            print("%s %3d/203 %s  %s" % (st["id"], i + 1, key, text))
        print("== Xong", st["id"], "trong %.0f giây" % (time.time() - t0))
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.join(OUT, "manifest.json"))


if __name__ == "__main__":
    main()
