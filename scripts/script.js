//rendering table and menu data dynamically
let tablesListEl = document.querySelector(".tables-list");
let menuListEl = document.querySelector(".menu-list");

//rendering table data
function renderTables() {
  
  tablesListEl.innerHTML = "";
  tables.forEach(function (table) {
    let tableCard = document.createElement("div");
    tableCard.className = "table-card";

    if (table.isActive) {
      tableCard.classList.add("active");
    }
  tableCard.setAttribute("data-table-id", table.id);
  tableCard.innerHTML = `
      <h3>${table.name}</h3>
      <p>₹${table.totalAmount} | Items: ${table.totalItems}</p>
    `;
     tablesListEl.appendChild(tableCard);
  });
}

//rendering menu data
function renderMenu() {

  menuListEl.innerHTML = "";

  menu.forEach(function (item) {
let menuItemEl = document.createElement("div");
menuItemEl.className = "menu-item";
menuItemEl.setAttribute("draggable", "true");
menuItemEl.setAttribute("data-menu-id", item.id);


    menuItemEl.innerHTML = `
      <div>
        <h3>${item.name}</h3>
        <span class="menu-type">${item.category}</span>
      </div>
      <span class="price">₹${item.price}</span>
    `;

    menuListEl.appendChild(menuItemEl);
  });
}

//initial loading of tables and menu
loadFromLocalStorage();
renderTables();
renderMenu();

//setting table to be active(table with menu items)
function setActiveTable(tableId) {
  activeTableId = tableId;
  tables.forEach(function (table) {
    table.isActive = table.id === tableId;
  });
  console.log("Active Table:", activeTableId);
}

//function to add menu items to table
function addItemToTable(tableId, menuItemId) {
  let table = tables.find(function (t) {
    return t.id === tableId;
  });

  let menuItem = menu.find(function (item) {
    return item.id === menuItemId;
  });

  if (!table || !menuItem) {
    console.log("Invalid table or menu item");
    return;
  }
  table.isActive = true;
  let existingItem = table.orders.find(function (order) {
    return order.id === menuItem.id;
  });
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    table.orders.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: 1,
    });
  }
  calculateTotals(table);
  saveToLocalStorage();
  console.log("Added:", menuItem.name, "to", table.name);
  console.log(table);
}

//calculating bill of a table
function calculateTotals(table) {
  let totalAmount = 0;
  let totalItems = 0;

  table.orders.forEach(function (order) {
    totalAmount += order.price * order.quantity;
    totalItems += order.quantity;
  });

  table.totalAmount = totalAmount;
  table.totalItems = totalItems;
}


//selecting table to add menu items
tablesListEl.addEventListener("click", function (event) {
  let tableCard = event.target.closest(".table-card");

  if (!tableCard) return;
  let tableId = Number(tableCard.getAttribute("data-table-id"));
  setActiveTable(tableId);
  renderTables();
  saveToLocalStorage();
  openOrderModal(tableId);
});

//adding menu items to table by clicking(not by drag and drop)
menuListEl.addEventListener("click", function (event) {
  let menuItemEl = event.target.closest(".menu-item");
  if (!menuItemEl) return;
  if (activeTableId === null) {
    alert("Please select a table first");
    return;
  }
  let menuItemId = Number(menuItemEl.getAttribute("data-menu-id"));
  addItemToTable(activeTableId, menuItemId);
  renderTables();
});


//modal to display menu items on a selected table 
let modalOverlay = document.querySelector(".modal-overlay");
let modalTitle = document.querySelector(".modal-header h3");
let modalBody = document.querySelector(".modal-body");
let closeModalBtn = document.querySelector(".close-btn");


//open modal containing table order items and quantity controls 
function openOrderModal(tableId) {
  let table = tables.find(function (t) {
    return t.id === tableId;
  });

  if (!table) return;

  modalTitle.textContent = table.name + " Order Details";

  if (table.orders.length === 0) {
    modalBody.innerHTML = "<p>No items added yet.</p>";
  } else {
    let html = `
      <table width="100%">
        <thead>
          <tr>
            <th align="left">Item</th>
            <th>Qty</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
    `;

    table.orders.forEach(function (order) {
      html += `
        <tr>
          <td>${order.name}</td>
          <td>
            <button class="qty-btn" data-action="dec" data-id="${
              order.id
            }">−</button>
            ${order.quantity}
            <button class="qty-btn" data-action="inc" data-id="${
              order.id
            }">+</button>
            <button class="delete-btn" data-id="${order.id}">Delete Item</button>
          </td>
          <td>₹${order.price * order.quantity}</td>
         
        </tr>
      `;
    });

    html += `
        </tbody>
      </table>
      <hr />
      <strong>Total: ₹${table.totalAmount}</strong>
    `;

    modalBody.innerHTML = html;
  }

  modalOverlay.classList.remove("hidden");
}

