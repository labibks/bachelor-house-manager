
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  MongoClient,
  ServerApiVersion,
  ObjectId,
} = require("mongodb");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// ==========================================
// DATABASE
// ==========================================

const client = new MongoClient(process.env.MONGO_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let db;
let usersCollection;
let registrationRequestsCollection;
let membersCollection;
let paymentsCollection;
let expensesCollection;
let settingsCollection;

const allowedExpenseCategories = [
  "House Rent",
  "Wi-Fi Bill",
  "Electricity",
  "Gas Bill",
  "Other Expenses",
];

// ==========================================
// DEFAULT HOUSE SETTINGS
// ==========================================

const defaultHouseSettings = {
  houseInfo: {
    name: "Bachelor House",
    address: "",
    phone: "",
  },
  paymentSettings: {
    monthlyRent: 15400,
    residentPayment: 2180,
    outsidePayment: 1711,
    outsideDuration: 3,
    wifiBill: 1000,
    electricityEstimate: 2000,
  },
  utilitySettings: {
    electricity: true,
    gas: true,
    wifi: true,
  },
};

// ==========================================
// COMMON HELPERS
// ==========================================

// Bangladesh current month: YYYY-MM
const getDhakaMonth = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;

  return `${year}-${month}`;
};

// Convert YYYY-MM to a comparable number
const monthIndex = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return year * 12 + monthNumber - 1;
};

// Validate YYYY-MM
const isValidMonth = (month) =>
  typeof month === "string" &&
  /^\d{4}-(0[1-9]|1[0-2])$/.test(month);

// Validate YYYY-MM-DD
const isValidExpenseDate = (date) => {
  if (
    typeof date !== "string" ||
    !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)
  ) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
};

// Get a date's month in Bangladesh timezone
const getDateMonth = (date) => {
  if (!date) return null;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  return getDhakaMonth(parsedDate);
};

// Check whether a member is eligible for a selected month
const isMemberEligible = (member, selectedMonth) => {
  const startMonth = getDateMonth(
    member.billingStartDate || member.createdAt
  );

  if (!startMonth) return false;

  const monthsSinceStart =
    monthIndex(selectedMonth) - monthIndex(startMonth);

  if (monthsSinceStart < 0) return false;

  if (member.memberType === "Outside Member") {
    const allowedMonths =
      Number(member.outsideMemberMonths) || 3;

    return monthsSinceStart < allowedMonths;
  }

  return true;
};

// Get settings, or create default settings if they do not exist
const getHouseSettings = async () => {
  let settings = await settingsCollection.findOne({
    _id: "house-settings",
  });

  if (!settings) {
    await settingsCollection.insertOne({
      _id: "house-settings",
      ...defaultHouseSettings,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    settings = await settingsCollection.findOne({
      _id: "house-settings",
    });
  }

  return settings;
};

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Unauthorized access. Please login first.",
    });
  }

  const token = authorization.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({
        message: "Invalid user ID",
      });
    }

    const user = await usersCollection.findOne({
      _id: new ObjectId(decoded.userId),
    });

    if (!user) {
      return res.status(401).json({
        message: "User account not found",
      });
    }

    if (!["admin", "member"].includes(user.role)) {
      return res.status(403).json({
        message: "Invalid account role",
      });
    }

    if (user.role === "member" && user.status !== "active") {
      return res.status(403).json({
        message: "Your account is not active",
      });
    }

    req.user = {
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Authentication Error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin only.",
    });
  }

  next();
};

const verifyMember = (req, res, next) => {
  if (req.user.role !== "member") {
    return res.status(403).json({
      message: "Access denied. Member only.",
    });
  }

  next();
};

// ==========================================
// CONNECT DATABASE
// ==========================================

