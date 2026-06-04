const params = new URLSearchParams(window.location.search);
const boothId = params.get("boothId") || "ai";

const adminTitle = document.getElementById("adminTitle");
const adminDesc = document.getElementById("adminDesc");
const orderPageLink = document.getElementById("orderPageLink");

const orderCountEl = document.getElementById("orderCount");
const validOrderCountEl = document.getElementById("validOrderCount");
const cancelCountEl = document.getElementById("cancelCount");
const totalSalesEl = document.getElementById("totalSales");

const orderList = document.getElementById("orderList");
const menuSalesList = document.getElementById("menuSalesList");
const refreshButton = document.getElementById("refreshButton");

function formatPrice(price) {
  return Number(price).toLocaleString("ko-KR") + "원";
}

function formatItems(items) {
  return items.map((item) => `${item.name} ${item.quantity}개`).join(", ");
}

function getStatusClass(status) {
  if (status === "취소됨") return "status-cancel";
  if (status === "수령 완료") return "status-done";
  if (status === "준비 완료") return "status-ready";
  if (status === "조리중") return "status-cooking";
  return "status-basic";
}

async function loadBoothInfo() {
  try {
    const res = await fetch(`/api/booths/${boothId}`);
    const booth = await res.json();

    adminTitle.textContent = `${booth.name} 관리자 페이지`;
    adminDesc.textContent = booth.description;
    orderPageLink.href = `./order.html?boothId=${boothId}`;
  } catch (error) {
    console.error(error);
    adminTitle.textContent = "관리자 페이지";
    adminDesc.textContent = "부스 정보를 불러오지 못했습니다.";
  }
}

async function loadOrders() {
  try {
    const res = await fetch(`/api/admin/${boothId}/orders`);
    const orders = await res.json();

    renderOrders(orders);
  } catch (error) {
    console.error(error);
    orderList.textContent = "주문 내역을 불러오지 못했습니다.";
  }
}

async function loadSales() {
  try {
    const res = await fetch(`/api/admin/${boothId}/sales`);
    const sales = await res.json();

    orderCountEl.textContent = `${sales.orderCount}건`;
    validOrderCountEl.textContent = `${sales.validOrderCount}건`;
    cancelCountEl.textContent = `${sales.cancelCount}건`;
    totalSalesEl.textContent = formatPrice(sales.totalSales);

    renderMenuSales(sales.menuSales);
  } catch (error) {
    console.error(error);
    menuSalesList.textContent = "매출 정보를 불러오지 못했습니다.";
  }
}

function renderOrders(orders) {
  if (orders.length === 0) {
    orderList.innerHTML = `
      <div class="empty-box">
        아직 주문 내역이 없습니다.
      </div>
    `;
    return;
  }

  const sortedOrders = [...orders].reverse();

  orderList.innerHTML = "";

  sortedOrders.forEach((order) => {
    const card = document.createElement("div");
    card.className = "admin-order-card";

    card.innerHTML = `
      <div class="order-card-top">
        <div>
          <h3>${order.orderId}</h3>
          <p>${order.customerName} / ${order.phone}</p>
        </div>
        <span class="status-badge ${getStatusClass(order.status)}">${order.status}</span>
      </div>

      <div class="order-detail">
        <p><strong>메뉴</strong> ${formatItems(order.items)}</p>
        <p><strong>요청사항</strong> ${order.request || "없음"}</p>
        <p><strong>주문시간</strong> ${order.createdAt}</p>
        <p><strong>금액</strong> ${formatPrice(order.totalPrice)}</p>
      </div>

      <div class="order-actions">
        <button data-order-id="${order.orderId}" data-status="주문 접수" class="status-btn">접수</button>
        <button data-order-id="${order.orderId}" data-status="조리중" class="status-btn">조리중</button>
        <button data-order-id="${order.orderId}" data-status="준비 완료" class="status-btn">준비완료</button>
        <button data-order-id="${order.orderId}" data-status="수령 완료" class="status-btn">수령완료</button>
        <button data-order-id="${order.orderId}" class="cancel-btn">취소</button>
        <button data-order-id="${order.orderId}" class="delete-btn">삭제</button>
      </div>
    `;

    orderList.appendChild(card);
  });

  addOrderButtonEvents();
}

function renderMenuSales(menuSales) {
  if (!menuSales || menuSales.length === 0) {
    menuSalesList.innerHTML = `
      <div class="empty-box">
        아직 판매 데이터가 없습니다.
      </div>
    `;
    return;
  }

  menuSalesList.innerHTML = "";

  menuSales.forEach((menu) => {
    const item = document.createElement("div");
    item.className = "menu-sales-card";

    item.innerHTML = `
      <div>
        <h3>${menu.name}</h3>
        <p>판매 수량: ${menu.quantity}개</p>
      </div>
      <strong>${formatPrice(menu.sales)}</strong>
    `;

    menuSalesList.appendChild(item);
  });
}

function addOrderButtonEvents() {
  document.querySelectorAll(".status-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const orderId = button.dataset.orderId;
      const status = button.dataset.status;

      await changeStatus(orderId, status);
    });
  });

  document.querySelectorAll(".cancel-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const orderId = button.dataset.orderId;

      if (confirm("이 주문을 취소하시겠습니까?")) {
        await cancelOrder(orderId);
      }
    });
  });

  document.querySelectorAll(".delete-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const orderId = button.dataset.orderId;

      if (confirm("이 주문을 완전히 삭제하시겠습니까?")) {
        await deleteOrder(orderId);
      }
    });
  });
}

async function changeStatus(orderId, status) {
  try {
    await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status })
    });

    await reloadAdminData();
  } catch (error) {
    console.error(error);
    alert("상태 변경 중 오류가 발생했습니다.");
  }
}

async function cancelOrder(orderId) {
  try {
    await fetch(`/api/orders/${orderId}/cancel`, {
      method: "PATCH"
    });

    await reloadAdminData();
  } catch (error) {
    console.error(error);
    alert("주문 취소 중 오류가 발생했습니다.");
  }
}

async function deleteOrder(orderId) {
  try {
    await fetch(`/api/orders/${orderId}`, {
      method: "DELETE"
    });

    await reloadAdminData();
  } catch (error) {
    console.error(error);
    alert("주문 삭제 중 오류가 발생했습니다.");
  }
}

async function reloadAdminData() {
  await loadOrders();
  await loadSales();
}

refreshButton.addEventListener("click", reloadAdminData);

loadBoothInfo();
reloadAdminData();