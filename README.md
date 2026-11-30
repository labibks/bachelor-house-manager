# 🏠 Bachelor House Manager

**A Smart & Professional House Management System**

Bachelor House Manager is a full-stack web application designed to simplify bachelor house management. It helps administrators manage members, monthly payments, expenses, financial reports, and house activities from one centralized dashboard.

The system provides separate dashboards for Admin and Members, ensuring secure access and transparent financial management.

---

## 🚀 Key Features

### 👨‍💼 Admin Dashboard
- Professional admin dashboard with monthly statistics.
- Manage all registered house members.
- Add and manage member payments.
- Track monthly income, expenses, dues, and balance.
- Add, edit, and delete house expenses.
- View complete member payment history.
- Manage house payment settings.
- Review and approve new member registration requests.
- View recent transactions and activity calendar.

### 👤 Member Dashboard
- Personalized member dashboard.
- View personal payment history.
- Check monthly payment amount and outstanding dues.
- View total monthly house income and expenses.
- Access shared financial reports in read-only mode.
- Secure account access.

### 💰 Financial Management
- Monthly resident and outside member payments.
- Automated due calculation.
- Monthly income and expense tracking.
- House rent, Wi-Fi, electricity, gas, and other expense tracking.
- Monthly financial reports and balance calculation.
- Configurable payment settings.

### 🔐 Authentication & Security
- Secure login and registration.
- Password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control.
- Admin approval required for new member accounts.
- Members cannot access other members' private payment histories.

### 📱 Responsive Design
- Responsive admin and member dashboards.
- Mobile-friendly navigation.
- Optimized layouts for desktop, tablet, and mobile devices.

---

## 🛠️ Technologies Used

### Frontend
- React.js
- React Router DOM
- Tailwind CSS
- JavaScript
- Vite

### Backend
- Node.js
- Express.js
- MongoDB Native Driver
- JSON Web Token (JWT)
- bcryptjs
- CORS
- dotenv

### Development Tools
- Visual Studio Code
- Git & GitHub
- MongoDB Compass
- Postman

---

## 📂 Project Structure

```text
bachelor-house-manager/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
│
├── server/
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/labibks/bachelor-house-manager.git
```

### 2. Navigate to the Project

```bash
cd bachelor-house-manager
```

### 3. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Add your MongoDB connection string and a secure JWT secret.

Start the backend server:

```bash
npm start
```

### 4. Setup Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend will run on the local development URL provided by Vite.

---

## 🔑 User Roles

| Role | Permissions |
|---|---|
| Admin | Full management access |
| Member | Personal payment information and shared financial summaries |

**Note:** New member registrations require Admin approval before the account can be activated.

---

## 🔒 Privacy & Access Control

- Members can only view their own payment history.
- Members can view shared monthly financial summaries.
- Members cannot modify financial records.
- Admin has access to member management and financial operations.
- Protected backend routes enforce role-based permissions.

---

## 🌐 GitHub Repository

[**Bachelor House Manager – GitHub**](https://github.com/labibks/bachelor-house-manager)

---

## 👨‍💻 Developer

**Bachelor House Manager**

*Built with React, Node.js, Express.js, and MongoDB.*

---

⭐ If you find this project interesting, feel free to explore the repository!