const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

// JSON 요청 body 읽기
app.use(express.json());

// public 폴더 정적 파일 제공
app.use(express.static(path.join(__dirname, "public")));

// 데이터 파일 경로
const boothsPath = path.join(__dirname, "data", "booths.json");
const menusPath = path.join(__dirname, "data", "menus.json");
const ordersPath = path.join(__dirname, "data", "orders.json");

// JSON 파일 읽기 함수
function readJson(filePath) {
  const data = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(data);
}

// JSON 파일 저장 함수
function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// 메인 페이지
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// 전체 부스 목록 조회
app.get("/api/booths", (req, res) => {
  const booths = readJson(boothsPath);
  res.json(booths);
});

// 특정 부스 조회
app.get("/api/booths/:boothId", (req, res) => {
  const { boothId } = req.params;

  const booths = readJson(boothsPath);
  const booth = booths.find((item) => item.boothId === boothId);

  if (!booth) {
    return res.status(404).json({
      message: "해당 부스를 찾을 수 없습니다."
    });
  }

  res.json(booth);
});

// 특정 부스 메뉴 조회
app.get("/api/booths/:boothId/menus", (req, res) => {
  const { boothId } = req.params;

  const menus = readJson(menusPath);
  const boothMenus = menus.filter((menu) => menu.boothId === boothId);

  res.json(boothMenus);
});

// 주문번호 생성 함수
function createOrderId(boothId, orders) {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");

  const dateText = `${yyyy}${mm}${dd}`;

  const boothOrdersToday = orders.filter((order) => {
    return order.boothId === boothId && order.orderId.includes(dateText);
  });

  const orderNumber = String(boothOrdersToday.length + 1).padStart(3, "0");

  return `H${dateText}-${boothId}-${orderNumber}`;
}

// 주문 생성
app.post("/api/orders", (req, res) => {
  const { boothId, customerName, phone, items, request } = req.body;

  if (!boothId || !customerName || !phone || !items || items.length === 0) {
    return res.status(400).json({
      message: "주문 정보가 부족합니다."
    });
  }

  const booths = readJson(boothsPath);
  const menus = readJson(menusPath);
  const orders = readJson(ordersPath);

  const booth = booths.find((item) => item.boothId === boothId);

  if (!booth) {
    return res.status(404).json({
      message: "해당 부스를 찾을 수 없습니다."
    });
  }

  let totalPrice = 0;

  const orderItems = items.map((item) => {
    const menu = menus.find((menuItem) => menuItem.menuId === item.menuId);

    if (!menu) {
      throw new Error("존재하지 않는 메뉴가 포함되어 있습니다.");
    }

    const quantity = Number(item.quantity);
    const itemTotal = menu.price * quantity;
    totalPrice += itemTotal;

    return {
      menuId: menu.menuId,
      name: menu.name,
      price: menu.price,
      quantity: quantity,
      itemTotal: itemTotal
    };
  });

  const newOrder = {
    orderId: createOrderId(boothId, orders),
    boothId: booth.boothId,
    boothName: booth.name,
    customerName,
    phone,
    items: orderItems,
    totalPrice,
    request: request || "",
    status: "주문 접수",
    createdAt: new Date().toLocaleString("ko-KR")
  };

  orders.push(newOrder);
  writeJson(ordersPath, orders);

  res.status(201).json({
    message: "주문이 완료되었습니다.",
    order: newOrder
  });
});

// 주문번호로 주문 조회
app.get("/api/orders/:orderId", (req, res) => {
  const { orderId } = req.params;

  const orders = readJson(ordersPath);
  const order = orders.find((item) => item.orderId === orderId);

  if (!order) {
    return res.status(404).json({
      message: "해당 주문을 찾을 수 없습니다."
    });
  }

  res.json(order);
});

// 관리자: 특정 부스 주문 내역 조회
app.get("/api/admin/:boothId/orders", (req, res) => {
  const { boothId } = req.params;

  const orders = readJson(ordersPath);
  const boothOrders = orders.filter((order) => order.boothId === boothId);

  res.json(boothOrders);
});

// 주문 상태 변경
app.patch("/api/orders/:orderId/status", (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;

  const allowedStatus = ["주문 접수", "조리중", "준비 완료", "수령 완료", "취소됨"];

  if (!allowedStatus.includes(status)) {
    return res.status(400).json({
      message: "올바르지 않은 주문 상태입니다."
    });
  }

  const orders = readJson(ordersPath);
  const orderIndex = orders.findIndex((order) => order.orderId === orderId);

  if (orderIndex === -1) {
    return res.status(404).json({
      message: "해당 주문을 찾을 수 없습니다."
    });
  }

  orders[orderIndex].status = status;
  writeJson(ordersPath, orders);

  res.json({
    message: "주문 상태가 변경되었습니다.",
    order: orders[orderIndex]
  });
});

// 주문 취소
app.patch("/api/orders/:orderId/cancel", (req, res) => {
  const { orderId } = req.params;

  const orders = readJson(ordersPath);
  const orderIndex = orders.findIndex((order) => order.orderId === orderId);

  if (orderIndex === -1) {
    return res.status(404).json({
      message: "해당 주문을 찾을 수 없습니다."
    });
  }

  orders[orderIndex].status = "취소됨";
  writeJson(ordersPath, orders);

  res.json({
    message: "주문이 취소되었습니다.",
    order: orders[orderIndex]
  });
});

// 주문 삭제
app.delete("/api/orders/:orderId", (req, res) => {
  const { orderId } = req.params;

  const orders = readJson(ordersPath);
  const orderIndex = orders.findIndex((order) => order.orderId === orderId);

  if (orderIndex === -1) {
    return res.status(404).json({
      message: "해당 주문을 찾을 수 없습니다."
    });
  }

  const deletedOrder = orders.splice(orderIndex, 1)[0];
  writeJson(ordersPath, orders);

  res.json({
    message: "주문이 삭제되었습니다.",
    order: deletedOrder
  });
});

// 관리자: 특정 부스 매출 조회
app.get("/api/admin/:boothId/sales", (req, res) => {
  const { boothId } = req.params;

  const orders = readJson(ordersPath);
  const boothOrders = orders.filter((order) => order.boothId === boothId);

  const validOrders = boothOrders.filter((order) => order.status !== "취소됨");

  const totalSales = validOrders.reduce((sum, order) => {
    return sum + order.totalPrice;
  }, 0);

  const menuSales = {};

  validOrders.forEach((order) => {
    order.items.forEach((item) => {
      if (!menuSales[item.menuId]) {
        menuSales[item.menuId] = {
          menuId: item.menuId,
          name: item.name,
          quantity: 0,
          sales: 0
        };
      }

      menuSales[item.menuId].quantity += item.quantity;
      menuSales[item.menuId].sales += item.itemTotal;
    });
  });

  res.json({
    boothId,
    orderCount: boothOrders.length,
    validOrderCount: validOrders.length,
    cancelCount: boothOrders.length - validOrders.length,
    totalSales,
    menuSales: Object.values(menuSales)
  });
});

app.use("/api", (req, res) => {
  res.status(404).json({
    message: "존재하지 않는 API 주소입니다."
  });
});

app.use((req, res) => {
  res.status(404).send(`
    <h1>404 - 페이지를 찾을 수 없습니다.</h1>
    <p><a href="/">메인 페이지로 돌아가기</a></p>
  `);
});

app.listen(PORT, () => {
  console.log(`서버 실행 중: http://localhost:${PORT}`);
});