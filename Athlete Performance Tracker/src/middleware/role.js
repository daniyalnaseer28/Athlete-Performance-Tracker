const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: "error",
        code: 401,
        message: "Authentication required.",
        details: null,
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: "error",
        code: 403,
        message: `Access denied. Required role: ${roles.join(" or ")}.`,
        details: null,
      });
    }

    next();
  };
};

module.exports = roleMiddleware;