const connectDB = async () => {
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });

    console.log("MongoDB Connected Successfully!");

    db = client.db("bachelorHouseDB");

    usersCollection = db.collection("users");
    registrationRequestsCollection = db.collection(
      "registrationRequests"
    );
    membersCollection = db.collection("members");
    paymentsCollection = db.collection("payments");
    expensesCollection = db.collection("expenses");
    settingsCollection = db.collection("settings");

    // ==========================================
    // GENERAL ROUTES
    // ==========================================

    app.get("/", (req, res) => {
      res.send("Bachelor House Manager Server is Running!");
    });

    app.get("/test-db", async (req, res) => {
      try {
        await db.command({ ping: 1 });
        res.send("MongoDB Database Connected Successfully!");
      } catch (error) {
        console.error("Database Test Error:", error.message);
        res.status(500).send("Database Connection Failed");
      }
    });

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    // Create First Admin
    app.post("/api/auth/setup-admin", async (req, res) => {
      try {
        const setupKey = req.headers["x-admin-setup-key"];

        if (
          !process.env.ADMIN_SETUP_KEY ||
          !setupKey ||
          setupKey !== process.env.ADMIN_SETUP_KEY
        ) {
          return res.status(401).json({
            message: "Unauthorized access",
          });
        }

        const { name, email, password } = req.body || {};

        if (
          typeof name !== "string" ||
          typeof email !== "string" ||
          typeof password !== "string" ||
          !name.trim() ||
          !email.trim() ||
          !password
        ) {
          return res.status(400).json({
            message: "Name, email and password are required",
          });
        }

        if (password.length < 8) {
          return res.status(400).json({
            message: "Password must be at least 8 characters",
          });
        }

        const existingAdmin = await usersCollection.findOne({
          role: "admin",
        });

        if (existingAdmin) {
          return res.status(403).json({
            message: "Admin account already exists",
          });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await usersCollection.findOne({
          email: normalizedEmail,
        });

        if (existingUser) {
          return res.status(409).json({
            message: "This email is already registered",
          });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await usersCollection.insertOne({
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role: "admin",
          createdAt: new Date(),
        });

        res.status(201).json({
          message: "Admin account created successfully",
        });
      } catch (error) {
        console.error("Admin Setup Error:", error);

        res.status(500).json({
          message: "Something went wrong",
        });
      }
    });

    // Member Registration Request
    app.post("/api/auth/register", async (req, res) => {
      try {
        const { name, email, phone, password } = req.body || {};

        if (
          typeof name !== "string" ||
          typeof email !== "string" ||
          typeof phone !== "string" ||
          typeof password !== "string" ||
          !name.trim() ||
          !email.trim() ||
          !phone.trim() ||
          !password
        ) {
          return res.status(400).json({
            message: "Name, email, phone and password are required",
          });
        }

        if (name.trim().length < 2) {
          return res.status(400).json({
            message: "Please enter your full name",
          });
        }

        if (password.length < 8) {
          return res.status(400).json({
            message: "Password must be at least 8 characters",
          });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim();
        const phoneDigits = normalizedPhone.replace(/\D/g, "");

        if (phoneDigits.length < 10 || phoneDigits.length > 15) {
          return res.status(400).json({
            message: "Please enter a valid phone number",
          });
        }

        const existingUser = await usersCollection.findOne({
          email: normalizedEmail,
        });

        if (existingUser) {
          return res.status(409).json({
            message: "This email is already registered",
          });
        }

        const existingRequest =
          await registrationRequestsCollection.findOne({
            email: normalizedEmail,
            status: "pending",
          });

        if (existingRequest) {
          return res.status(409).json({
            message: "Registration request already submitted",
          });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await registrationRequestsCollection.insertOne({
          name: name.trim(),
          email: normalizedEmail,
          phone: normalizedPhone,
          password: hashedPassword,
          role: "member",
          status: "pending",
          createdAt: new Date(),
        });

        res.status(201).json({
          success: true,
          message:
            "Registration request submitted successfully. Please wait for admin approval.",
        });
      } catch (error) {
        console.error("Registration Error:", error);

        res.status(500).json({
          message: "Something went wrong",
        });
      }
    });

    // Login
    app.post("/api/auth/login", async (req, res) => {
      try {
        const { email, password } = req.body || {};

        if (
          typeof email !== "string" ||
          typeof password !== "string" ||
          !email.trim() ||
          !password
        ) {
          return res.status(400).json({
            message: "Email and password are required",
          });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await usersCollection.findOne({
          email: normalizedEmail,
        });

        if (!user) {
          return res.status(401).json({
            message: "Invalid email or password",
          });
        }

        const isPasswordCorrect = await bcrypt.compare(
          password,
          user.password
        );

        if (!isPasswordCorrect) {
          return res.status(401).json({
            message: "Invalid email or password",
          });
        }

        if (user.role === "member" && user.status !== "active") {
          return res.status(403).json({
            message: "Your account is not active yet",
          });
        }

        if (!["admin", "member"].includes(user.role)) {
          return res.status(403).json({
            message: "Invalid account role",
          });
        }

        if (!process.env.JWT_SECRET) {
          throw new Error("JWT_SECRET is not configured");
        }

        const token = jwt.sign(
          { userId: user._id.toString() },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );

        res.status(200).json({
          message: "Login successful",
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        });
      } catch (error) {
        console.error("Login Error:", error);

        res.status(500).json({
          message: "Something went wrong",
        });
      }
    });

    // Logged-in User Information
    app.get("/api/auth/me", verifyToken, async (req, res) => {
      try {
        const user = await usersCollection.findOne(
          { _id: new ObjectId(req.user.userId) },
          { projection: { password: 0 } }
        );

        if (!user) {
          return res.status(404).json({
            message: "User not found",
          });
        }

        res.status(200).json({
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        });
      } catch (error) {
        console.error("User Verification Error:", error);

        res.status(500).json({
          message: "Something went wrong",
        });
      }
    });

    // ==========================================
    // ADMIN SETTINGS
    // ==========================================

    // Admin: Get Settings
    app.get(
      "/api/admin/settings",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const settings = await getHouseSettings();

          res.status(200).json({
            success: true,
            settings: {
              houseInfo: settings.houseInfo,
              paymentSettings: settings.paymentSettings,
              utilitySettings: settings.utilitySettings,
              updatedAt: settings.updatedAt,
            },
          });
        } catch (error) {
          console.error("Get Settings Error:", error);

          res.status(500).json({
            message: "Could not load settings",
          });
        }
      }
    );

    // Admin: Update Settings
    app.put(
      "/api/admin/settings",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const {
            houseInfo,
            paymentSettings,
            utilitySettings,
          } = req.body || {};

          if (
            !houseInfo ||
            !paymentSettings ||
            !utilitySettings
          ) {
            return res.status(400).json({
              message: "All settings sections are required",
            });
          }

          // Validate house information
          if (
            typeof houseInfo.name !== "string" ||
            !houseInfo.name.trim() ||
            typeof houseInfo.address !== "string" ||
            typeof houseInfo.phone !== "string"
          ) {
            return res.status(400).json({
              message: "Invalid house information",
            });
          }

          // Validate payment settings
          const numericFields = [
            "monthlyRent",
            "residentPayment",
            "outsidePayment",
            "outsideDuration",
            "wifiBill",
            "electricityEstimate",
          ];

          const cleanPaymentSettings = {};

          for (const field of numericFields) {
            const value = Number(paymentSettings[field]);

            if (
              !Number.isFinite(value) ||
              !Number.isInteger(value) ||
              value < 0
            ) {
              return res.status(400).json({
                message: `Invalid value for ${field}`,
              });
            }

            cleanPaymentSettings[field] = value;
          }

          // Validate utility settings
          const utilityFields = [
            "electricity",
            "gas",
            "wifi",
          ];

          const cleanUtilitySettings = {};

          for (const field of utilityFields) {
            if (typeof utilitySettings[field] !== "boolean") {
              return res.status(400).json({
                message: `Invalid value for ${field}`,
              });
            }

            cleanUtilitySettings[field] =
              utilitySettings[field];
          }

          const updatedSettings = {
            houseInfo: {
              name: houseInfo.name.trim(),
              address: houseInfo.address.trim(),
              phone: houseInfo.phone.trim(),
            },
            paymentSettings: cleanPaymentSettings,
            utilitySettings: cleanUtilitySettings,
            updatedAt: new Date(),
          };

          await settingsCollection.updateOne(
            { _id: "house-settings" },
            {
              $set: updatedSettings,
              $setOnInsert: {
                createdAt: new Date(),
              },
            },
            { upsert: true }
          );

          res.status(200).json({
            success: true,
            message: "Settings saved successfully",
            settings: updatedSettings,
          });
        } catch (error) {
          console.error("Update Settings Error:", error);

          res.status(500).json({
            message: "Could not save settings",
          });
        }
      }
    );

    // ==========================================
    // PAYMENT SYSTEM
    // ==========================================

   
// Admin: Add Payment
app.post(
  "/api/admin/payments",
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const {
        memberId,
        amount,
        paymentMonth,
        paymentDate,
        method,
        note,
      } = req.body || {};

      if (!memberId || !ObjectId.isValid(memberId)) {
        return res.status(400).json({
          message: "Invalid member ID",
        });
      }

      const paymentAmount = Number(amount);

      if (
        !Number.isFinite(paymentAmount) ||
        !Number.isInteger(paymentAmount) ||
        paymentAmount <= 0
      ) {
        return res.status(400).json({
          message: "Payment amount must be a positive whole number",
        });
      }

      if (!isValidMonth(paymentMonth)) {
        return res.status(400).json({
          message: "Invalid payment month. Use YYYY-MM format",
        });
      }

      const receivedDate = paymentDate
        ? new Date(paymentDate)
        : new Date();

      if (Number.isNaN(receivedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid payment date",
        });
      }

      const allowedMethods = [
        "Cash",
        "Bank",
        "Mobile Banking",
      ];

      const paymentMethod = method || "Cash";

      if (!allowedMethods.includes(paymentMethod)) {
        return res.status(400).json({
          message: "Invalid payment method",
        });
      }

      const member = await membersCollection.findOne({
        _id: new ObjectId(memberId),
        status: "active",
      });

      if (!member) {
        return res.status(404).json({
          message: "Active member not found",
        });
      }

      // Check member billing eligibility for selected month
      if (!isMemberEligible(member, paymentMonth)) {
        return res.status(400).json({
          message:
            "This member is not eligible for billing in the selected month",
        });
      }

      const memberUser = await usersCollection.findOne({
        _id: member.userId,
      });

      if (!memberUser) {
        return res.status(404).json({
          message: "Member account not found",
        });
      }

      if (
        memberUser.role === "member" &&
        memberUser.status !== "active"
      ) {
        return res.status(403).json({
          message: "Member account is not active",
        });
      }

      if (!["admin", "member"].includes(memberUser.role)) {
        return res.status(403).json({
          message: "Invalid account role",
        });
      }

      const payment = {
        memberId: member._id,
        userId: member.userId,
        memberName: memberUser.name,
        memberEmail: memberUser.email,
        amount: paymentAmount,
        paymentMonth,
        paymentDate: receivedDate,
        method: paymentMethod,
        note: typeof note === "string" ? note.trim() : "",
        recordedBy: new ObjectId(req.user.userId),
        recordedByName: req.user.name,
        createdAt: new Date(),
      };

      const result = await paymentsCollection.insertOne(payment);

      res.status(201).json({
        success: true,
        message: "Payment recorded successfully",
        paymentId: result.insertedId,
      });
    } catch (error) {
      console.error("Add Payment Error:", error);

      res.status(500).json({
        message: "Failed to record payment",
      });
    }
  }
);


    // Admin: Get All Payments
    app.get(
      "/api/admin/payments",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const { month } = req.query;
          const filter = {};

          if (month) {
            if (!isValidMonth(month)) {
              return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM",
              });
            }

            filter.paymentMonth = month;
          }

          const payments = await paymentsCollection
            .find(filter)
            .sort({ paymentDate: -1, createdAt: -1 })
            .toArray();

          res.status(200).json({
            success: true,
            totalPayments: payments.length,
            payments,
          });
        } catch (error) {
          console.error("Get Payments Error:", error);

          res.status(500).json({
            message: "Failed to load payments",
          });
        }
      }
    );

    // Member: Get Own Payment History Only
    app.get(
      "/api/member/payments",
      verifyToken,
      verifyMember,
      async (req, res) => {
        try {
          const { month } = req.query;

          const filter = {
            userId: new ObjectId(req.user.userId),
          };

          if (month) {
            if (!isValidMonth(month)) {
              return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM",
              });
            }

            filter.paymentMonth = month;
          }

          const payments = await paymentsCollection
            .find(filter)
            .sort({ paymentDate: -1, createdAt: -1 })
            .toArray();

          const totalPaid = payments.reduce(
            (total, payment) =>
              total + Number(payment.amount || 0),
            0
          );

          res.status(200).json({
            success: true,
            totalPayments: payments.length,
            totalPaid,
            payments,
          });
        } catch (error) {
          console.error("Member Payment History Error:", error);

          res.status(500).json({
            message: "Could not retrieve payment history",
          });
        }
      }
    );

    // ==========================================
    // EXPENSE MANAGEMENT
    // ==========================================

    // Admin: Add Expense
    app.post(
      "/api/admin/expenses",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const { category, amount, date, description } = req.body || {};

          const expenseAmount = Number(amount);

          if (!allowedExpenseCategories.includes(category)) {
            return res.status(400).json({
              message: "Invalid expense category",
            });
          }

          if (
            !Number.isFinite(expenseAmount) ||
            !Number.isInteger(expenseAmount) ||
            expenseAmount <= 0
          ) {
            return res.status(400).json({
              message: "Expense amount must be a positive whole number",
            });
          }

          if (!isValidExpenseDate(date)) {
            return res.status(400).json({
              message: "Invalid date. Use YYYY-MM-DD format",
            });
          }

          if (
            description !== undefined &&
            typeof description !== "string"
          ) {
            return res.status(400).json({
              message: "Description must be text",
            });
          }

          const expense = {
            category,
            amount: expenseAmount,
            date,
            description: (description || "").trim(),
            recordedBy: new ObjectId(req.user.userId),
            recordedByName: req.user.name,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          const result = await expensesCollection.insertOne(expense);

          res.status(201).json({
            success: true,
            message: "Expense added successfully",
            expense: {
              ...expense,
              _id: result.insertedId,
            },
          });
        } catch (error) {
          console.error("Add Expense Error:", error);

          res.status(500).json({
            message: "Failed to add expense",
          });
        }
      }
    );

    // Admin: Get All Expenses
    app.get(
      "/api/admin/expenses",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const { month } = req.query;
          const filter = {};

          if (month) {
            if (!isValidMonth(month)) {
              return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM",
              });
            }

            filter.date = { $regex: `^${month}` };
          }

          const expenses = await expensesCollection
            .find(filter)
            .sort({ date: -1, createdAt: -1 })
            .toArray();

          const totalExpenses = expenses.reduce(
            (total, expense) =>
              total + Number(expense.amount || 0),
            0
          );

          res.status(200).json({
            success: true,
            totalExpenses,
            totalRecords: expenses.length,
            expenses,
          });
        } catch (error) {
          console.error("Get Expenses Error:", error);

          res.status(500).json({
            message: "Failed to load expenses",
          });
        }
      }
    );

    // Admin: Update Expense
    app.patch(
      "/api/admin/expenses/:id",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const { id } = req.params;
          const { category, amount, date, description } = req.body || {};

          if (!ObjectId.isValid(id)) {
            return res.status(400).json({
              message: "Invalid expense ID",
            });
          }

          const expenseAmount = Number(amount);

          if (!allowedExpenseCategories.includes(category)) {
            return res.status(400).json({
              message: "Invalid expense category",
            });
          }

          if (
            !Number.isFinite(expenseAmount) ||
            !Number.isInteger(expenseAmount) ||
            expenseAmount <= 0
          ) {
            return res.status(400).json({
              message: "Expense amount must be a positive whole number",
            });
          }

          if (!isValidExpenseDate(date)) {
            return res.status(400).json({
              message: "Invalid date. Use YYYY-MM-DD format",
            });
          }

          if (
            description !== undefined &&
            typeof description !== "string"
          ) {
            return res.status(400).json({
              message: "Description must be text",
            });
          }

          const updateData = {
            category,
            amount: expenseAmount,
            date,
            description: (description || "").trim(),
            updatedAt: new Date(),
          };

          const result = await expensesCollection.findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: updateData },
            { returnDocument: "after" }
          );

          if (!result) {
            return res.status(404).json({
              message: "Expense not found",
            });
          }

          res.status(200).json({
            success: true,
            message: "Expense updated successfully",
            expense: result,
          });
        } catch (error) {
          console.error("Update Expense Error:", error);

          res.status(500).json({
            message: "Failed to update expense",
          });
        }
      }
    );

    // Admin: Delete Expense
    app.delete(
      "/api/admin/expenses/:id",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const { id } = req.params;

          if (!ObjectId.isValid(id)) {
            return res.status(400).json({
              message: "Invalid expense ID",
            });
          }

          const result = await expensesCollection.deleteOne({
            _id: new ObjectId(id),
          });

          if (result.deletedCount === 0) {
            return res.status(404).json({
              message: "Expense not found",
            });
          }

          res.status(200).json({
            success: true,
            message: "Expense deleted successfully",
          });
        } catch (error) {
          console.error("Delete Expense Error:", error);

          res.status(500).json({
            message: "Failed to delete expense",
          });
        }
      }
    );

    // ==========================================
    // ADMIN DASHBOARD
    // ==========================================

    app.get(
      "/api/admin/dashboard",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const selectedMonth = req.query.month || getDhakaMonth();

          if (!isValidMonth(selectedMonth)) {
            return res.status(400).json({
              message: "Invalid month format. Use YYYY-MM",
            });
          }

          const activeMembers = await membersCollection
            .find({ status: "active" })
            .toArray();

          const monthPayments = await paymentsCollection
            .find({ paymentMonth: selectedMonth })
            .sort({ paymentDate: -1, createdAt: -1 })
            .toArray();

          const monthExpenses = await expensesCollection
            .find({ date: { $regex: `^${selectedMonth}` } })
            .toArray();

          const monthlyExpenses = monthExpenses.reduce(
            (total, expense) =>
              total + Number(expense.amount || 0),
            0
          );

          const eligibleMembers = activeMembers.filter((member) =>
            isMemberEligible(member, selectedMonth)
          );

          const expectedCollection = eligibleMembers.reduce(
            (total, member) =>
              total + (Number(member.monthlyBill) || 0),
            0
          );

          const monthlyPaid = monthPayments.reduce(
            (total, payment) =>
              total + (Number(payment.amount) || 0),
            0
          );

          const paidByMember = new Map();

          monthPayments.forEach((payment) => {
            const memberId = payment.memberId?.toString();

            if (!memberId) return;

            paidByMember.set(
              memberId,
              (paidByMember.get(memberId) || 0) +
                (Number(payment.amount) || 0)
            );
          });

          const monthlyDue = eligibleMembers.reduce(
            (total, member) => {
              const paid =
                paidByMember.get(member._id.toString()) || 0;

              return (
                total +
                Math.max(
                  (Number(member.monthlyBill) || 0) - paid,
                  0
                )
              );
            },
            0
          );

          const recentPayments = monthPayments
            .slice(0, 5)
            .map((payment) => ({
              _id: payment._id,
              memberName: payment.memberName || "Unknown Member",
              amount: Number(payment.amount) || 0,
              paymentMonth: payment.paymentMonth,
              paymentDate: payment.paymentDate,
              method: payment.method || "Cash",
            }));

          const residentCount = activeMembers.filter(
            (member) => member.memberType === "Resident"
          ).length;

          const outsideMemberCount = activeMembers.filter(
            (member) => member.memberType === "Outside Member"
          ).length;

          res.status(200).json({
            success: true,
            month: selectedMonth,
            summary: {
              totalMembers: activeMembers.length,
              residentCount,
              outsideMemberCount,
              expectedCollection,
              monthlyPaid,
              monthlyDue,
              monthlyExpenses,
              balance: monthlyPaid - monthlyExpenses,
            },
            recentPayments,
          });
        } catch (error) {
          console.error("Admin Dashboard Error:", error);

          res.status(500).json({
            message: "Could not load admin dashboard data",
          });
        }
      }
    );

    // ==========================================
    // REGISTRATION REQUESTS
    // ==========================================

    // Get Pending Registration Requests
    app.get(
      "/api/admin/registration-requests",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const requests = await registrationRequestsCollection
            .find(
              { status: "pending" },
              { projection: { password: 0 } }
            )
            .sort({ createdAt: -1 })
            .toArray();

          res.status(200).json({
            totalRequests: requests.length,
            requests,
          });
        } catch (error) {
          console.error("Registration Requests Error:", error);

          res.status(500).json({
            message: "Something went wrong",
          });
        }
      }
    );

    // Approve Member Registration Request
    app.patch(
      "/api/admin/registration-requests/:id/approve",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        let insertedUserId = null;

        try {
          const requestId = req.params.id;
          const { memberType } = req.body || {};

          if (!ObjectId.isValid(requestId)) {
            return res.status(400).json({
              message: "Invalid registration request ID",
            });
          }

          if (!["Resident", "Outside Member"].includes(memberType)) {
            return res.status(400).json({
              message: "Please select Resident or Outside Member",
            });
          }

          const registrationRequest =
            await registrationRequestsCollection.findOne({
              _id: new ObjectId(requestId),
              status: "pending",
            });

          if (!registrationRequest) {
            return res.status(404).json({
              message: "Pending registration request not found",
            });
          }

          const existingUser = await usersCollection.findOne({
            email: registrationRequest.email,
          });

          if (existingUser) {
            return res.status(409).json({
              message: "This email is already registered",
            });
          }

          // Read current payment settings for new member
          const settings = await getHouseSettings();
          const paymentSettings = settings.paymentSettings;

          const monthlyBill =
            memberType === "Resident"
              ? Number(paymentSettings.residentPayment)
              : Number(paymentSettings.outsidePayment);

          const outsideMemberMonths =
            memberType === "Outside Member"
              ? Number(paymentSettings.outsideDuration)
              : null;

          const now = new Date();

          const newMember = {
            name: registrationRequest.name,
            email: registrationRequest.email,
            phone: registrationRequest.phone,
            password: registrationRequest.password,
            role: "member",
            status: "active",
            createdAt: now,
          };

          const userResult = await usersCollection.insertOne(newMember);
          insertedUserId = userResult.insertedId;

          const financialProfile = {
            userId: insertedUserId,
            name: registrationRequest.name,
            email: registrationRequest.email,
            phone: registrationRequest.phone,
            memberType,
            monthlyBill,
            status: "active",
            billingStartDate: now,
            outsideMemberMonths,
            createdAt: now,
          };

          await membersCollection.insertOne(financialProfile);

          await registrationRequestsCollection.deleteOne({
            _id: new ObjectId(requestId),
            status: "pending",
          });

          res.status(200).json({
            message: "Member approved successfully",
            member: {
              name: financialProfile.name,
              email: financialProfile.email,
              memberType: financialProfile.memberType,
              monthlyBill: financialProfile.monthlyBill,
            },
          });
        } catch (error) {
          if (insertedUserId) {
            await usersCollection.deleteOne({
              _id: insertedUserId,
            });
          }

          console.error("Member Approval Error:", error);

          res.status(500).json({
            message: "Could not approve member",
          });
        }
      }
    );

    // ==========================================
    // MEMBER MANAGEMENT
    // ==========================================

    // Create Admin Financial Profile
    app.post(
      "/api/admin/members/create-admin-profile",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const admin = await usersCollection.findOne({
            _id: new ObjectId(req.user.userId),
            role: "admin",
          });

          if (!admin) {
            return res.status(404).json({
              message: "Admin account not found",
            });
          }

          const existingProfile = await membersCollection.findOne({
            userId: admin._id,
          });

          if (existingProfile) {
            return res.status(409).json({
              message: "Admin financial profile already exists",
            });
          }

          // Admin is also a Resident
          const settings = await getHouseSettings();

          const adminProfile = {
            userId: admin._id,
            name: admin.name,
            email: admin.email,
            phone: admin.phone || "",
            memberType: "Resident",
            monthlyBill: Number(
              settings.paymentSettings.residentPayment
            ),
            status: "active",
            billingStartDate: new Date(),
            createdAt: new Date(),
          };

          await membersCollection.insertOne(adminProfile);

          res.status(201).json({
            message: "Admin financial profile created successfully",
          });
        } catch (error) {
          console.error("Admin Profile Error:", error);

          res.status(500).json({
            message: "Could not create admin financial profile",
          });
        }
      }
    );

    // Admin: Get All Financial Members
    app.get(
      "/api/admin/members",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const members = await membersCollection
            .find({ status: "active" })
            .sort({ createdAt: -1 })
            .toArray();

          const currentMonth = getDhakaMonth();

          const allPayments = await paymentsCollection
            .find({})
            .toArray();

          const updatedMembers = members.map((member) => {
            const startMonth = getDateMonth(
              member.billingStartDate || member.createdAt
            );

            const applicableMonths = [];

            if (startMonth) {
              let monthCursor = monthIndex(startMonth);
              const currentIndex = monthIndex(currentMonth);

              while (monthCursor <= currentIndex) {
                const year = Math.floor(monthCursor / 12);
                const month = (monthCursor % 12) + 1;

                applicableMonths.push(
                  `${year}-${String(month).padStart(2, "0")}`
                );

                monthCursor++;
              }
            }

            const billedMonths =
              member.memberType === "Outside Member"
                ? applicableMonths.slice(
                    0,
                    Number(member.outsideMemberMonths) || 3
                  )
                : applicableMonths;

            const memberPayments = allPayments.filter(
              (payment) =>
                payment.memberId?.toString() ===
                  member._id.toString() &&
                billedMonths.includes(payment.paymentMonth)
            );

            const totalExpected =
              billedMonths.length *
              Number(member.monthlyBill || 0);

            const totalPaid = memberPayments.reduce(
              (total, payment) =>
                total + Number(payment.amount || 0),
              0
            );

            const currentMonthPaid = memberPayments
              .filter(
                (payment) => payment.paymentMonth === currentMonth
              )
              .reduce(
                (total, payment) =>
                  total + Number(payment.amount || 0),
                0
              );

            const currentMonthEligible =
              billedMonths.includes(currentMonth);

            return {
              ...member,
              totalExpected,
              totalPaid,
              totalDue: Math.max(totalExpected - totalPaid, 0),
              currentMonthPaid,
              currentMonthDue: currentMonthEligible
                ? Math.max(
                    Number(member.monthlyBill || 0) -
                      currentMonthPaid,
                    0
                  )
                : 0,
            };
          });

          res.status(200).json({
            success: true,
            totalMembers: updatedMembers.length,
            members: updatedMembers,
          });
        } catch (error) {
          console.error("Get Members Error:", error);

          res.status(500).json({
            message: "Could not retrieve members",
          });
        }
      }
    );

    // Admin Protected Test Route
    app.get(
      "/api/admin/test",
      verifyToken,
      verifyAdmin,
      (req, res) => {
        res.status(200).json({
          message: "Admin access granted",
        });
      }
    );

    // ==========================================
    // MEMBER ROUTES
    // ==========================================

    // Member: Own Profile
    app.get(
      "/api/member/profile",
      verifyToken,
      verifyMember,
      async (req, res) => {
        try {
          const member = await membersCollection.findOne({
            userId: new ObjectId(req.user.userId),
            status: "active",
          });

          if (!member) {
            return res.status(404).json({
              message: "Member profile not found",
            });
          }

          res.status(200).json({
            member: {
              id: member._id,
              name: member.name,
              email: member.email,
              phone: member.phone || "",
              memberType: member.memberType,
              monthlyBill: member.monthlyBill,
              status: member.status,
              billingStartDate: member.billingStartDate || null,
              outsideMemberMonths:
                member.outsideMemberMonths || null,
            },
          });
        } catch (error) {
          console.error("Member Profile Error:", error);

          res.status(500).json({
            message: "Could not retrieve member profile",
          });
        }
      }
    );

    // ==========================================
    // MEMBER: OWN PAYMENT SUMMARY
    // ==========================================

  
