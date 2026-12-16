require('dotenv').config();
const User = require('../models/user');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');

const signup = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists with this email.' });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    await User.create({
      name,
      email,
      password: hashedPassword,
      phone
    });

    res.status(201).json({ message: 'Successfully created new user.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error.', error: err });
  }
};


function generateToken(id, name) {
  return jwt.sign({ id: id, name: name }, process.env.JWT_SECRET);

}

const login = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if ((!email && !phone) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const whereCondition = email ? { email } : { phone };

    const user = await User.findOne({ where: whereCondition });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }

    const token = generateToken(user.id, user.name);

    res.status(200).json({ message: 'Login successful!', token: token , email: user.email });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error.' });
  }
};


const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: req.user.id }, // Exclude current user
      },
      attributes: ['id', 'name', 'email'],
    });

    return res.status(200).json({
      success: true,
      currentUser: { id: req.user.id, name: req.user.name, email: req.user.email },
      data: users,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ message: 'Failed to load users' });
  }
};



module.exports = {
  signup,
  login,
  getAllUsers
}