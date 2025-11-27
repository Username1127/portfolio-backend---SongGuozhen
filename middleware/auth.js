const jwt = require('jsonwebtoken');

// 验证JWT令牌的中间件
exports.protect = async (req, res, next) => {
  try {
    let token;
    // 从请求头中获取令牌（格式：Bearer <token>）
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: '未授权，请先登录' });
    }

    // 验证令牌
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // 将用户信息挂载到req上，后续接口可直接使用
    next();
  } catch (error) {
    return res.status(401).json({ message: '令牌无效或已过期' });
  }
};