const params = new URLSearchParams(window.location.search);
const boothId = params.get("boothId") || "ai";

const boothTitle = document.getElementById("boothTitle");
const boothDesc = document.getElementById("boothDesc");
const menuList = document.getElementById("menuList");
const totalPriceEl = document.getElementById("totalPrice");
const orderButton = document.getElementById("orderButton");
const orderResult = document.getElementById("orderResult");

const customerNameInput = document.getElementById("customerName");
const phoneInput = document.getElementById("phone");
const requestInput = document.getElementById("request");

let menus = [];
let quantities = {};

function formatPrice(price) {
  return price.toLocaleString("ko-KR") + "원";
}

async function loadBoothInfo() {
  try {
    const boothRes = await fetch(`/api/booths/${boothId}`);
    const booth = await boothRes.json();

    boothTitle.textContent = `${booth.name} 주문`;
    boothDesc.textContent = booth.description;

    const menuRes = await fetch(`/api/booths/${boothId}/menus`);
    menus = await menuRes.json();

    menus.forEach((menu) => {
      quantities[menu.menuId] = 0;
    });

    renderMenus();
    updateTotalPrice();
  } catch (error) {
    console.error(error);
    boothTitle.textContent = "부스 정보를 불러오지 못했습니다.";
    boothDesc.textContent = "서버 상태를 확인해주세요.";
    menuList.textContent = "메뉴 로딩 실패";
  }
}

function renderMenus() {
  menuList.innerHTML = "";

  menus.forEach((menu) => {
    const menuCard = document.createElement("div");
    menuCard.className = "menu-card";

    menuCard.innerHTML = `
      <div class="menu-info">
        <h3>${menu.name}</h3>
        <p>${formatPrice(menu.price)}</p>
      </div>

      <div class="quantity-control">
        <button type="button" class="qty-btn minus" data-menu-id="${menu.menuId}">-</button>
        <span id="qty-${menu.menuId}">0</span>
        <button type="button" class="qty-btn plus" data-menu-id="${menu.menuId}">+</button>
      </div>
    `;

    menuList.appendChild(menuCard);
  });

  document.querySelectorAll(".plus").forEach((button) => {
    button.addEventListener("click", () => {
      const menuId = button.dataset.menuId;
      quantities[menuId]++;
      updateQuantity(menuId);
    });
  });

  document.querySelectorAll(".minus").forEach((button) => {
    button.addEventListener("click", () => {
      const menuId = button.dataset.menuId;

      if (quantities[menuId] > 0) {
        quantities[menuId]--;
      }

      updateQuantity(menuId);
    });
  });
}

function updateQuantity(menuId) {
  document.getElementById(`qty-${menuId}`).textContent = quantities[menuId];
  updateTotalPrice();
}

function updateTotalPrice() {
  let total = 0;

  menus.forEach((menu) => {
    total += menu.price * quantities[menu.menuId];
  });

  totalPriceEl.textContent = formatPrice(total);
}

function getSelectedItems() {
  return Object.keys(quantities)
    .filter((menuId) => quantities[menuId] > 0)
    .map((menuId) => ({
      menuId,
      quantity: quantities[menuId]
    }));
}

async function submitOrder() {
  const selectedItems = getSelectedItems();
  const customerName = customerNameInput.value.trim();
  const phone = phoneInput.value.trim();
  const request = requestInput.value.trim();

  if (selectedItems.length === 0) {
    alert("메뉴를 하나 이상 선택해주세요.");
    return;
  }

  if (!customerName) {
    alert("주문자 이름을 입력해주세요.");
    customerNameInput.focus();
    return;
  }

  if (!phone) {
    alert("전화번호 뒷자리를 입력해주세요.");
    phoneInput.focus();
    return;
  }

  if (phone.length !== 4 || isNaN(Number(phone))) {
    alert("전화번호 뒷자리 4자리를 숫자로 입력해주세요.");
    phoneInput.focus();
    return;
  }

  const orderData = {
    boothId,
    customerName,
    phone,
    request,
    items: selectedItems
  };

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(orderData)
    });

    const result = await res.json();

    if (!res.ok) {
      alert(result.message || "주문 중 오류가 발생했습니다.");
      return;
    }

    const order = result.order;

    orderResult.classList.remove("hidden");
    orderResult.innerHTML = `
      <h3>주문이 완료되었습니다!</h3>
      <p><strong>주문번호</strong>: ${order.orderId}</p>
      <p><strong>부스</strong>: ${order.boothName}</p>
      <p><strong>총 금액</strong>: ${formatPrice(order.totalPrice)}</p>
      <p><strong>주문 상태</strong>: ${order.status}</p>
      <a class="small-button" href="./lookup.html?orderId=${order.orderId}">주문 상태 조회하기</a>
      <a class="small-button" href="./admin.html?boothId=${boothId}">관리자 페이지에서 확인하기</a>
    `;

    orderButton.disabled = true;
    orderButton.textContent = "주문 완료";
  } catch (error) {
    console.error(error);
    alert("서버 연결 중 오류가 발생했습니다.");
  }
}

orderButton.addEventListener("click", submitOrder);

loadBoothInfo();