import { useState, useEffect } from "react";
import {
  Shuffle,
  Trash2,
  Clock,
  Share2,
  Check,
  BarChart3,
  Trophy,
  Sparkles,
  Calendar,
  ExternalLink,
  X,
  Moon,
  Stars,
} from "lucide-react";
import { saveToFirebase } from "@/firebase";

// [운영 데이터] BM님의 구글 시트 CSV 웹 게시 링크
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vS8LsZvTP6l6_jMQjxjCw4QKHI6n8LQq8DZtUVkNv9sGOPmAa4EoobkYGw-ESQlQWejOfYAbXj2HJAb/pub?output=csv";

export default function Home() {
  const [lottoData, setLottoData] = useState({
    round: 1217,
    date: "2026.03.28",
    numbers: [8, 10, 15, 20, 29, 31],
    bonus: 41,
  });

  // --- [실시간 연동] 구글 시트 데이터 로드 (I열 날짜 포함) ---
  useEffect(() => {
    const fetchLottoFromCSV = async () => {
      try {
        // 캐시 방지를 위해 타임스탬프 추가
        const response = await fetch(`${SHEET_CSV_URL}&t=${Date.now()}`);
        const csvText = await response.text();

        const rows = csvText.split("\n");
        const latestRow = rows[0].split(","); // 1행 기준

        // A(0):회차, B-G(1-6):번호, H(7):보너스, I(8):발표일
        if (latestRow.length >= 9) {
          setLottoData({
            round: parseInt(latestRow[0].trim()),
            // [수정] 시트의 9번째 칸(I열)에 적힌 날짜를 그대로 가져옵니다.
            date: latestRow[8] ? latestRow[8].trim() : "날짜 정보 없음",
            numbers: latestRow.slice(1, 7).map((n) => parseInt(n.trim())),
            bonus: parseInt(latestRow[7].trim()),
          });
        }
      } catch (error) {
        console.error("시트 연동 실패, 기본 데이터를 유지합니다.");
      }
    };

    fetchLottoFromCSV();
  }, []);

  const [result, setResult] = useState<any>(null);
  const [animating, setAnimating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [history, setHistory] = useState<any[]>(() => {
    try {
      const raw = localStorage.getItem("mood-lottery-history");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("mood-lottery-history", JSON.stringify(history));
  }, [history]);

  const handlePickNumbers = (mood: any) => {
    setAnimating(true);
    setResult(null);
    setCopied(false);
    setTimeout(() => {
      const numbers = mood.strategy();
      const newEntry = {
        id: crypto.randomUUID(),
        moodEmoji: mood.emoji,
        label: mood.label,
        numbers,
        timestamp: Date.now(),
      };
      setResult({ numbers, mood });
      setAnimating(false);
      setHistory((prev) => [newEntry, ...prev].slice(0, 50));
      saveToFirebase(numbers, mood.id);
    }, 1200);
  };

  const calculateStats = () => {
    if (history.length === 0) return [];
    const stats: Record<string, number> = {};
    history.forEach((h) => {
      stats[h.moodEmoji] = (stats[h.moodEmoji] || 0) + 1;
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  };

  const MOODS = [
    {
      id: "aggressive",
      label: "불꽃 같은 직감의 번호",
      emoji: "🔥",
      description: "강렬한 한 방을 노리는 과감한 선택",
      color: "text-orange-700",
      borderColor: "border-orange-100",
      strategy: () => {
        const res: number[] = [];
        while (res.length < 6) {
          const n =
            Math.random() < 0.7
              ? Math.floor(Math.random() * 15) + 31
              : Math.floor(Math.random() * 45) + 1;
          if (!res.includes(n)) res.push(n);
        }
        return res.sort((a, b) => a - b);
      },
    },
    {
      id: "safe",
      label: "고요하고 평온한 흐름",
      emoji: "🍀",
      description: "모든 구간에서 균형 잡힌 안정적인 조합",
      color: "text-blue-700",
      borderColor: "border-blue-100",
      strategy: () => {
        const picks: number[] = [];
        [
          [1, 9],
          [10, 18],
          [19, 27],
          [28, 36],
          [37, 45],
        ].forEach(([min, max]) =>
          picks.push(Math.floor(Math.random() * (max - min + 1)) + min),
        );
        while (picks.length < 6) {
          const n = Math.floor(Math.random() * 45) + 1;
          if (!picks.includes(n)) picks.push(n);
        }
        return picks.sort((a, b) => a - b);
      },
    },
    {
      id: "ai",
      label: "미래가 보내는 신호",
      emoji: "🤖",
      description: "데이터가 속삭이는 정교한 행운의 지점",
      color: "text-violet-700",
      borderColor: "border-violet-100",
      strategy: () => {
        const weights = Array.from({ length: 45 }, (_, i) => ({
          n: i + 1,
          w: Math.sin((i + 1) * 0.42) + Math.random(),
        })).sort((a, b) => b.w - a.w);
        return weights
          .slice(0, 6)
          .map((x) => x.n)
          .sort((a, b) => a - b);
      },
    },
    {
      id: "avoid-popular",
      label: "나만이 아는 비밀의 숲",
      emoji: "🎭",
      description: "다른 이의 발길이 닿지 않은 희소한 번호",
      color: "text-teal-700",
      borderColor: "border-teal-100",
      strategy: () => {
        const popular = [7, 11, 17, 23, 27, 31, 37, 42];
        const pool = Array.from({ length: 45 }, (_, i) => i + 1).filter(
          (n) => !popular.includes(n),
        );
        const res: number[] = [];
        while (res.length < 6) {
          const n = pool[Math.floor(Math.random() * pool.length)];
          if (!res.includes(n)) res.push(n);
        }
        return res.sort((a, b) => a - b);
      },
    },
    {
      id: "random",
      label: "바람이 전하는 행운",
      emoji: "🌀",
      description: "아무런 계산 없이 하늘에 맡기는 직관",
      color: "text-gray-700",
      borderColor: "border-gray-100",
      strategy: () => {
        const s = new Set<number>();
        while (s.size < 6) s.add(Math.floor(Math.random() * 45) + 1);
        return Array.from(s).sort((a, b) => a - b);
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFCFE] text-slate-900 py-12 px-5 font-sans pb-32">
      <div className="max-w-lg mx-auto">
        {/* [1] 헤더 */}
        <header className="text-center mb-16 px-4 relative">
          <div className="relative inline-block mb-8">
            <div className="absolute inset-0 bg-violet-300 blur-[50px] opacity-20 animate-pulse"></div>
            <span className="relative text-7xl inline-block animate-[bounce_4s_infinite]">
              🔮
            </span>
          </div>
          <h1 className="text-[28px] font-black tracking-tight mb-4 text-slate-800 leading-[1.35]">
            오늘, 당신의 마음이 머무는
            <br />
            숫자는 무엇인가요?
          </h1>
          <p className="text-slate-400 text-sm font-medium">
            찰나의 기분이 운명의 길을 안내할 거예요.
          </p>
        </header>

        {/* [2] 기분 선택 버튼 */}
        <section className="grid grid-cols-1 gap-4 mb-14">
          {MOODS.map((mood) => (
            <button
              key={mood.id}
              onClick={() => handlePickNumbers(mood)}
              disabled={animating}
              className={`group flex items-center gap-6 w-full px-7 py-6 rounded-[28px] border-2 border-transparent bg-white shadow-sm transition-all hover:shadow-xl hover:border-violet-100 active:scale-[0.96] disabled:opacity-50 ${mood.color}`}
            >
              <span className="text-4xl group-hover:scale-125 transition-transform duration-500">
                {mood.emoji}
              </span>
              <div className="flex-1 text-left">
                <div className="text-lg font-black mb-1">{mood.label}</div>
                <div className="text-[12px] opacity-50 font-medium">
                  {mood.description}
                </div>
              </div>
            </button>
          ))}
        </section>

        {/* [3] 결과 카드 */}
        {animating && (
          <div className="text-center py-20 flex flex-col items-center gap-6 animate-in fade-in duration-500">
            <div className="relative">
              <div className="w-16 h-16 border-[3px] border-violet-50 border-t-violet-400 rounded-full animate-spin"></div>
              <Moon className="absolute inset-0 m-auto w-5 h-5 text-violet-200 animate-pulse" />
            </div>
            <p className="text-violet-300 text-xs font-black tracking-[0.4em] uppercase">
              Vibrating...
            </p>
          </div>
        )}

        {result && !animating && (
          <div
            className={`rounded-[40px] border-2 p-10 mb-14 shadow-2xl bg-white animate-in zoom-in-95 duration-700 ${result.mood.borderColor}`}
          >
            <div className="text-center mb-10">
              <span className="text-3xl mb-3 block">{result.mood.emoji}</span>
              <span
                className={`text-xl font-black tracking-tight ${result.mood.color}`}
              >
                {result.mood.label}
              </span>
            </div>
            <div className="flex flex-wrap justify-center gap-3.5 mb-12">
              {result.numbers.map((num: number, idx: number) => (
                <div
                  key={idx}
                  className="w-14 h-14 rounded-full flex items-center justify-center font-black text-xl shadow-inner bg-slate-50 border border-slate-100 text-slate-700"
                >
                  {num}
                </div>
              ))}
            </div>
            <button
              onClick={() => {
                const text = `🔮 수정구슬 행운\n기분: ${result.mood.label}\n번호: ${result.numbers.join(", ")}`;
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className={`flex items-center justify-center gap-3 w-full py-5 rounded-[22px] font-black text-[15px] text-white transition-all shadow-lg ${copied ? "bg-emerald-500" : "bg-slate-900 hover:bg-violet-900"}`}
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5" /> 행운 복사 완료
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" /> 행운 나누기
                </>
              )}
            </button>
          </div>
        )}

        {/* [4] 보조 버튼 */}
        <div className="flex justify-center gap-5 mb-24">
          <button
            onClick={() => setShowStats(true)}
            className="flex items-center gap-2.5 px-6 py-3 bg-white border border-slate-100 rounded-full text-[12px] font-bold text-slate-400 hover:text-violet-500 shadow-sm transition-all"
          >
            <BarChart3 className="w-4 h-4" /> 나의 마음 통계
          </button>
          <a
            href="https://m.dhlottery.co.kr/common.do?method=main"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 px-6 py-3 bg-white border border-slate-100 rounded-full text-[12px] font-bold text-slate-400 hover:text-indigo-500 shadow-sm transition-all"
          >
            <ExternalLink className="w-4 h-4" /> 공식 당첨 확인
          </a>
        </div>

        {/* [5] 하단: 지난주 당첨 번호 (시트 날짜 연동) & 나의 행운 기록 */}
        <div className="space-y-12">
          <div className="bg-white/60 backdrop-blur-md rounded-3xl p-6 border border-violet-100/50 shadow-sm flex flex-col items-center">
            <div className="flex items-center gap-2 mb-4 text-slate-400">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span className="text-[12px] font-black tracking-tighter">
                지난주 당첨 번호
              </span>
              <span className="text-[11px] font-medium opacity-50">
                제 {lottoData.round}회 ({lottoData.date})
              </span>
            </div>
            <div className="flex items-center justify-center gap-2.5">
              {lottoData.numbers.map((num, idx) => (
                <div
                  key={idx}
                  className="w-8 h-8 rounded-full bg-white flex items-center justify-center font-bold text-[11px] border border-slate-100 text-slate-400 shadow-sm"
                >
                  {num}
                </div>
              ))}
              <div className="mx-1 text-slate-200">+</div>
              <div className="w-8 h-8 rounded-full bg-violet-50 flex items-center justify-center font-bold text-[11px] border border-violet-100 text-violet-400 shadow-sm">
                {lottoData.bonus}
              </div>
            </div>
          </div>

          <div className="pt-4 px-2">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-[12px] font-black text-slate-300 tracking-tighter">
                나의 행운 기록
              </h3>
              <button
                onClick={() => {
                  if (confirm("기록을 비울까요?")) setHistory([]);
                }}
                className="text-[11px] font-bold text-slate-200 hover:text-red-300"
              >
                비우기
              </button>
            </div>
            <div className="space-y-4">
              {history.length > 0 ? (
                history.slice(0, 5).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-5 bg-white/40 border border-slate-100/50 rounded-[24px] px-6 py-4 shadow-sm opacity-60"
                  >
                    <span className="text-2xl">{entry.moodEmoji}</span>
                    <div className="flex-1 flex gap-2 justify-end">
                      {entry.numbers.map((n: number) => (
                        <span
                          key={n}
                          className="text-[12px] font-bold text-slate-400"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-slate-200 text-xs font-medium italic">
                  당신의 행운이 기록되길 기다리고 있어요.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* [6] 통계 모달 */}
      {showStats && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-sm rounded-[45px] p-12 shadow-2xl relative animate-in zoom-in-95 duration-500">
            <button
              onClick={() => setShowStats(false)}
              className="absolute top-10 right-10 p-2 text-slate-300 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-2xl font-black mb-10 text-center text-slate-800 tracking-tighter">
              마음 기록 분석
            </h2>
            <div className="space-y-7 mb-12">
              {calculateStats().map(([emoji, count]: any) => (
                <div key={emoji} className="flex items-center gap-5">
                  <span className="text-2xl w-8 text-center">{emoji}</span>
                  <div className="flex-1 h-2.5 bg-slate-50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-300 to-violet-500 rounded-full"
                      style={{ width: `${(count / history.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-black text-slate-400 w-8">
                    {count}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowStats(false)}
              className="w-full py-5 bg-slate-900 text-white rounded-[22px] font-black text-sm"
            >
              돌아가기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
