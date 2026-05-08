from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from datetime import datetime

app = Flask(__name__)
CORS(app)

# ============================================
# DATABASE CONFIGURATION - Change these values
# ============================================
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',          # your MySQL username
    'password': 'sri07052007',  # your MySQL password
    'database': 'sri_vinayaka_db'
}

def get_db():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Error as e:
        print(f"Database error: {e}")
        return None


# ── Routes ──────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/customers', methods=['GET'])
def get_customers():
    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT id, name, phone, total_amount, paid_amount, balance, created_at
        FROM customers
        ORDER BY updated_at DESC
    """)
    customers = cursor.fetchall()
    for c in customers:
        c['created_at'] = c['created_at'].strftime('%d %b %Y') if c['created_at'] else ''
        c['total_amount'] = float(c['total_amount'])
        c['paid_amount'] = float(c['paid_amount'])
        c['balance'] = float(c['balance'])
    cursor.close()
    conn.close()
    return jsonify(customers)


@app.route('/api/customers', methods=['POST'])
def add_customer():
    data = request.json
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    total_amount = float(data.get('total_amount', 0))

    if not name or total_amount <= 0:
        return jsonify({'error': 'Name and valid amount required'}), 400

    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO customers (name, phone, total_amount, paid_amount) VALUES (%s, %s, %s, 0)",
        (name, phone, total_amount)
    )
    customer_id = cursor.lastrowid

    cursor.execute(
        "INSERT INTO transactions (customer_id, transaction_type, amount, note) VALUES (%s, 'charge', %s, %s)",
        (customer_id, total_amount, 'Initial charge')
    )

    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True, 'id': customer_id})


@app.route('/api/customers/<int:cid>/pay', methods=['POST'])
def make_payment(cid):
    data = request.json
    amount = float(data.get('amount', 0))
    note = data.get('note', 'Payment received')

    if amount <= 0:
        return jsonify({'error': 'Payment amount must be positive'}), 400

    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT total_amount, paid_amount, balance FROM customers WHERE id = %s", (cid,))
    customer = cursor.fetchone()
    if not customer:
        return jsonify({'error': 'Customer not found'}), 404

    balance = float(customer['balance'])
    if amount > balance:
        return jsonify({'error': f'Payment ₹{amount:.2f} exceeds balance ₹{balance:.2f}'}), 400

    cursor.execute(
        "UPDATE customers SET paid_amount = paid_amount + %s WHERE id = %s",
        (amount, cid)
    )
    cursor.execute(
        "INSERT INTO transactions (customer_id, transaction_type, amount, note) VALUES (%s, 'payment', %s, %s)",
        (cid, amount, note)
    )

    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


@app.route('/api/customers/<int:cid>/charge', methods=['POST'])
def add_charge(cid):
    data = request.json
    amount = float(data.get('amount', 0))
    note = data.get('note', 'Additional charge')

    if amount <= 0:
        return jsonify({'error': 'Charge amount must be positive'}), 400

    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM customers WHERE id = %s", (cid,))
    if not cursor.fetchone():
        return jsonify({'error': 'Customer not found'}), 404

    cursor.execute(
        "UPDATE customers SET total_amount = total_amount + %s WHERE id = %s",
        (amount, cid)
    )
    cursor.execute(
        "INSERT INTO transactions (customer_id, transaction_type, amount, note) VALUES (%s, 'charge', %s, %s)",
        (cid, amount, note)
    )

    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


@app.route('/api/customers/<int:cid>/transactions', methods=['GET'])
def get_transactions(cid):
    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT name, phone, total_amount, paid_amount, balance FROM customers WHERE id = %s", (cid,))
    customer = cursor.fetchone()
    if not customer:
        return jsonify({'error': 'Customer not found'}), 404

    cursor.execute("""
        SELECT transaction_type, amount, note, created_at
        FROM transactions WHERE customer_id = %s ORDER BY created_at ASC
    """, (cid,))
    txns = cursor.fetchall()
    for t in txns:
        t['created_at'] = t['created_at'].strftime('%d %b %Y, %I:%M %p')
        t['amount'] = float(t['amount'])

    customer['total_amount'] = float(customer['total_amount'])
    customer['paid_amount'] = float(customer['paid_amount'])
    customer['balance'] = float(customer['balance'])

    cursor.close()
    conn.close()
    return jsonify({'customer': customer, 'transactions': txns})


@app.route('/api/customers/<int:cid>', methods=['DELETE'])
def delete_customer(cid):
    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connection failed'}), 500
    cursor = conn.cursor()
    cursor.execute("DELETE FROM customers WHERE id = %s", (cid,))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


if __name__ == '__main__':
    app.run(debug=True, port=5000)
