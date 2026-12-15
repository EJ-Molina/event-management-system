require('dotenv').config();

const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const helmet = require('helmet');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const healthController = require('./controllers/healthController');

const indexRouter = require('./routes/index');
const authRouter = require('./routes/authRoutes');
const adminRouter = require('./routes/adminRoutes');
const participantRouter = require('./routes/participantRoutes');
const eventRouter = require('./routes/eventRoutes');
const { csrfProtection } = require('./middleware/csrf');

const app = express();

app.set('trust proxy', 1);

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be configured before starting the application.');
}

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must contain at least 32 characters.');
}

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', healthController);
app.use(session({
  name: 'event.sid',
  secret: process.env.SESSION_SECRET,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions',
    ttl: 24 * 60 * 60,
  }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  },
}));
app.use(csrfProtection);
app.use(function exposeCurrentUser(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.currentPath = req.path;
  next();
});

app.use('/', indexRouter);
app.use('/auth', authRouter);
app.use('/admin', adminRouter);
app.use('/participant', participantRouter);
app.use('/events', eventRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }

  res.locals.currentUser = res.locals.currentUser || null;
  res.locals.currentPath = res.locals.currentPath || req.path;
  res.status(status);
  res.locals.message = status >= 500
    ? 'Something went wrong. Please try again later.'
    : err.message;
  res.locals.error = { status };
  res.render('error');
});

module.exports = app;
