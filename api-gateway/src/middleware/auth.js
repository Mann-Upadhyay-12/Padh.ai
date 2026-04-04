const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.SECRET_KEY || 'your_super_secret_jwt_key_change_in_production';
const ALGORITHM = process.env.ALGORITHM || 'HS256';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  // Bypass for mock test token
  if (token === 'mock-token') {
    const mockUser = {
      userId: "00000000-0000-0000-0000-000000000000",
      role: "student"
    };
    req.user = mockUser;
    req.headers['x-user-id'] = mockUser.userId;
    req.headers['x-user-role'] = mockUser.role;
    return next();
  }

  jwt.verify(token, SECRET_KEY, { algorithms: [ALGORITHM] }, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    if (decoded.type !== 'access') {
      return res.status(401).json({ message: 'Invalid token type' });
    }

    // Inject user info into request for downstream services
    req.user = {
      userId: decoded.sub,
      role: decoded.role
    };

    // Also add to headers for proxying
    req.headers['x-user-id'] = decoded.sub;
    req.headers['x-user-role'] = decoded.role;

    next();
  });
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRoles
};
