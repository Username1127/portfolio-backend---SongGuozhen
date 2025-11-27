// 1. 加载环境变量（.env 文件里的配置）
require('dotenv').config();

// 2. 引入需要的库、模型和中间件
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // 新增：引入cors中间件
const User = require('./models/User');
const Project = require('./models/Project'); // 引入项目模型
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { protect } = require('./middleware/auth'); // 引入权限验证中间件

// 3. 创建 Express 服务器实例
const app = express();

// 4. 中间件配置（新增cors中间件，放在解析JSON之前）
app.use(cors()); // 新增：启用cors，允许所有域名请求（开发环境适用）
app.use(express.json()); // 解析JSON格式的请求体

// 5. 连接 MongoDB 数据库
const connectDB = async () => {
  try {
    // 用 mongoose 连接数据库（从 .env 取 MONGO_URI）
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ 成功连接 MongoDB 数据库！');
  } catch (error) {
    console.error('❌ 数据库连接失败：', error.message);
    // 连接失败则退出程序
    process.exit(1);
  }
};

// 6. 定义接口（API）—— 所有接口逻辑保持不变

// 6.1 用户注册接口：POST 请求，路径 /api/users/register
app.post('/api/users/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });
    if (existingUser) {
      return res.status(400).json({
        message: '用户名或邮箱已被注册'
      });
    }

    const user = await User.create({
      username,
      email,
      password
    });

    res.status(201).json({
      success: true,
      message: '注册成功！',
      data: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// 6.2 用户登录接口：POST 请求，路径 /api/users/login
app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        message: '邮箱或密码错误'
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: '邮箱或密码错误'
      });
    }

    const token = user.generateToken();

    res.status(200).json({
      success: true,
      message: '登录成功！',
      token,
      data: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// 6.3 获取所有项目接口：GET 请求，路径 /api/projects（公开访问）
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await Project.find();
    
    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects
    });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 6.4 新增项目接口：POST 请求，路径 /api/projects（需要登录）
app.post('/api/projects', protect, async (req, res) => {
  try {
    const { title, description } = req.body;

    const project = await Project.create({
      title,
      description,
      user: req.user.id
    });

    res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// 7. 启动服务器
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  connectDB();
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
});