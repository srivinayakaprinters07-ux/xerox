# Sri Vinayaka Printers — Payment Tracker
## Setup Guide

### 1. Project Structure
```
sri_vinayaka/
├── app.py                  ← Flask backend
├── requirements.txt        ← Python dependencies
├── database.sql            ← MySQL setup (copy-paste this)
├── templates/
│   └── index.html          ← Main HTML page
└── static/
    ├── style.css           ← Premium styles
    ├── app.js              ← Frontend logic
    └── logo.png            ← YOUR LOGO (place here!)
```

---

### 2. MySQL Setup
Open MySQL Workbench or your terminal and run:
```
mysql -u root -p < database.sql
```
Or copy-paste the contents of `database.sql` into your MySQL client.

---

### 3. Configure Database Password
Open `app.py` and update lines 14–19:
```python
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',           ← your MySQL username
    'password': 'YOUR_PASSWORD_HERE',   ← your MySQL password
    'database': 'sri_vinayaka_db'
}
```

---

### 4. Add Your Logo
Place your logo image file in:
```
static/logo.png
```
(Rename your file to `logo.png`)

---

### 5. Install Dependencies & Run
```bash
pip install -r requirements.txt
python app.py
```

Then open your browser at: **http://localhost:5000**

---

### Features
- Splash screen with shop name + logo on startup
- Add customers with name, phone, and total bill amount
- Collect payments (auto-deducts from balance)
- Add extra charges anytime
- "Check" button shows full transaction history per customer
- Live balance tracking with Pending / Cleared status
- Search customers by name or phone
- Header shows total customers and total pending amount
- Fully local — your data stays on your machine
