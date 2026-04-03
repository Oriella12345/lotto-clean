import { initializeApp } from "firebase/app";
import { getDatabase, ref, push, serverTimestamp } from "firebase/database";

// 1. BM님이 주신 실제 Firebase 설정값 적용 완료
const firebaseConfig = {
  apiKey: "AIzaSyCru8rFmcR6bftlqnrR2CZq8zh0mYokgTk",
  authDomain: "todaynumber-e2c40.firebaseapp.com",
  databaseURL: "https://todaynumber-e2c40-default-rtdb.firebaseio.com",
  projectId: "todaynumber-e2c40",
  storageBucket: "todaynumber-e2c40.firebasestorage.app",
  messagingSenderId: "919050363840",
  appId: "1:919050363840:web:c0858743e752c6030fde25",
  measurementId: "G-LQM3Y7R8Y0",
};

// 2. Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

/**
 * [BM 분석용] 데이터를 전송하는 핵심 함수
 * @param numbers 뽑힌 번호 배열
 * @param moodId 선택한 기분 ID (fire, thunder, heart 등)
 */
export const saveToFirebase = async (numbers: number[], moodId: string) => {
  try {
    const statsRef = ref(db, "user_logs");

    // MD님의 분석 효율을 위해 데이터를 구조화했습니다.
    const logData = {
      mood: moodId, // 어떤 기분인가? (차트 차원 1)
      numbers: numbers, // 어떤 번호인가? (차트 차원 2)
      numberString: numbers.join(","), // 구글 시트에서 텍스트로 읽기 편하게 가공
      timestamp: serverTimestamp(), // 정확한 분석용 시간
      platform: "web_mobile", // 유입 경로
      // 한국 시간 기준으로 날짜 텍스트 추가 (시각화 보조용)
      viewDate: new Date().toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    // 데이터 전송 실행
    await push(statsRef, logData);

    // 성공 시 Replit 콘솔에 결과 출력
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ [Data Sync] Firebase 전송 성공!");
    console.log("📊 기분:", moodId, "| 번호:", numbers.join(", "));
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  } catch (error: any) {
    console.error("❌ [전송 오류] 상세 사유:", error.message);
  }
};

export { db };
