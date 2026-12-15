const User = require('../models/User');
const {
  hashPassword,
  isValidPassword,
  normalizeEmail,
  verifyPassword,
} = require('../services/authService');

function sessionUser(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    role: user.role,
  };
}

function renderRegisterError(res, status, values, message, errors = {}) {
  return res.status(status).render('auth/register', {
    title: 'Create participant account',
    values,
    message,
    errors,
  });
}

function registerForm(req, res) {
  res.render('auth/register', {
    title: 'Create participant account',
    values: {},
    message: null,
    errors: {},
  });
}

async function register(req, res, next) {
  try {
    const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = normalizeEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const passwordConfirmation = typeof req.body.passwordConfirmation === 'string'
      ? req.body.passwordConfirmation
      : '';
    const values = { fullName, email };

    if (fullName.length < 2 || fullName.length > 100) {
      return renderRegisterError(
        res,
        400,
        values,
        'Please correct the highlighted field.',
        { fullName: 'Enter a name between 2 and 100 characters.' },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return renderRegisterError(
        res,
        400,
        values,
        'Please correct the highlighted field.',
        { email: 'Enter a valid email address.' },
      );
    }

    if (!isValidPassword(password)) {
      return renderRegisterError(
        res,
        400,
        values,
        'Please correct the highlighted field.',
        { password: 'Use at least 8 characters and no more than 72 UTF-8 bytes.' },
      );
    }

    if (password !== passwordConfirmation) {
      return renderRegisterError(
        res,
        400,
        values,
        'Please correct the highlighted field.',
        { passwordConfirmation: 'The password confirmation does not match.' },
      );
    }

    const existingUser = await User.findOne({ email }).select('_id').lean();
    if (existingUser) {
      return renderRegisterError(
        res,
        409,
        values,
        'Please use a different email address.',
        { email: 'An account with that email already exists.' },
      );
    }

    const user = await User.create({
      fullName,
      email,
      passwordHash: await hashPassword(password),
      role: 'participant',
    });

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => (error ? reject(error) : resolve()));
    });
    req.session.user = sessionUser(user);
    return req.session.save((error) => {
      if (error) {
        return next(error);
      }

      return res.redirect('/');
    });
  } catch (error) {
    if (error.code === 11000) {
      return renderRegisterError(
        res,
        409,
        {
          fullName: req.body.fullName,
          email: normalizeEmail(req.body.email),
        },
        'Please use a different email address.',
        { email: 'An account with that email already exists.' },
      );
    }

    return next(error);
  }
}

function loginForm(req, res) {
  res.render('auth/login', {
    title: 'Log in',
    email: '',
    message: null,
    errors: {},
  });
}

async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).render('auth/login', {
        title: 'Log in',
        email,
        message: 'Enter your email and password.',
        errors: {
          email: email ? null : 'Enter your email address.',
          password: password ? null : 'Enter your password.',
        },
      });
    }

    const user = await User.findOne({ email });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).render('auth/login', {
        title: 'Log in',
        email,
        message: 'Invalid email or password.',
        errors: {},
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => (error ? reject(error) : resolve()));
    });
    req.session.user = sessionUser(user);
    return req.session.save((error) => {
      if (error) {
        return next(error);
      }

      return res.redirect('/');
    });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('event.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    return res.redirect('/auth/login');
  });
}

module.exports = {
  registerForm,
  register,
  loginForm,
  login,
  logout,
};
