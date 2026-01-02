const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
 
require('dotenv').config();

const app = express();
app.use(cors());

app.use(express.json());
app.use("/api/users", require("./routes/user"));

// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// ⭐ Add admin routes here
app.use('/api/admin', require('./routes/admin'));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB connected successfully"))
.catch(err => console.log("MongoDB connection error:", err));

// Test route
app.get('/', (req, res) => {
    res.send('Backend is running...');
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// OG Admin Setup
const User = require('./models/User');



async function createOGAdmin() {
    const email = process.env.OG_ADMIN_EMAIL;

    const admin = await User.findOne({ email });

    if (!admin) {
        await User.create({
            name: "OG Admin",
            email,
            password: await require("bcrypt").hash("AdminPassword123", 10),
            role: "admin",
            isVerified: true,
            isApprovedByAdmin: true,
            isOGAdmin: true
        });

        console.log("OG Admin account created:", email);
    } else {
        if (!admin.isOGAdmin) {
            admin.isOGAdmin = true;
            admin.role = "admin";
            admin.isApprovedByAdmin = true;
            await admin.save();
        }

        console.log("OG Admin verified:", email);
    }
}

createOGAdmin();
