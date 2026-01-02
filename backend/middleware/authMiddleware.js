const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
    const token = req.header("Authorization");

    if (!token) {
        return res.status(401).json({ message: "Access denied. No token provided." });
    }

    try {
        const decoded = jwt.verify(token.replace("Bearer ", ""), process.env.JWT_SECRET);
        req.user = decoded;   // store user data (id, email, role, isOGAdmin)
        next();
    } catch (err) {
        return res.status(400).json({ message: "Invalid token." });
    }
}

module.exports = authMiddleware;
