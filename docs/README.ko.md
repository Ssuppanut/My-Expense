<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**이번 달 돈은 어디로 갔을까?** 빠르고 프라이빗하며 오프라인에서도 되는 지출 기록 앱. 휴대폰에서도 브라우저에서도 쓸 수 있습니다.

[**앱 열기**](https://expense-bill.vercel.app) · [문제 신고](https://github.com/Ssuppanut/My-Expense/issues) · [개인정보](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · **한국어** · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="월별 요약" width="19%" />
  <img src="screenshots/quick-add.png" alt="계산기가 있는 빠른 입력" width="19%" />
  <img src="screenshots/transactions.png" alt="날짜별로 묶은 내역" width="19%" />
  <img src="screenshots/bills.png" alt="청구서와 구독" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="다크 테마" width="19%" />
</p>

## 어떤 앱인가요

My Expense는 스프레드시트, 계정, 광고 없이 돈이 어디로 가는지 알고 싶은 사람을 위한 작은 앱입니다. 금액을 입력하고 카테고리를 누르면 끝입니다. 요약 화면에서 한 달을 한눈에 볼 수 있습니다.

모든 데이터는 **내 기기**에 저장됩니다. 가입도 없고 데이터를 보관하는 서버도 없습니다. 백업은 선택 사항이며 직접 관리합니다.

## 기능

- **몇 초 만에 지출 기록.** 전용 키패드로 금액을 입력하고 카테고리를 한 번 누르면 저장됩니다. 키패드는 계산기(`+ - × ÷`)도 되어서 `65 + 35 × 2` 같은 계산이 가능합니다. 선택 항목인 품목 이름은 이전 이름과 카테고리를 추천해 줍니다.
- **월별 요약.** 가운데에 이번 달 합계가 있는 도넛 차트, 지난달 대비 변화, 금액순 카테고리 목록, 지출 속도 차트, 하이라이트, 최근 항목. 화살표로 다른 달로 이동합니다.
- **항목 목록.** 날짜별로 묶어서 보여 주고 검색, 카테고리 필터, 수정, 실행 취소가 되는 삭제, 실행 취소가 되는 "이번 달 비우기"를 지원합니다.
- **청구서와 구독.** 매월 또는 매년, 선택적 종료일, 일시 중지와 재개, 결제일 목록, 고정비 요약. 청구서는 결제일마다 자동으로 지출로 기록되고, "지난 결제 채우기"로 오래된 달의 빠진 기록을 보충합니다.
- **나만의 카테고리.** 기본 카테고리를 수정하거나 아이콘과 색을 골라 새로 추가합니다.
- **백업과 이전.** JSON 백업 내보내기와 가져오기(휴대폰에서는 공유 시트가 열립니다), CSV 가져오기와 내보내기, 30일 뒤 부드러운 알림. **Google Drive**를 연결하면 이 앱만 읽을 수 있는 숨김 폴더에 사본을 저장할 수 있습니다.
- **전 세계 어디서나.** 10개 언어와 20개 표시 통화가 기본적으로 기기 설정을 따릅니다. 라이트, 다크, 자동 테마, 휴대폰에서는 바텀 시트, 데스크톱에서는 메뉴와 큰 달력.
- **오프라인에서 작동.** PWA라서 처음 방문한 뒤에는 연결 없이 모두 작동하고, 일반 앱처럼 설치할 수 있습니다.

## 사용 방법

### 브라우저에서

**<https://expense-bill.vercel.app>** 을 엽니다. 먼저 둘러보고 싶다면 비어 있는 요약에서 "예시 데이터 불러오기"를 누르세요.

### 휴대폰이나 컴퓨터에 설치

- **iPhone 또는 iPad (Safari):** 공유 후 **홈 화면에 추가**
- **Android (Chrome):** 메뉴에서 **앱 설치** (또는 **홈 화면에 추가**)
- **데스크톱 (Chrome 또는 Edge):** 주소 표시줄의 설치 아이콘

### 내 사본 직접 실행

clone해서 바로 쓸 수 있습니다. Node.js 20.19+ 또는 22.12+ 와 npm이 필요합니다.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

<http://localhost:5173> 을 엽니다. 직접 배포하려면 `npm run build`를 실행하고 `dist/` 폴더를 정적 호스팅(Vercel, Netlify, Cloudflare Pages, GitHub Pages 등)에 올리세요. Vercel의 `vercel.json`처럼 모든 경로를 `index.html`로 되돌리도록 설정해야 합니다.

### 내 도메인에서 Google Drive 쓰기

Google 로그인은 Google Cloud에 등록한 주소에 묶여 있어서, 다른 도메인에서 Drive 버튼을 쓰려면 내 client ID가 필요합니다. 나머지 기능은 없어도 작동합니다.

1. Google Cloud에서 **Google Drive API**를 사용 설정하고 유형이 "웹 애플리케이션"인 **OAuth 클라이언트 ID**를 만듭니다.
2. **승인된 자바스크립트 원본**에 사이트 주소(개발용으로 `http://localhost:5173`도)를 추가합니다.
3. 동의 화면에서 범위 `https://www.googleapis.com/auth/drive.appdata`를 추가합니다.
4. client ID를 `.env.local` 파일에 넣습니다: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## 내 데이터와 개인정보

- 데이터는 이 기기 브라우저의 IndexedDB에 있습니다. 브라우저 데이터를 지우거나 휴대폰을 바꾸면 사라지므로 백업을 해 두세요.
- 앱에는 분석, 광고, 계정이 없습니다. Google Drive를 직접 연결하지 않으면 아무것도 전송되지 않습니다.
- Drive를 쓸 때 앱이 요청하는 권한은 `drive.appdata` 하나뿐입니다. 숨김 폴더의 백업 파일 하나만 다루며, 다른 Drive 파일은 볼 수 없습니다. 언제든 연결을 해제할 수 있습니다.
- 데이터는 주소별로 저장되므로, 다른 도메인의 사본은 백업을 복원하기 전까지 비어 있습니다.

전체 정책은 [/privacy](https://expense-bill.vercel.app/privacy) 에 있습니다.

## 개발자용

코드 구조, 데이터 모델, 스크립트, 테스트, 언어 추가 방법은 [영어 README](../README.md#for-developers)와 [DECISIONS.md](../DECISIONS.md)에 있습니다.

## 번역

앱과 이 페이지는 10개 언어로 제공됩니다. 모든 번역은 AI 어시스턴트가 작성했으며 원어민의 검수가 필요합니다. 번역을 개선하는 pull request를 환영합니다.
