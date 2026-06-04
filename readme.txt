한울제 3D 부스 지도 주문·매출 관리 플랫폼

[실행 방법]

1. 프로젝트 폴더에서 터미널 열기

2. 패키지 설치
npm install

3. 서버 실행
npm start

4. 브라우저 접속
http://localhost:3000


[주요 페이지]

3D 축제맵
http://localhost:3000

주문 페이지 예시
http://localhost:3000/order.html?boothId=ai

주문 조회
http://localhost:3000/lookup.html

관리자 페이지 예시
http://localhost:3000/admin.html?boothId=ai


[구현 부스]

인공지능학과: ai
총학생회: council
메카트로닉스공학과: mecha
전기공학과: electric
기계공학과: machine
생명화학공학과: bio


[주요 기능]

- Three.js 기반 3D 부스 지도
- 부스 클릭 시 상세 정보 표시
- 부스별 메뉴 조회
- 메뉴 수량 변경 및 총 금액 자동 계산
- 주문 내역 서버 저장
- 주문번호 자동 발급
- 주문번호로 주문 상태 조회
- 학과별 관리자 주문 내역 조회
- 주문 상태 변경
- 주문 취소 및 삭제
- 총 수입 및 메뉴별 판매량 확인