//handling quantity of items on table
modalBody.addEventListener("click", function (event) {
  let target = event.target;

  let table = tables.find(function (t) {
    return t.id === activeTableId;
  });

  if (!table) return;

 
  if (target.classList.contains("qty-btn")) {
    let action = target.getAttribute("data-action");
    let itemId = Number(target.getAttribute("data-id"));

    let orderItem = table.orders.find(function (item) {
      return item.id === itemId;
    });

    if (!orderItem) return;

    if (action === "inc") {
      orderItem.quantity += 1;
    }

    if (action === "dec") {
      orderItem.quantity -= 1;

      if (orderItem.quantity === 0) {
        table.orders = table.orders.filter(function (item) {
          return item.id !== itemId;
        });
      }
    }

    calculateTotals(table);
    renderTables();
    openOrderModal(activeTableId);
    saveToLocalStorage(); // if you added persistence
  }

 
  if (target.classList.contains("delete-btn")) {
    let itemId = Number(target.getAttribute("data-id"));

    table.orders = table.orders.filter(function (item) {
      return item.id !== itemId;
    });

    calculateTotals(table);
    renderTables();
    openOrderModal(activeTableId);
    saveToLocalStorage(); // if using localStorage
  }
});


//function to generate bill
function generateBill(table) {
  let billDetails = {
    tableName: table.name,
    items: [],
    totalAmount: table.totalAmount,
    generatedAt: new Date().toLocaleString()
  };

  table.orders.forEach(function (order) {
    billDetails.items.push({
      name: order.name,
      quantity: order.quantity,
      price: order.price,
      total: order.price * order.quantity
    });
  });
  return billDetails;
}

//clearing table after generating bill
function clearTableSession(table) {
  table.orders = [];
  table.totalAmount = 0;
  table.totalItems = 0;
  table.isActive = false;

  activeTableId = null;
}


document.querySelector(".btn-danger").addEventListener("click", function () {
  if (activeTableId === null) return;

  let table = tables.find((t) => t.id === activeTableId);
  if (!table || table.orders.length === 0) return;

  openBillModal(table);
});

//closing modal overlayed
closeModalBtn.addEventListener("click", function () {
  modalOverlay.classList.add("hidden");
});


//implementing drag start event on menu items
menuListEl.addEventListener("dragstart", function (event) {
  let menuItemEl = event.target.closest(".menu-item");
  if (!menuItemEl) return;
  let menuItemId = menuItemEl.getAttribute("data-menu-id");
  event.dataTransfer.setData("menuItemId", menuItemId);
});

//implementing dragover property on tables
tablesListEl.addEventListener("dragover", function (event) {
  event.preventDefault(); // REQUIRED to allow drop
});

//drop event on tables to add menu items to it 
tablesListEl.addEventListener("drop", function (event) {
  let tableCard = event.target.closest(".table-card");
  if (!tableCard) return;
  let tableId = Number(tableCard.getAttribute("data-table-id"));
  let menuItemId = Number(event.dataTransfer.getData("menuItemId"));
  setActiveTable(tableId);
  addItemToTable(tableId, menuItemId);
  renderTables();
});


//selecting elements to filter tables and menu items by menu name and category
let tableSearchInput = document.querySelector(".table-search");
let menuSearchInput = document.querySelector(".menu-search");


//table search functionality
tableSearchInput.addEventListener("input", function () {
  let searchText = tableSearchInput.value.toLowerCase();

  let filteredTables = tables.filter(function (table) {
    return table.name.toLowerCase().includes(searchText);
  });

  renderFilteredTables(filteredTables);
});

function renderFilteredTables(filteredTables) {
  tablesListEl.innerHTML = "";

  filteredTables.forEach(function (table) {
    let tableCard = document.createElement("div");
    tableCard.className = "table-card";

    if (table.isActive) {
      tableCard.classList.add("active");
    }

    tableCard.setAttribute("data-table-id", table.id);

    tableCard.innerHTML = `
      <h3>${table.name}</h3>
      <p>₹${table.totalAmount} | Items: ${table.totalItems}</p>
    `;

    tablesListEl.appendChild(tableCard);
  });
}

//menu search functionality by menu name and category
menuSearchInput.addEventListener("input", function () {
  let searchText = menuSearchInput.value.toLowerCase();

  let filteredMenu = menu.filter(function (item) {
    return (
      item.name.toLowerCase().includes(searchText) ||
      item.category.toLowerCase().includes(searchText)
    );
  });

  renderFilteredMenu(filteredMenu);
});

//rendering only filtered items on UI
function renderFilteredMenu(filteredMenu) {
  menuListEl.innerHTML = "";

  filteredMenu.forEach(function (item) {
    let menuItemEl = document.createElement("div");
    menuItemEl.className = "menu-item";
    menuItemEl.setAttribute("draggable", "true");
    menuItemEl.setAttribute("data-menu-id", item.id);

    menuItemEl.innerHTML = `
      <div>
        <h3>${item.name}</h3>
        <span class="menu-type">${item.category}</span>
      </div>
      <span class="price">₹${item.price}</span>
    `;

    menuListEl.appendChild(menuItemEl);
  });
}

