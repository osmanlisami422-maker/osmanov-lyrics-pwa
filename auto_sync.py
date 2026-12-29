import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import numpy as np
import imageio_ffmpeg
import whisper

# Force UTF-8 output on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

CHAR_MAP = str.maketrans({
    "ə": "e", "Ə": "e",
    "ş": "s", "Ş": "s",
    "ğ": "g", "Ğ": "g",
    "ı": "i", "I": "i", "İ": "i",
    "ç": "c", "Ç": "c",
    "ö": "o", "Ö": "o",
    "ü": "u", "Ü": "u",
    "ё": "е", "Ё": "е",
})


def norm_text(text: str) -> str:
    t = text.translate(CHAR_MAP).lower()
    t = re.sub(r"[^\w\s]", " ", t, flags=re.UNICODE)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def load_audio_ffmpeg(audio_path: str, sr: int = 16000, vocal_filter: bool = True) -> np.ndarray:
    """Decode audio to 16kHz mono float32. When vocal_filter=True, attenuate sub-bass/hi-hats."""
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg_exe,
        "-nostdin",
        "-threads", "0",
        "-i", audio_path,
    ]
    if vocal_filter:
        # Focus on human vocal fundamentals & formants (180Hz-3800Hz) and normalize quiet/loud parts
        cmd += ["-af", "highpass=f=180,lowpass=f=3800,dynaudnorm=f=150:g=15"]
    cmd += [
        "-f", "s16le",
        "-ac", "1",
        "-acodec", "pcm_s16le",
        "-ar", str(sr),
        "-",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if (proc.returncode != 0 or not proc.stdout) and vocal_filter:
        # Retry cleanly without audio filter if ffmpeg build dislikes any filter flag
        return load_audio_ffmpeg(audio_path, sr=sr, vocal_filter=False)
    if proc.returncode != 0 or not proc.stdout:
        err_msg = proc.stderr.decode("utf-8", errors="replace")[-400:]
        raise RuntimeError(f"Audio decode failed: {err_msg}")
    audio = np.frombuffer(proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    return audio


def format_lrc_time(seconds: float) -> str:
    s = max(0.0, float(seconds))
    m = int(s // 60)
    sec = int(s % 60)
    cs = int(round((s - int(s)) * 100))
    if cs >= 100:
        cs = 0
        sec += 1
    if sec >= 60:
        sec = 0
        m += 1
    return f"{m:02d}:{sec:02d}.{cs:02d}"


def build_lrc(lines):
    return "\n".join(f"[{format_lrc_time(l['time'])}] {l['text']}" for l in lines)


def extract_words(result):
    words = []
    for seg in result.get("segments") or []:
        # Skip obvious silent/hallucinated segments
        if float(seg.get("no_speech_prob", 0.0)) > 0.85:
            continue
        seg_words = seg.get("words") or []
        if seg_words:
            for w in seg_words:
                raw = (w.get("word") or "").strip()
                nw = norm_text(raw)
                if not nw:
                    continue
                for part in nw.split():
                    words.append({
                        "norm": part,
                        "start": float(w.get("start", seg.get("start", 0.0))),
                        "end": float(w.get("end", seg.get("end", 0.0))),
                    })
        else:
            raw = (seg.get("text") or "").strip()
            parts = norm_text(raw).split()
            if not parts:
                continue
            s0 = float(seg.get("start", 0.0))
            s1 = float(seg.get("end", s0 + 1.0))
            step = (s1 - s0) / max(len(parts), 1)
            for i, part in enumerate(parts):
                words.append({
                    "norm": part,
                    "start": s0 + i * step,
                    "end": s0 + (i + 1) * step,
                })
    return words


def token_sim(a: str, b: str) -> float:
    if a == b:
        return 1.0
    if len(a) >= 3 and len(b) >= 3 and (a in b or b in a):
        return 0.78
    return difflib.SequenceMatcher(None, a, b).ratio()


def score_span(line_tokens, word_slice) -> float:
    if not line_tokens or not word_slice:
        return 0.0
    lt = " ".join(line_tokens)
    wt = " ".join(w["norm"] for w in word_slice)
    seq_ratio = difflib.SequenceMatcher(None, lt, wt).ratio()

    # Order-aware token matching
    hits = 0.0
    used = set()
    for t in line_tokens:
        best_s = 0.0
        best_j = -1
        for j, w in enumerate(word_slice):
            if j in used:
                continue
            s = token_sim(t, w["norm"])
            if s > best_s:
                best_s = s
                best_j = j
        if best_s >= 0.62:
            hits += best_s
            if best_j >= 0:
                used.add(best_j)
    tok_ratio = hits / len(line_tokens)
    head_sim = token_sim(line_tokens[0], word_slice[0]["norm"])
    tail_sim = token_sim(line_tokens[-1], word_slice[-1]["norm"])
    return 0.48 * tok_ratio + 0.34 * seq_ratio + 0.12 * head_sim + 0.06 * tail_sim


def find_line_candidates(line_tokens, words, max_cands=24, min_score=0.46):
    """Find top non-overlapping candidate word spans across the whole song (handles repeated choruses)."""
    n_words = len(words)
    k = len(line_tokens)
    if k == 0 or n_words == 0:
        return []

    min_len = max(1, k - 1)
    max_len = min(k + 2, n_words)

    raw_cands = []
    for start in range(n_words):
        # Quick opening-word / second-word prune for speed on long songs
        head_ok = token_sim(line_tokens[0], words[start]["norm"]) >= 0.45
        second_ok = (k > 1 and start + 1 < n_words and token_sim(line_tokens[1], words[start + 1]["norm"]) >= 0.65)
        if not head_ok and not second_ok and k >= 3:
            # Check if middle word strongly matches
            mid_ok = any(
                start + off < n_words and token_sim(line_tokens[off], words[start + off]["norm"]) >= 0.80
                for off in range(min(k, 3))
            )
            if not mid_ok:
                continue

        best_sc = 0.0
        best_end = start + 1
        for wlen in range(min_len, max_len + 1):
            end = start + wlen
            if end > n_words:
                break
            sc = score_span(line_tokens, words[start:end])
            if sc > best_sc:
                best_sc = sc
                best_end = end

        if best_sc >= min_score:
            raw_cands.append((best_sc, start, best_end, words[start]["start"], words[best_end - 1]["end"]))

    # Non-maximum suppression: keep the best peak inside each nearby neighborhood
    raw_cands.sort(key=lambda x: x[0], reverse=True)
    selected = []
    min_gap = max(1, k - 1)
    for cand in raw_cands:
        if any(abs(cand[1] - s[1]) < min_gap for s in selected):
            continue
        selected.append(cand)
        if len(selected) >= max_cands:
            break

    selected.sort(key=lambda x: x[1])
    return selected


def align_lyrics_to_words(raw_lines, words, total_duration: float):
    """
    Global Dynamic Programming monotonic alignment of lyric lines to Whisper words.
    Unlike greedy matching, one bad chorus match cannot hijack the rest of the song.
    """
    clean_lines = [re.sub(r"^\[\d{2}:\d{2}\.\d{2,3}\]\s*", "", l).strip() for l in raw_lines]
    clean_lines = [l for l in clean_lines if l]
    if not clean_lines:
        return [], 0.0

    n_lines = len(clean_lines)
    if not words:
        step = max(total_duration / max(n_lines, 1), 1.5)
        return [{"time": round(i * step, 2), "text": t} for i, t in enumerate(clean_lines)], 0.0

    n_words = len(words)
    all_cands = []
    for line in clean_lines:
        tokens = norm_text(line).split()
        all_cands.append(find_line_candidates(tokens, words))

    # DP state: dp[i][c] = best total score placing line i at candidate index c
    # Also allow skipping a line with score 0 (represented by dp_skip[i] tracking last matched)
    skip_penalty = 0.05
    dp = [[-1e9] * len(all_cands[i]) for i in range(n_lines)]
    prev = [[None] * len(all_cands[i]) for i in range(n_lines)]

    best_overall = (0.0, None)  # (score, (line_idx, cand_idx))

    for i in range(n_lines):
        cands_i = all_cands[i]
        if not cands_i:
            continue
        # Expected relative position hint (weak tie-breaker for repeated choruses)
        exp_pos = (i / max(n_lines - 1, 1)) * max(n_words - 1, 1)

        for ci, (sc, s_idx, e_idx, t_start, t_end) in enumerate(cands_i):
            pos_penalty = 0.05 * abs(s_idx - exp_pos) / max(n_words, 1)
            local_val = sc - pos_penalty

            # Option 1: this line is the first matched anchor
            dp[i][ci] = local_val - i * skip_penalty
            prev[i][ci] = None

            # Option 2: transition from any earlier matched line j < i (strictly non-overlapping)
            lookback_start = max(0, i - 10)
            for j in range(lookback_start, i):
                cands_j = all_cands[j]
                if not cands_j:
                    continue
                skipped_lines = i - j - 1
                for cj, (_, _, je_idx, jt_start, jt_end) in enumerate(cands_j):
                    if je_idx > s_idx:
                        # Allow at most 0 overlap (je_idx <= s_idx); repeated choruses stay strictly separated
                        continue
                    prev_score = dp[j][cj]
                    if prev_score < -1e8:
                        continue
                    word_gap = s_idx - je_idx
                    # Reward adjacent flow gently, penalize giant unexplained jumps slightly
                    gap_pen = 0.0
                    if skipped_lines == 0 and word_gap > 10:
                        gap_pen = min(0.18, (word_gap - 10) * 0.004)
                    elif skipped_lines > 0 and word_gap < skipped_lines:
                        gap_pen = 0.08 * (skipped_lines - word_gap)

                    cand_score = prev_score + local_val - skipped_lines * skip_penalty - gap_pen
                    if cand_score > dp[i][ci]:
                        dp[i][ci] = cand_score
                        prev[i][ci] = (j, cj)

            # Bonus penalty awareness for ending near end of song
            end_score = dp[i][ci] - (n_lines - 1 - i) * skip_penalty
            if end_score > best_overall[0]:
                best_overall = (end_score, (i, ci))

    # Backtrack optimal global anchor chain
    anchors = [None] * n_lines
    matched_count = 0
    ptr = best_overall[1]
    while ptr is not None:
        li, ci = ptr
        anchors[li] = all_cands[li][ci][3]  # t_start
        matched_count += 1
        ptr = prev[li][ci]

    # Interpolate unmatched lines smoothly between matched anchors
    times = list(anchors)
    for i in range(n_lines):
        if times[i] is not None:
            continue
        prev_i = next((j for j in range(i - 1, -1, -1) if times[j] is not None), None)
        next_i = next((j for j in range(i + 1, n_lines) if times[j] is not None), None)
        if prev_i is not None and next_i is not None:
            frac = (i - prev_i) / (next_i - prev_i)
            times[i] = times[prev_i] + frac * (times[next_i] - times[prev_i])
        elif prev_i is not None:
            rem = max(n_lines - prev_i, 1)
            est_step = min(max((total_duration - times[prev_i]) / rem, 1.8), 6.0)
            times[i] = min(total_duration, times[prev_i] + (i - prev_i) * est_step)
        elif next_i is not None:
            est_step = min(max(times[next_i] / max(next_i + 1, 1), 1.8), 5.0)
            times[i] = max(0.0, times[next_i] - (next_i - i) * est_step)
        else:
            step = max(total_duration / max(n_lines, 1), 2.0)
            times[i] = i * step

    # Enforce strictly non-decreasing timestamps
    out = []
    last_t = 0.0
    for i, text in enumerate(clean_lines):
        t = max(last_t, float(times[i]))
        out.append({"time": round(t, 2), "text": text})
        last_t = t

    ratio = round(matched_count / max(n_lines, 1), 3)
    return out, ratio


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True)
    parser.add_argument("--model", default="base", choices=["tiny", "base", "small", "medium"])
    parser.add_argument("--language", default="auto")
    parser.add_argument("--lyrics", default="")
    args = parser.parse_args()

    if not os.path.isfile(args.audio):
        print(json.dumps({"ok": False, "error": "Audio fayl tapılmadı."}))
        sys.exit(1)

    audio = load_audio_ffmpeg(args.audio, sr=16000, vocal_filter=True)
    duration = float(len(audio)) / 16000.0

    prompt = None
    raw_lines = []
    if args.lyrics and os.path.isfile(args.lyrics):
        with open(args.lyrics, "r", encoding="utf-8", errors="replace") as f:
            raw_lines = [l.strip() for l in f.read().splitlines() if l.strip()]
        if raw_lines:
            cleaned_prompt = [re.sub(r"^\[\d{2}:\d{2}\.\d{2,3}\]\s*", "", l) for l in raw_lines[:10]]
            prompt = " ".join(cleaned_prompt)[:320]

    model = whisper.load_model(args.model, device="cpu")
    lang = None if (not args.language or args.language == "auto") else args.language
    if not prompt and lang:
        lang_prompts = {
            "az": "Azərbaycan mahnı sözləri: ə, ş, ğ, ı, ç, ö, ü hərfləri ilə dəqiq yaz.",
            "tr": "Türkçe şarkı sözleri: ş, ğ, ı, İ, ç, ö, ü harfleriyle doğru yaz.",
            "ru": "Текст песни на русском языке.",
            "en": "English song lyrics transcribed accurately.",
            "fa": "متن ترانه به زبان فارسی.",
            "ar": "كلمات أغنية باللغة العربية.",
        }
        prompt = lang_prompts.get(lang)

    result = model.transcribe(
        audio,
        language=lang,
        fp16=False,
        verbose=False,
        word_timestamps=True,
        condition_on_previous_text=False,
        no_speech_threshold=0.6,
        logprob_threshold=-1.0,
        temperature=0.0,
        beam_size=5 if args.model == "medium" else 3,
        initial_prompt=prompt,
    )

    detected_lang = result.get("language") or (lang or "")

    if raw_lines:
        words = extract_words(result)
        lines, matched_ratio = align_lyrics_to_words(raw_lines, words, duration)
        mode = "align"
    else:
        lines = []
        for seg in result.get("segments") or []:
            if float(seg.get("no_speech_prob", 0.0)) > 0.85:
                continue
            txt = (seg.get("text") or "").strip()
            if txt:
                lines.append({
                    "time": round(max(0.0, float(seg.get("start", 0.0))), 2),
                    "text": txt,
                })
        matched_ratio = 1.0 if lines else 0.0
        mode = "transcribe"

    payload = {
        "ok": True,
        "mode": mode,
        "engine": "whisper-dp",
        "model": args.model,
        "language": detected_lang,
        "duration": round(duration, 2),
        "matchedRatio": matched_ratio,
        "lines": lines,
        "lrc": build_lrc(lines),
    }
    print(json.dumps(payload, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)
