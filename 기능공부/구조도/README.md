# Study-Board 구조 다시 보기

[日本語版](ja/README.md) · [일본어 draw.io](ja/study-board-ja.drawio)

[편집용 draw.io 열기](study-board.drawio) · [AWS](01-aws.png) · [화면과 API](02-requests.png) · [로그인](03-login.png) · [글쓰기](04-story.png) · [데이터 관계](05-data.png)

**채널에서 글 하나를 읽고, 로그인해서 사진이 있는 글을 쓰는 순서**로 따라가 보세요. 배포 구성이 궁금하면 1장, 기능을 다시 개발하려면 2장부터 보면 됩니다.

## 1. AWS에서 요청이 지나가는 길

![사용자 요청, 관리자 SSH, 백엔드 외부 통신을 나눠 그린 AWS 설계](01-aws.png)

- 위쪽 파란 화살표를 따라가면 사용자가 보낸 요청이 어디까지 전달되는지 보입니다. Front EC2에서 Backend EC2로 가는 구간은 VPC 내부 경로입니다.
- 가운데 보라색 점선은 관리자가 서버에 접속하는 경로입니다. 사이트의 관리자 페이지도 일반 웹 요청으로 접속합니다.
- 아래쪽 주황색 화살표는 오른쪽에서 왼쪽으로 읽습니다. 백엔드가 S3에 첨부 파일을 올릴 때 쓰는 경로입니다.

[한국어 원본](../../park-board-aws-architecture-portfolio-ko.drawio) · [가독성 개선판](../../park-board-aws-architecture-portfolio-ko-readable.drawio) · [일본어판](../../park-board-aws-architecture-portfolio-ja.drawio) · [상세 배치도](../../park-board-aws-architecture-refined.drawio) · [AWS 학습 노트](../../AWS_ARCHITECTURE_STUDY_NOTES.md)

원본 4개에 공통으로 나오는 Front EC2 진입 구조를 사용했습니다. [별도 문서의 ALB 구성](../../AWS_ARCHITECTURE_DIAGRAM.md)은 다른 배포안입니다. 실제 AWS 리소스 상태와 프록시 설정은 확인하지 않았습니다.

## 2. 채널 첫 화면, 글 상세, 채팅

![Next.js의 서버 요청과 브라우저의 HTTP 및 Socket.IO 요청](02-requests.png)

| 동작 | 프론트엔드에서 시작하는 곳 | 백엔드에서 받는 곳 |
| --- | --- | --- |
| 채널 열기 | [서버 컴포넌트의 getChannelData](../../front/src/app/%28noLogin%29/channels/%5Bslug%5D/page.tsx) | [ChannelsController](../../back/src/channels/channels.controller.ts) |
| 글 상세 보기 | [글 상세 화면의 useQuery](../../front/src/app/%28noLogin%29/channels/%5Bslug%5D/detail/story/%5Bid%5D/page.tsx) | [StoryController](../../back/src/story/story.controller.ts) |
| 채팅 보내기 | [Socket.IO 연결과 이벤트](../../front/src/app/utils/websocket.ts) | [채널 입장과 메시지 전달](../../back/src/channel-chat/channel-chat.gateway.ts) → [메시지 저장](../../back/src/channel-chat/channel-chat.service.ts) |

**채널 첫 화면은 뜨는데 글 상세와 채팅이 안 된다면** 두 주소를 구분해서 보세요. Next.js 서버는 내부 주소를 사용할 수 있고, 브라우저는 외부에서 접근 가능한 주소가 필요합니다. [Next.js의 rewrites](../../front/next.config.mjs)에는 업로드 파일 경로 5개가 있습니다. API와 Socket.IO를 전달하는 설정은 배포 환경에서 따로 확인해야 합니다.

## 3. 로그인 상태와 API 인증

![로그인 화면과 NextAuth, NestJS 사이의 요청 순서](03-login.png)

- 화면에 닉네임이 어떻게 표시되는지는 [로그인 화면](../../front/src/app/%28beforeLogin%29/login/page.tsx)과 [NextAuth의 authorize 및 session](../../front/src/pages/api/auth/%5B...nextauth%5D.ts)을 따라가세요.
- 글쓰기 요청이 401을 받으면 [쿠키 발급](../../back/src/auth/auth.controller.ts)과 [JWT 검증](../../back/src/auth/jwt.strategy.ts)을 확인하세요. [공통 Axios](../../front/src/app/api/axios.ts)의 토큰 갱신 처리는 해당 인스턴스를 사용하는 요청에만 적용됩니다.

## 4. 첨부 파일이 있는 글 등록

![파일 원본과 게시글 본문 및 첨부 주소가 저장되는 순서](04-story.png)

[글쓰기 화면](../../front/src/app/%28afterLogin%29/write/story/page.tsx) → [요청 처리](../../back/src/story/story.controller.ts) → [업로드 설정](../../back/src/story/story.module.ts) → [환경별 파일 저장](../../back/src/common/utils/multer.options.ts) → [StoryService.create](../../back/src/story/story.service.ts)

동영상도 전송할 때는 `images` 필드에 담습니다. 서버가 파일 형식을 보고 이미지와 동영상을 구분합니다. 본문에서 사진이 안 보이면 파일의 저장 위치와 DB에 기록한 `link`를 함께 확인하세요.

## 5. 기능별 데이터 찾기

![채널과 게시글, 댓글, 구독, 채팅, 알림의 주요 관계](05-data.png)

[Channels](../../back/src/entities/Channels.entity.ts) → [Story](../../back/src/entities/Story.entity.ts) → [Comments](../../back/src/entities/Comments.entity.ts) 순서로 보면 글과 댓글의 관계가 보입니다. 채팅은 채널에, 첨부 파일은 게시글에 연결됩니다. 전체 정의는 [엔티티 폴더](../../back/src/entities/)에 있습니다.

게시글을 수정할 때는 [story 모듈](../../back/src/story/)에서 시작하세요. [board 모듈](../../back/src/board/)은 별도의 구조로 구현되어 있습니다.
