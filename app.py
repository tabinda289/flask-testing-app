from flask import Flask, render_template, request, jsonify
import smtplib
from email.mime.text import MIMEText

import datetime

app = Flask(__name__)

# --------------------------
# EMAIL CONFIG
# --------------------------
SENDER_EMAIL = "tabinda289@gmail.com"
SENDER_PASSWORD = "avkn szan mkyn bqca"  # <- tumhara 16-char Gmail app password (WITHOUT spaces)
RECEIVER_EMAIL = "tabinda289@gmail.com"  # jahan order email aani hai


# --------------------------
# HELPER: build items text
# --------------------------
def build_items_text(items):
    lines = []
    for item in items or []:
        name = item.get("name") or item.get("title") or "Product"
        size = item.get("size") or ""
        color = item.get("colorName") or item.get("color") or ""
        qty = item.get("qty") or 1
        price = item.get("price") or 0
        sku = item.get("sku") or "N/A"   # <<< NEW: SKU pick karo

        # pehle SKU, phir size & color
        label_bits = [f"SKU: {sku}"]
        if size:
            label_bits.append(size)
        if color:
            label_bits.append(color)

        label = ""
        if label_bits:
            label = " (" + ", ".join(label_bits) + ")"

        lines.append(f"- {name}{label} x {qty} (Rs. {price})")

    if not lines:
        return "- (no items)"
    return "\n".join(lines)


# --------------------------
# EMAIL SENDER FUNCTION
# --------------------------
def send_order_email(order):
    cart = order.get("cart", {})
    customer = order.get("customer", {})

    items_text = build_items_text(cart.get("items", []))

    subtotal = cart.get("subtotal")
    if subtotal is None:
        # fallback: simple total based on price * qty
        subtotal = 0
        for it in cart.get("items", []):
            subtotal += (it.get("price") or 0) * (it.get("qty") or 1)

    delivery = cart.get("delivery", 250 if subtotal < 5000 else 0)
    total = cart.get("total", subtotal + delivery)

    subject = "New COD Order — YourBrand"

    body = f"""
A new order has been placed.

-------------------------
CUSTOMER DETAILS
-------------------------
Name:  {customer.get('name', '')}
Phone: {customer.get('phone', '')}
Email: {customer.get('email', '')}
City:  {customer.get('city', '')}
Address:
{customer.get('address', '')}

-------------------------
ORDER DETAILS
-------------------------
Items:
{items_text}

Subtotal: Rs. {subtotal}
Delivery charges: Rs. {delivery}
Total Amount (COD): Rs. {total}

Order Time: {order.get('timestamp')}
"""

    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = SENDER_EMAIL
    msg["To"] = RECEIVER_EMAIL

    print("📧 Trying to send order email...")

    try:
        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login(SENDER_EMAIL, SENDER_PASSWORD)
        server.sendmail(SENDER_EMAIL, RECEIVER_EMAIL, msg.as_string())
        server.quit()
        print("✅ Order email sent successfully")
    except Exception as e:
        print("❌ Email sending failed:", e)
        # RE-RAISE so /api/order 200 na de agar email fail ho jaye
        raise


# --------------------------
# ORDER API ENDPOINT
# --------------------------
@app.route("/api/order", methods=["POST"])
def api_order():
    data = request.get_json() or {}

    order = {
        "timestamp": datetime.datetime.now().isoformat(),
        "customer": data.get("customer", {}),
        "cart": data.get("cart", {}),
    }

    # send email (agar yahan error hua to 500 aayega, JS me "Network error" nazar aayega)
    send_order_email(order)

    return jsonify({"ok": True})


# --------------------------
# TEST EMAIL ROUTE
# --------------------------
@app.route("/test-email")
def test_email():
    dummy_order = {
        "timestamp": datetime.datetime.now().isoformat(),
        "customer": {
            "name": "Test User",
            "phone": "0000000000",
            "email": "test@example.com",
            "city": "Test City",
            "address": "Test address",
        },
        "cart": {
            "items": [
                {
                    "name": "Test Bedsheet",
                    "size": "Queen",
                    "color": "Charcoal",
                    "qty": 1,
                    "price": 1234,
                    "sku": "SKU-TEST-001",
                }
            ],
            "subtotal": 1234,
            "delivery": 250,
            "total": 1484,
        },
    }

    send_order_email(dummy_order)
    return "Test email sent"


# --------------------------
# PAGES
# --------------------------
@app.route("/")
def home():
    return render_template("index.html")

@app.route("/all-products")
def all_products():
    return render_template("all-products.html")

@app.route("/new-arrivals")
def new_arrivals():
    return render_template("new-arrivals.html")  # <-- yahi chahiye


@app.route("/sale")
def sale():
    return render_template("sale.html")

@app.route("/contact")
def contact():
    return render_template("contact.html")

@app.route("/policies")
def policies():
    return render_template("policies.html")

@app.route("/product")
def product():
    return render_template("product.html")

@app.route("/cart")
def cart():
    return render_template("cart.html")

@app.route("/checkout")
def checkout():
    return render_template("checkout.html")


if __name__ == "__main__":
    app.run(debug=False)
