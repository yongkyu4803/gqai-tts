# 한국어 TTS (Text-to-Speech) 애플리케이션

Next.js와 ElevenLabs API를 활용한 한국어 텍스트 음성 변환 서비스입니다.

## 주요 기능

- ✨ 한국어 텍스트를 자연스러운 음성으로 변환
- 🎙️ ElevenLabs 계정의 My Voices와 보이스 미리 듣기
- 🎵 MP3, Opus, WAV 재생과 다운로드, PCM·μ-law·A-law 다운로드
- 🚀 ElevenLabs API의 한국어 합성 모델과 모델별 입력 한도
- 📥 생성된 음성 다운로드
- 📜 최근 생성 이력 (최대 5개)
- 🌐 반응형 디자인

## 시작하기

### 1. 환경 변수 설정

`.env.local.example`을 복사해 `.env.local`을 만듭니다.

```bash
cp .env.local.example .env.local
```

`ELEVENLABS_API_KEY`에는 Text to Speech 권한과 Voices 읽기 권한이 있는 키를 입력합니다. 앱에 로그인할 때 사용할 비밀번호는 `APP_PASSWORD`에 설정합니다. [ElevenLabs API 키 설정](https://elevenlabs.io/app/developers/api-keys)

### 2. 의존성 설치

```bash
npm install
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 애플리케이션을 확인하세요.

## 사용 방법

1. 한국어 원고를 입력합니다. 선택한 모델의 요청당 글자 수 한도가 입력란에 표시됩니다.
2. 모델, 보이스, 포맷과 품질을 선택합니다. 기본 모델은 Eleven v4 Turbo입니다.
3. 모델에서 제공하는 속도, 안정성, 유사도, 스타일 또는 화자 강조를 조절합니다.
4. **음성 생성**을 눌러 결과를 재생하거나 다운로드합니다.

## 기술 스택

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **API**: ElevenLabs Text to Speech API
- **Icons**: Lucide React

## 프로젝트 구조

```
src/
├── app/
│   ├── api/
│   │   ├── tts/          # TTS API 라우트
│   │   └── voices/       # 보이스 목록 API
│   ├── layout.tsx        # 루트 레이아웃
│   ├── page.tsx          # 메인 페이지
│   └── globals.css       # 글로벌 스타일
├── components/
│   ├── ui/               # shadcn/ui 컴포넌트
│   ├── AudioPlayer.tsx   # 오디오 플레이어
│   ├── TTSForm.tsx       # TTS 입력 폼
│   └── HistoryList.tsx   # 생성 이력 목록
├── lib/
│   ├── hooks/
│   │   └── useTTS.ts     # TTS 커스텀 훅
│   └── utils.ts          # 유틸리티 함수
└── types/
    └── tts.ts            # TypeScript 타입 정의
```

## API 엔드포인트

### POST /api/tts

먼저 `POST /api/auth`에 `password`를 보내 로그인 세션 쿠키를 받습니다. 모델, 보이스, 생성 요청에 이 쿠키를 사용합니다.

`voice`는 `GET /api/voices`에서 받은 보이스 ID입니다. 모델과 포맷을 생략하면 Eleven v4 Turbo와 MP3를 사용합니다.

```json
{
  "text": "안녕하세요",
  "model": "eleven_v4_turbo",
  "voice": "<voice_id>",
  "format": "mp3_44100_128"
}
```

응답은 선택한 포맷의 오디오 바이너리입니다. `speed`와 `voiceSettings`는 모델이 지원하는 항목에 적용합니다.

### GET /api/tts/options

계정에서 조회한 한국어 TTS 모델, 요청 한도, 모델별 음성 설정과 포맷 ID를 반환합니다.

### GET /api/voices

계정의 My Voices 목록과 보이스별 한국어 정보 및 미리 듣기 URL을 반환합니다.

```json
{
  "voices": [
    {
      "value": "<voice_id>",
      "label": "<voice_name>",
      "korean": true
    }
  ]
}
```

## 제한 사항

- 보이스와 오디오 포맷 이용 범위는 ElevenLabs 플랜에 따라 달라집니다.

## 라이선스

ISC
