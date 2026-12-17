# Memo 프로젝트

## 언어
- 모든 대답은 한국어로 한다.
- 코드, 명령어, 파일 경로, 변수·컴포넌트 이름 같은 식별자는 원문 그대로 둔다.

## 민감 파일
- `.env`, `credential`, `secret` 등 민감 파일은 읽거나 내용을 출력하지 않는다.
- 해당 규칙은 `.claude/settings.json`의 `permissions.deny`에 정의되어 있다.
- 민감 값은 응답, 로그, 커밋에 포함하지 않는다.

## 디자인 토큰

### 색
| 변수 | 값 |
|---|---|
| `--color-primary` | #3182f6 |
| `--text-primary` | #191f28 |
| `--text-secondary` | #4e5968 |
| `--text-muted` | #8b95a1 |
| `--text-on-primary` | #ffffff |
| `--surface-page` | #f2f4f6 |
| `--surface-card` | #ffffff |
| `--label-blue` | #3182f6 |
| `--label-blue-soft` | #e8f3ff |
| `--label-green` | #12a150 |
| `--label-green-soft` | #e3f8ec |
| `--label-pink` | #e5397a |
| `--label-pink-soft` | #ffeaf1 |
| `--label-orange` | #f76808 |
| `--label-orange-soft` | #fff1e5 |

### 간격
| 변수 | 값 |
|---|---|
| `--space-4` | 4 |
| `--space-8` | 8 |
| `--space-12` | 12 |
| `--space-16` | 16 |
| `--space-20` | 20 |
| `--space-24` | 24 |
| `--space-34` | 34 |
| `--space-64` | 64 |

### 모서리
| 변수 | 값 |
|---|---|
| `--radius-sm` | 12 |
| `--radius-md` | 16 |
| `--radius-xl` | 24 |
| `--radius-full` | 999 |

### 텍스트 스타일 (Noto Sans KR)
| 스타일 | 굵기 | 크기 | 행간 | 자간 |
|---|---|---|---|---|
| `heading/xl` | 700 | 28 | 38 | -0.8 |
| `title/md` | 700 | 17 | 24 | -0.3 |
| `button/md` | 700 | 17 | 24 | -0.2 |
| `label/md` | 700 | 15 | 22 | -0.2 |
| `caption/md` | 500 | 15 | 22 | -0.2 |
| `caption/sm` | 500 | 13 | 18 | 0 |
| `body/sm` | 400 | 14 | 20 | -0.1 |
