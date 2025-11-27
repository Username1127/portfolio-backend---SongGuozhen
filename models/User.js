// 引入 mongoose 库
const mongoose = require('mongoose');
// 引入密码加密库和JWT令牌库
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 定义用户模型结构（Schema）
const userSchema = new mongoose.Schema({
  // 用户名：必填，唯一（不能重复），长度 3-20 字符
  username: {
    type: String,
    required: [true, '用户名不能为空'],
    unique: true,
    trim: true,
    minlength: [3, '用户名至少 3 个字符'],
    maxlength: [20, '用户名最多 20 个字符']
  },
  // 邮箱：必填，唯一，格式要符合邮箱规则
  email: {
    type: String,
    required: [true, '邮箱不能为空'],
    unique: true,
    trim: true,
    lowercase: true,
    // 验证邮箱格式的正则表达式
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, '请输入有效的邮箱']
  },
  // 密码：必填，长度至少 6 字符（加密后存储）
  password: {
    type: String,
    required: [true, '密码不能为空'],
    minlength: [6, '密码至少 6 个字符'],
    // 查询用户时，默认不返回密码字段（安全）
    select: false
  }
}, {
  // 自动添加 createdAt（创建时间）和 updatedAt（更新时间）字段
  timestamps: true
});

// 【密码加密】保存用户前，自动加密密码
userSchema.pre('save', async function(next) {
  // 如果密码没修改，直接跳过（比如只改用户名、邮箱时）
  if (!this.isModified('password')) return next();
  
  // 加密密码：bcrypt.hash(密码, 加密强度)，强度 10 足够用
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// 【生成JWT令牌】实例方法：生成用户专属令牌
userSchema.methods.generateToken = function() {
  return jwt.sign(
    { id: this._id, username: this.username }, // 令牌中包含用户ID和用户名
    process.env.JWT_SECRET, // 从.env取密钥
    { expiresIn: '7d' } // 令牌有效期7天
  );
};

// 创建并导出 User 模型（模型名 User，对应数据库集合 users）
module.exports = mongoose.model('User', userSchema);