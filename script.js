document.addEventListener("DOMContentLoaded", function () {
    // 1. Mobile Navigation Menu Toggle
    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", function () {
            navLinks.classList.toggle("open");
        });
    }

    // Highlight active navigation link when clicked
    const navItems = document.querySelectorAll(".nav-item");
    for (let i = 0; i < navItems.length; i++) {
        navItems[i].addEventListener("click", function (e) {
            for (let j = 0; j < navItems.length; j++) {
                navItems[j].classList.remove("active-link");
            }
            e.currentTarget.classList.add("active-link");
            if (navLinks) {
                navLinks.classList.remove("open");
            }
        });
    }

    // 2. Product & Service Category Filtering
    const filterButtons = document.querySelectorAll(".filter-btn");
    const productCards = document.querySelectorAll(".product-card");

    for (let i = 0; i < filterButtons.length; i++) {
        filterButtons[i].addEventListener("click", function (e) {
            const selectedFilter = e.currentTarget.getAttribute("data-filter");

            for (let j = 0; j < filterButtons.length; j++) {
                filterButtons[j].classList.remove("active");
            }
            e.currentTarget.classList.add("active");

            for (let k = 0; k < productCards.length; k++) {
                const cardCategory = productCards[k].getAttribute("data-category");
                if (selectedFilter === "all" || cardCategory === selectedFilter) {
                    productCards[k].classList.remove("hidden-card");
                } else {
                    productCards[k].classList.add("hidden-card");
                }
            }
        });
    }

    // 3. Multi-Item Order List + localStorage Auto-Save & Last Order Recall
    const STORAGE_DRAFT_KEY = "kunnath_mill_order_draft_v1";
    const STORAGE_LAST_ORDER_KEY = "kunnath_mill_last_sent_order_v1";

    const orderEntries = []; // each entry: { label, unitPrice, qty }
    const orderItemsList = document.getElementById("order-items-list");
    const orderCount = document.getElementById("order-count");
    const orderTotalText = document.getElementById("order-total-text");
    const whatsappListLink = document.getElementById("whatsapp-list-link");
    const clearListBtn = document.getElementById("clear-list-btn");
    const copyOrderBtn = document.getElementById("copy-order-btn");
    const restoreLastBtn = document.getElementById("restore-last-btn");
    const draftStatusText = document.getElementById("draft-status-text");
    const catalogGrid = document.getElementById("catalog-grid");

    const orderModeEl = document.getElementById("order-mode");
    const customerNameEl = document.getElementById("customer-name");
    const customerAreaEl = document.getElementById("customer-area");

    const quickJumpBar = document.getElementById("quick-jump-bar");
    const jumpCount = document.getElementById("jump-count");
    const jumpTotal = document.getElementById("jump-total");

    let latestPlainSummary = "Hello Kunnath Rice and Flour Mill, I would like to enquire about products and milling services.";

    function saveDraftToStorage() {
        try {
            const payload = {
                items: orderEntries,
                orderMode: orderModeEl ? orderModeEl.value : "Self-Pickup at Cherpu Mill",
                customerName: customerNameEl ? customerNameEl.value : "",
                customerArea: customerAreaEl ? customerAreaEl.value : "",
                updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            };
            window.localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(payload));
            if (draftStatusText) {
                if (orderEntries.length > 0) {
                    draftStatusText.textContent = "Draft auto-saved in browser (" + payload.updatedAt + ") — safe on refresh.";
                } else {
                    draftStatusText.textContent = "Auto-saved in this browser — your list stays safe if you refresh.";
                }
            }
        } catch (err) {
            // Ignore storage errors if private browsing blocks localStorage
        }
    }

    function saveLastSentOrder() {
        if (orderEntries.length === 0) {
            return;
        }
        try {
            const payload = {
                items: JSON.parse(JSON.stringify(orderEntries)),
                orderMode: orderModeEl ? orderModeEl.value : "Self-Pickup at Cherpu Mill",
                customerName: customerNameEl ? customerNameEl.value : "",
                customerArea: customerAreaEl ? customerAreaEl.value : "",
                savedDate: new Date().toLocaleDateString()
            };
            window.localStorage.setItem(STORAGE_LAST_ORDER_KEY, JSON.stringify(payload));
            updateRestoreButtonVisibility();
        } catch (err) {
            // Ignore storage errors
        }
    }

    function updateRestoreButtonVisibility() {
        if (!restoreLastBtn) {
            return;
        }
        try {
            const rawLast = window.localStorage.getItem(STORAGE_LAST_ORDER_KEY);
            if (rawLast) {
                const parsed = JSON.parse(rawLast);
                if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
                    restoreLastBtn.classList.remove("hidden-btn");
                    restoreLastBtn.textContent = "Load Last Order (" + parsed.savedDate + ")";
                    return;
                }
            }
        } catch (err) {
            // Ignore
        }
        restoreLastBtn.classList.add("hidden-btn");
    }

    function loadDraftFromStorage() {
        try {
            const rawDraft = window.localStorage.getItem(STORAGE_DRAFT_KEY);
            if (!rawDraft) {
                return;
            }
            const parsed = JSON.parse(rawDraft);
            if (!parsed) {
                return;
            }
            if (orderModeEl && parsed.orderMode) {
                orderModeEl.value = parsed.orderMode;
            }
            if (customerNameEl && typeof parsed.customerName === "string") {
                customerNameEl.value = parsed.customerName;
            }
            if (customerAreaEl && typeof parsed.customerArea === "string") {
                customerAreaEl.value = parsed.customerArea;
            }
            if (Array.isArray(parsed.items)) {
                orderEntries.length = 0;
                for (let i = 0; i < parsed.items.length; i++) {
                    const item = parsed.items[i];
                    if (item && item.label && typeof item.unitPrice === "number" && typeof item.qty === "number") {
                        orderEntries.push({
                            label: item.label,
                            unitPrice: item.unitPrice,
                            qty: item.qty
                        });
                    }
                }
            }
        } catch (err) {
            // Ignore corrupted storage
        }
    }

    function getTotalPackCount() {
        let count = 0;
        for (let i = 0; i < orderEntries.length; i++) {
            count = count + orderEntries[i].qty;
        }
        return count;
    }

    function buildFormattedMessages() {
        const orderMode = orderModeEl ? orderModeEl.value : "Self-Pickup at Cherpu Mill";
        const custName = customerNameEl ? customerNameEl.value.trim() : "";
        const custArea = customerAreaEl ? customerAreaEl.value.trim() : "";

        if (orderEntries.length === 0) {
            latestPlainSummary = "Hello Kunnath Rice and Flour Mill, I would like to enquire about products and milling services.";
            return latestPlainSummary;
        }

        let total = 0;
        let lines = [];
        lines.push("Hello Kunnath Rice and Flour Mill,");
        lines.push("I would like to place an order (" + new Date().toLocaleDateString() + "):");
        lines.push("");
        lines.push("Order Type: " + orderMode);
        if (custName) {
            lines.push("Customer Name: " + custName);
        }
        if (custArea) {
            lines.push("Area / Pincode / Note: " + custArea);
        }
        lines.push("");
        lines.push("Items:");

        for (let i = 0; i < orderEntries.length; i++) {
            const entry = orderEntries[i];
            const lineSubtotal = entry.unitPrice * entry.qty;
            total = total + lineSubtotal;
            lines.push((i + 1) + ". " + entry.label + " x " + entry.qty + " (~Rs." + lineSubtotal + ")");
        }

        lines.push("");
        lines.push("Estimated Base Total: ~Rs." + total);
        lines.push("Note: Delivery & packing charges are excluded and will be confirmed on WhatsApp.");

        latestPlainSummary = lines.join("\n");
        return latestPlainSummary;
    }

    function updateOrderListDisplay(shouldSave) {
        if (!orderItemsList || !orderCount || !orderTotalText || !whatsappListLink) {
            return;
        }

        const totalPacks = getTotalPackCount();
        orderCount.textContent = String(totalPacks);
        orderItemsList.innerHTML = "";

        if (orderEntries.length === 0) {
            const emptyLi = document.createElement("li");
            emptyLi.className = "empty-list-msg";
            emptyLi.textContent = "No items added yet. Pick a pack size and click '+ Add to Order List' on any product or milling service above.";
            orderItemsList.appendChild(emptyLi);
            orderTotalText.textContent = "Estimated Base Total: ₹0";

            if (quickJumpBar) {
                quickJumpBar.classList.remove("visible");
            }

            const plainMsg = buildFormattedMessages();
            whatsappListLink.setAttribute("href", "https://wa.me/918075146235?text=" + encodeURIComponent(plainMsg));

            if (shouldSave !== false) {
                saveDraftToStorage();
            }
            return;
        }

        let total = 0;

        for (let i = 0; i < orderEntries.length; i++) {
            const entry = orderEntries[i];
            const lineSubtotal = entry.unitPrice * entry.qty;
            total = total + lineSubtotal;

            const li = document.createElement("li");
            li.className = "order-item-row";

            const textSpan = document.createElement("span");
            textSpan.textContent = (i + 1) + ". " + entry.label + " — ~₹" + lineSubtotal;

            const controlsDiv = document.createElement("div");
            controlsDiv.className = "order-item-controls";

            const minusBtn = document.createElement("button");
            minusBtn.type = "button";
            minusBtn.className = "qty-btn";
            minusBtn.textContent = "-";
            minusBtn.setAttribute("data-action", "dec");
            minusBtn.setAttribute("data-index", String(i));

            const qtySpan = document.createElement("span");
            qtySpan.className = "qty-count";
            qtySpan.textContent = String(entry.qty);

            const plusBtn = document.createElement("button");
            plusBtn.type = "button";
            plusBtn.className = "qty-btn";
            plusBtn.textContent = "+";
            plusBtn.setAttribute("data-action", "inc");
            plusBtn.setAttribute("data-index", String(i));

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "remove-item-btn";
            removeBtn.textContent = "Remove";
            removeBtn.setAttribute("data-action", "remove");
            removeBtn.setAttribute("data-index", String(i));

            controlsDiv.appendChild(minusBtn);
            controlsDiv.appendChild(qtySpan);
            controlsDiv.appendChild(plusBtn);
            controlsDiv.appendChild(removeBtn);

            li.appendChild(textSpan);
            li.appendChild(controlsDiv);
            orderItemsList.appendChild(li);
        }

        orderTotalText.textContent = "Estimated Base Total: ~₹" + total;

        if (quickJumpBar && jumpCount && jumpTotal) {
            jumpCount.textContent = totalPacks + (totalPacks === 1 ? " pack" : " packs");
            jumpTotal.textContent = "~₹" + total;
            quickJumpBar.classList.add("visible");
        }

        const plainMsg = buildFormattedMessages();
        whatsappListLink.setAttribute("href", "https://wa.me/918075146235?text=" + encodeURIComponent(plainMsg));

        if (shouldSave !== false) {
            saveDraftToStorage();
        }
    }

    if (catalogGrid) {
        catalogGrid.addEventListener("click", function (event) {
            const clickedBtn = event.target.closest(".add-order-btn");
            if (!clickedBtn) {
                return;
            }

            const card = clickedBtn.closest(".product-card");
            if (!card) {
                return;
            }

            const baseName = card.getAttribute("data-name");
            const selectEl = card.querySelector(".pack-select");
            const noteInput = card.querySelector(".service-note-input");

            if (!baseName || !selectEl) {
                return;
            }

            const parts = selectEl.value.split("|");
            const packSize = parts[0];
            const packPrice = parseInt(parts[1], 10);
            const customNote = noteInput ? noteInput.value.trim() : "";

            if (packSize && !isNaN(packPrice)) {
                const labelText = customNote
                    ? baseName + " - " + packSize + " [" + customNote + "]"
                    : baseName + " - " + packSize;

                let foundIndex = -1;
                for (let i = 0; i < orderEntries.length; i++) {
                    if (orderEntries[i].label === labelText && orderEntries[i].unitPrice === packPrice) {
                        foundIndex = i;
                        break;
                    }
                }

                if (foundIndex !== -1) {
                    orderEntries[foundIndex].qty = orderEntries[foundIndex].qty + 1;
                } else {
                    orderEntries.push({
                        label: labelText,
                        unitPrice: packPrice,
                        qty: 1
                    });
                }

                updateOrderListDisplay(true);

                const totalPacks = getTotalPackCount();
                clickedBtn.textContent = "Added " + packSize + " (" + totalPacks + " in list)";
                clickedBtn.classList.add("btn-added");

                window.setTimeout(function () {
                    clickedBtn.textContent = "+ Add to Order List";
                    clickedBtn.classList.remove("btn-added");
                }, 900);
            }
        });
    }

    if (orderItemsList) {
        orderItemsList.addEventListener("click", function (event) {
            const actionBtn = event.target.closest("button[data-action]");
            if (!actionBtn) {
                return;
            }

            const action = actionBtn.getAttribute("data-action");
            const idx = parseInt(actionBtn.getAttribute("data-index"), 10);
            if (isNaN(idx) || idx < 0 || idx >= orderEntries.length) {
                return;
            }

            if (action === "inc") {
                orderEntries[idx].qty = orderEntries[idx].qty + 1;
            } else if (action === "dec") {
                if (orderEntries[idx].qty > 1) {
                    orderEntries[idx].qty = orderEntries[idx].qty - 1;
                } else {
                    orderEntries.splice(idx, 1);
                }
            } else if (action === "remove") {
                orderEntries.splice(idx, 1);
            }

            updateOrderListDisplay(true);
        });
    }

    const liveFields = [orderModeEl, customerNameEl, customerAreaEl];
    for (let i = 0; i < liveFields.length; i++) {
        if (liveFields[i]) {
            liveFields[i].addEventListener("input", function () {
                updateOrderListDisplay(true);
            });
            liveFields[i].addEventListener("change", function () {
                updateOrderListDisplay(true);
            });
        }
    }

    if (whatsappListLink) {
        whatsappListLink.addEventListener("click", function () {
            saveLastSentOrder();
        });
    }

    if (copyOrderBtn) {
        copyOrderBtn.addEventListener("click", function () {
            const textToCopy = buildFormattedMessages();
            saveLastSentOrder();
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textToCopy).then(function () {
                    copyOrderBtn.textContent = "Copied!";
                    window.setTimeout(function () {
                        copyOrderBtn.textContent = "Copy Order Text";
                    }, 1200);
                });
            }
        });
    }

    if (restoreLastBtn) {
        restoreLastBtn.addEventListener("click", function () {
            try {
                const rawLast = window.localStorage.getItem(STORAGE_LAST_ORDER_KEY);
                if (!rawLast) {
                    return;
                }
                const parsed = JSON.parse(rawLast);
                if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
                    orderEntries.length = 0;
                    for (let i = 0; i < parsed.items.length; i++) {
                        orderEntries.push({
                            label: parsed.items[i].label,
                            unitPrice: parsed.items[i].unitPrice,
                            qty: parsed.items[i].qty
                        });
                    }
                    if (orderModeEl && parsed.orderMode) {
                        orderModeEl.value = parsed.orderMode;
                    }
                    if (customerNameEl && typeof parsed.customerName === "string") {
                        customerNameEl.value = parsed.customerName;
                    }
                    if (customerAreaEl && typeof parsed.customerArea === "string") {
                        customerAreaEl.value = parsed.customerArea;
                    }
                    updateOrderListDisplay(true);
                    if (draftStatusText) {
                        draftStatusText.textContent = "Loaded your last order from " + parsed.savedDate + ".";
                    }
                }
            } catch (err) {
                // Ignore
            }
        });
    }

    if (clearListBtn) {
        clearListBtn.addEventListener("click", function () {
            orderEntries.length = 0;
            updateOrderListDisplay(true);
        });
    }

    // Initialize saved draft & last-order button on page load
    loadDraftFromStorage();
    updateRestoreButtonVisibility();
    updateOrderListDisplay(false);
});
