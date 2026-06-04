const orderIdInput = document.getElementById("orderIdInput");
const lookupButton = document.getElementById("lookupButton");
const lookupResult = document.getElementById("lookupResult");

const params = new URLSearchParams(window.location.search);
const orderIdFromUrl = params.get("orderId");

function formatPrice(price) {
  return Number(price).toLocaleString("ko-KR") + "원";
}

function formatItems(items) {
  return items.map((item) => `${item.name} ${item.quantity}개`).join(", ");
}

function getStatusStep(status) {
  const steps = ["주문 접수", "조리중", "준비 완료", "수령 완료"];

  if (status === "취소됨") {
    return `
      <div class="status-timeline cancel">
        <div class="timeline-item active">취소됨</div>
      </div>
    `;
  }

  const currentIndex = steps.indexOf(status);

  return `
    <div class="status-timeline">
      ${steps.map((step, index) => `
        <div class="timeline-item ${index <= currentIndex ? "active" : ""}">
          ${step}
        </div>
      `).join("")}
    </div>
  `;
}

async function lookupOrder() {
  const orderId = orderIdInput.value.trim();

  if (!orderId) {
    alert("주문번호를 입력해주세요.");
    orderIdInput.focus();
    return;
  }

  try {
    const res = await fetch(`/api/orders/${orderId}`);
    const order = await res.json();

    lookupResult.classList.remove("hidden");

    if (!res.ok) {
      lookupResult.innerHTML = `
        <div class="empty-box">
          해당 주문을 찾을 수 없습니다.<br />
          주문번호를 다시 확인해주세요.
        </div>
      `;
      return;
    }

    lookupResult.innerHTML = `
      <div class="lookup-order-card">
        <div class="lookup-top">
          <div>
            <p class="sub-title">ORDER STATUS</p>
            <h2>${order.orderId}</h2>
          </div>
          <span class="status-badge ${order.status === "취소됨" ? "status-cancel" : "status-basic"}">
            ${order.status}
          </span>
        </div>

        ${getStatusStep(order.status)}

        <div class="lookup-info">
          <p><strong>부스</strong> ${order.boothName}</p>
          <p><strong>주문자</strong> ${order.customerName} / ${order.phone}</p>
          <p><strong>메뉴</strong> ${formatItems(order.items)}</p>
          <p><strong>요청사항</strong> ${order.request || "없음"}</p>
          <p><strong>주문시간</strong> ${order.createdAt}</p>
          <p><strong>총 금액</strong> ${formatPrice(order.totalPrice)}</p>
        </div>
      </div>
    `;
  } catch (error) {
    console.error(error);

    lookupResult.classList.remove("hidden");
    lookupResult.innerHTML = `
      <div class="empty-box">
        서버 연결 중 오류가 발생했습니다.
      </div>
    `;
  }
}

lookupButton.addEventListener("click", lookupOrder);

orderIdInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    lookupOrder();
  }
});

if (orderIdFromUrl) {
  orderIdInput.value = orderIdFromUrl;
  lookupOrder();
}