//local storage of items added onto table to persist data and waiter to get rid of data loss from refreshing
function saveToLocalStorage() {
  localStorage.setItem("tables", JSON.stringify(tables));
  localStorage.setItem("menu", JSON.stringify(menu));
  localStorage.setItem("activeTableId", activeTableId);
}


function loadFromLocalStorage() {
  let storedTables = localStorage.getItem("tables");
  let storedMenu = localStorage.getItem("menu");
  let storedActiveTableId = localStorage.getItem("activeTableId");

  if (storedTables) {
    tables = JSON.parse(storedTables);
  }

  if (storedMenu) {
    menu = JSON.parse(storedMenu);
  }

  if (storedActiveTableId !== null) {
    activeTableId = Number(storedActiveTableId);
  }
}



//adding functionality to add new tables and menu items through forms 
let formModal = document.getElementById("formModal");
let formModalTitle = document.getElementById("formModalTitle");
let tableForm = document.getElementById("tableForm");
let menuForm = document.getElementById("menuForm");
let closeFormModalBtn = document.getElementById("closeFormModal");
let dynamicForm = document.getElementById("dynamicForm");

let addTableBtn = document.querySelector(".add-table-btn");
let addMenuBtn = document.querySelector(".add-menu-btn");

let currentFormType = null;

addTableBtn.addEventListener("click", function () {
  currentFormType = "table";
  openFormModal();
});

addMenuBtn.addEventListener("click", function () {
  currentFormType = "menu";
  openFormModal();
});



function openFormModal() {
  formModal.classList.remove("hidden");

  tableForm.classList.add("hidden");
  menuForm.classList.add("hidden");

  if (currentFormType === "table") {
    formModalTitle.textContent = "Add New Table";
    tableForm.classList.remove("hidden");
  }

  if (currentFormType === "menu") {
    formModalTitle.textContent = "Add New Menu Item";
    menuForm.classList.remove("hidden");
  }
}

//open form to add new tables and menu items
closeFormModalBtn.addEventListener("click", function () {
  formModal.classList.add("hidden");
  dynamicForm.reset();
});


dynamicForm.addEventListener("submit", function (event) {
  event.preventDefault();

  if (currentFormType === "table") {
    let tableName = document.getElementById("tableNameInput").value.trim();
    if (!tableName) return alert("Enter table name");

    tables.push({
      id: Date.now(),
      name: tableName,
      isActive: false,
      orders: [],
      totalAmount: 0,
      totalItems: 0,
    });

    renderTables();
  }

  if (currentFormType === "menu") {
    let name = document.getElementById("menuNameInput").value.trim();
    let category = document.getElementById("menuCategoryInput").value.trim();
    let price = Number(document.getElementById("menuPriceInput").value);

    if (!name || !category || !price) {
      return alert("Fill all menu fields");
    }

    menu.push({
      id: Date.now(),
      name,
      category,
      price,
    });
    renderMenu();
  }

  saveToLocalStorage();
  dynamicForm.reset();
  formModal.classList.add("hidden");
});


//bill modal references

let billModal = document.getElementById("billModal");
let closeBillModalBtn = document.getElementById("closeBillModal");
let cancelBillBtn = document.getElementById("cancelBill");

let billTableNameEl = document.getElementById("billTableName");
let billDateEl = document.getElementById("billDate");
let billItemsEl = document.getElementById("billItems");
let billGrandTotalEl = document.getElementById("billGrandTotal");

let confirmBillBtn = document.getElementById("confirmBill");


//open bill model with data

function openBillModal(table) {

  billTableNameEl.textContent = table.name;
  billDateEl.textContent = new Date().toLocaleString();

  
  billItemsEl.innerHTML = "";

  table.orders.forEach(function (item) {
    let row = document.createElement("tr");

    row.innerHTML = `
      <td>${item.name}</td>
      <td>${item.quantity}</td>
      <td>₹${item.price}</td>
      <td>₹${item.price * item.quantity}</td>
    `;

    billItemsEl.appendChild(row);
  });

  
  billGrandTotalEl.textContent = `₹${table.totalAmount}`;

  billModal.classList.remove("hidden");
}

closeBillModalBtn.addEventListener("click", closeBillModal);
cancelBillBtn.addEventListener("click", closeBillModal);

function closeBillModal() {
  billModal.classList.add("hidden");
}

confirmBillBtn.addEventListener("click", function () {
  let table = tables.find((t) => t.id === activeTableId);
  if (!table) return;

  clearTableSession(table);
  saveToLocalStorage();

  renderTables();

  billModal.classList.add("hidden");
  document
    .querySelector(".modal-overlay:not(#billModal)")
    .classList.add("hidden");
});


//print bill
let printBillBtn = document.getElementById("printBill");

printBillBtn.addEventListener("click", function () {
  window.print();
});
