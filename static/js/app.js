// ---- Simple cart using localStorage ----
(function () {
  const CART_KEY = "yb_cart";

  function readCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || { items: [] };
    } catch (e) {
      return { items: [] };
    }
  }

  function writeCart(c) {
    localStorage.setItem(CART_KEY, JSON.stringify(c));
  }

  const Cart = {
    get() {
      return readCart();
    },
    count() {
      return readCart().items.reduce((sum, i) => sum + (i.qty || 0), 0);
    },
    add(item) {
      const cart = readCart();
      const key = `${item.sku}|${item.size}|${item.colorHex}`;
      const existing = cart.items.find(
        (i) => `${i.sku}|${i.size}|${i.colorHex}` === key
      );
      if (existing) {
        existing.qty += item.qty || 1;
      } else {
        cart.items.push({ ...item, qty: item.qty || 1 });
      }
      writeCart(cart);
      updateMini();
    },
    update(index, qty) {
      const cart = readCart();
      if (cart.items[index]) {
        if (qty <= 0) cart.items.splice(index, 1);
        else cart.items[index].qty = qty;
        writeCart(cart);
      }
      updateMini();
    },
    clear() {
      writeCart({ items: [] });
      updateMini();
    }
  };

  // expose globally so other scripts can use it
  window.Cart = Cart;

  function formatPKR(n) {
    const num = Number(n || 0);
    try {
      return "Rs. " + new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(num);
    } catch (e) {
      return "Rs. " + num;
    }
  }

  function updateMini() {
    document.querySelectorAll("[data-mini-cart]").forEach((el) => {
      el.textContent = Cart.count();
    });
  }

  // Handle Add to cart buttons (event delegation)
  function handleAdd(btn) {
    const wrap = btn.closest("[data-product]");
    const item = {
      sku: btn.dataset.sku || wrap?.dataset.sku || "SKU",
      title: btn.dataset.title || wrap?.dataset.title || "Bedsheet",
      price: parseInt(btn.dataset.price || wrap?.dataset.price || "0", 10),
      size: btn.dataset.size || "Queen",
      colorName: btn.dataset.colorName || "Default",
      colorHex: btn.dataset.colorHex || "#000000",
      image: wrap?.querySelector("img")?.getAttribute("src") || ""
    };
    item.qty = 1;
    Cart.add(item);
    alert("Added to cart");
  }

  // Render cart page
  function renderCart(root) {
    const cart = Cart.get();
    if (!cart.items.length) {
      root.innerHTML =
        `<p>Your cart is empty. <a href="/">Browse products</a>.</p>`;
      return;
    }

    let subtotal = 0;
    const itemsHtml = cart.items
      .map((item, idx) => {
        const line = item.price * item.qty;
        subtotal += line;
        return `
<div class="cart-line" data-index="${idx}"
     style="display:flex;align-items:flex-start;gap:1rem;padding:1rem 0;border-bottom:1px solid #e5e7eb;">
  <div style="width:72px;height:72px;flex:0 0 72px;border-radius:0.5rem;overflow:hidden;background:#f3f4f6;">
    ${item.image ? `<img src="${item.image}" alt="${item.title}" style="width:100%;height:100%;object-fit:cover;">` : ""}
  </div>
  <div style="flex:1 1 auto;">
    <div style="display:flex;justify-content:space-between;gap:.75rem;">
      <div>
        <div style="font-weight:600;margin-bottom:.25rem;">${item.title}</div>
        <div class="muted" style="font-size:.85rem;color:#6b7280;">
          SKU: ${item.sku}<br>
          Size: ${item.size} ·
          <span style="display:inline-flex;align-items:center;gap:.35rem;">
            <span style="display:inline-block;width:12px;height:12px;border-radius:999px;background:${item.colorHex};border:1px solid #e5e7eb;"></span>
            ${item.colorName}
          </span>
        </div>
      </div>
      <div style="text-align:right;min-width:90px;">
        <div style="font-weight:600;">${formatPKR(line)}</div>
        <div style="font-size:.8rem;color:#6b7280;">${formatPKR(item.price)} each</div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:.6rem;gap:.75rem;">
      <div>
        <label style="font-size:.8rem;color:#6b7280;">Qty</label>
        <input class="cart-qty" type="number" min="1" value="${item.qty}"
               style="width:72px;margin-left:.25rem;padding:.25rem .4rem;border-radius:.375rem;border:1px solid #d1d5db;">
      </div>
      <button class="link" data-remove type="button"
              style="margin-left:auto;font-size:.85rem;color:#6b7280;text-decoration:underline;background:none;border:none;cursor:pointer;">
        Remove
      </button>
    </div>
  </div>
</div>`;
      })
      .join("");

    root.innerHTML = `
<div style="display:flex;flex-wrap:wrap;gap:2rem;align-items:flex-start;">
  <!-- LEFT: items -->
  <div style="flex:1 1 60%;min-width:260px;">
    <h1 style="font-size:1.4rem;margin-bottom:.5rem;">Your cart</h1>
    <p style="font-size:.85rem;color:#6b7280;margin-bottom:.75rem;">
      Review your items before checkout.
    </p>
    <div style="border-radius:.75rem;border:1px solid #e5e7eb;padding:1rem 1.25rem;background:#ffffff;">
      ${itemsHtml}
    </div>
  </div>

  <!-- RIGHT: summary -->
  <aside style="flex:0 0 320px;max-width:100%;">
    <div style="border-radius:.75rem;border:1px solid #e5e7eb;padding:1rem 1.25rem;background:#ffffff;">
      <div style="display:flex;justify-content:space-between;margin-bottom:.4rem;font-size:.9rem;">
        <span>Subtotal</span>
        <span>${formatPKR(subtotal)}</span>
      </div>
      <div style="height:1px;background:#e5e7eb;margin:.6rem 0;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.9rem;font-weight:600;">
        <span>Total (Cash on Delivery)</span>
        <span>${formatPKR(subtotal)}</span>
      </div>
      <button class="btn" type="button"
              style="width:100%;justify-content:center;"
              onclick="window.location.href='/checkout'">
        Proceed to checkout
      </button>
      <p class="muted" style="font-size:.8rem;margin-top:.5rem;color:#6b7280;">
        Cash on Delivery is available on all orders.
      </p>
    </div>
  </aside>
</div>`;

    // qty change
    root.querySelectorAll(".cart-qty").forEach((input) => {
      input.addEventListener("change", (e) => {
        const row = e.target.closest(".cart-line");
        const index = parseInt(row.dataset.index, 10);
        const qty = Math.max(1, parseInt(e.target.value || "1", 10));
        Cart.update(index, qty);
        renderCart(root);
      });
    });

    // remove
    root.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const row = e.target.closest(".cart-line");
        const index = parseInt(row.dataset.index, 10);
        Cart.update(index, 0);
        renderCart(root);
      });
    });
  }


  // Render checkout summary (with delivery)
  function renderCheckout(root) {
    const cart = Cart.get();
    if (!cart.items.length) {
      root.innerHTML = "<p>Your cart is empty.</p>";
      return;
    }

    let subtotal = 0;
    const itemsHtml = cart.items
      .map((item) => {
        const line = item.price * item.qty;
        subtotal += line;
        return `<li>
  <span>${item.title} × ${item.qty}</span>
  <span>${formatPKR(line)}</span>
</li>`;
      })
      .join("");

    const delivery = subtotal >= 5000 ? 0 : 250;
    const total = subtotal + delivery;
    const deliveryLabel = delivery === 0 ? "Free (over Rs. 5,000)" : formatPKR(delivery);

    root.innerHTML = `
<ul class="summary-list">
  ${itemsHtml}
</ul>
<p><strong>Subtotal:</strong> ${formatPKR(subtotal)}</p>
<p><strong>Delivery:</strong> ${deliveryLabel}</p>
<p><strong>Total (Cash on Delivery):</strong> ${formatPKR(total)}</p>
<p class="muted">You’ll pay in cash when your order arrives.</p>`;
  }

  document.addEventListener("DOMContentLoaded", function () {
    updateMini();

    // global add-to-cart handler
    document.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-add-to-cart]");
      if (btn) {
        e.preventDefault();
        handleAdd(btn);
      }
    });

    // cart page
    const cartRoot = document.getElementById("cartRoot");
    if (cartRoot) renderCart(cartRoot);

    // checkout page
    const checkoutRoot = document.getElementById("checkoutSummary");
    if (checkoutRoot) renderCheckout(checkoutRoot);

    // COD order submit (on checkout page)
    const codForm = document.getElementById("codForm");
    if (codForm) {
      const statusEl = document.getElementById("codStatus");

      codForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const cart = Cart.get();
        if (!cart.items.length) {
          alert("Your cart is empty. Please add some items first.");
          return;
        }

        const name = document.getElementById("name").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const email = document.getElementById("email").value.trim();
        const address = document.getElementById("address").value.trim();
        const city = document.getElementById("city").value.trim();

        if (!name || !phone || !address || !city) {
          if (statusEl) statusEl.textContent = "Please fill in all required fields.";
          else alert("Please fill in all required fields.");
          return;
        }

        // calculate totals again for safety
        let subtotal = 0;
        cart.items.forEach((item) => {
          subtotal += (item.price || 0) * (item.qty || 1);
        });
        const delivery = subtotal >= 5000 ? 0 : 250;
        const total = subtotal + delivery;

        const order = {
          customer: { name, phone, email, address, city },
          cart: {
            items: cart.items,
            subtotal,
            delivery,
            total
          }
        };

        if (statusEl) statusEl.textContent = "Placing your order...";

        try {
          const res = await fetch("/api/order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(order)
          });

          if (!res.ok) {
            if (statusEl) statusEl.textContent = "Server error. Please try again.";
            else alert("Server error. Please try again.");
            return;
          }

          const json = await res.json().catch(() => ({}));

          if (json.ok) {
            alert("Order placed! You will pay Cash on Delivery.");
            Cart.clear();
            if (statusEl) statusEl.textContent = "Order placed successfully. Check your email.";
            window.location.href = "/";
          } else {
            if (statusEl) statusEl.textContent = "Could not place order. Please try again.";
            else alert("Could not place order. Please try again.");
          }
        } catch (err) {
          console.error("Error calling /api/order", err);
          if (statusEl) statusEl.textContent = "Network error. Please check your internet.";
          else alert("Network error. Please check your internet.");
        }
      });
    }
  });
})();
