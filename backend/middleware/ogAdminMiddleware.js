function ogAdminMiddleware(req, res, next) {
    if (!req.user.isOGAdmin) {
        return res.status(403).json({ message: "OG Admin access only" });
    }
    next();
}

module.exports = ogAdminMiddleware;