app.get(
  "/api/member/payment-summary",
  verifyToken,
  verifyMember,
  async (req, res) => {
    try {
      const selectedMonth =
        req.query.month || getDhakaMonth();

      if (!isValidMonth(selectedMonth)) {
        return res.status(400).json({
          message: "Invalid month format. Use YYYY-MM",
        });
      }

      const member = await membersCollection.findOne({
        userId: new ObjectId(req.user.userId),
        status: "active",
      });

      if (!member) {
        return res.status(404).json({
          message: "Member profile not found",
        });
      }

      const monthlyBill = Number(member.monthlyBill);

      if (!Number.isFinite(monthlyBill) || monthlyBill <= 0) {
        return res.status(400).json({
          message: "Invalid monthly bill",
        });
      }

      const startMonth = getDateMonth(
        member.billingStartDate || member.createdAt
      );

      if (!startMonth) {
        return res.status(400).json({
          message: "Invalid billing start date",
        });
      }

      const currentMonth = getDhakaMonth();

      const billingMonths = [];
      let cursor = monthIndex(startMonth);
      const currentIndex = monthIndex(currentMonth);

      while (cursor <= currentIndex) {
        const year = Math.floor(cursor / 12);
        const month = (cursor % 12) + 1;

        billingMonths.push(
          `${year}-${String(month).padStart(2, "0")}`
        );

        cursor++;
      }

      const applicableMonths =
        member.memberType === "Outside Member"
          ? billingMonths.slice(
              0,
              Number(member.outsideMemberMonths) || 3
            )
          : billingMonths;

      const payments = await paymentsCollection
        .find({
          userId: new ObjectId(req.user.userId),
        })
        .toArray();

      const monthlyBreakdown = applicableMonths.map(
        (billingMonth) => {
          const paid = payments
            .filter(
              (payment) =>
                payment.paymentMonth === billingMonth
            )
            .reduce(
              (total, payment) =>
                total + Number(payment.amount || 0),
              0
            );

          return {
            month: billingMonth,
            bill: monthlyBill,
            paid,
            due: Math.max(monthlyBill - paid, 0),
          };
        }
      );

      const totalExpected =
        applicableMonths.length * monthlyBill;

      const paidForBilledMonths =
        monthlyBreakdown.reduce(
          (total, item) => total + item.paid,
          0
        );

      // Only count payments from applicable billing months
      const totalPaid = paidForBilledMonths;

      const totalDue = Math.max(
        totalExpected - totalPaid,
        0
      );

      const selectedMonthSummary =
        monthlyBreakdown.find(
          (item) => item.month === selectedMonth
        );

      res.status(200).json({
        success: true,
        selectedMonth,

        summary: {
          memberName: member.name,
          memberType: member.memberType,
          monthlyBill,

          totalBilledMonths: applicableMonths.length,
          totalExpected,
          totalPaid,
          totalDue,

          currentMonth,

          selectedMonthBill:
            selectedMonthSummary?.bill || 0,
          selectedMonthPaid:
            selectedMonthSummary?.paid || 0,
          selectedMonthDue:
            selectedMonthSummary?.due || 0,
        },

        monthlyBreakdown,
      });
    } catch (error) {
      console.error("Payment Summary Error:", error);

      res.status(500).json({
        message: "Could not calculate payment summary",
      });
    }
  }
);


    // ==========================================
    // MEMBER: SHARED MONTHLY REPORT
    // ==========================================

    app.get(
      "/api/member/shared-summary",
      verifyToken,
      async (req, res) => {
        try {
          // Only Admin and active Members can access
          if (!["admin", "member"].includes(req.user.role)) {
            return res.status(403).json({
              message: "Access denied.",
            });
          }

          const selectedMonth =
            req.query.month || getDhakaMonth();

          if (!isValidMonth(selectedMonth)) {
            return res.status(400).json({
              message: "Invalid month format. Use YYYY-MM",
            });
          }

          // Payments for selected month
          const monthPayments = await paymentsCollection
            .find({ paymentMonth: selectedMonth })
            .toArray();

          // Expenses for selected month
          const monthExpenses = await expensesCollection
            .find({
              date: { $regex: `^${selectedMonth}` },
            })
            .toArray();

          // Total income
          const totalIncome = monthPayments.reduce(
            (total, payment) =>
              total + Number(payment.amount || 0),
            0
          );

          // Total expense
          const totalExpense = monthExpenses.reduce(
            (total, expense) =>
              total + Number(expense.amount || 0),
            0
          );

          // Expense category breakdown
          const getCategoryTotal = (category) =>
            monthExpenses
              .filter((expense) => expense.category === category)
              .reduce(
                (total, expense) =>
                  total + Number(expense.amount || 0),
                0
              );

          const houseRent = getCategoryTotal("House Rent");
          const wifi = getCategoryTotal("Wi-Fi Bill");
          const electricity = getCategoryTotal("Electricity");
          const gas = getCategoryTotal("Gas Bill");
          const otherExpenses = getCategoryTotal("Other Expenses");

          // Calculate total due
          const activeMembers = await membersCollection
            .find({ status: "active" })
            .toArray();

          const eligibleMembers = activeMembers.filter((member) =>
            isMemberEligible(member, selectedMonth)
          );

          const paidByMember = new Map();

          monthPayments.forEach((payment) => {
            const memberId = payment.memberId?.toString();

            if (!memberId) return;

            paidByMember.set(
              memberId,
              (paidByMember.get(memberId) || 0) +
                Number(payment.amount || 0)
            );
          });

          const totalDue = eligibleMembers.reduce(
            (total, member) => {
              const paid =
                paidByMember.get(member._id.toString()) || 0;

              const due = Math.max(
                (Number(member.monthlyBill) || 0) - paid,
                0
              );

              return total + due;
            },
            0
          );

          res.status(200).json({
            success: true,
            month: selectedMonth,
            summary: {
              totalIncome,
              totalExpense,
              balance: totalIncome - totalExpense,
              totalDue,

              houseRent,
              wifi,
              electricity,
              gas,
              otherExpenses,

              electricityRecharge: electricity,
              gasRecharge: gas,

              previousBalance: 0,
            },
          });
        } catch (error) {
          console.error("Shared Summary Error:", error);

          res.status(500).json({
            message: "Could not load shared financial summary",
          });
        }
      }
    );

    // ==========================================
    // START SERVER
    // ==========================================

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB Connection Error:", error);
  }
};

connectDB();
